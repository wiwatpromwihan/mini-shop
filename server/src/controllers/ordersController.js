const pool = require('../db/pool');
const { AppError, parsePositiveInt } = require('../utils/errors');

const ALLOWED_TRANSITIONS = {
    pending: ['paid', 'cancelled'],
    paid: ['shipped', 'cancelled'],
    shipped: ['completed'],
    completed: [],
    cancelled: [],
};

async function attachOrderItems(orders) {
    if (orders.length === 0) return [];
    const orderIds = orders.map((o) => o.id);
    const { rows: items } = await pool.query(
        `SELECT oi.order_id, oi.product_id, p.name AS product_name, p.image_url, oi.quantity, oi.price
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ANY($1::int[])
         ORDER BY oi.order_id, oi.product_id`,
        [orderIds]
    );

    const byOrderId = new Map();
    for (const item of items) {
        if (!byOrderId.has(item.order_id)) {
            byOrderId.set(item.order_id, []);
        }
        byOrderId.get(item.order_id).push({
            productId: item.product_id,
            productName: item.product_name,
            imageUrl: item.image_url,
            quantity: item.quantity,
            price: Number(item.price),
        });
    }

    return orders.map((order) => ({
        ...order,
        total: Number(order.total),
        items: byOrderId.get(order.id) || [],
    }));
}

async function restoreOrderStock(client, orderId) {
    const { rows: items } = await client.query(
        `SELECT product_id, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY product_id ASC`,
        [orderId]
    );
    for (const item of items) {
        await client.query(
            'UPDATE products SET stock = stock + $1 WHERE id = $2',
            [item.quantity, item.product_id]
        );
    }
}

async function createOrder(req, res) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { rows: cartRows } = await client.query(
            `SELECT c.product_id, c.quantity, p.name, p.price, p.stock, p.image_url
             FROM cart_items c
             JOIN products p ON p.id = c.product_id
             WHERE c.user_id = $1
             ORDER BY p.id ASC
             FOR UPDATE OF p`,
            [req.user.id]
        );

        if (cartRows.length === 0) {
            throw new AppError(400, 'Cart is empty');
        }

        let total = 0;
        for (const item of cartRows) {
            if (item.quantity > item.stock) {
                throw new AppError(409, 'Not enough stock', {
                    productId: item.product_id,
                    available: item.stock,
                });
            }
            total += Number(item.price) * item.quantity;
        }
        total = Number(total.toFixed(2));

        const orderRes = await client.query(
            `INSERT INTO orders (user_id, status, total)
             VALUES ($1, 'pending', $2)
             RETURNING id, user_id, status, total, created_at`,
            [req.user.id, total]
        );
        const order = orderRes.rows[0];

        const orderItems = [];
        for (const item of cartRows) {
            await client.query(
                `INSERT INTO order_items (order_id, product_id, quantity, price)
                 VALUES ($1, $2, $3, $4)`,
                [order.id, item.product_id, item.quantity, item.price]
            );
            await client.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2',
                [item.quantity, item.product_id]
            );
            orderItems.push({
                productId: item.product_id,
                productName: item.name,
                imageUrl: item.image_url,
                quantity: item.quantity,
                price: Number(item.price),
            });
        }

        await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
        await client.query('COMMIT');

        return res.status(201).json({
            ...order,
            total: Number(order.total),
            items: orderItems,
        });
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

async function listUserOrders(req, res) {
    const { rows } = await pool.query(
        `SELECT id, user_id, status, total, created_at
         FROM orders
         WHERE user_id = $1
         ORDER BY created_at DESC, id DESC`,
        [req.user.id]
    );
    const enriched = await attachOrderItems(rows);
    return res.json(enriched);
}

async function getUserOrder(req, res) {
    const orderId = parsePositiveInt(req.params.id, 'orderId');
    const { rows } = await pool.query(
        'SELECT id, user_id, status, total, created_at FROM orders WHERE id = $1',
        [orderId]
    );
    if (rows.length === 0) {
        throw new AppError(404, 'Order not found');
    }
    const order = rows[0];
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
        throw new AppError(404, 'Order not found');
    }

    const [enriched] = await attachOrderItems([order]);
    return res.json(enriched);
}

async function payOrder(req, res) {
    const orderId = parsePositiveInt(req.params.id, 'orderId');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const existingRes = await client.query(
            'SELECT id, user_id, status FROM orders WHERE id = $1 FOR UPDATE',
            [orderId]
        );
        if (existingRes.rows.length === 0 || existingRes.rows[0].user_id !== req.user.id) {
            throw new AppError(404, 'Order not found');
        }
        const currentStatus = existingRes.rows[0].status;
        if (!ALLOWED_TRANSITIONS[currentStatus]?.includes('paid')) {
            throw new AppError(409, 'Invalid status transition');
        }

        const { rows: updated } = await client.query(
            `UPDATE orders SET status = 'paid' WHERE id = $1
             RETURNING id, user_id, status, total, created_at`,
            [orderId]
        );
        await client.query('COMMIT');
        return res.json({ ...updated[0], total: Number(updated[0].total) });
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

async function cancelOrder(req, res) {
    const orderId = parsePositiveInt(req.params.id, 'orderId');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const existingRes = await client.query(
            'SELECT id, user_id, status FROM orders WHERE id = $1 FOR UPDATE',
            [orderId]
        );
        if (existingRes.rows.length === 0 || existingRes.rows[0].user_id !== req.user.id) {
            throw new AppError(404, 'Order not found');
        }
        const currentStatus = existingRes.rows[0].status;
        // Customer may cancel only pending orders (must also satisfy transition table)
        if (currentStatus !== 'pending' || !ALLOWED_TRANSITIONS[currentStatus]?.includes('cancelled')) {
            throw new AppError(409, 'Invalid status transition');
        }

        await restoreOrderStock(client, orderId);

        const { rows: updated } = await client.query(
            `UPDATE orders SET status = 'cancelled' WHERE id = $1
             RETURNING id, user_id, status, total, created_at`,
            [orderId]
        );
        await client.query('COMMIT');
        return res.json({ ...updated[0], total: Number(updated[0].total) });
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

async function listAllOrders(req, res) {
    const { rows } = await pool.query(
        `SELECT o.id, o.user_id, u.email AS user_email, o.status, o.total, o.created_at
         FROM orders o
         LEFT JOIN users u ON u.id = o.user_id
         ORDER BY o.created_at DESC, o.id DESC`
    );
    const enriched = await attachOrderItems(rows);
    return res.json(enriched);
}

async function updateOrderStatus(req, res) {
    const orderId = parsePositiveInt(req.params.id, 'orderId');
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';

    if (!Object.hasOwn(ALLOWED_TRANSITIONS, status)) {
        throw new AppError(400, 'Invalid status');
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const existingRes = await client.query(
            'SELECT id, status FROM orders WHERE id = $1 FOR UPDATE',
            [orderId]
        );
        if (existingRes.rows.length === 0) {
            throw new AppError(404, 'Order not found');
        }
        const currentStatus = existingRes.rows[0].status;

        if (!ALLOWED_TRANSITIONS[currentStatus]?.includes(status)) {
            throw new AppError(409, 'Invalid status transition');
        }

        if (status === 'cancelled') {
            await restoreOrderStock(client, orderId);
        }

        const { rows: updated } = await client.query(
            `UPDATE orders
             SET status = $1
             WHERE id = $2
             RETURNING id, user_id, status, total, created_at`,
            [status, orderId]
        );

        await client.query('COMMIT');
        return res.json({ ...updated[0], total: Number(updated[0].total) });
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = {
    createOrder,
    listUserOrders,
    getUserOrder,
    payOrder,
    cancelOrder,
    listAllOrders,
    updateOrderStatus,
    ALLOWED_TRANSITIONS,
};

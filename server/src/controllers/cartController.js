const pool = require('../db/pool');
const { AppError, parsePositiveInt } = require('../utils/errors');

async function fetchUserCart(userId) {
    const { rows } = await pool.query(
        `SELECT c.product_id, c.quantity, p.name, p.price, p.stock, p.image_url
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.user_id = $1
         ORDER BY c.product_id`,
        [userId]
    );

    let total = 0;
    const items = rows.map((row) => {
        const price = Number(row.price);
        const subtotal = Number((price * row.quantity).toFixed(2));
        total += subtotal;
        return {
            productId: row.product_id,
            name: row.name,
            price,
            imageUrl: row.image_url,
            quantity: row.quantity,
            stock: row.stock,
            subtotal,
        };
    });

    return {
        items,
        total: Number(total.toFixed(2)),
    };
}

async function getCart(req, res) {
    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
}

async function addToCart(req, res) {
    const productId = parsePositiveInt(req.body?.productId, 'productId');
    const quantity = parsePositiveInt(req.body?.quantity, 'quantity');

    const productRes = await pool.query(
        'SELECT id, stock FROM products WHERE id = $1',
        [productId]
    );
    if (productRes.rows.length === 0) {
        throw new AppError(404, 'Product not found');
    }
    const product = productRes.rows[0];

    const existingRes = await pool.query(
        'SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
        [req.user.id, productId]
    );
    const existingQty = existingRes.rows.length > 0 ? existingRes.rows[0].quantity : 0;
    const nextQty = existingQty + quantity;

    if (nextQty > product.stock) {
        throw new AppError(409, 'Not enough stock', { available: product.stock });
    }

    await pool.query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, product_id)
         DO UPDATE SET quantity = EXCLUDED.quantity`,
        [req.user.id, productId, nextQty]
    );

    const cart = await fetchUserCart(req.user.id);
    return res.status(200).json(cart);
}

async function updateCartItem(req, res) {
    const productId = parsePositiveInt(req.params.productId, 'productId');
    const quantity = parsePositiveInt(req.body?.quantity, 'quantity');

    const productRes = await pool.query(
        'SELECT id, stock FROM products WHERE id = $1',
        [productId]
    );
    if (productRes.rows.length === 0) {
        throw new AppError(404, 'Product not found');
    }
    const product = productRes.rows[0];

    if (quantity > product.stock) {
        throw new AppError(409, 'Not enough stock', { available: product.stock });
    }

    const { rows } = await pool.query(
        `UPDATE cart_items
         SET quantity = $1
         WHERE user_id = $2 AND product_id = $3
         RETURNING product_id`,
        [quantity, req.user.id, productId]
    );
    if (rows.length === 0) {
        throw new AppError(404, 'Cart item not found');
    }

    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
}

async function removeCartItem(req, res) {
    const productId = parsePositiveInt(req.params.productId, 'productId');
    const { rows } = await pool.query(
        'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2 RETURNING product_id',
        [req.user.id, productId]
    );
    if (rows.length === 0) {
        throw new AppError(404, 'Cart item not found');
    }
    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
}

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
};

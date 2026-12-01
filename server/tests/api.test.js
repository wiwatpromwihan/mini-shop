require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

// Always isolate tests on a separate *_test database (never development DB)
function resolveTestDbUrl() {
    if (process.env.TEST_DATABASE_URL) {
        const parsed = new URL(process.env.TEST_DATABASE_URL);
        if (!parsed.pathname.endsWith('_test')) {
            throw new Error('TEST_DATABASE_URL must point to a database ending with _test');
        }
        return parsed.toString();
    }
    const parsed = new URL(process.env.DATABASE_URL);
    parsed.pathname = `/${parsed.pathname.slice(1)}_test`;
    return parsed.toString();
}

process.env.DATABASE_URL = resolveTestDbUrl();
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.LOGIN_RATE_LIMIT_MAX = '100';

const app = require('../src/app');
const pool = require('../src/db/pool');

let server;
let baseUrl;

const randPass = () => crypto.randomBytes(12).toString('hex');

async function request(urlPath, { method = 'GET', token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${urlPath}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    return { status: res.status, headers: res.headers, data };
}

async function setupTestSchema() {
    const tableCheck = await pool.query("SELECT to_regclass('public.users') AS t");
    if (!tableCheck.rows[0].t) {
        const schemaSql = fs.readFileSync(
            path.join(__dirname, '../src/db/schema.sql'),
            'utf8'
        );
        await pool.query(schemaSql);
    }

    const migrationsDir = path.join(__dirname, '../src/db/migrations');
    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await pool.query(sql);
    }

    // Reset test DB rows cleanly
    await pool.query('DELETE FROM order_items');
    await pool.query('DELETE FROM orders');
    await pool.query('DELETE FROM cart_items');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM users');
}

describe('Mini Shop Backend API (Isolated Test DB)', () => {
    let adminToken;
    let userAToken;
    let userBToken;

    before(async () => {
        await setupTestSchema();

        const adminEmail = `admin-${Date.now()}@example.com`;
        const adminPass = randPass();
        const adminHash = await bcrypt.hash(adminPass, 10);
        await pool.query(
            `INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'admin')`,
            [adminEmail, adminHash]
        );

        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}`;
                resolve();
            });
        });

        const adminLogin = await request('/auth/login', {
            method: 'POST',
            body: { email: adminEmail, password: adminPass },
        });
        assert.equal(adminLogin.status, 200);
        adminToken = adminLogin.data.token;

        const passA = randPass();
        const regA = await request('/auth/register', {
            method: 'POST',
            body: { email: `buyerA-${Date.now()}@example.com`, password: passA },
        });
        assert.equal(regA.status, 201);
        userAToken = regA.data.token;

        const passB = randPass();
        const regB = await request('/auth/register', {
            method: 'POST',
            body: { email: `buyerB-${Date.now()}@example.com`, password: passB },
        });
        assert.equal(regB.status, 201);
        userBToken = regB.data.token;
    });

    after(async () => {
        await new Promise((resolve) => server.close(resolve));
        await pool.end();
    });

    it('Startup fails fast when JWT_SECRET is missing', () => {
        const res = spawnSync(process.execPath, ['src/index.js'], {
            cwd: path.join(__dirname, '..'),
            env: { ...process.env, JWT_SECRET: '', DOTENV_CONFIG_QUIET: 'true' },
            encoding: 'utf8',
            timeout: 3000,
        });
        assert.notEqual(res.status, 0);
    });

    it('GET /health returns ok and login exposes rate-limit headers', async () => {
        const health = await request('/health');
        assert.equal(health.status, 200);
        assert.deepEqual(health.data, { status: 'ok' });

        const loginFail = await request('/auth/login', {
            method: 'POST',
            body: { email: 'nobody@example.com', password: 'wrong' },
        });
        assert.equal(loginFail.status, 401);
        assert.ok(loginFail.headers.get('ratelimit-limit'));
    });

    it('Cart: GET empty, POST increments, 409 on over-stock, PATCH direct, DELETE', async () => {
        const p = await request('/products', {
            method: 'POST',
            token: adminToken,
            body: { name: 'Cart Item', price: 150, stock: 3, image_url: 'https://example.com/a.png' },
        });
        assert.equal(p.status, 201);
        const productId = p.data.id;

        const empty = await request('/cart', { token: userAToken });
        assert.equal(empty.status, 200);
        assert.deepEqual(empty.data, { items: [], total: 0 });

        // Add 2
        const add1 = await request('/cart/items', {
            method: 'POST',
            token: userAToken,
            body: { productId, quantity: 2 },
        });
        assert.equal(add1.status, 200);
        assert.equal(add1.data.items.length, 1);
        assert.equal(add1.data.items[0].productId, productId);
        assert.equal(add1.data.items[0].quantity, 2);
        assert.equal(typeof add1.data.items[0].price, 'number');
        assert.equal(typeof add1.data.items[0].subtotal, 'number');
        assert.equal(add1.data.total, 300);

        // Add 2 more -> 4 > 3 -> 409 without modifying cart
        const over = await request('/cart/items', {
            method: 'POST',
            token: userAToken,
            body: { productId, quantity: 2 },
        });
        assert.equal(over.status, 409);
        assert.equal(over.data.error, 'Not enough stock');
        assert.equal(over.data.available, 3);

        const afterOver = await request('/cart', { token: userAToken });
        assert.equal(afterOver.data.items[0].quantity, 2);

        // PATCH 0 rejected (must use DELETE)
        const patchZero = await request(`/cart/items/${productId}`, {
            method: 'PATCH',
            token: userAToken,
            body: { quantity: 0 },
        });
        assert.equal(patchZero.status, 400);

        // PATCH to 3 succeeds
        const patch3 = await request(`/cart/items/${productId}`, {
            method: 'PATCH',
            token: userAToken,
            body: { quantity: 3 },
        });
        assert.equal(patch3.status, 200);
        assert.equal(patch3.data.total, 450);

        // DELETE removes item
        const del = await request(`/cart/items/${productId}`, {
            method: 'DELETE',
            token: userAToken,
        });
        assert.equal(del.status, 200);
        assert.deepEqual(del.data, { items: [], total: 0 });
    });

    it('Concurrent checkout of last item: 1 succeeds (201), 1 gets 409, stock never negative', async () => {
        const p = await request('/products', {
            method: 'POST',
            token: adminToken,
            body: { name: 'Last Item', price: 500, stock: 1 },
        });
        const productId = p.data.id;

        // Both buyers add the last unit to their own carts
        assert.equal(
            (await request('/cart/items', { token: userAToken, method: 'POST', body: { productId, quantity: 1 } })).status,
            200
        );
        assert.equal(
            (await request('/cart/items', { token: userBToken, method: 'POST', body: { productId, quantity: 1 } })).status,
            200
        );

        // Concurrent checkout
        const [resA, resB] = await Promise.all([
            request('/orders', { method: 'POST', token: userAToken }),
            request('/orders', { method: 'POST', token: userBToken }),
        ]);

        const statuses = [resA.status, resB.status].sort((a, b) => a - b);
        assert.deepEqual(statuses, [201, 409]);

        const failed = resA.status === 409 ? resA : resB;
        assert.equal(failed.data.productId, productId);
        assert.equal(failed.data.available, 0);

        const prodAfter = await request(`/products/${productId}`);
        assert.equal(prodAfter.data.stock, 0);

        // Clean up loser's cart
        const loserToken = resA.status === 409 ? userAToken : userBToken;
        await request(`/cart/items/${productId}`, { method: 'DELETE', token: loserToken });
    });

    it('Order pay/cancel, status transition table, stock restore once, ownership & admin guards, delete 409', async () => {
        const p = await request('/products', {
            method: 'POST',
            token: adminToken,
            body: { name: 'Status Test Item', price: 200, stock: 5 },
        });
        const productId = p.data.id;

        // Regular user cannot call admin endpoints
        assert.equal(
            (await request('/products', { method: 'POST', token: userAToken, body: { name: 'X', price: 1 } })).status,
            403
        );
        assert.equal((await request('/admin/orders', { token: userAToken })).status, 403);

        // Order 1: userA orders 2 -> stock becomes 3 -> userA cancels -> stock returns to 5
        await request('/cart/items', { method: 'POST', token: userAToken, body: { productId, quantity: 2 } });
        const order1 = await request('/orders', { method: 'POST', token: userAToken });
        assert.equal(order1.status, 201);
        assert.equal(order1.data.status, 'pending');
        assert.equal((await request(`/products/${productId}`)).data.stock, 3);

        // Other user cannot access, pay, or cancel userA's order (404)
        assert.equal((await request(`/orders/${order1.data.id}`, { token: userBToken })).status, 404);
        assert.equal((await request(`/orders/${order1.data.id}/pay`, { method: 'POST', token: userBToken })).status, 404);
        assert.equal((await request(`/orders/${order1.data.id}/cancel`, { method: 'POST', token: userBToken })).status, 404);

        // UserA cancels pending order1 -> stock returns to 5
        const cancel1 = await request(`/orders/${order1.data.id}/cancel`, { method: 'POST', token: userAToken });
        assert.equal(cancel1.status, 200);
        assert.equal(cancel1.data.status, 'cancelled');
        assert.equal((await request(`/products/${productId}`)).data.stock, 5);

        // Cancelling again does NOT restore stock twice (returns 409)
        const cancelAgain = await request(`/orders/${order1.data.id}/cancel`, { method: 'POST', token: userAToken });
        assert.equal(cancelAgain.status, 409);
        assert.equal(cancelAgain.data.error, 'Invalid status transition');
        assert.equal((await request(`/products/${productId}`)).data.stock, 5);

        // Admin also cannot cancel an already-cancelled order
        const adminCancelAgain = await request(`/admin/orders/${order1.data.id}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'cancelled' },
        });
        assert.equal(adminCancelAgain.status, 409);
        assert.equal((await request(`/products/${productId}`)).data.stock, 5);

        // Order 2: userA orders 2 -> pays via POST /orders/:id/pay -> tests transitions
        await request('/cart/items', { method: 'POST', token: userAToken, body: { productId, quantity: 2 } });
        const order2 = await request('/orders', { method: 'POST', token: userAToken });
        assert.equal((await request(`/products/${productId}`)).data.stock, 3);

        // Invalid jump pending -> completed rejected
        const jumpBad = await request(`/admin/orders/${order2.data.id}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'completed' },
        });
        assert.equal(jumpBad.status, 409);

        // Unknown status rejected with 400
        const unknownStatus = await request(`/admin/orders/${order2.data.id}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'refunded' },
        });
        assert.equal(unknownStatus.status, 400);

        // Owner pays pending -> paid
        const paid = await request(`/orders/${order2.data.id}/pay`, { method: 'POST', token: userAToken });
        assert.equal(paid.status, 200);
        assert.equal(paid.data.status, 'paid');

        // Owner cannot cancel paid order
        const ownerCancelPaid = await request(`/orders/${order2.data.id}/cancel`, {
            method: 'POST',
            token: userAToken,
        });
        assert.equal(ownerCancelPaid.status, 409);

        // Admin transitions paid -> shipped -> completed
        assert.equal(
            (await request(`/admin/orders/${order2.data.id}/status`, {
                method: 'PATCH',
                token: adminToken,
                body: { status: 'shipped' },
            })).status,
            200
        );
        // shipped -> cancelled is NOT allowed
        assert.equal(
            (await request(`/admin/orders/${order2.data.id}/status`, {
                method: 'PATCH',
                token: adminToken,
                body: { status: 'cancelled' },
            })).status,
            409
        );
        assert.equal(
            (await request(`/admin/orders/${order2.data.id}/status`, {
                method: 'PATCH',
                token: adminToken,
                body: { status: 'completed' },
            })).status,
            200
        );

        // Product with order history cannot be deleted -> 409
        const delOrdered = await request(`/products/${productId}`, {
            method: 'DELETE',
            token: adminToken,
        });
        assert.equal(delOrdered.status, 409);
        assert.equal(delOrdered.data.error, 'Product has order history and cannot be deleted');

        // Product without order history deletes cleanly -> 204
        const unused = await request('/products', {
            method: 'POST',
            token: adminToken,
            body: { name: 'Unused', price: 10, stock: 1 },
        });
        assert.equal((await request('/products/abc', { method: 'DELETE', token: adminToken })).status, 400);
        assert.equal((await request('/products/999999', { method: 'DELETE', token: adminToken })).status, 404);
        assert.equal((await request(`/products/${unused.data.id}`, { method: 'DELETE', token: adminToken })).status, 204);
    });
});

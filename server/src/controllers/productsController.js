const pool = require('../db/pool');
const {
    AppError,
    parsePositiveInt,
    parseNonNegativeNumber,
    parseNonNegativeInt,
} = require('../utils/errors');

async function listProducts(req, res) {
    const { rows } = await pool.query(
        'SELECT id, name, description, price, stock, image_url FROM products ORDER BY id'
    );
    return res.json(rows);
}

async function getProduct(req, res) {
    const productId = parsePositiveInt(req.params.id, 'productId');
    const { rows } = await pool.query(
        'SELECT id, name, description, price, stock, image_url FROM products WHERE id = $1',
        [productId]
    );
    if (rows.length === 0) {
        throw new AppError(404, 'Product not found');
    }
    return res.json(rows[0]);
}

async function createProduct(req, res) {
    const { name, description, price, stock, image_url } = req.body || {};

    if (typeof name !== 'string' || name.trim().length === 0) {
        throw new AppError(400, 'Product name is required');
    }
    const parsedPrice = parseNonNegativeNumber(price, 'price');
    const parsedStock = stock === undefined ? 0 : parseNonNegativeInt(stock, 'stock');

    const { rows } = await pool.query(
        `INSERT INTO products (name, description, price, stock, image_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, description, price, stock, image_url`,
        [
            name.trim(),
            typeof description === 'string' ? description.trim() : null,
            parsedPrice,
            parsedStock,
            typeof image_url === 'string' && image_url.trim() ? image_url.trim() : null,
        ]
    );
    return res.status(201).json(rows[0]);
}

async function updateProduct(req, res) {
    const productId = parsePositiveInt(req.params.id, 'productId');
    const existingResult = await pool.query(
        'SELECT id, name, description, price, stock, image_url FROM products WHERE id = $1',
        [productId]
    );
    if (existingResult.rows.length === 0) {
        throw new AppError(404, 'Product not found');
    }
    const existing = existingResult.rows[0];
    const body = req.body || {};

    let nextName = existing.name;
    if (body.name !== undefined) {
        if (typeof body.name !== 'string' || body.name.trim().length === 0) {
            throw new AppError(400, 'Product name cannot be empty');
        }
        nextName = body.name.trim();
    }

    const nextDescription =
        body.description !== undefined
            ? (typeof body.description === 'string' ? body.description.trim() : null)
            : existing.description;

    const nextPrice =
        body.price !== undefined
            ? parseNonNegativeNumber(body.price, 'price')
            : existing.price;

    const nextStock =
        body.stock !== undefined
            ? parseNonNegativeInt(body.stock, 'stock')
            : existing.stock;

    const nextImageUrl =
        body.image_url !== undefined
            ? (typeof body.image_url === 'string' && body.image_url.trim() ? body.image_url.trim() : null)
            : existing.image_url;

    const { rows } = await pool.query(
        `UPDATE products
         SET name = $1, description = $2, price = $3, stock = $4, image_url = $5
         WHERE id = $6
         RETURNING id, name, description, price, stock, image_url`,
        [nextName, nextDescription, nextPrice, nextStock, nextImageUrl, productId]
    );
    return res.json(rows[0]);
}

async function deleteProduct(req, res) {
    const productId = parsePositiveInt(req.params.id, 'productId');
    try {
        const { rows } = await pool.query(
            'DELETE FROM products WHERE id = $1 RETURNING id',
            [productId]
        );
        if (rows.length === 0) {
            throw new AppError(404, 'Product not found');
        }
        return res.status(204).send();
    } catch (err) {
        if (err && err.code === '23503') {
            throw new AppError(409, 'Product has order history and cannot be deleted');
        }
        throw err;
    }
}

module.exports = {
    listProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
};

const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// GET /products - ดึงสินค้าทั้งหมด
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'SELECT id, name, description, price, stock, image_url FROM products ORDER BY id'
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /products/:id - ดึงสินค้าชิ้นเดียว
router.get('/:id', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'SELECT id, name, description, price, stock, image_url FROM products WHERE id = $1',
            [req.params.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
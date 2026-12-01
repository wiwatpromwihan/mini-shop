const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { AppError } = require('../utils/errors');
const { getJwtSecret } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;

function signUserToken(user) {
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    return jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        getJwtSecret(),
        { expiresIn }
    );
}

function normalizeEmail(email) {
    if (typeof email !== 'string') return '';
    return email.trim().toLowerCase();
}

async function register(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!email || !EMAIL_REGEX.test(email)) {
        throw new AppError(400, 'Valid email is required');
    }
    if (typeof password !== 'string' || password.length < 6) {
        throw new AppError(400, 'Password must be at least 6 characters');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
        const { rows } = await pool.query(
            `INSERT INTO users (email, password_hash, role)
             VALUES ($1, $2, 'customer')
             RETURNING id, email, role, created_at`,
            [email, passwordHash]
        );
        const user = rows[0];
        const token = signUserToken(user);
        return res.status(201).json({ token, user });
    } catch (err) {
        if (err && err.code === '23505') {
            throw new AppError(409, 'Email already registered');
        }
        throw err;
    }
}

async function login(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!email || typeof password !== 'string' || password.length === 0) {
        throw new AppError(400, 'Email and password are required');
    }

    const { rows } = await pool.query(
        'SELECT id, email, password_hash, role, created_at FROM users WHERE email = $1',
        [email]
    );
    if (rows.length === 0) {
        throw new AppError(401, 'Invalid credentials');
    }

    const row = rows[0];
    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
        throw new AppError(401, 'Invalid credentials');
    }

    const user = {
        id: row.id,
        email: row.email,
        role: row.role,
        created_at: row.created_at,
    };
    const token = signUserToken(user);
    return res.json({ token, user });
}

async function me(req, res) {
    const { rows } = await pool.query(
        'SELECT id, email, role, created_at FROM users WHERE id = $1',
        [req.user.id]
    );
    if (rows.length === 0) {
        throw new AppError(404, 'User not found');
    }
    return res.json({ user: rows[0] });
}

module.exports = { register, login, me };

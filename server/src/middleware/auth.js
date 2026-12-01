const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not configured');
    }
    return secret;
}

function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError(401, 'Authentication required'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return next(new AppError(401, 'Authentication required'));
    }

    try {
        const payload = jwt.verify(token, getJwtSecret());
        req.user = {
            id: payload.sub,
            email: payload.email,
            role: payload.role,
        };
        return next();
    } catch {
        return next(new AppError(401, 'Invalid or expired token'));
    }
}

function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return next(new AppError(403, 'Admin access required'));
    }
    return next();
}

module.exports = { requireAuth, requireAdmin, getJwtSecret };


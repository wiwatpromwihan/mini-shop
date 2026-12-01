const { AppError } = require('../utils/errors');

function notFoundHandler(req, res, next) {
    next(new AppError(404, 'Route not found'));
}

function errorHandler(err, req, res, next) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ error: err.message, ...err.extras });
    }

    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Invalid JSON body' });
    }

    // PostgreSQL constraint errors
    if (err && err.code === '23505') {
        return res.status(409).json({ error: 'Duplicate resource' });
    }
    if (err && err.code === '23503') {
        return res.status(409).json({ error: 'Resource is referenced by other records' });
    }
    if (err && err.code === '22P02') {
        return res.status(400).json({ error: 'Invalid input syntax' });
    }

    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
}

module.exports = { notFoundHandler, errorHandler };

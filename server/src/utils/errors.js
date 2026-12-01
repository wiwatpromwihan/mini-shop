class AppError extends Error {
    constructor(statusCode, message, extras = {}) {
        super(message);
        this.statusCode = statusCode;
        this.extras = extras;
    }
}

/**
 * Parse and validate a positive integer (> 0).
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {number}
 */
function parsePositiveInt(value, fieldName = 'id') {
    const num = Number(value);
    if (!Number.isInteger(num) || num <= 0) {
        throw new AppError(400, `${fieldName} must be a positive integer`);
    }
    return num;
}

/**
 * Parse and validate a non-negative number (>= 0).
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {number}
 */
function parseNonNegativeNumber(value, fieldName) {
    const num = Number(value);
    if (value === '' || value === null || value === undefined || !Number.isFinite(num) || num < 0) {
        throw new AppError(400, `${fieldName} must be a non-negative number`);
    }
    return num;
}

/**
 * Parse and validate a non-negative integer (>= 0).
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {number}
 */
function parseNonNegativeInt(value, fieldName) {
    const num = Number(value);
    if (!Number.isInteger(num) || num < 0) {
        throw new AppError(400, `${fieldName} must be a non-negative integer`);
    }
    return num;
}

module.exports = {
    AppError,
    parsePositiveInt,
    parseNonNegativeNumber,
    parseNonNegativeInt,
};

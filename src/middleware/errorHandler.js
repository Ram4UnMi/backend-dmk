"use strict";
const { ApiError, mapDbError } = require('../utils/http');
function notFound(req, res) {
    res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} tidak ditemukan.` },
        requestId: req.id,
    });
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function errorHandler(err, req, res, next) {
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            error: { code: 'BAD_JSON', message: 'Body request bukan JSON yang valid.' },
            requestId: req.id,
        });
    }
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: { code: 'PAYLOAD_TOO_LARGE', message: 'Body request melebihi batas 2 MB.' },
            requestId: req.id,
        });
    }
    const apiErr = err instanceof ApiError ? err : mapDbError(err);
    if (apiErr.status >= 500)
        console.error(`[${req.id}]`, err);
    res.status(apiErr.status).json({
        success: false,
        error: { code: apiErr.code, message: apiErr.message, details: apiErr.details },
        requestId: req.id,
    });
}
module.exports = { notFound, errorHandler };

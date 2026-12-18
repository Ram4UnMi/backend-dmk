"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IDLE_MINUTES = exports.REFRESH_TTL_HOURS = exports.ACCESS_TTL_SECONDS = void 0;
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
exports.newRefreshToken = newRefreshToken;
exports.hashToken = hashToken;
exports.readRefreshCookie = readRefreshCookie;
exports.setRefreshCookie = setRefreshCookie;
exports.clearRefreshCookie = clearRefreshCookie;
const node_crypto_1 = __importDefault(require("node:crypto"));
const jose_1 = require("jose");
const ISSUER = 'dmk-api';
exports.ACCESS_TTL_SECONDS = 15 * 60;
exports.REFRESH_TTL_HOURS = 12;
exports.IDLE_MINUTES = 60;
const REFRESH_COOKIE = 'dmk_refresh';
const REFRESH_COOKIE_PATH = '/api/v1/auth';
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET wajib diisi di .env (minimal 32 karakter acak).');
}
const key = new TextEncoder().encode(secret);
function signAccessToken(userId) {
    return new jose_1.SignJWT({})
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(String(userId))
        .setIssuer(ISSUER)
        .setIssuedAt()
        .setExpirationTime(`${exports.ACCESS_TTL_SECONDS}s`)
        .sign(key);
}
async function verifyAccessToken(token) {
    const { payload } = await (0, jose_1.jwtVerify)(token, key, { algorithms: ['HS256'], issuer: ISSUER });
    return Number(payload.sub);
}
function newRefreshToken() {
    return node_crypto_1.default.randomBytes(32).toString('hex');
}
function hashToken(token) {
    return node_crypto_1.default.createHash('sha256').update(token).digest('hex');
}
function readRefreshCookie(header) {
    const m = /(?:^|;\s*)dmk_refresh=([0-9a-f]{64})(?:;|$)/.exec(header || '');
    return m ? m[1] : null;
}
const cookieOptions = { httpOnly: true, secure: true, sameSite: 'strict', path: REFRESH_COOKIE_PATH };
function setRefreshCookie(res, token, expiresAtUtc) {
    const maxAge = Math.max(0, Date.parse(expiresAtUtc.replace(' ', 'T') + 'Z') - Date.now());
    res.cookie(REFRESH_COOKIE, token, { ...cookieOptions, maxAge });
}
function clearRefreshCookie(res) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions);
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIN_LENGTH = void 0;
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.needsRehash = needsRehash;
exports.burnVerifyTime = burnVerifyTime;
exports.passwordProblem = passwordProblem;
exports.generateTemporaryPassword = generateTemporaryPassword;
const node_crypto_1 = __importDefault(require("node:crypto"));
const node_util_1 = require("node:util");
const scrypt = (0, node_util_1.promisify)(node_crypto_1.default.scrypt);
const PARAMS = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 64;
const MAXMEM = 64 * 1024 * 1024;
exports.MIN_LENGTH = 12;
const MAX_LENGTH = 128;
const COMMON = new Set([
    'password1234', 'password12345', 'password123456', 'passwordpassword', 'p@ssw0rd1234', 'p@ssword1234',
    '123456789012', '1234567890123', '12345678901234', '123123123123', '112233445566', '121212121212',
    'abcdefghijkl', 'abc123abc123', 'qwertyuiop12', 'qwertyuiop123', 'qwerty123456', 'qwertyqwerty',
    'asdfghjkl123', 'zxcvbnm12345', '1q2w3e4r5t6y', '1qaz2wsx3edc', 'iloveyou1234', 'administrator',
    'admin1234567', 'superadmin123', 'welcome12345', 'changeme1234', 'letmein12345', 'trustno11234',
    'indonesia123', 'indonesia1945', 'jakarta12345', 'surabaya1234', 'bismillah123', 'alhamdulillah',
    'rahasia12345', 'katasandi123', 'akucintakamu', 'sayangku1234', 'merdeka17845', 'garudaindonesia',
    'dianmegakurnia', 'ptdianmegakurnia', 'dmksystem123', 'dmk123456789', 'dmkcargo1234', 'cargo1234567',
    'warehouse123', 'accounting123', 'karyawan1234', 'juanda123456',
]);
function encode(salt, hash) {
    return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
async function hashPassword(password) {
    const salt = node_crypto_1.default.randomBytes(16);
    const hash = await scrypt(password, salt, KEY_LENGTH, { ...PARAMS, maxmem: MAXMEM });
    return encode(salt, hash);
}
async function verifyPassword(password, stored) {
    const parts = stored.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt')
        return false;
    const [, N, r, p, saltB64, hashB64] = parts;
    const expected = Buffer.from(hashB64, 'base64');
    const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: MAXMEM });
    return node_crypto_1.default.timingSafeEqual(actual, expected);
}
function needsRehash(stored) {
    return !stored.startsWith(`scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$`);
}
let dummyHash;
async function burnVerifyTime(password) {
    dummyHash ??= hashPassword(node_crypto_1.default.randomBytes(16).toString('hex'));
    await verifyPassword(password, await dummyHash);
}
function passwordProblem(password, username) {
    if (typeof password !== 'string' || password.length < exports.MIN_LENGTH)
        return `minimal ${exports.MIN_LENGTH} karakter`;
    if (password.length > MAX_LENGTH)
        return `maksimal ${MAX_LENGTH} karakter`;
    const lower = password.toLowerCase();
    if (COMMON.has(lower) || /^(.)\1+$/.test(password))
        return 'terlalu umum, mudah ditebak';
    if (username.length >= 3 && lower.includes(username.toLowerCase()))
        return 'tidak boleh mengandung username';
    return null;
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
function generateTemporaryPassword(length = 16) {
    return Array.from({ length }, () => ALPHABET[node_crypto_1.default.randomInt(ALPHABET.length)]).join('');
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.storage = exports.auth = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const SECRET = process.env.JWT_SECRET || 'default_secret';
const UPLOAD_DIR = path_1.default.join(process.cwd(), 'uploads');
// Ensure upload directory exists
promises_1.default.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);
exports.auth = {
    hashPassword: (password) => bcryptjs_1.default.hashSync(password, 10),
    comparePassword: (password, hash) => bcryptjs_1.default.compareSync(password, hash),
    generateToken: (payload) => jsonwebtoken_1.default.sign(payload, SECRET, { expiresIn: '7d' }),
    verifyToken: (token) => {
        try {
            return jsonwebtoken_1.default.verify(token, SECRET);
        }
        catch {
            return null;
        }
    }
};
exports.storage = {
    saveFile: async (file, userId) => {
        const buffer = await file.arrayBuffer();
        const fileName = `${userId}-${Date.now()}-${file.name}`;
        const filePath = path_1.default.join(UPLOAD_DIR, fileName);
        await promises_1.default.writeFile(filePath, Buffer.from(buffer));
        return `/uploads/${fileName}`;
    }
};

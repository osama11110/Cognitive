import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs/promises';
import path from 'path';

const SECRET = process.env.JWT_SECRET || 'default_secret';
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

// Ensure upload directory exists
fs.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);

export const auth = {
  hashPassword: (password: string) => bcrypt.hashSync(password, 10),
  comparePassword: (password: string, hash: string) => bcrypt.compareSync(password, hash),
  generateToken: (payload: any) => jwt.sign(payload, SECRET, { expiresIn: '7d' }),
  verifyToken: (token: string) => {
    try {
      return jwt.verify(token, SECRET);
    } catch {
      return null;
    }
  }
};

export const storage = {
  saveFile: async (file: File, userId: string) => {
    const buffer = await file.arrayBuffer();
    const fileName = `${userId}-${Date.now()}-${file.name}`;
    const filePath = path.join(UPLOAD_DIR, fileName);
    await fs.writeFile(filePath, Buffer.from(buffer));
    return `/uploads/${fileName}`;
  }
};




/*
If want to add security



import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto'; // Import crypto for encryption

const SECRET = process.env.JWT_SECRET || 'default_secret';
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

// Create a 32-byte encryption key from your JWT_SECRET (or use a separate env var)
const ENCRYPTION_KEY = crypto.createHash('sha256').update(SECRET).digest();
const IV_LENGTH = 16; // Initialization vector length

// Ensure upload directory exists
fs.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);

export const auth = {
  hashPassword: (password: string) => bcrypt.hashSync(password, 10),
  comparePassword: (password: string, hash: string) => bcrypt.compareSync(password, hash),
  generateToken: (payload: any) => jwt.sign(payload, SECRET, { expiresIn: '7d' }),
  verifyToken: (token: string) => {
    try {
      return jwt.verify(token, SECRET);
    } catch {
      return null;
    }
  }
};

export const storage = {
  // Encrypt and Save
  saveFile: async (file: File, userId: string) => {
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${userId}-${Date.now()}-${file.name}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    // Create a random Initialization Vector (IV)
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    
    // Encrypt the file buffer
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    
    // Store the IV at the beginning of the file so we can decrypt it later
    const fileContent = Buffer.concat([iv, encrypted]);

    await fs.writeFile(filePath, fileContent);
    return `/uploads/${fileName}`;
  },

  // Read and Decrypt
  getFile: async (fileName: string) => {
    const filePath = path.join(UPLOAD_DIR, fileName);
    
    try {
      // Read the encrypted file
      const fileContent = await fs.readFile(filePath);

      // Extract the IV (first 16 bytes)
      const iv = fileContent.subarray(0, IV_LENGTH);
      const encryptedText = fileContent.subarray(IV_LENGTH);
      
      // Decrypt the content
      const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
      const decrypted = Buffer.concat([decipher.update(encryptedText), decipher.final()]);

      return decrypted;
    } catch (error) {
      console.error("Error reading/decrypting file:", error);
      return null;
    }
  }
};



*/
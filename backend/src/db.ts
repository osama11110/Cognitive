import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('Missing DATABASE_URL environment variable');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Helper for queries
export const query = (text: string, params?: any[]) => pool.query(text, params);
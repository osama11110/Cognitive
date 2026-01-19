import { Client } from 'pg';
import { pool } from './db';
import { schema } from './schema';
import dotenv from 'dotenv';

dotenv.config();

async function initDb() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('Missing DATABASE_URL in .env');
  }

  // Parse the URL to separate the database name from the connection string
  // Example: postgresql://user:pass@localhost:5432/cognitive
  const urlParts = new URL(dbUrl);
  const targetDbName = urlParts.pathname.split('/')[1]; // 'cognitive'
  
  // Connect to the default 'postgres' database to handle creation
  urlParts.pathname = '/postgres';
  const postgresUrl = urlParts.toString();

  const client = new Client({ connectionString: postgresUrl });

  try {
    await client.connect();
    console.log(`🔌 Connected to system database to check for '${targetDbName}'...`);

    // Check if database exists
    const checkRes = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [targetDbName]
    );

    if (checkRes.rowCount === 0) {
      console.log(`✨ Database '${targetDbName}' not found. Creating it...`);
      // CREATE DATABASE cannot run inside a transaction block
      await client.query(`CREATE DATABASE "${targetDbName}"`);
      console.log(`✅ Database '${targetDbName}' created successfully.`);
    } else {
      console.log(`👍 Database '${targetDbName}' already exists.`);
    }
  } catch (error) {
    console.error('❌ Error checking/creating database:', error);
    process.exit(1);
  } finally {
    await client.end();
  }

  // Now connect to the actual database and create tables
  const appClient = await pool.connect();
  try {
    console.log(`🚀 Connecting to '${targetDbName}' to initialize schema...`);
    await appClient.query('BEGIN');
    await appClient.query(schema);
    await appClient.query('COMMIT');
    console.log('✅ Tables initialized successfully!');
  } catch (error) {
    await appClient.query('ROLLBACK');
    console.error('❌ Error initializing tables:', error);
  } finally {
    appClient.release();
    await pool.end();
  }
}

initDb();
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('⚠️ DATABASE_URL environment variable is missing.');
} else if (connectionString.includes('localhost') || connectionString.includes('127.0.0.1')) {
  console.warn('⚠️ DATABASE_URL points to localhost:5432. Please update backend/.env with your Supabase PostgreSQL URL.');
}

export const pool = new Pool({
  connectionString,
  ssl: connectionString && (connectionString.includes('localhost') || connectionString.includes('127.0.0.1'))
    ? false
    : { rejectUnauthorized: false },
});

pool.on('error', (err) => {
  console.error('Unexpected Supabase PostgreSQL client error:', err);
});

/**
 * Executes a database query against Supabase PostgreSQL.
 */
export const query = async (text, params = []) => {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV !== 'production') {
    console.log(`⚡ Supabase query (${duration}ms) — ${result.rowCount} rows`);
  }
  return result;
};

/**
 * Acquires a client connection from the pool for transactions.
 */
export const getClient = async () => {
  return await pool.connect();
};

export default { query, getClient, pool };

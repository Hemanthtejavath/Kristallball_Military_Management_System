import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;
const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error('DATABASE_URL environment variable is required to run database setup.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: dbUrl,
  ssl: dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
});

async function runDatabaseSetup() {
  const client = await pool.connect();
  try {
    console.log('Connecting to Supabase PostgreSQL and applying schema...');
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query(schemaSql);
    console.log('✅ Tables and indexes initialized.');

    console.log('Applying seed data...');
    const seedPath = path.join(__dirname, 'database', 'seed.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf8');
    await client.query(seedSql);

    // Update test user passwords with valid bcrypt hashes
    const adminHash = await bcrypt.hash('AdminPass123!', 10);
    const cmdHash = await bcrypt.hash('CommandPass123!', 10);
    const logHash = await bcrypt.hash('LogisticsPass123!', 10);

    await client.query(`UPDATE users SET password_hash = $1 WHERE username = 'admin_user'`, [adminHash]);
    await client.query(`UPDATE users SET password_hash = $1 WHERE username IN ('commander_alpha', 'commander_bravo')`, [cmdHash]);
    await client.query(`UPDATE users SET password_hash = $1 WHERE username = 'logistics_officer'`, [logHash]);

    console.log('✅ Test accounts updated with valid password hashes.');
    console.log('🎉 Database setup and seeding completed successfully!');
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

runDatabaseSetup();

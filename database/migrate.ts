import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, getPool } from '../src/database/pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  const pool = getPool();
  console.log('[DB Migrate] Applying schema.sql...');
  await pool.query(sql);
  console.log('[DB Migrate] Schema applied successfully.');
}

runMigrations()
  .catch((err) => {
    console.error('[DB Migrate] Failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });

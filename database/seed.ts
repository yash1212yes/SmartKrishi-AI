import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, getPool } from '../src/database/pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const seedPath = path.join(__dirname, 'seed.sql');
  const sql = await fs.readFile(seedPath, 'utf8');
  const pool = getPool();
  console.log('[DB Seed] Loading seed.sql...');
  await pool.query(sql);
  console.log('[DB Seed] Sample data loaded successfully.');
}

runSeed()
  .catch((err) => {
    console.error('[DB Seed] Failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });

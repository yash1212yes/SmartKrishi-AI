import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { env } from '../config/env.js';

export class DatabaseUnavailableError extends Error {
  public readonly code = 'DATABASE_UNAVAILABLE';
  public readonly statusCode = 503;

  constructor(message: string) {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

let pool: Pool | null = null;

export function isDatabaseConfigured(): boolean {
  return env.DATABASE_URL.trim().length > 0;
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError(
      'PostgreSQL is not configured. Set DATABASE_URL in your .env file (e.g. postgresql://postgres:password@localhost:5432/smartkrishi_ai) and run npm run db:setup.'
    );
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
      max: 12,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 6_000,
    });

    pool.on('error', (err) => {
      console.error('[PostgreSQL] Unexpected idle client error:', err.message);
    });
  }

  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const db = getPool();
  try {
    return await db.query<T>(text, params);
  } catch (err: unknown) {
    const pgErr = err as { code?: string; message?: string };
    if (
      pgErr.code === 'ECONNREFUSED' ||
      pgErr.code === 'ENOTFOUND' ||
      pgErr.code === 'ETIMEDOUT'
    ) {
      throw new DatabaseUnavailableError(
        `Cannot reach PostgreSQL server (${pgErr.code}). Ensure PostgreSQL is running and DATABASE_URL is correct.`
      );
    }
    throw err;
  }
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  message: string;
  latencyMs?: number;
}> {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      message: 'DATABASE_URL is not set in .env.',
    };
  }

  const startedAt = Date.now();
  try {
    await query('SELECT 1 AS ok');
    return {
      configured: true,
      connected: true,
      message: 'PostgreSQL connected.',
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      message: err instanceof Error ? err.message : 'Unable to connect to PostgreSQL.',
    };
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

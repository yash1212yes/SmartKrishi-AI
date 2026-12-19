import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { DatabaseUnavailableError } from '../../database/pool.js';
import { OpenAiNotConfiguredError } from '../../agents/types.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  if (err instanceof DatabaseUnavailableError) {
    res.status(503).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof OpenAiNotConfiguredError) {
    res.status(503).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  const pgErr = err as { code?: string; message?: string; status?: number };
  if (pgErr.code === '22P02') {
    res.status(400).json({ error: 'Invalid ID or input syntax.', code: 'INVALID_SYNTAX' });
    return;
  }
  if (pgErr.code === '23505') {
    res.status(409).json({ error: 'Record already exists (duplicate constraint).', code: 'DUPLICATE_RECORD' });
    return;
  }
  if (pgErr.code === '23503') {
    res.status(400).json({ error: 'Referenced record does not exist.', code: 'FOREIGN_KEY_VIOLATION' });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('[API Error]', message);
  res.status(pgErr.status ?? 500).json({
    error: message,
    code: 'INTERNAL_ERROR',
  });
}

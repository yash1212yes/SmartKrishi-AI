import { query } from '../pool.js';

export interface RecommendationRecord {
  id: string;
  farmer_id: string | null;
  farmer_name?: string | undefined;
  category: 'crop' | 'soil' | 'weather' | 'market' | 'general';
  title: string;
  summary: string;
  details: string | null;
  confidence: 'high' | 'moderate' | 'low';
  source_agent: string;
  status: 'active' | 'applied' | 'archived';
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CreateRecommendationInput {
  farmer_id?: string | null | undefined;
  category: 'crop' | 'soil' | 'weather' | 'market' | 'general';
  title: string;
  summary: string;
  details?: string | undefined;
  confidence?: 'high' | 'moderate' | 'low' | undefined;
  source_agent?: string | undefined;
  status?: 'active' | 'applied' | 'archived' | undefined;
  metadata?: Record<string, unknown> | undefined;
}

function normalizeRecommendation(row: Record<string, unknown>): RecommendationRecord {
  return {
    id: String(row.id),
    farmer_id: row.farmer_id ? String(row.farmer_id) : null,
    farmer_name: row.farmer_name ? String(row.farmer_name) : undefined,
    category: String(row.category) as RecommendationRecord['category'],
    title: String(row.title),
    summary: String(row.summary),
    details: row.details ? String(row.details) : null,
    confidence: String(row.confidence) as RecommendationRecord['confidence'],
    source_agent: String(row.source_agent),
    status: String(row.status) as RecommendationRecord['status'],
    metadata:
      row.metadata && typeof row.metadata === 'object'
        ? (row.metadata as Record<string, unknown>)
        : {},
    created_at: String(row.created_at),
  };
}

export const recommendationsRepo = {
  async list(filter: { farmerId?: string | undefined; category?: string | undefined } = {}): Promise<RecommendationRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.farmerId) {
      params.push(filter.farmerId);
      conditions.push(`r.farmer_id = $${params.length}`);
    }
    if (filter.category) {
      params.push(filter.category);
      conditions.push(`r.category = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT r.*, f.full_name AS farmer_name
       FROM recommendations r
       LEFT JOIN farmers f ON f.id = r.farmer_id
       ${whereClause}
       ORDER BY r.created_at DESC`,
      params
    );
    return result.rows.map(normalizeRecommendation);
  },

  async create(input: CreateRecommendationInput): Promise<RecommendationRecord> {
    const result = await query(
      `INSERT INTO recommendations (
        farmer_id, category, title, summary, details,
        confidence, source_agent, status, metadata
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
      RETURNING *`,
      [
        input.farmer_id ?? null,
        input.category,
        input.title.trim(),
        input.summary.trim(),
        input.details?.trim() || null,
        input.confidence ?? 'moderate',
        input.source_agent?.trim() || 'Main Orchestrator Agent',
        input.status ?? 'active',
        JSON.stringify(input.metadata ?? {}),
      ]
    );
    return normalizeRecommendation(result.rows[0]!);
  },

  async updateStatus(
    id: string,
    status: 'active' | 'applied' | 'archived'
  ): Promise<RecommendationRecord | null> {
    const result = await query(
      'UPDATE recommendations SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    const row = result.rows[0];
    return row ? normalizeRecommendation(row) : null;
  },

  async remove(id: string): Promise<boolean> {
    const result = await query('DELETE FROM recommendations WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },
};

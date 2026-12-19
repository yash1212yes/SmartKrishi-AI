import { query } from '../pool.js';

export interface ConversationRecord {
  id: string;
  farmer_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface MessageRecord {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agents_used: string[];
  tool_trace: unknown[];
  pending_confirmation: unknown | null;
  created_at: string;
}

function normalizeConversation(row: Record<string, unknown>): ConversationRecord {
  return {
    id: String(row.id),
    farmer_id: row.farmer_id ? String(row.farmer_id) : null,
    title: String(row.title),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeMessage(row: Record<string, unknown>): MessageRecord {
  return {
    id: String(row.id),
    conversation_id: String(row.conversation_id),
    role: String(row.role) as MessageRecord['role'],
    content: String(row.content),
    agents_used: Array.isArray(row.agents_used) ? row.agents_used.map(String) : [],
    tool_trace: Array.isArray(row.tool_trace) ? row.tool_trace : [],
    pending_confirmation: row.pending_confirmation ?? null,
    created_at: String(row.created_at),
  };
}

export const conversationsRepo = {
  async list(limit = 30): Promise<ConversationRecord[]> {
    const result = await query(
      'SELECT * FROM conversations ORDER BY updated_at DESC LIMIT $1',
      [Math.min(Math.max(1, limit), 100)]
    );
    return result.rows.map(normalizeConversation);
  },

  async findById(id: string): Promise<ConversationRecord | null> {
    const result = await query('SELECT * FROM conversations WHERE id = $1', [id]);
    const row = result.rows[0];
    return row ? normalizeConversation(row) : null;
  },

  async create(title: string, farmerId?: string | null): Promise<ConversationRecord> {
    const result = await query(
      `INSERT INTO conversations (title, farmer_id) VALUES ($1, $2) RETURNING *`,
      [title.trim().slice(0, 180) || 'New Farming Consultation', farmerId ?? null]
    );
    return normalizeConversation(result.rows[0]!);
  },

  async touch(id: string): Promise<void> {
    await query('UPDATE conversations SET updated_at = NOW() WHERE id = $1', [id]);
  },

  async listMessages(conversationId: string): Promise<MessageRecord[]> {
    const result = await query(
      `SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [conversationId]
    );
    return result.rows.map(normalizeMessage);
  },

  async addMessage(input: {
    conversation_id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    agents_used?: string[] | undefined;
    tool_trace?: unknown[] | undefined;
    pending_confirmation?: unknown | null | undefined;
  }): Promise<MessageRecord> {
    const result = await query(
      `INSERT INTO messages (
        conversation_id, role, content, agents_used, tool_trace, pending_confirmation
      ) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)
      RETURNING *`,
      [
        input.conversation_id,
        input.role,
        input.content,
        input.agents_used ?? [],
        JSON.stringify(input.tool_trace ?? []),
        input.pending_confirmation ? JSON.stringify(input.pending_confirmation) : null,
      ]
    );
    await this.touch(input.conversation_id);
    return normalizeMessage(result.rows[0]!);
  },
};

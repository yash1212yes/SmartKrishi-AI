export interface ToolTraceEntry {
  agent: string;
  toolName: string;
  args: Record<string, unknown>;
  isError: boolean;
  durationMs: number;
  summary: string;
  interceptedForConfirmation?: boolean | undefined;
}

export interface PendingConfirmationAction {
  id: string;
  toolName: 'register_farmer' | 'save_farming_recommendation';
  title: string;
  description: string;
  arguments: Record<string, unknown>;
  requestedByAgent: string;
  createdAt: string;
  expiresAt: string;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SpecialistResult {
  agentName: string;
  answer: string;
  toolTrace: ToolTraceEntry[];
  pendingConfirmations: PendingConfirmationAction[];
}

export interface OrchestratorResult {
  reply: string;
  agentsUsed: string[];
  toolTrace: ToolTraceEntry[];
  pendingConfirmation: PendingConfirmationAction | null;
  pendingConfirmations: PendingConfirmationAction[];
  model: string;
}

export class OpenAiNotConfiguredError extends Error {
  public readonly code = 'OPENAI_NOT_CONFIGURED';
  public readonly statusCode = 503;

  constructor() {
    super(
      'OPENAI_API_KEY is not configured. Add your OpenAI API key to .env (OPENAI_API_KEY=sk-...) and restart the backend server to enable live multi-agent AI conversations.'
    );
    this.name = 'OpenAiNotConfiguredError';
  }
}

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { env } from '../../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_COMPILED_DIST = __filename.includes(`${path.sep}dist${path.sep}`);
const PROJECT_ROOT = IS_COMPILED_DIST
  ? path.resolve(__dirname, '..', '..', '..', '..')
  : path.resolve(__dirname, '..', '..', '..');

export interface DiscoveredMcpTool {
  name: string;
  title?: string | undefined;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpToolCallResult {
  toolName: string;
  isError: boolean;
  data: Record<string, unknown>;
  rawText: string;
  durationMs: number;
}

function resolveServerSpawnConfig(): { command: string; args: string[] } {
  if (IS_COMPILED_DIST) {
    return {
      command: process.execPath,
      args: [path.resolve(__dirname, '..', 'servers', 'agricultureServer.js')],
    };
  }

  // In development, spawn tsx directly from local node_modules (no shell wrapper needed)
  const tsxBin = path.join(PROJECT_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  return {
    command: process.execPath,
    args: [tsxBin, path.resolve(__dirname, '..', 'servers', 'agricultureServer.ts')],
  };
}

class SmartKrishiMcpClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private connectPromise: Promise<Client> | null = null;
  private cachedTools: DiscoveredMcpTool[] = [];
  private connectedAt: string | null = null;
  private lastError: string | null = null;

  private buildEnvRecord(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  }

  async connect(): Promise<Client> {
    if (this.client) return this.client;
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = (async () => {
      const { command, args } = resolveServerSpawnConfig();
      const transport = new StdioClientTransport({
        command,
        args,
        cwd: PROJECT_ROOT,
        env: this.buildEnvRecord(),
        stderr: 'pipe',
      });

      transport.stderr?.on('data', (chunk: Buffer) => {
        const line = chunk.toString('utf8').trim();
        if (line) console.error(line);
      });

      const client = new Client({
        name: 'smartkrishi-backend-mcp-client',
        version: '1.0.0',
      });

      transport.onclose = () => {
        this.client = null;
        this.transport = null;
        this.cachedTools = [];
        this.connectedAt = null;
      };

      await client.connect(transport);
      this.client = client;
      this.transport = transport;
      this.connectedAt = new Date().toISOString();
      this.lastError = null;

      await this.refreshTools();
      return client;
    })();

    try {
      return await this.connectPromise;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
      this.client = null;
      this.transport = null;
      throw err;
    } finally {
      this.connectPromise = null;
    }
  }

  async refreshTools(): Promise<DiscoveredMcpTool[]> {
    const client = await this.connect();
    const res = await client.listTools(undefined, { timeout: env.MCP_REQUEST_TIMEOUT_MS });
    this.cachedTools = res.tools.map((t) => ({
      name: t.name,
      title: t.title,
      description: t.description ?? '',
      inputSchema: (t.inputSchema ?? { type: 'object', properties: {} }) as Record<string, unknown>,
    }));
    return this.cachedTools;
  }

  async listTools(): Promise<DiscoveredMcpTool[]> {
    if (this.cachedTools.length > 0 && this.client) {
      return this.cachedTools;
    }
    return this.refreshTools();
  }

  async callTool(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<McpToolCallResult> {
    const client = await this.connect();
    const startedAt = Date.now();

    const response = await client.callTool(
      { name: toolName, arguments: args },
      undefined,
      { timeout: env.MCP_REQUEST_TIMEOUT_MS }
    );

    const contentArray = Array.isArray(response.content) ? response.content : [];
    const textPart = contentArray.find(
      (c): c is { type: 'text'; text: string } =>
        typeof c === 'object' && c !== null && c.type === 'text' && typeof c.text === 'string'
    );
    const rawText = textPart?.text ?? '';

    let data: Record<string, unknown> = {};
    if (
      response.structuredContent &&
      typeof response.structuredContent === 'object'
    ) {
      data = response.structuredContent as Record<string, unknown>;
    } else if (rawText) {
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        data = { text: rawText };
      }
    }

    return {
      toolName,
      isError: Boolean(response.isError),
      data,
      rawText,
      durationMs: Date.now() - startedAt,
    };
  }

  getStatus() {
    return {
      connected: Boolean(this.client),
      connectedAt: this.connectedAt,
      transport: 'stdio',
      serverName: 'smartkrishi-agriculture-mcp',
      toolCount: this.cachedTools.length,
      tools: this.cachedTools.map((t) => ({ name: t.name, title: t.title, description: t.description })),
      lastError: this.lastError,
    };
  }

  async close(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
    if (this.transport) {
      await this.transport.close();
      this.transport = null;
    }
    this.cachedTools = [];
    this.connectedAt = null;
  }
}

export const mcpClient = new SmartKrishiMcpClient();

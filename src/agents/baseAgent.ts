import crypto from 'node:crypto';
import OpenAI from 'openai';
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';
import { env } from '../config/env.js';
import { mcpClient, type DiscoveredMcpTool } from '../mcp/client/mcpClient.js';
import { isMutatingTool, TOOL_METADATA, type McpToolName } from '../tools/schemas.js';
import {
  OpenAiNotConfiguredError,
  type PendingConfirmationAction,
  type SpecialistResult,
  type ToolTraceEntry,
} from './types.js';

let cachedOpenAi: OpenAI | null = null;

export function getOpenAiClient(): OpenAI {
  if (!env.OPENAI_API_KEY) {
    throw new OpenAiNotConfiguredError();
  }
  if (!cachedOpenAi) {
    cachedOpenAi = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }
  return cachedOpenAi;
}

function toOpenAiTool(tool: DiscoveredMcpTool): ChatCompletionTool {
  const schema = tool.inputSchema && typeof tool.inputSchema === 'object'
    ? tool.inputSchema
    : { type: 'object', properties: {} };

  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: schema,
    },
  };
}

function summarizeResult(data: Record<string, unknown>, isError: boolean): string {
  if (isError) {
    return typeof data.error === 'string' ? data.error : 'Tool returned an error.';
  }
  if (typeof data.message === 'string') return data.message;
  if (typeof data.count === 'number') {
    const src = typeof data.source === 'string' ? data.source : 'MCP';
    return `Returned ${data.count} record(s) from ${src}.`;
  }
  if (typeof data.source === 'string') {
    return `Retrieved data from ${data.source}.`;
  }
  return 'Tool completed successfully.';
}

export interface SpecialistAgentConfig {
  agentName: string;
  systemPrompt: string;
  allowedTools: McpToolName[];
  maxToolIterations?: number | undefined;
}

export async function runSpecialistAgent(
  config: SpecialistAgentConfig,
  task: string,
  contextNote?: string
): Promise<SpecialistResult> {
  const openai = getOpenAiClient();
  const discoveredTools = await mcpClient.listTools();
  const allowedSet = new Set<string>(config.allowedTools);
  const tools = discoveredTools
    .filter((t) => allowedSet.has(t.name))
    .map(toOpenAiTool);

  const messages: ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `${config.systemPrompt}

Strict operational rules:
- Always call the appropriate MCP tool to inspect database records, weather, soil, or market data instead of inventing values.
- Clearly distinguish retrieved facts from general agronomy guidance and explicitly communicate uncertainty when data is missing or incomplete.
- If a tool reports a database or external API error, clearly explain the error and never fabricate fallback numbers.
- If you want to modify the database (register_farmer or save_farming_recommendation), invoke that tool; the platform will automatically intercept it and ask the user for confirmation before executing it.`,
    },
    {
      role: 'user',
      content: contextNote ? `Context:\n${contextNote}\n\nTask:\n${task}` : task,
    },
  ];

  const toolTrace: ToolTraceEntry[] = [];
  const pendingConfirmations: PendingConfirmationAction[] = [];
  const maxIterations = config.maxToolIterations ?? 5;

  for (let i = 0; i < maxIterations; i++) {
    const completion = await openai.chat.completions.create({
      model: env.OPENAI_MODEL,
      messages,
      ...(tools.length > 0 ? { tools, tool_choice: 'auto' as const } : {}),
      temperature: 0.2,
    });

    const choice = completion.choices[0]?.message;
    if (!choice) break;

    if (!choice.tool_calls || choice.tool_calls.length === 0) {
      return {
        agentName: config.agentName,
        answer: choice.content?.trim() || 'No response generated.',
        toolTrace,
        pendingConfirmations,
      };
    }

    messages.push({
      role: 'assistant',
      content: choice.content ?? null,
      tool_calls: choice.tool_calls,
    });

    for (const toolCall of choice.tool_calls) {
      if (toolCall.type !== 'function') continue;

      const toolName = toolCall.function.name;
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(toolCall.function.arguments || '{}') as Record<string, unknown>;
      } catch {
        parsedArgs = {};
      }

      // Enforce confirmation before executing mutating DB tools!
      if (isMutatingTool(toolName)) {
        const meta = TOOL_METADATA[toolName];
        const now = new Date();
        const expires = new Date(now.getTime() + 15 * 60 * 1000);
        const action: PendingConfirmationAction = {
          id: crypto.randomUUID(),
          toolName: toolName as PendingConfirmationAction['toolName'],
          title: meta.title,
          description: meta.description,
          arguments: parsedArgs,
          requestedByAgent: config.agentName,
          createdAt: now.toISOString(),
          expiresAt: expires.toISOString(),
        };
        pendingConfirmations.push(action);

        toolTrace.push({
          agent: config.agentName,
          toolName,
          args: parsedArgs,
          isError: false,
          durationMs: 0,
          summary: 'Awaiting explicit user confirmation before modifying PostgreSQL.',
          interceptedForConfirmation: true,
        });

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify({
            status: 'CONFIRMATION_REQUIRED',
            message: `Action "${toolName}" was NOT executed yet. It has been queued for explicit user confirmation in the UI.`,
            proposed_arguments: parsedArgs,
          }),
        });
        continue;
      }

      const result = await mcpClient.callTool(toolName, parsedArgs);
      toolTrace.push({
        agent: config.agentName,
        toolName,
        args: parsedArgs,
        isError: result.isError,
        durationMs: result.durationMs,
        summary: summarizeResult(result.data, result.isError),
      });

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: result.rawText || JSON.stringify(result.data),
      });
    }
  }

  return {
    agentName: config.agentName,
    answer:
      'Reached the maximum tool-call steps before finishing. Please narrow your request or verify the connected services.',
    toolTrace,
    pendingConfirmations,
  };
}

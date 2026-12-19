import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';
import { env } from '../config/env.js';
import { getOpenAiClient } from './baseAgent.js';
import { runCropAdvisoryAgent } from './cropAdvisoryAgent.js';
import { runWeatherAgent } from './weatherAgent.js';
import { runSoilAnalysisAgent } from './soilAnalysisAgent.js';
import { runMarketIntelligenceAgent } from './marketIntelligenceAgent.js';
import { runFarmerManagementAgent } from './farmerManagementAgent.js';
import type {
  ChatTurnMessage,
  OrchestratorResult,
  PendingConfirmationAction,
  SpecialistResult,
  ToolTraceEntry,
} from './types.js';

export const ORCHESTRATOR_NAME = 'Main Orchestrator Agent';

const DELEGATION_TOOLS: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'delegate_crop_advisory',
      description:
        'Delegate crop suitability, variety, season, and planting advisory questions to the Crop Advisory Agent.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'Specific task or question for the Crop Advisory Agent.',
          },
        },
        required: ['task'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delegate_weather',
      description:
        'Delegate live weather forecast, rainfall, temperature, and weather-related farming precaution questions to the Weather Agent.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'Specific location and weather question for the Weather Agent.',
          },
        },
        required: ['task'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delegate_soil_analysis',
      description:
        'Delegate soil test interpretation (pH, NPK, organic carbon, moisture, EC) and soil management questions to the Soil Analysis Agent.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'Specific soil analysis task for the Soil Analysis Agent.',
          },
        },
        required: ['task'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delegate_market_intelligence',
      description:
        'Delegate crop mandi/APMC market price lookups, regional comparisons, and price trend questions to the Market Intelligence Agent.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'Specific crop/market price query for the Market Intelligence Agent.',
          },
        },
        required: ['task'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delegate_farmer_management',
      description:
        'Delegate farmer profile lookup, farming record retrieval, recommendation history, new farmer registration, or saving a farming recommendation to the Farmer Management Agent.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'Specific farmer record or persistence task for the Farmer Management Agent.',
          },
        },
        required: ['task'],
      },
    },
  },
];

async function executeDelegation(
  name: string,
  args: { task: string },
  contextNote: string
): Promise<SpecialistResult> {
  switch (name) {
    case 'delegate_crop_advisory':
      return runCropAdvisoryAgent(args.task, contextNote);
    case 'delegate_weather':
      return runWeatherAgent(args.task, contextNote);
    case 'delegate_soil_analysis':
      return runSoilAnalysisAgent(args.task, contextNote);
    case 'delegate_market_intelligence':
      return runMarketIntelligenceAgent(args.task, contextNote);
    case 'delegate_farmer_management':
      return runFarmerManagementAgent(args.task, contextNote);
    default:
      throw new Error(`Unknown specialist delegation tool: ${name}`);
  }
}

export async function runOrchestratorAgent(params: {
  message: string;
  history?: ChatTurnMessage[] | undefined;
  activeFarmerContext?: string | undefined;
}): Promise<OrchestratorResult> {
  const openai = getOpenAiClient();

  const contextNote = [
    params.activeFarmerContext
      ? `Active farmer profile selected in dashboard: ${params.activeFarmerContext}`
      : 'No specific farmer is currently selected in the dashboard.',
    `Current date: ${new Date().toISOString().slice(0, 10)}.`,
  ].join('\n');

  const messages: ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `You are the Main Orchestrator Agent of SmartKrishi AI – an intelligent multi-agent agriculture assistant.
Your responsibilities:
1. Understand the farmer's query and decide which specialized agent(s) to invoke.
2. You can delegate to multiple specialized agents at once (e.g., Crop Advisory + Soil Analysis + Weather for "Which crop is suitable for my land?").
3. Wait for their MCP-grounded findings, then synthesize one clear, practical, structured, farmer-friendly response.
4. Preserve uncertainty notes, data sources (PostgreSQL vs Open-Meteo vs OpenWeatherMap vs Agmarknet), and any real errors reported by the agents.
5. Never invent database records, weather numbers, soil parameters, or market prices.
6. If a specialist queued a database write (register_farmer or save_farming_recommendation) for confirmation, clearly summarize what will be saved and tell the user to click Confirm in the prompt card.

${contextNote}`,
    },
    ...(params.history ?? []).slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    {
      role: 'user',
      content: params.message,
    },
  ];

  const agentsUsed = new Set<string>([ORCHESTRATOR_NAME]);
  const allToolTrace: ToolTraceEntry[] = [];
  const allPendingConfirmations: PendingConfirmationAction[] = [];

  for (let round = 0; round < 4; round++) {
    const completion = await openai.chat.completions.create({
      model: env.OPENAI_MODEL,
      messages,
      tools: DELEGATION_TOOLS,
      tool_choice: 'auto',
      temperature: 0.2,
    });

    const assistantMsg = completion.choices[0]?.message;
    if (!assistantMsg) break;

    if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
      return {
        reply: assistantMsg.content?.trim() || 'Unable to generate a response.',
        agentsUsed: Array.from(agentsUsed),
        toolTrace: allToolTrace,
        pendingConfirmation: allPendingConfirmations[0] ?? null,
        pendingConfirmations: allPendingConfirmations,
        model: env.OPENAI_MODEL,
      };
    }

    messages.push({
      role: 'assistant',
      content: assistantMsg.content ?? null,
      tool_calls: assistantMsg.tool_calls,
    });

    // Execute all delegated specialist calls in this round in parallel
    const fnCalls = assistantMsg.tool_calls.filter((tc) => tc.type === 'function');
    const delegationResults = await Promise.all(
      fnCalls.map(async (tc) => {
        let parsed: { task?: string } = {};
        try {
          parsed = JSON.parse(tc.function.arguments || '{}') as { task?: string };
        } catch {
          parsed = {};
        }
        const taskText = parsed.task?.trim() || params.message;
        try {
          const result = await executeDelegation(
            tc.function.name,
            { task: taskText },
            contextNote
          );
          return { toolCallId: tc.id, result, error: null as string | null };
        } catch (err) {
          return {
            toolCallId: tc.id,
            result: null as SpecialistResult | null,
            error: err instanceof Error ? err.message : 'Specialist agent failed.',
          };
        }
      })
    );

    for (const item of delegationResults) {
      if (item.result) {
        agentsUsed.add(item.result.agentName);
        allToolTrace.push(...item.result.toolTrace);
        allPendingConfirmations.push(...item.result.pendingConfirmations);
        messages.push({
          role: 'tool',
          tool_call_id: item.toolCallId,
          content: JSON.stringify({
            agent: item.result.agentName,
            findings: item.result.answer,
            pending_confirmations: item.result.pendingConfirmations.length,
            tool_calls_made: item.result.toolTrace.map((t) => ({
              tool: t.toolName,
              isError: t.isError,
              summary: t.summary,
            })),
          }),
        });
      } else {
        messages.push({
          role: 'tool',
          tool_call_id: item.toolCallId,
          content: JSON.stringify({ error: item.error }),
        });
      }
    }
  }

  return {
    reply: 'Coordination stopped after reaching the maximum orchestration rounds. Please simplify your query and try again.',
    agentsUsed: Array.from(agentsUsed),
    toolTrace: allToolTrace,
    pendingConfirmation: allPendingConfirmations[0] ?? null,
    pendingConfirmations: allPendingConfirmations,
    model: env.OPENAI_MODEL,
  };
}

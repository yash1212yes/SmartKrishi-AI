import { Router } from 'express';
import { z } from 'zod';
import { runOrchestratorAgent } from '../../agents/orchestratorAgent.js';
import type { ChatTurnMessage } from '../../agents/types.js';
import { isDatabaseConfigured } from '../../database/pool.js';
import { conversationsRepo } from '../../database/repositories/conversationsRepo.js';
import { farmersRepo } from '../../database/repositories/farmersRepo.js';
import { mcpClient } from '../../mcp/client/mcpClient.js';
import { asyncHandler, validateBody } from '../middleware/validate.js';
import { confirmationService } from '../services/confirmationService.js';

export const chatRouter = Router();

const chatBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().uuid().optional(),
  farmerId: z.string().uuid().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
});

chatRouter.get(
  '/conversations',
  asyncHandler(async (_req, res) => {
    if (!isDatabaseConfigured()) {
      res.json({ conversations: [], persistenceEnabled: false });
      return;
    }
    const conversations = await conversationsRepo.list(30);
    res.json({ conversations, persistenceEnabled: true });
  })
);

chatRouter.get(
  '/conversations/:id/messages',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const messages = await conversationsRepo.listMessages(id);
    res.json({ messages });
  })
);

chatRouter.post(
  '/',
  validateBody(chatBodySchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof chatBodySchema>;
    let conversationId = body.conversationId ?? null;
    let history: ChatTurnMessage[] = body.history ?? [];
    let activeFarmerContext: string | undefined;

    // Enrich active farmer context from PostgreSQL when available
    if (body.farmerId && isDatabaseConfigured()) {
      try {
        const farmer = await farmersRepo.findById(body.farmerId);
        if (farmer) {
          activeFarmerContext = `${farmer.full_name} (code: ${farmer.farmer_code}, id: ${farmer.id}, location: ${farmer.district}, ${farmer.state}, farm_size: ${farmer.farm_size_acres} acres, irrigation: ${farmer.irrigation_type}, primary_crops: ${farmer.primary_crops.join(', ') || 'none listed'})`;
        }
      } catch {
        // DB errors will be surfaced honestly by MCP tools
      }
    }

    // Create/load persisted conversation when PostgreSQL is configured
    let persisted = false;
    if (isDatabaseConfigured()) {
      try {
        if (!conversationId) {
          const conv = await conversationsRepo.create(
            body.message.slice(0, 80),
            body.farmerId ?? null
          );
          conversationId = conv.id;
        } else {
          const existing = await conversationsRepo.listMessages(conversationId);
          history = existing
            .filter((m): m is typeof m & { role: 'user' | 'assistant' } => m.role === 'user' || m.role === 'assistant')
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content }));
        }
        await conversationsRepo.addMessage({
          conversation_id: conversationId,
          role: 'user',
          content: body.message,
        });
        persisted = true;
      } catch {
        conversationId = body.conversationId ?? null;
        persisted = false;
      }
    }

    const result = await runOrchestratorAgent({
      message: body.message,
      history,
      activeFarmerContext,
    });

    for (const action of result.pendingConfirmations) {
      confirmationService.store(action, conversationId);
    }

    if (persisted && conversationId) {
      try {
        await conversationsRepo.addMessage({
          conversation_id: conversationId,
          role: 'assistant',
          content: result.reply,
          agents_used: result.agentsUsed,
          tool_trace: result.toolTrace,
          pending_confirmation:
            result.pendingConfirmations.length > 0 ? result.pendingConfirmations : null,
        });
      } catch {
        // Non-fatal persistence error; still return live agent response
      }
    }

    res.json({
      conversationId,
      persisted,
      ...result,
    });
  })
);

chatRouter.post(
  '/confirm/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const stored = confirmationService.remove(id);
    if (!stored) {
      res.status(404).json({
        error: 'Pending confirmation action was not found or has expired.',
        code: 'CONFIRMATION_NOT_FOUND',
      });
      return;
    }

    const { action, conversationId } = stored;
    const mcpResult = await mcpClient.callTool(action.toolName, action.arguments);

    if (conversationId && isDatabaseConfigured()) {
      try {
        await conversationsRepo.addMessage({
          conversation_id: conversationId,
          role: 'system',
          content: mcpResult.isError
            ? `Confirmed action "${action.toolName}" failed: ${String(mcpResult.data.error ?? 'Unknown error')}`
            : `Confirmed and executed "${action.toolName}" successfully via MCP.`,
          agents_used: [action.requestedByAgent],
          tool_trace: [
            {
              agent: action.requestedByAgent,
              toolName: action.toolName,
              args: action.arguments,
              isError: mcpResult.isError,
              durationMs: mcpResult.durationMs,
              summary: mcpResult.isError
                ? String(mcpResult.data.error ?? 'Execution failed.')
                : String(mcpResult.data.message ?? 'Database update completed.'),
            },
          ],
        });
      } catch {
        // ignore history persistence error
      }
    }

    res.status(mcpResult.isError ? 500 : 200).json({
      confirmed: true,
      toolName: action.toolName,
      isError: mcpResult.isError,
      result: mcpResult.data,
      durationMs: mcpResult.durationMs,
    });
  })
);

chatRouter.post('/cancel/:id', (req, res) => {
  const id = String(req.params.id);
  const removed = confirmationService.remove(id);
  res.json({
    cancelled: Boolean(removed),
    id,
  });
});

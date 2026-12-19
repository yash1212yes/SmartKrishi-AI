import { useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { ChatMessage, Farmer, SystemHealth } from '../types';
import { AgentTracePanel } from '../components/AgentTracePanel';
import { ConfirmationCard } from '../components/ConfirmationCard';
import { StatusBanner } from '../components/StatusBanner';

interface ChatPageProps {
  health: SystemHealth | null;
  activeFarmer: Farmer | null;
}

const SAMPLE_PROMPTS = [
  'Which crop is suitable for my land?',
  'What is the weather forecast for Kolhapur, Maharashtra?',
  'Show my farming records.',
  'What is the current market price of sugarcane?',
  'Analyze my soil information.',
  'Save a recommendation to apply organic compost before the next irrigation cycle.',
];

export function ChatPage({ health, activeFarmer }: ChatPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Welcome to SmartKrishi AI. I am the Main Orchestrator Agent. Ask about crop suitability, live weather forecasts, soil lab reports, mandi market prices, or farmer records. Every factual lookup is executed through real MCP tools, and any database write requires your explicit confirmation.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [confirmBusyId, setConfirmBusyId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const scrollToEnd = () => {
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .slice(-10)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    scrollToEnd();

    try {
      const res = await api.sendChat({
        message: trimmed,
        conversationId,
        farmerId: activeFarmer?.id ?? null,
        history: nextHistory.slice(0, -1),
      });

      if (res.conversationId) {
        setConversationId(res.conversationId);
      }

      const confirmations =
        res.pendingConfirmations && res.pendingConfirmations.length > 0
          ? res.pendingConfirmations
          : res.pendingConfirmation
            ? [res.pendingConfirmation]
            : [];
      const confirmationStates = Object.fromEntries(
        confirmations.map((action) => [action.id, 'pending' as const])
      );

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: res.reply,
        agentsUsed: res.agentsUsed,
        toolTrace: res.toolTrace,
        pendingConfirmations: confirmations,
        confirmationStates,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to reach SmartKrishi AI backend.';
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'system',
          content: message,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
      scrollToEnd();
    }
  }

  async function handleConfirm(msgId: string, actionId: string) {
    setConfirmBusyId(actionId);
    try {
      const res = await api.confirmAction(actionId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                confirmationStates: {
                  ...(m.confirmationStates ?? {}),
                  [actionId]: res.isError ? 'pending' : 'confirmed',
                },
              }
            : m
        )
      );
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'system',
          content: res.isError
            ? `Action "${res.toolName}" failed: ${String(res.result.error ?? 'Unknown error')}`
            : `Executed "${res.toolName}" via MCP in ${res.durationMs}ms: ${String(
                res.result.message ?? 'Database updated.'
              )}`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'system',
          content:
            err instanceof Error ? err.message : 'Confirmation execution failed.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setConfirmBusyId(null);
      scrollToEnd();
    }
  }

  async function handleCancel(msgId: string, actionId: string) {
    setConfirmBusyId(actionId);
    try {
      await api.cancelAction(actionId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                confirmationStates: {
                  ...(m.confirmationStates ?? {}),
                  [actionId]: 'cancelled',
                },
              }
            : m
        )
      );
    } finally {
      setConfirmBusyId(null);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] gap-4">
      {health && !health.openai.configured && (
        <StatusBanner
          title="OpenAI API key missing"
          message="Set OPENAI_API_KEY in .env and restart the backend to enable live multi-agent chat responses."
        />
      )}

      {/* Sample Prompts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 shrink-0 mr-1">
          <Sparkles className="h-3.5 w-3.5" />
          Try:
        </span>
        {SAMPLE_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={loading}
            className="shrink-0 rounded-full bg-white border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto rounded-2xl bg-white border border-emerald-100 p-4 sm:p-6 space-y-5 shadow-xs">
        {messages.map((msg) => {
          if (msg.role === 'system') {
            return (
              <div
                key={msg.id}
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
              >
                {msg.content}
              </div>
            );
          }

          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div className={`max-w-3xl ${isUser ? 'order-first' : 'flex-1'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-emerald-600 text-white rounded-tr-sm'
                      : 'bg-emerald-50/50 border border-emerald-100 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>

                {!isUser && (
                  <>
                    <AgentTracePanel
                      agentsUsed={msg.agentsUsed}
                      toolTrace={msg.toolTrace}
                    />
                    {msg.pendingConfirmations?.map((action) => (
                      <ConfirmationCard
                        key={action.id}
                        action={action}
                        state={msg.confirmationStates?.[action.id] ?? 'pending'}
                        busy={confirmBusyId === action.id}
                        onConfirm={() => handleConfirm(msg.id, action.id)}
                        onCancel={() => handleCancel(msg.id, action.id)}
                      />
                    ))}
                  </>
                )}
              </div>

              {isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-3 text-sm text-emerald-700">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <span>Coordinating specialized agents & executing MCP tools…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 rounded-2xl bg-white border border-emerald-200 p-2 shadow-xs"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            activeFarmer
              ? `Ask as ${activeFarmer.full_name} (${activeFarmer.district}, ${activeFarmer.state})…`
              : 'Ask about crops, weather, soil analysis, market prices, or farmer records…'
          }
          className="flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  );
}

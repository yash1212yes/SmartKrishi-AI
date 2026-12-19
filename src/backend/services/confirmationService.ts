import type { PendingConfirmationAction } from '../../agents/types.js';

interface StoredAction {
  action: PendingConfirmationAction;
  conversationId: string | null;
}

const pendingMap = new Map<string, StoredAction>();

function pruneExpired(): void {
  const now = Date.now();
  for (const [id, entry] of pendingMap.entries()) {
    if (new Date(entry.action.expiresAt).getTime() <= now) {
      pendingMap.delete(id);
    }
  }
}

export const confirmationService = {
  store(action: PendingConfirmationAction, conversationId: string | null): void {
    pruneExpired();
    pendingMap.set(action.id, { action, conversationId });
  },

  get(id: string): StoredAction | null {
    pruneExpired();
    return pendingMap.get(id) ?? null;
  },

  remove(id: string): StoredAction | null {
    pruneExpired();
    const existing = pendingMap.get(id) ?? null;
    if (existing) pendingMap.delete(id);
    return existing;
  },
};

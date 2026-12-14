import type { ChatMessage } from '../types/ChatMessage';
import type { PersistedChatSession } from '../types/PersistedChatSession';

export const CHAT_SESSION_STORAGE_KEY = 'profile.chat.session.v1';

const MAX_STORED_MESSAGES = 60;

export function createDefaultIntroMessage(): ChatMessage {
  return {
    id: 'intro',
    role: 'assistant',
    text: 'Ask about Vu Vo Hoang’s distributed architecture, multi-tenant platforms, real-time IoT ingestion, Node.js, Golang, or AI engineering experience. English and Vietnamese are both supported.'
  };
}

function isValidChatMessage(item: unknown): item is ChatMessage {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    (candidate.role === 'user' || candidate.role === 'assistant') &&
    typeof candidate.text === 'string'
  );
}

export function loadPersistedChatSession(): PersistedChatSession | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !Array.isArray(record.messages)) {
      return null;
    }
    const validMessages = record.messages.filter(isValidChatMessage).slice(-MAX_STORED_MESSAGES);
    if (validMessages.length === 0) {
      return null;
    }
    const sessionKey =
      typeof record.sessionKey === 'string' && record.sessionKey.trim().length > 0
        ? record.sessionKey.trim()
        : undefined;
    const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();
    return {
      version: 1,
      sessionKey,
      messages: validMessages,
      updatedAt
    };
  } catch {
    return null;
  }
}

export function savePersistedChatSession(
  sessionKey: string | undefined,
  messages: ChatMessage[]
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const trimmedMessages = messages.slice(-MAX_STORED_MESSAGES);
    const payload: PersistedChatSession = {
      version: 1,
      sessionKey: sessionKey?.trim() || undefined,
      messages: trimmedMessages,
      updatedAt: Date.now()
    };
    window.localStorage.setItem(CHAT_SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    return;
  }
}

export function clearPersistedChatSession(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(CHAT_SESSION_STORAGE_KEY);
  } catch {
    return;
  }
}

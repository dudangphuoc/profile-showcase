import type { ChatMessage } from './ChatMessage';

export interface PersistedChatSession {
  version: 1;
  sessionKey?: string;
  messages: ChatMessage[];
  updatedAt: number;
}

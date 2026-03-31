export interface ChatEntry {
  entityId: string;
  name: string;
  text: string;
  timestamp: string;
  isSelf: boolean;
}

export type ChatListener = () => void;

const MAX_MESSAGES = 100;

class ChatStore {
  private messages: ChatEntry[] = [];
  private listeners = new Set<ChatListener>();

  subscribe(fn: ChatListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  push(entry: ChatEntry): void {
    this.messages = [...this.messages, entry];
    if (this.messages.length > MAX_MESSAGES) {
      this.messages = this.messages.slice(-MAX_MESSAGES);
    }
    this.notify();
  }

  clear(): void {
    this.messages = [];
    this.notify();
  }

  getAll(): readonly ChatEntry[] {
    return this.messages;
  }
}

export const chatStore = new ChatStore();

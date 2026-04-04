/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the game-server HTTP API (https in production). */
  readonly VITE_API_URL?: string;
  /** Full WebSocket URL including path (wss in production), e.g. wss://api.example.com/v0/ws */
  readonly VITE_WS_URL?: string;
  /** @deprecated Use VITE_API_URL */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** HTTP(S) base of the game-server (no trailing slash). */
function httpBaseToWsUrl(base: string): string {
  const u = new URL(base);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  u.pathname = "/v0/ws";
  u.search = "";
  u.hash = "";
  return u.toString();
}

function resolveApiUrl(): string {
  const v =
    import.meta.env.VITE_API_URL?.trim() || import.meta.env.VITE_API_BASE?.trim();
  if (v) return v.replace(/\/$/, "");
  if (import.meta.env.DEV) return "http://localhost:3333";
  throw new Error(
    "Set VITE_API_URL for production builds (example: https://api.example.com). VITE_API_BASE is deprecated.",
  );
}

function resolveWsUrl(apiUrl: string): string {
  const explicit = import.meta.env.VITE_WS_URL?.trim();
  if (explicit) return explicit;
  return httpBaseToWsUrl(apiUrl);
}

export const apiUrl = resolveApiUrl();
export const wsUrl = resolveWsUrl(apiUrl);

/** @deprecated Use {@link apiUrl} */
export const apiBase = apiUrl;

/** @deprecated Use {@link wsUrl} or derive with the same rules as the server path `/v0/ws`. */
export function wsUrlFromApiBase(base: string): string {
  return httpBaseToWsUrl(base);
}

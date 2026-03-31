/** Origen HTTP del game-server (REST + mismo host para WS) */
export const apiBase = import.meta.env.VITE_API_BASE ?? "http://localhost:3333";

export function wsUrlFromApiBase(base: string): string {
  const u = new URL(base);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  u.pathname = "/v0/ws";
  u.search = "";
  u.hash = "";
  return u.toString();
}

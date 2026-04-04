import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { sendChat } from "../net/connection";
import { closeChat, isChatActive, subscribeChatMode } from "../net/input";
import { useChatMessages } from "../hooks/useChatMessages";
import type { ChatEntry } from "../net/chatStore";

const OVERLAY_TTL_MS = 4200;
const OVERLAY_MAX = 5;

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

type OverlayItem = { id: number; entry: ChatEntry };

export function ChatPanel() {
  const messages = useChatMessages();
  const [text, setText] = useState("");
  const [active, setActive] = useState(isChatActive);
  const [overlayItems, setOverlayItems] = useState<OverlayItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prevLenRef = useRef(messages.length);
  const mountedRef = useRef(false);
  const overlaySeqRef = useRef(0);
  const overlayTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    return subscribeChatMode(setActive);
  }, []);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, active]);

  useEffect(() => {
    if (active) {
      prevLenRef.current = messages.length;
      return;
    }

    if (!mountedRef.current) {
      mountedRef.current = true;
      prevLenRef.current = messages.length;
      return;
    }

    if (messages.length > prevLenRef.current) {
      const newOnes = messages.slice(prevLenRef.current);
      for (const entry of newOnes) {
        const id = ++overlaySeqRef.current;
        setOverlayItems((prev) => [...prev.slice(-(OVERLAY_MAX - 1)), { id, entry }]);
        const t = setTimeout(() => {
          overlayTimersRef.current.delete(id);
          setOverlayItems((prev) => prev.filter((x) => x.id !== id));
        }, OVERLAY_TTL_MS);
        overlayTimersRef.current.set(id, t);
      }
    }
    prevLenRef.current = messages.length;
  }, [messages, active]);

  useEffect(() => {
    return () => {
      for (const t of overlayTimersRef.current.values()) clearTimeout(t);
      overlayTimersRef.current.clear();
    };
  }, []);

  const handleCancel = useCallback(() => {
    setText("");
    closeChat();
  }, []);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setText("");
      closeChat();
      return;
    }
    sendChat(trimmed);
    setText("");
    closeChat();
  }, [text]);

  function onInputBlur(): void {
    window.setTimeout(() => {
      const root = panelRef.current;
      const ae = document.activeElement;
      if (root && ae && root.contains(ae)) return;
      handleCancel();
    }, 0);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  }

  return (
    <>
      {!active ? (
        <div style={s.overlayRoot} aria-live="polite" aria-label="Mensajes recientes">
          {overlayItems.map(({ id, entry }) => (
            <div key={id} style={s.overlayLine}>
              <span style={s.overlayTime}>{formatTime(entry.timestamp)}</span>
              <span style={entry.isSelf ? s.overlayNameSelf : s.overlayName}>{entry.name}:</span>
              <span style={s.overlayText}>{entry.text}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div style={s.dock}>
        {!active ? (
          <div style={s.hintClosed}>
            <kbd style={s.kbd}>Enter</kbd>
            <span style={s.hintText}>chat</span>
          </div>
        ) : (
          <div ref={panelRef} data-chat-panel style={s.panel} role="dialog" aria-label="Chat">
            <div style={s.messages} onMouseDown={(e) => e.preventDefault()}>
              {messages.length === 0 && <span style={s.empty}>Sin mensajes</span>}
              {messages.map((m, i) => (
                <div key={`${m.timestamp}-${i}`} style={s.line}>
                  <span style={s.time}>{formatTime(m.timestamp)}</span>
                  <span style={m.isSelf ? s.nameSelf : s.name}>{m.name}:</span>
                  <span style={s.text}>{m.text}</span>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div style={s.inputRow}>
              <input
                ref={inputRef}
                style={s.input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKeyDown}
                onBlur={onInputBlur}
                placeholder="Mensaje…"
                maxLength={200}
                autoFocus
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}

const s: Record<string, CSSProperties> = {
  overlayRoot: {
    position: "fixed",
    left: 14,
    bottom: 96,
    maxWidth: "min(340px, 42vw)",
    zIndex: 45,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    pointerEvents: "none",
  },
  overlayLine: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 4,
    padding: "6px 10px",
    borderRadius: 8,
    background: "rgba(8, 10, 18, 0.72)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(255,255,255,0.1)",
    boxShadow: "0 4px 18px rgba(0,0,0,0.35)",
    fontSize: 12,
    lineHeight: 1.45,
    fontFamily: "system-ui, sans-serif",
    color: "rgba(245,245,252,0.95)",
    animation: "aoChatFadeIn 0.28s ease-out",
  },
  overlayTime: {
    color: "rgba(255,255,255,0.32)",
    fontSize: 10,
    marginRight: 6,
  },
  overlayName: {
    color: "#ff9f9f",
    fontWeight: 700,
    marginRight: 4,
  },
  overlayNameSelf: {
    color: "#7ee8b8",
    fontWeight: 700,
    marginRight: 4,
  },
  overlayText: {
    color: "rgba(255,255,255,0.92)",
    wordBreak: "break-word",
  },
  dock: {
    position: "relative",
    width: "min(380px, 88vw)",
    minHeight: 36,
    zIndex: 40,
  },
  hintClosed: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 12px",
    borderRadius: 8,
    background: "rgba(0,0,0,0.42)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border: "1px solid rgba(255,255,255,0.08)",
    fontSize: 11,
    color: "rgba(255,255,255,0.42)",
    pointerEvents: "none",
    userSelect: "none",
  },
  kbd: {
    background: "rgba(255,255,255,0.1)",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: 5,
    padding: "2px 7px",
    fontSize: 10,
    fontWeight: 700,
    color: "rgba(255,255,255,0.85)",
    fontFamily: "inherit",
  },
  hintText: {
    letterSpacing: 0.2,
  },
  panel: {
    position: "absolute",
    left: 0,
    bottom: 0,
    display: "flex",
    flexDirection: "column",
    width: "min(380px, 88vw)",
    height: "min(28vh, 300px)",
    maxHeight: "min(28vh, 300px)",
    borderRadius: 12,
    background: "rgba(0,0,0,0.82)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    border: "1px solid rgba(255,255,255,0.12)",
    boxShadow: "0 -8px 40px rgba(0,0,0,0.65)",
    overflow: "hidden",
    pointerEvents: "auto",
  },
  messages: {
    flex: "1 1 0",
    minHeight: 0,
    overflowY: "auto",
    padding: "10px 12px",
    fontSize: 12,
    lineHeight: 1.55,
    fontFamily: "ui-monospace, monospace",
  },
  empty: { color: "rgba(255,255,255,0.25)", fontStyle: "italic" },
  line: { display: "flex", gap: 6, flexWrap: "wrap" },
  time: { color: "rgba(255,255,255,0.28)", flexShrink: 0, fontSize: 10 },
  name: { color: "#ff8787", fontWeight: 600, flexShrink: 0 },
  nameSelf: { color: "#69db7c", fontWeight: 600, flexShrink: 0 },
  text: { color: "rgba(255,255,255,0.88)", wordBreak: "break-word" },
  inputRow: {
    flexShrink: 0,
    padding: "8px 10px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(0,0,0,0.35)",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid rgba(105, 219, 124, 0.35)",
    background: "rgba(0,0,0,0.45)",
    color: "#fff",
    fontSize: 13,
    outline: "none",
    transition: "border-color 0.15s",
  },
};

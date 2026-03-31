import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { sendChat } from "../net/connection";
import { closeChat, isChatActive, subscribeChatMode } from "../net/input";
import { useChatMessages } from "../hooks/useChatMessages";

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function ChatPanel() {
  const messages = useChatMessages();
  const [text, setText] = useState("");
  const [active, setActive] = useState(isChatActive);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeChatMode(setActive);
  }, []);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, active]);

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

  if (!active) {
    return (
      <div style={s.dock}>
        <div style={s.hintClosed}>
          <kbd style={s.kbd}>Enter</kbd>
          <span style={s.hintText}>para chatear</span>
        </div>
      </div>
    );
  }

  return (
    <div style={s.dock}>
      <div ref={panelRef} data-chat-panel style={s.panel} role="dialog" aria-label="Chat">
      <div
        style={s.messages}
        onMouseDown={(e) => e.preventDefault()}
      >
        {messages.length === 0 && <span style={s.empty}>Sin mensajes</span>}
        {messages.map((m, i) => (
          <div key={i} style={s.line}>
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
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  /** Ancla fija en la barra inferior; el panel abierto es absolute y no empuja el mapa. */
  dock: {
    position: "relative",
    width: "min(380px, 88vw)",
    minHeight: 40,
    zIndex: 40,
  },
  hintClosed: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 14px",
    borderRadius: 10,
    background: "rgba(0,0,0,0.5)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 4px 20px rgba(0,0,0,0.35)",
    fontSize: 12,
    color: "rgba(255,255,255,0.45)",
    pointerEvents: "none",
    userSelect: "none",
  },
  kbd: {
    background: "rgba(255,255,255,0.1)",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: 5,
    padding: "2px 8px",
    fontSize: 11,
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
    opacity: 1,
    transition: "opacity 0.15s ease-out",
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

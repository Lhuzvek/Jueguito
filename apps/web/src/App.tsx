import { useCallback, useEffect, useMemo, useState } from "react";
import { DEV_ADMIN_ACCOUNT_ID, PLAYER_CLASSES, PLAYER_CLASS_IDS, type PlayerClassCatalogEntry } from "@ao-web/shared";
import { apiBase, wsUrlFromApiBase } from "./config";
import { connect, disconnect, type ConnectionCallbacks } from "./net/connection";
import { startInputCapture, subscribeChatMode } from "./net/input";
import { subscribePendingCount, getPendingCount } from "./net/prediction";
import type { PlayerClassId } from "@ao-web/shared";
import type { ConnState, GameSessionInfo } from "./net/types";
import { LoginScreen } from "./ui/LoginScreen";
import { GameShell } from "./ui/GameShell";

export function App() {
  const [connState, setConnState] = useState<ConnState>("idle");
  const [logLines, setLogLines] = useState("");
  const [session, setSession] = useState<GameSessionInfo | null>(null);
  const [seqSent, setSeqSent] = useState(0);
  const [seqConfirmed, setSeqConfirmed] = useState(-1);
  const [lastReason, setLastReason] = useState("");
  const [chatMode, setChatMode] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [classCatalog, setClassCatalog] = useState<PlayerClassCatalogEntry[]>(() =>
    PLAYER_CLASS_IDS.map((id) => ({ id, name: PLAYER_CLASSES[id].name })),
  );

  const wsUrl = useMemo(() => wsUrlFromApiBase(apiBase), []);

  const appendLog = useCallback((s: string) => {
    setLogLines((prev) => (prev ? `${prev}\n${s}` : s));
  }, []);

  useEffect(() => {
    if (connState !== "in_game") return;
    const stopInput = startInputCapture();
    const unsubChat = subscribeChatMode(setChatMode);
    setPendingCount(getPendingCount());
    const unsubPending = subscribePendingCount(setPendingCount);
    return () => {
      stopInput();
      unsubChat();
      unsubPending();
      setChatMode(false);
      setPendingCount(0);
    };
  }, [connState]);

  const handleConnect = useCallback((username: string, password: string, classId: PlayerClassId) => {
    setLogLines("");
    setSession(null);
    setAccountId(null);
    setSeqSent(0);
    setSeqConfirmed(-1);
    setLastReason("");

    const cbs: ConnectionCallbacks = {
      onLog: appendLog,
      onConnState: setConnState,
      onSession: setSession,
      onSequence: (sent, confirmed) => { setSeqSent(sent); setSeqConfirmed(confirmed); },
      onReason: setLastReason,
      onAccountId: setAccountId,
      onClassCatalog: setClassCatalog,
      onSelfClassUpdate: (c) => {
        setSession((prev) => (prev ? { ...prev, ...c } : null));
      },
    };

    connect(apiBase, wsUrl, username, password, cbs, classId);
  }, [appendLog, wsUrl]);

  const handleDisconnect = useCallback(() => {
    disconnect();
    setConnState("closed");
    setSession(null);
    setAccountId(null);
  }, []);

  const inGame = connState === "in_game" && session !== null;
  const showLogin = !inGame;
  const isAdmin = accountId === DEV_ADMIN_ACCOUNT_ID;

  if (showLogin) {
    return <LoginScreen onConnect={handleConnect} connState={connState} classOptions={classCatalog} />;
  }

  return (
    <GameShell
      session={session}
      seqSent={seqSent}
      seqConfirmed={seqConfirmed}
      lastReason={lastReason}
      pendingCount={pendingCount}
      chatMode={chatMode}
      logLines={logLines}
      onDisconnect={handleDisconnect}
      isAdmin={isAdmin}
    />
  );
}

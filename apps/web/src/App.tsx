import { useCallback, useEffect, useState } from "react";
import { PLAYER_CLASSES, PLAYER_CLASS_IDS, type PlayerClassCatalogEntry } from "@ao-web/shared";
import { apiUrl, wsUrl } from "./config";
import {
  connectWithToken,
  createCharacter,
  disconnect,
  listCharacters,
  loginAccount,
  registerAccount,
  type CharacterListItem,
  type ConnectionCallbacks,
} from "./net/connection";
import { startInputCapture, subscribeChatMode } from "./net/input";
import { subscribePendingCount, getPendingCount } from "./net/prediction";
import type { ConnState, GameSessionInfo } from "./net/types";
import { LoginScreen } from "./ui/LoginScreen";
import { GameShell } from "./ui/GameShell";
import { CharacterSelectScreen } from "./ui/CharacterSelectScreen";

export function App() {
  const [connState, setConnState] = useState<ConnState>("idle");
  const [logLines, setLogLines] = useState("");
  const [session, setSession] = useState<GameSessionInfo | null>(null);
  const [seqSent, setSeqSent] = useState(0);
  const [seqConfirmed, setSeqConfirmed] = useState(-1);
  const [lastReason, setLastReason] = useState("");
  const [chatMode, setChatMode] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [accountRole, setAccountRole] = useState<"player" | "admin" | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [characters, setCharacters] = useState<CharacterListItem[]>([]);
  const [authStage, setAuthStage] = useState<"login" | "characters" | "connecting_ws" | "in_game">("login");
  const [classCatalog, setClassCatalog] = useState<PlayerClassCatalogEntry[]>(() =>
    PLAYER_CLASS_IDS.map((id) => ({ id, name: PLAYER_CLASSES[id].name })),
  );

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

  const resetRuntimeUi = useCallback(() => {
    setLogLines("");
    setSession(null);
    setAccountRole(null);
    setSeqSent(0);
    setSeqConfirmed(-1);
    setLastReason("");
  }, []);

  const handleAuthSuccess = useCallback(async (token: string, role: "player" | "admin") => {
    setAccessToken(token);
    setAccountRole(role);
    const chars = await listCharacters(apiUrl, token);
    setCharacters(chars);
    setAuthStage("characters");
    setConnState("idle");
  }, [apiUrl]);

  const handleLogin = useCallback((username: string, password: string) => {
    resetRuntimeUi();
    setConnState("connecting");
    void (async () => {
      try {
        const auth = await loginAccount(apiUrl, username, password);
        await handleAuthSuccess(auth.accessToken, auth.account.role);
      } catch (e) {
        setConnState("error");
        appendLog(`Error auth: ${e instanceof Error ? e.message : String(e)}`);
      }
    })();
  }, [appendLog, handleAuthSuccess, resetRuntimeUi]);

  const handleRegister = useCallback((username: string, password: string) => {
    resetRuntimeUi();
    setConnState("connecting");
    void (async () => {
      try {
        const auth = await registerAccount(apiUrl, username, password);
        await handleAuthSuccess(auth.accessToken, auth.account.role);
      } catch (e) {
        setConnState("error");
        appendLog(`Error registro: ${e instanceof Error ? e.message : String(e)}`);
      }
    })();
  }, [appendLog, handleAuthSuccess, resetRuntimeUi]);

  const handleEnterCharacter = useCallback((characterId: string) => {
    if (!accessToken) return;
    setAuthStage("connecting_ws");
    const cbs: ConnectionCallbacks = {
      onLog: appendLog,
      onConnState: setConnState,
      onSession: setSession,
      onSequence: (sent, confirmed) => { setSeqSent(sent); setSeqConfirmed(confirmed); },
      onReason: setLastReason,
      onAccountRole: setAccountRole,
      onClassCatalog: setClassCatalog,
      onSelfClassUpdate: (c) => {
        setSession((prev) => (prev ? { ...prev, ...c } : null));
      },
    };
    connectWithToken(wsUrl, accessToken, characterId, cbs);
  }, [accessToken, appendLog]);

  const handleCreateCharacter = useCallback((name: string, classId: string) => {
    if (!accessToken) return;
    void (async () => {
      try {
        const created = await createCharacter(apiUrl, accessToken, name, classId);
        setCharacters((prev) => [...prev, created]);
      } catch (e) {
        appendLog(`Error crear personaje: ${e instanceof Error ? e.message : String(e)}`);
      }
    })();
  }, [accessToken, appendLog, apiUrl]);

  const handleDisconnect = useCallback(() => {
    disconnect();
    setConnState("closed");
    setSession(null);
    setAccountRole(null);
    setAccessToken(null);
    setCharacters([]);
    setAuthStage("login");
  }, []);

  const inGame = connState === "in_game" && session !== null;
  useEffect(() => {
    if (inGame) setAuthStage("in_game");
  }, [inGame]);
  const isAdmin = accountRole === "admin";

  if (authStage === "login") {
    return <LoginScreen onLogin={handleLogin} onRegister={handleRegister} connState={connState} />;
  }

  if (!inGame) {
    return (
      <CharacterSelectScreen
        characters={characters}
        classOptions={classCatalog}
        busy={authStage === "connecting_ws"}
        onCreate={handleCreateCharacter}
        onEnter={handleEnterCharacter}
        onLogout={handleDisconnect}
      />
    );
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

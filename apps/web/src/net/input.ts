import { getEffectiveMoveStepMs, MOVE_STEP_MS } from "@ao-web/shared";
import { getSpellDefClient } from "./spellCatalogStore";
import { getSlotIndexFromKeydown } from "./hotkeyStore";
import { getEquippedSpellSlots } from "./spellLoadoutStore";
import { sendMoveIntent, sendMeleeIntent, sendPotionChannel } from "./connection";
import { entityStore } from "./entityStore";
import { toggleControlsHelp } from "./controlsHelpStore";

type Direction = "NORTH" | "EAST" | "SOUTH" | "WEST";

const KEY_MAP: Record<string, Direction> = {
  ArrowUp: "NORTH",  ArrowDown: "SOUTH",  ArrowLeft: "WEST",  ArrowRight: "EAST",
  w: "NORTH", W: "NORTH", s: "SOUTH", S: "SOUTH",
  a: "WEST",  A: "WEST",  d: "EAST",  D: "EAST",
};

const activeKeys: Direction[] = [];
let tickTimer: ReturnType<typeof setInterval> | null = null;
let chatActive = false;
/** Matches server tile-step duration for the local player (status modifiers). */
let currentMoveIntervalMs = MOVE_STEP_MS;
let statusUnsub: (() => void) | null = null;

const channelHeld = { healing: false, mana: false };

function pushPotionChannel(): void {
  sendPotionChannel(channelHeld.healing, channelHeld.mana);
}

function releaseAllPotionChannels(): void {
  if (!channelHeld.healing && !channelHeld.mana) return;
  channelHeld.healing = false;
  channelHeld.mana = false;
  pushPotionChannel();
}

function isHealKeyDown(e: KeyboardEvent): boolean {
  return !e.repeat && (e.code === "Space" || e.key === " ");
}

function isHealKeyUp(e: KeyboardEvent): boolean {
  return e.code === "Space" || e.key === " ";
}

function isManaKeyDown(e: KeyboardEvent): boolean {
  return !e.repeat && (e.code === "KeyV" || e.key === "v" || e.key === "V");
}

function isManaKeyUp(e: KeyboardEvent): boolean {
  return e.code === "KeyV" || e.key === "v" || e.key === "V";
}

function selfStatusSet(): Set<string> {
  for (const e of entityStore.getAll()) {
    if (e.isSelf) return e.statusEffects;
  }
  return new Set();
}

function rescheduleMoveTickIfKeysDown(): void {
  if (tickTimer === null || chatActive) return;
  const next = getEffectiveMoveStepMs(selfStatusSet());
  if (next === currentMoveIntervalMs) return;
  stopTick();
  startTick();
}

/* ── Persistent target (info, UI, future features) ── */

let lastClickedTarget: string | null = null;
type TargetListener = (entityId: string | null) => void;
const targetListeners = new Set<TargetListener>();

export function setLastClickedTarget(entityId: string | null): void {
  lastClickedTarget = entityId;
  for (const fn of targetListeners) fn(lastClickedTarget);
}

export function getLastClickedTarget(): string | null {
  return lastClickedTarget;
}

export function subscribeTarget(fn: TargetListener): () => void {
  targetListeners.add(fn);
  return () => targetListeners.delete(fn);
}

/* ── Armed spell (click-to-cast system) ── */

let armedSpellId: string | null = null;
type ArmedSpellListener = (spellId: string | null) => void;
const armedListeners = new Set<ArmedSpellListener>();

export function getArmedSpell(): string | null {
  return armedSpellId;
}

export function setArmedSpell(spellId: string | null): void {
  armedSpellId = spellId;
  for (const fn of armedListeners) fn(armedSpellId);
}

export function clearArmedSpell(): void {
  setArmedSpell(null);
}

export function subscribeArmedSpell(fn: ArmedSpellListener): () => void {
  armedListeners.add(fn);
  return () => armedListeners.delete(fn);
}

type ChatModeListener = (active: boolean) => void;
const chatListeners = new Set<ChatModeListener>();

export function isChatActive(): boolean {
  return chatActive;
}

export function subscribeChatMode(fn: ChatModeListener): () => void {
  chatListeners.add(fn);
  return () => chatListeners.delete(fn);
}

function notifyChatMode(): void {
  for (const fn of chatListeners) fn(chatActive);
}

export function openChat(): void {
  if (chatActive) return;
  chatActive = true;
  activeKeys.length = 0;
  stopTick();
  releaseAllPotionChannels();
  notifyChatMode();
}

export function closeChat(): void {
  if (!chatActive) return;
  chatActive = false;
  notifyChatMode();
}

function currentDirection(): Direction | null {
  return activeKeys.length > 0 ? activeKeys[activeKeys.length - 1] : null;
}

function tick(): void {
  if (chatActive) return;
  const dir = currentDirection();
  if (dir) sendMoveIntent(dir);
}

function startTick(): void {
  if (tickTimer !== null) return;
  currentMoveIntervalMs = getEffectiveMoveStepMs(selfStatusSet());
  tick();
  tickTimer = setInterval(tick, currentMoveIntervalMs);
}

function stopTick(): void {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === "Enter" && !chatActive) {
    e.preventDefault();
    openChat();
    return;
  }

  if (chatActive) return;

  if (e.code === "KeyH" && !e.repeat) {
    e.preventDefault();
    toggleControlsHelp();
    return;
  }

  if (e.key === "Control" && !e.repeat) {
    sendMeleeIntent();
    return;
  }

  if (isHealKeyDown(e)) {
    e.preventDefault();
    if (!channelHeld.healing) {
      channelHeld.healing = true;
      pushPotionChannel();
    }
    return;
  }

  if (isManaKeyDown(e)) {
    if (!channelHeld.mana) {
      channelHeld.mana = true;
      pushPotionChannel();
    }
    return;
  }

  const slotIndex = getSlotIndexFromKeydown(e);
  if (slotIndex !== -1) {
    const slots = getEquippedSpellSlots();
    const spellId = slots?.[slotIndex];
    if (spellId && getSpellDefClient(spellId)) {
      setArmedSpell(armedSpellId === spellId ? null : spellId);
    }
    return;
  }

  const dir = KEY_MAP[e.key];
  if (!dir) return;
  e.preventDefault();

  const prevDir = currentDirection();
  const idx = activeKeys.indexOf(dir);
  if (idx !== -1) activeKeys.splice(idx, 1);
  activeKeys.push(dir);

  if (dir !== prevDir && tickTimer !== null) {
    stopTick();
  }
  startTick();
}

function onKeyUp(e: KeyboardEvent): void {
  if (chatActive) return;

  if (isHealKeyUp(e)) {
    e.preventDefault();
    if (channelHeld.healing) {
      channelHeld.healing = false;
      pushPotionChannel();
    }
    return;
  }

  if (isManaKeyUp(e)) {
    if (channelHeld.mana) {
      channelHeld.mana = false;
      pushPotionChannel();
    }
    return;
  }

  const dir = KEY_MAP[e.key];
  if (!dir) return;
  e.preventDefault();

  const idx = activeKeys.indexOf(dir);
  if (idx !== -1) activeKeys.splice(idx, 1);

  if (activeKeys.length === 0) {
    stopTick();
  }
}

function onBlur(): void {
  activeKeys.length = 0;
  stopTick();
  releaseAllPotionChannels();
}

function onVisibilityChange(): void {
  if (document.visibilityState === "hidden") {
    releaseAllPotionChannels();
  }
}

export function startInputCapture(): () => void {
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);

  statusUnsub = entityStore.subscribe(() => {
    rescheduleMoveTickIfKeysDown();
  });

  return () => {
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    statusUnsub?.();
    statusUnsub = null;
    activeKeys.length = 0;
    stopTick();
    releaseAllPotionChannels();
    currentMoveIntervalMs = MOVE_STEP_MS;
    if (chatActive) {
      chatActive = false;
      notifyChatMode();
    }
  };
}

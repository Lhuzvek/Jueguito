/**
 * Procedural character renderer using Pixi Graphics.
 *
 * Characters occupy 2 tiles visually but only 1 tile logically (foot tile).
 * Container origin (0,0) = top-left of the FOOT tile.
 * The sprite extends upward into the tile above (negative y).
 */
import { Container, Graphics, Text } from "pixi.js";
import { TILE_SIZE } from "../config/render";
import {
  HP_BAR_WIDTH,
  HP_BAR_HEIGHT,
  HP_BAR_BG_COLOR,
  HP_BAR_BG_ALPHA,
  HP_COLOR_FULL,
  HP_COLOR_MID,
  HP_COLOR_LOW,
  HP_THRESHOLD_MID,
  HP_THRESHOLD_LOW,
  DEAD_BODY_ALPHA,
} from "../config/combat";

/* ── Character geometry ───────────────────────────────────────────────
 * Container 0,0 = top-left of foot tile.
 * Upper tile: y ∈ [−TILE_SIZE, 0)
 * Foot  tile: y ∈ [0, TILE_SIZE)
 * Art authored at 32px tiles; scale K keeps sprites proportional to TILE_SIZE.
 * ──────────────────────────────────────────────────────────────────── */

const REF_TILE_PX = 32;
const K = TILE_SIZE / REF_TILE_PX;

const HEAD_CX = 16 * K;
const HEAD_CY = -16 * K;
const HEAD_R = 8 * K;

const BODY_X = 6 * K;
const BODY_Y = -4 * K;
const BODY_W = 20 * K;
const BODY_H = 28 * K;
const BODY_ROUND = 4 * K;

const SHADOW_CX = 16 * K;
const SHADOW_CY = 28 * K;
const SHADOW_RX = 10 * K;
const SHADOW_RY = 3 * K;

const FACE_R = 2.2 * K;

/* ── Colors ── */

const TARGET_RING_COLOR = 0xe94560;

const SELF_BODY = 0x28795f;
const SELF_HEAD = 0x3ba88a;
const OTHER_BODY = 0x7a2840;
const OTHER_HEAD = 0xb83d58;
const SHADOW_CLR = 0x000000;
const FACE_CLR = 0xeeeeff;
const NAME_CLR = "#cccccc";

/* ── Bubble constants ── */

const BUBBLE_MAX_CHARS = 60;
const BUBBLE_PAD_X = 6;
const BUBBLE_PAD_Y = 4;
const BUBBLE_MAX_W = 120;
const BUBBLE_BG = 0x10102a;
const BUBBLE_BG_ALPHA = 0.88;
const BUBBLE_RADIUS = 5;
const BUBBLE_TAIL_H = 4;
const BUBBLE_GAP = 2;

/* ── Face dot offset per heading ── */

const FACE: Record<number, { x: number; y: number }> = {
  0: { x: 0, y: -5 * K }, // NORTH
  1: { x: 5 * K, y: 0 }, // EAST
  2: { x: 0, y: 4 * K }, // SOUTH
  3: { x: -5 * K, y: 0 }, // WEST
};

/* ── Bubble visual ── */

interface BubbleVisual {
  container: Container;
  bg: Graphics;
  text: Text;
}

/* ── Hitbox for ranged click detection (tile-local pixels).
 *    Covers the full 2-tile visual body. ── */

export const ENTITY_HITBOX = {
  x: 4 * K,
  y: -TILE_SIZE + 2 * K,
  w: 24 * K,
  h: TILE_SIZE * 2 - 6 * K,
};

/* ── HP bar derived geometry ── */

const HP_W = HP_BAR_WIDTH * K;
const HP_H = HP_BAR_HEIGHT * K;
const HP_BAR_Y = -TILE_SIZE + HEAD_CY - HEAD_R - 6 * K;
const HP_BAR_X = (TILE_SIZE - HP_W) / 2;

function hpColor(ratio: number): number {
  if (ratio > HP_THRESHOLD_MID) return HP_COLOR_FULL;
  if (ratio > HP_THRESHOLD_LOW) return HP_COLOR_MID;
  return HP_COLOR_LOW;
}

/* ── Public interface ── */

export interface EntityVisual {
  container: Container;
  /** Body + head + faceDot — bounces during walk, shadow/label/bubble stay stable. */
  bodyGroup: Container;
  faceDot: Graphics;
  hitOverlay: Graphics;
  hpBarBg: Graphics;
  hpBarFill: Graphics;
  targetRing: Graphics;
  /** Foot ring when any status lengthens move step (distinct from immobilize body tint). */
  moveStepSlowdownRing: Graphics;
  label: Text;
  heading: number;
  bubble?: BubbleVisual;
  currentBubbleText?: string;
}

export function createEntityVisual(isSelf: boolean, name: string): EntityVisual {
  const container = new Container();

  const targetRing = new Graphics();
  targetRing.ellipse(SHADOW_CX, SHADOW_CY, SHADOW_RX + 4 * K, SHADOW_RY + 2 * K);
  targetRing.stroke({ width: 1.5, color: TARGET_RING_COLOR, alpha: 1 });
  targetRing.ellipse(SHADOW_CX, SHADOW_CY, SHADOW_RX + 2 * K, SHADOW_RY + 1 * K);
  targetRing.stroke({ width: 1, color: TARGET_RING_COLOR, alpha: 0.5 });
  targetRing.visible = false;
  container.addChild(targetRing);

  const shadow = new Graphics();
  shadow.ellipse(SHADOW_CX, SHADOW_CY, SHADOW_RX, SHADOW_RY);
  shadow.fill({ color: SHADOW_CLR, alpha: 0.22 });
  container.addChild(shadow);

  const moveStepSlowdownRing = new Graphics();
  moveStepSlowdownRing.ellipse(SHADOW_CX, SHADOW_CY, SHADOW_RX + 7 * K, SHADOW_RY + 4 * K);
  moveStepSlowdownRing.stroke({ width: 1.5, color: 0x55c8ee, alpha: 0.92 });
  moveStepSlowdownRing.visible = false;
  container.addChild(moveStepSlowdownRing);

  const bodyGroup = new Container();
  container.addChild(bodyGroup);

  const body = new Graphics();
  body.roundRect(BODY_X, BODY_Y, BODY_W, BODY_H, BODY_ROUND);
  body.fill(isSelf ? SELF_BODY : OTHER_BODY);
  bodyGroup.addChild(body);

  const head = new Graphics();
  head.circle(HEAD_CX, HEAD_CY, HEAD_R);
  head.fill(isSelf ? SELF_HEAD : OTHER_HEAD);
  bodyGroup.addChild(head);

  const faceDot = new Graphics();
  faceDot.circle(0, 0, FACE_R);
  faceDot.fill({ color: FACE_CLR, alpha: 0.85 });
  bodyGroup.addChild(faceDot);

  const hitOverlay = new Graphics();
  hitOverlay.roundRect(4 * K, -TILE_SIZE + 6 * K, 24 * K, TILE_SIZE * 2 - 14 * K, 5 * K);
  hitOverlay.fill({ color: 0xff2222, alpha: 1 });
  hitOverlay.visible = false;
  bodyGroup.addChild(hitOverlay);

  const hpBarBg = new Graphics();
  hpBarBg.roundRect(HP_BAR_X, HP_BAR_Y, HP_W, HP_H, 1);
  hpBarBg.fill({ color: HP_BAR_BG_COLOR, alpha: HP_BAR_BG_ALPHA });
  container.addChild(hpBarBg);

  const hpBarFill = new Graphics();
  container.addChild(hpBarFill);

  const label = new Text({
    text: name,
    style: { fontFamily: "monospace", fontSize: Math.round(9 * K), fill: NAME_CLR },
  });
  label.anchor.set(0.5, 0);
  label.x = TILE_SIZE / 2;
  label.y = TILE_SIZE + 2 * K;
  container.addChild(label);

  const visual: EntityVisual = {
    container,
    bodyGroup,
    faceDot,
    hitOverlay,
    hpBarBg,
    hpBarFill,
    targetRing,
    moveStepSlowdownRing,
    label,
    heading: -1,
  };
  updateHeading(visual, 2);
  updateHpBar(visual, 1);
  return visual;
}

export function updateHeading(visual: EntityVisual, heading: number): void {
  visual.heading = heading;
  const off = FACE[heading] ?? FACE[2];
  visual.faceDot.x = HEAD_CX + off.x;
  visual.faceDot.y = HEAD_CY + off.y;
}

/* ── HP bar update ── */

export function updateHpBar(visual: EntityVisual, ratio: number): void {
  const r = Math.max(0, Math.min(1, ratio));
  visual.hpBarFill.clear();
  if (r > 0) {
    visual.hpBarFill.roundRect(HP_BAR_X, HP_BAR_Y, HP_W * r, HP_H, 1);
    visual.hpBarFill.fill(hpColor(r));
  }
}

export function setDeadVisual(visual: EntityVisual, isDead: boolean): void {
  visual.bodyGroup.alpha = isDead ? DEAD_BODY_ALPHA : 1;
  visual.hpBarBg.visible = !isDead;
  visual.hpBarFill.visible = !isDead;
}

/* ── Status effect visuals ── */

const IMMOBILIZE_TINT = 0x6688ff;

export function setImmobilizedVisual(visual: EntityVisual, immobilized: boolean): void {
  visual.bodyGroup.tint = immobilized ? IMMOBILIZE_TINT : 0xffffff;
}

export function setMoveStepSlowdownVisual(visual: EntityVisual, active: boolean): void {
  visual.moveStepSlowdownRing.visible = active;
}

/* ── Target indicator ── */

export function setTargetHighlight(visual: EntityVisual, isTarget: boolean): void {
  visual.targetRing.visible = isTarget;
}

/* ── Walk animation ── */

export function applyWalkBounce(visual: EntityVisual, walkTime: number, cycleMs: number, bouncePx: number): void {
  const phase = (walkTime % cycleMs) / cycleMs;
  visual.bodyGroup.y = -Math.abs(Math.sin(phase * Math.PI * 2)) * bouncePx;
}

export function resetWalkBounce(visual: EntityVisual): void {
  visual.bodyGroup.y = 0;
}

/* ── Bubble ── */

export function showBubble(visual: EntityVisual, message: string): void {
  if (visual.currentBubbleText === message) return;
  visual.currentBubbleText = message;

  const display = message.length > BUBBLE_MAX_CHARS
    ? message.slice(0, BUBBLE_MAX_CHARS - 3) + "..."
    : message;

  if (!visual.bubble) {
    const container = new Container();

    const bg = new Graphics();
    container.addChild(bg);

    const text = new Text({
      text: display,
      style: {
        fontFamily: "system-ui, sans-serif",
        fontSize: Math.round(9 * K),
        fill: "#e8e8f0",
        wordWrap: true,
        wordWrapWidth: BUBBLE_MAX_W * K - BUBBLE_PAD_X * K * 2,
        lineHeight: Math.round(12 * K),
      },
    });
    text.anchor.set(0.5, 0);
    container.addChild(text);

    visual.bubble = { container, bg, text };
    visual.container.addChild(container);
  } else {
    visual.bubble.text.text = display;
  }

  const b = visual.bubble;

  const tw = b.text.width;
  const th = b.text.height;
  const padX = BUBBLE_PAD_X * K;
  const padY = BUBBLE_PAD_Y * K;
  const bw = Math.max(tw + padX * 2, 24 * K);
  const bh = th + padY * 2;

  b.text.x = 0;
  b.text.y = padY;

  b.bg.clear();
  b.bg.roundRect(-bw / 2, 0, bw, bh, BUBBLE_RADIUS * K);
  b.bg.fill({ color: BUBBLE_BG, alpha: BUBBLE_BG_ALPHA });
  b.bg.moveTo(-3 * K, bh);
  b.bg.lineTo(0, bh + BUBBLE_TAIL_H * K);
  b.bg.lineTo(3 * K, bh);
  b.bg.closePath();
  b.bg.fill({ color: BUBBLE_BG, alpha: BUBBLE_BG_ALPHA });

  b.container.x = TILE_SIZE / 2;
  b.container.y = HEAD_CY - HEAD_R - bh - BUBBLE_TAIL_H * K - BUBBLE_GAP * K;
  b.container.visible = true;
}

export function hideBubble(visual: EntityVisual): void {
  if (visual.bubble && visual.bubble.container.visible) {
    visual.bubble.container.visible = false;
    visual.currentBubbleText = undefined;
  }
}

export function destroyEntityVisual(visual: EntityVisual): void {
  visual.container.destroy({ children: true });
}

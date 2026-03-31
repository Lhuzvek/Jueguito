import { useEffect, useRef, useState, type ReactElement } from "react";
import { Application, Container, Graphics, Text } from "pixi.js";
import {
  activeStatusesApplyRootTintVisual,
  getEffectiveMoveStepMs,
  hasActiveMoveStepSlowing,
  MOVE_STEP_MS,
  type MapGroundZoneHint,
} from "@ao-web/shared";
import {
  TILE_SIZE,
  VISIBLE_TILES_W,
  VISIBLE_TILES_H,
  CANVAS_BG,
  GRID_COLOR,
  GRID_LINE_ALPHA,
  BLOCKED_TILE_COLOR,
  REMOTE_LERP_SPEED,
  REMOTE_SNAP_THRESHOLD,
  REMOTE_SNAP_DISTANCE,
  WALK_BOUNCE_PX,
  BUMP_DISTANCE_PX,
  BUMP_DURATION_MS,
} from "../config/render";
import {
  HIT_FLASH_DURATION_MS,
  HIT_FLASH_ALPHA,
  DMG_NUMBER_DURATION_MS,
  DMG_NUMBER_RISE_PX,
  DMG_NUMBER_FONT_SIZE,
  DMG_MELEE_COLOR,
  DMG_RANGED_COLOR,
  DMG_SPELL_COLOR,
} from "../config/combat";
import { entityStore } from "../net/entityStore";
import { subscribeGroundSpellVfx } from "../net/spellVfxStore";
import { subscribeGroundZoneSpawn } from "../net/groundZoneVfxStore";
import { setLastClickedTarget, getLastClickedTarget, getArmedSpell, clearArmedSpell, subscribeArmedSpell } from "../net/input";
import { getCanUseRanged } from "../net/classSessionStore";
import { sendRangedIntent, sendSpellCast } from "../net/connection";
import { recordSpellCast } from "../net/cooldownStore";
import { getSpellDefClient } from "../net/spellCatalogStore";
import { chatStore } from "../net/chatStore";
import type { GameEntity } from "../net/types";
import {
  ENTITY_HITBOX,
  createEntityVisual,
  updateHeading,
  updateHpBar,
  setDeadVisual,
  setImmobilizedVisual,
  setMoveStepSlowdownVisual,
  setTargetHighlight,
  showBubble,
  hideBubble,
  destroyEntityVisual,
  applyWalkBounce,
  resetWalkBounce,
  type EntityVisual,
} from "./EntityRenderer";
import { createGroundSpellVfx, createPersistentGroundZoneVfx, type GroundAoEVfxHandle } from "./groundAoEVfx";

const CANVAS_WIDTH = TILE_SIZE * VISIBLE_TILES_W;
const CANVAS_HEIGHT = TILE_SIZE * VISIBLE_TILES_H;

/* ── Spell cursor data-URI SVGs ── */

function svgCursor(color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><line x1="16" y1="4" x2="16" y2="28" stroke="${color}" stroke-width="2"/><line x1="4" y1="16" x2="28" y2="16" stroke="${color}" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="none" stroke="${color}" stroke-width="1.5"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 16 16, crosshair`;
}

const CURSOR_DEFAULT = "default";
const CURSOR_ENEMY = svgCursor("#e94560");
const CURSOR_FRIENDLY = svgCursor("#4ecca3");
const CURSOR_GROUND = svgCursor("#ffaa33");

/* ── Heading → unit direction for bump offset ── */
const HEADING_DIR: Record<number, { x: number; y: number }> = {
  0: { x: 0, y: -1 },
  1: { x: 1, y: 0 },
  2: { x: 0, y: 1 },
  3: { x: -1, y: 0 },
};

function bumpEase(p: number): number {
  return p < 0.25 ? p / 0.25 : (1 - p) / 0.75;
}

/** Remote entity interpolation (exponential lerp) */
interface RemoteInterpState {
  targetX: number;
  targetY: number;
  visualX: number;
  visualY: number;
}

/** Self entity interpolation (time-based per step) */
interface SelfInterpState {
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  visualX: number;
  visualY: number;
  startTime: number;
}

/** Per-entity animation state */
interface EntityAnimState {
  walkTime: number;
  bumpStart: number;
  bumpDx: number;
  bumpDy: number;
  consumedBumpTime: number;
  hitStart: number;
  consumedHitTime: number;
}

function createAnimState(): EntityAnimState {
  return { walkTime: 0, bumpStart: 0, bumpDx: 0, bumpDy: 0, consumedBumpTime: 0, hitStart: 0, consumedHitTime: 0 };
}

/** Active floating damage number attached to an entity container. */
interface FloatingDamage {
  text: Text;
  startTime: number;
  startY: number;
}

interface Props {
  blockedTiles: Set<string>;
  mapGroundZones: MapGroundZoneHint[];
  mapWidth: number;
  mapHeight: number;
}

function zoneTint(category: MapGroundZoneHint["category"]): number {
  switch (category) {
    case "damage":
      return 0xff5533;
    case "control":
      return 0x44aaff;
    case "utility":
      return 0x99ee44;
    default:
      return 0xffffff;
  }
}

export function GameScene({ blockedTiles, mapGroundZones, mapWidth, mapHeight }: Props): ReactElement {
  const hostRef = useRef<HTMLDivElement>(null);
  const blockedRef = useRef(blockedTiles);
  blockedRef.current = blockedTiles;
  const zonesRef = useRef(mapGroundZones);
  zonesRef.current = mapGroundZones;

  const [cursor, setCursor] = useState(CURSOR_DEFAULT);

  useEffect(() => {
    function updateCursor(spellId: string | null) {
      if (!spellId) { setCursor(CURSOR_DEFAULT); return; }
      const def = getSpellDefClient(spellId);
      if (!def) { setCursor(CURSOR_DEFAULT); return; }
      if (def.targetType === "friendly") setCursor(CURSOR_FRIENDLY);
      else if (def.targetType === "ground") setCursor(CURSOR_GROUND);
      else setCursor(CURSOR_ENEMY);
    }
    updateCursor(getArmedSpell());
    return subscribeArmedSpell(updateCursor);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let destroyed = false;
    let initialized = false;
    let unsubStore: (() => void) | null = null;
    let unsubSpellVfx: (() => void) | null = null;
    let unsubGroundZone: (() => void) | null = null;
    const activeGroundAoEVfx: GroundAoEVfxHandle[] = [];
    const app = new Application();
    const visuals = new Map<string, EntityVisual>();
    const remoteInterp = new Map<string, RemoteInterpState>();
    const entityAnims = new Map<string, EntityAnimState>();
    let selfInterp: SelfInterpState | null = null;
    let cached: GameEntity[] = [];
    let currentCamX = 0;
    let currentCamY = 0;
    const floatingDamages: FloatingDamage[] = [];

    void (async () => {
      try {
        await app.init({
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          background: CANVAS_BG,
          antialias: true,
        });
      } catch (err) {
        console.error("[GameScene] pixi init failed", err);
        return;
      }

      if (destroyed) { app.destroy(true); return; }

      initialized = true;
      host.appendChild(app.canvas);

      const blockedLayer = new Container();
      const gridLayer = new Container();
      const hazardLayer = new Container();
      const vfxLayer = new Container();
      const entityLayer = new Container();
      app.stage.addChild(blockedLayer);
      app.stage.addChild(gridLayer);
      app.stage.addChild(hazardLayer);
      app.stage.addChild(vfxLayer);
      app.stage.addChild(entityLayer);

      unsubSpellVfx = subscribeGroundSpellVfx((e) => {
        if (destroyed) return;
        const h = createGroundSpellVfx(vfxLayer, e.spellId, e.centerTile, TILE_SIZE, performance.now());
        if (h) activeGroundAoEVfx.push(h);
      });

      unsubGroundZone = subscribeGroundZoneSpawn((e) => {
        if (destroyed) return;
        const h = createPersistentGroundZoneVfx(
          vfxLayer,
          e.effectId,
          { x: e.center.x, y: e.center.y },
          TILE_SIZE,
          e.placedAt,
          e.expiresAt,
          performance.now(),
        );
        if (h) activeGroundAoEVfx.push(h);
      });

      /* ── Blocked tiles ── */
      const blockedGfx = new Graphics();
      for (const k of blockedRef.current) {
        const [xs, ys] = k.split(",");
        blockedGfx.rect(Number(xs) * TILE_SIZE, Number(ys) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
      blockedGfx.fill(BLOCKED_TILE_COLOR);
      blockedLayer.addChild(blockedGfx);

      /* ── Grid ── */
      const grid = new Graphics();
      const totalW = mapWidth * TILE_SIZE;
      const totalH = mapHeight * TILE_SIZE;
      for (let x = 0; x <= mapWidth; x++) {
        grid.moveTo(x * TILE_SIZE, 0);
        grid.lineTo(x * TILE_SIZE, totalH);
      }
      for (let y = 0; y <= mapHeight; y++) {
        grid.moveTo(0, y * TILE_SIZE);
        grid.lineTo(totalW, y * TILE_SIZE);
      }
      grid.stroke({ width: 1, color: GRID_COLOR, alpha: GRID_LINE_ALPHA });
      gridLayer.addChild(grid);

      /* ── Persistent map ground zones (Chebyshev tiles, semi-transparent) ── */
      for (const zone of zonesRef.current) {
        const g = new Graphics();
        const color = zoneTint(zone.category);
        for (let dy = -zone.radius; dy <= zone.radius; dy++) {
          for (let dx = -zone.radius; dx <= zone.radius; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) > zone.radius) continue;
            const tx = zone.centerX + dx;
            const ty = zone.centerY + dy;
            g.rect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
        g.fill({ color, alpha: 0.28 });
        hazardLayer.addChild(g);
      }

      /* ──────────────────────────────────────────────────────────
       *  Click handler — armed spell cast OR persistent targeting
       * ────────────────────────────────────────────────────────── */

      /** Hit-test all entities at screen coords. includeSelf allows friendly targeting. */
      function findEntityAt(mx: number, my: number, includeSelf: boolean): GameEntity | null {
        for (const entity of cached) {
          if (entity.isDead) continue;
          if (!includeSelf && entity.isSelf) continue;

          let vx: number, vy: number;
          if (entity.isSelf && selfInterp) {
            vx = selfInterp.visualX;
            vy = selfInterp.visualY;
          } else {
            const st = remoteInterp.get(entity.entityId);
            vx = st ? st.visualX : entity.position.x;
            vy = st ? st.visualY : entity.position.y;
          }

          const ex = (vx - currentCamX) * TILE_SIZE;
          const ey = (vy - currentCamY) * TILE_SIZE;

          if (
            mx >= ex + ENTITY_HITBOX.x && mx <= ex + ENTITY_HITBOX.x + ENTITY_HITBOX.w &&
            my >= ey + ENTITY_HITBOX.y && my <= ey + ENTITY_HITBOX.y + ENTITY_HITBOX.h
          ) {
            return entity;
          }
        }
        return null;
      }

      function onCanvasClick(e: MouseEvent): void {
        const canvas = app.canvas as HTMLCanvasElement;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;

        const armed = getArmedSpell();

        /* ── Armed spell path: click-to-cast ── */
        if (armed) {
          const def = getSpellDefClient(armed);
          if (!def) { clearArmedSpell(); return; }

          if (def.targetType === "ground") {
            const tileX = Math.floor(mx / TILE_SIZE + currentCamX);
            const tileY = Math.floor(my / TILE_SIZE + currentCamY);
            recordSpellCast(armed);
            sendSpellCast(armed, undefined, { x: tileX, y: tileY });
            clearArmedSpell();
            return;
          }

          const includeSelf = def.targetType === "friendly";
          const hit = findEntityAt(mx, my, includeSelf);

          if (hit) {
            recordSpellCast(armed);
            sendSpellCast(armed, hit.entityId);
            clearArmedSpell();
          } else {
            chatStore.push({
              entityId: "",
              name: "Sistema",
              text: "No hay objetivo bajo el cursor",
              timestamp: new Date().toISOString(),
              isSelf: false,
            });
            clearArmedSpell();
          }
          return;
        }

        /* ── No spell armed: persistent target selection ── */
        const hit = findEntityAt(mx, my, false);
        if (hit) {
          setLastClickedTarget(hit.entityId);
          if (getCanUseRanged()) {
            sendRangedIntent(hit.entityId);
          }

          const hpText = `${hit.hp}/${hit.maxHp}`;
          const streakText = hit.killStreak > 0 ? ` | Kills: ${hit.killStreak}` : "";
          const multText = hit.xpMultiplier > 1 ? ` | XP: x${hit.xpMultiplier.toFixed(1)}` : "";
          chatStore.push({
            entityId: "",
            name: "Sistema",
            text: `Target: ${hit.name} | HP: ${hpText}${streakText}${multText}`,
            timestamp: new Date().toISOString(),
            isSelf: false,
          });
        } else {
          setLastClickedTarget(null);
        }
      }

      (app.canvas as HTMLCanvasElement).addEventListener("click", onCanvasClick);

      /* ──────────────────────────────────────────────────────────
       *  Data sync — runs on every entityStore change.
       * ────────────────────────────────────────────────────────── */
      function syncData(): void {
        if (destroyed) return;
        cached = entityStore.getAll();
        const seen = new Set<string>();

        for (const entity of cached) {
          seen.add(entity.entityId);
          let v = visuals.get(entity.entityId);

          if (!v) {
            v = createEntityVisual(entity.isSelf, entity.name);
            visuals.set(entity.entityId, v);
            entityLayer.addChild(v.container);
          }

          updateHeading(v, entity.heading);
          v.label.text = entity.name;

          if (entity.chatBubble) {
            showBubble(v, entity.chatBubble.text);
          } else {
            hideBubble(v);
          }

          updateHpBar(v, entity.maxHp > 0 ? entity.hp / entity.maxHp : 0);
          setDeadVisual(v, entity.isDead);
          setImmobilizedVisual(v, activeStatusesApplyRootTintVisual(entity.statusEffects));
          setMoveStepSlowdownVisual(v, hasActiveMoveStepSlowing(entity.statusEffects));

          const currentTarget = getLastClickedTarget();
          const isTarget = !entity.isSelf && entity.entityId === currentTarget;
          setTargetHighlight(v, isTarget && !entity.isDead);
          if (isTarget && entity.isDead) setLastClickedTarget(null);

          /* ── Self interpolation targets ── */
          if (entity.isSelf) {
            if (!selfInterp) {
              selfInterp = {
                fromX: entity.position.x,
                fromY: entity.position.y,
                targetX: entity.position.x,
                targetY: entity.position.y,
                visualX: entity.position.x,
                visualY: entity.position.y,
                startTime: performance.now(),
              };
            } else if (
              entity.position.x !== selfInterp.targetX ||
              entity.position.y !== selfInterp.targetY
            ) {
              selfInterp.fromX = selfInterp.visualX;
              selfInterp.fromY = selfInterp.visualY;
              selfInterp.targetX = entity.position.x;
              selfInterp.targetY = entity.position.y;
              selfInterp.startTime = performance.now();
            }
          } else {
            /* ── Remote interpolation targets ── */
            let st = remoteInterp.get(entity.entityId);
            if (!st) {
              st = {
                targetX: entity.position.x,
                targetY: entity.position.y,
                visualX: entity.position.x,
                visualY: entity.position.y,
              };
              remoteInterp.set(entity.entityId, st);
            } else {
              st.targetX = entity.position.x;
              st.targetY = entity.position.y;
            }
          }

          /* ── Bump + Hit detection ── */
          let anim = entityAnims.get(entity.entityId);
          if (!anim) {
            anim = createAnimState();
            entityAnims.set(entity.entityId, anim);
          }
          if (entity.bump && entity.bump.time > anim.consumedBumpTime) {
            anim.consumedBumpTime = entity.bump.time;
            anim.bumpStart = entity.bump.time;
            const dir = HEADING_DIR[entity.bump.heading] ?? { x: 0, y: 0 };
            anim.bumpDx = dir.x;
            anim.bumpDy = dir.y;
          }
          if (entity.hit && entity.hit.time > anim.consumedHitTime) {
            anim.consumedHitTime = entity.hit.time;
            anim.hitStart = entity.hit.time;
            v.hitOverlay.visible = true;
            v.hitOverlay.alpha = HIT_FLASH_ALPHA;

            const dmgColorMap = { melee: DMG_MELEE_COLOR, ranged: DMG_RANGED_COLOR, spell: DMG_SPELL_COLOR } as const;
            const dmgColor = dmgColorMap[entity.hit.kind] ?? DMG_RANGED_COLOR;
            const dmgText = new Text({
              text: `-${entity.hit.damage}`,
              style: {
                fontFamily: "monospace",
                fontSize: DMG_NUMBER_FONT_SIZE,
                fontWeight: "bold",
                fill: dmgColor,
                stroke: { color: "#000000", width: 2 },
              },
            });
            dmgText.anchor.set(0.5, 1);
            const startY = -TILE_SIZE - 6 + (Math.random() - 0.5) * 6;
            dmgText.x = TILE_SIZE / 2 + (Math.random() - 0.5) * 10;
            dmgText.y = startY;
            v.container.addChild(dmgText);
            floatingDamages.push({ text: dmgText, startTime: entity.hit.time, startY });
          }
        }

        for (const [eid, v] of visuals) {
          if (!seen.has(eid)) {
            if (getLastClickedTarget() === eid) setLastClickedTarget(null);
            entityLayer.removeChild(v.container);
            destroyEntityVisual(v);
            visuals.delete(eid);
            remoteInterp.delete(eid);
            entityAnims.delete(eid);
          }
        }
      }

      /* ──────────────────────────────────────────────────────────
       *  Render tick — runs every frame via Pixi ticker.
       * ────────────────────────────────────────────────────────── */
      function renderTick(): void {
        if (destroyed) return;

        const now = performance.now();

        for (let i = activeGroundAoEVfx.length - 1; i >= 0; i--) {
          if (!activeGroundAoEVfx[i].update(now)) {
            activeGroundAoEVfx.splice(i, 1);
          }
        }

        if (cached.length === 0) return;
        const dt = app.ticker.deltaMS / 1000;
        const deltaMS = app.ticker.deltaMS;
        const remoteLerp = Math.min(1, REMOTE_LERP_SPEED * dt);

        /* ── Update self visual position ── */
        if (selfInterp) {
          const selfEnt = cached.find((e) => e.isSelf);
          const stepMs = selfEnt ? getEffectiveMoveStepMs(selfEnt.statusEffects) : MOVE_STEP_MS;
          const stepDx = selfInterp.targetX - selfInterp.fromX;
          const stepDy = selfInterp.targetY - selfInterp.fromY;

          if (Math.abs(stepDx) > REMOTE_SNAP_DISTANCE || Math.abs(stepDy) > REMOTE_SNAP_DISTANCE) {
            selfInterp.visualX = selfInterp.targetX;
            selfInterp.visualY = selfInterp.targetY;
          } else {
            const elapsed = now - selfInterp.startTime;
            const t = Math.min(1, elapsed / stepMs);
            selfInterp.visualX = selfInterp.fromX + stepDx * t;
            selfInterp.visualY = selfInterp.fromY + stepDy * t;
          }
        }

        /* ── Camera follows self visual (smooth) ── */
        currentCamX = selfInterp
          ? selfInterp.visualX - VISIBLE_TILES_W / 2 + 0.5
          : 0;
        currentCamY = selfInterp
          ? selfInterp.visualY - VISIBLE_TILES_H / 2 + 0.5
          : 0;

        const offX = -currentCamX * TILE_SIZE;
        const offY = -currentCamY * TILE_SIZE;
        blockedLayer.x = offX;
        blockedLayer.y = offY;
        gridLayer.x = offX;
        gridLayer.y = offY;
        hazardLayer.x = offX;
        hazardLayer.y = offY;
        vfxLayer.x = offX;
        vfxLayer.y = offY;

        /* ── Position + animate entities ── */
        for (const entity of cached) {
          const v = visuals.get(entity.entityId);
          if (!v) continue;

          let isWalking = false;

          /* ── Tile positioning ── */
          if (entity.isSelf && selfInterp) {
            v.container.x = (selfInterp.visualX - currentCamX) * TILE_SIZE;
            v.container.y = (selfInterp.visualY - currentCamY) * TILE_SIZE;
            isWalking =
              Math.abs(selfInterp.visualX - selfInterp.targetX) > 0.001 ||
              Math.abs(selfInterp.visualY - selfInterp.targetY) > 0.001;
          } else {
            const st = remoteInterp.get(entity.entityId);
            if (st) {
              const dx = st.targetX - st.visualX;
              const dy = st.targetY - st.visualY;

              if (Math.abs(dx) > REMOTE_SNAP_DISTANCE || Math.abs(dy) > REMOTE_SNAP_DISTANCE) {
                st.visualX = st.targetX;
                st.visualY = st.targetY;
              } else if (Math.abs(dx) > REMOTE_SNAP_THRESHOLD || Math.abs(dy) > REMOTE_SNAP_THRESHOLD) {
                st.visualX += dx * remoteLerp;
                st.visualY += dy * remoteLerp;
                isWalking = true;
              } else {
                st.visualX = st.targetX;
                st.visualY = st.targetY;
              }

              v.container.x = (st.visualX - currentCamX) * TILE_SIZE;
              v.container.y = (st.visualY - currentCamY) * TILE_SIZE;
            }
          }

          /* ── Animation state ── */
          const anim = entityAnims.get(entity.entityId);
          if (!anim) continue;

          /* Walk bounce */
          if (isWalking) {
            anim.walkTime += deltaMS;
            const walkCycleMs = getEffectiveMoveStepMs(entity.statusEffects);
            applyWalkBounce(v, anim.walkTime, walkCycleMs, WALK_BOUNCE_PX);
          } else {
            if (anim.walkTime > 0) {
              anim.walkTime = 0;
              resetWalkBounce(v);
            }
          }

          /* Bump offset */
          if (anim.bumpStart > 0) {
            const elapsed = now - anim.bumpStart;
            if (elapsed < BUMP_DURATION_MS) {
              const t = bumpEase(elapsed / BUMP_DURATION_MS);
              v.container.x += anim.bumpDx * BUMP_DISTANCE_PX * t;
              v.container.y += anim.bumpDy * BUMP_DISTANCE_PX * t;
            } else {
              anim.bumpStart = 0;
            }
          }

          /* Hit flash decay */
          if (anim.hitStart > 0) {
            const elapsed = now - anim.hitStart;
            if (elapsed < HIT_FLASH_DURATION_MS) {
              v.hitOverlay.alpha = HIT_FLASH_ALPHA * (1 - elapsed / HIT_FLASH_DURATION_MS);
            } else {
              v.hitOverlay.visible = false;
              anim.hitStart = 0;
            }
          }

          /* Target ring pulse */
          if (v.targetRing.visible) {
            v.targetRing.alpha = 0.6 + 0.4 * Math.sin(now * 0.005);
          }
        }

        /* ── Floating damage numbers ── */
        for (let i = floatingDamages.length - 1; i >= 0; i--) {
          const fd = floatingDamages[i];
          const elapsed = now - fd.startTime;
          if (elapsed >= DMG_NUMBER_DURATION_MS) {
            fd.text.parent?.removeChild(fd.text);
            fd.text.destroy();
            floatingDamages.splice(i, 1);
            continue;
          }
          const t = elapsed / DMG_NUMBER_DURATION_MS;
          fd.text.y = fd.startY - DMG_NUMBER_RISE_PX * t;
          fd.text.alpha = 1 - t * t;
        }
      }

      unsubStore = entityStore.subscribe(syncData);
      syncData();
      app.ticker.add(renderTick);
    })();

    return () => {
      destroyed = true;
      unsubStore?.();
      unsubSpellVfx?.();
      unsubGroundZone?.();
      for (const h of activeGroundAoEVfx) h.dispose();
      activeGroundAoEVfx.length = 0;
      for (const fd of floatingDamages) { fd.text.destroy(); }
      floatingDamages.length = 0;
      for (const v of visuals.values()) destroyEntityVisual(v);
      visuals.clear();
      remoteInterp.clear();
      entityAnims.clear();
      selfInterp = null;
      if (initialized) app.destroy(true, { children: true });
    };
  }, [mapWidth, mapHeight, mapGroundZones]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        ref={hostRef}
        style={{
          display: "inline-block",
          overflow: "hidden",
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "0 12px 48px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(0,0,0,0.4)",
          cursor,
          flexShrink: 0,
        }}
      />
    </div>
  );
}

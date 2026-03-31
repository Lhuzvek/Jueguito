/**
 * Procedural ground / AoE spell impact visuals (Pixi).
 * Data-driven entry: `createGroundSpellVfx` reads SPELL_REGISTRY for radius & target type.
 */
import { Container, Graphics } from "pixi.js";
import { getGroundEffectDef } from "@ao-web/shared";
import { getSpellDefClient } from "../net/spellCatalogStore";
import {
  GROUND_AOE_VFX_DURATION_MS,
  AOE_EXPLOSION_AREA_COLOR,
  AOE_EXPLOSION_RING_COLOR,
  AOE_EXPLOSION_CORE_COLOR,
  AOE_FROST_AREA_COLOR,
  AOE_FROST_RING_COLOR,
  AOE_FROST_CORE_COLOR,
  AOE_PERSISTENT_BLAZE_AREA,
  AOE_PERSISTENT_BLAZE_RING,
  AOE_PERSISTENT_POISON_ACCENT,
  AOE_PERSISTENT_POISON_AREA,
  AOE_PERSISTENT_POISON_RING,
} from "../config/vfx";

export interface GroundAoEVfxHandle {
  /** Advance animation; returns false when finished and resources are destroyed. */
  update(now: number): boolean;
  /** Remove immediately (e.g. scene teardown). */
  dispose(): void;
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/**
 * Explosion-style impact: Chebyshev footprint, expanding ring, short core flash.
 */
function createExplosionAoEVfx(
  parent: Container,
  centerTile: { x: number; y: number },
  radiusTiles: number,
  tileSize: number,
  startTime: number,
): GroundAoEVfxHandle {
  const root = new Container();
  parent.addChild(root);

  const areaG = new Graphics();
  const waveG = new Graphics();
  const coreG = new Graphics();
  root.addChild(areaG);
  root.addChild(waveG);
  root.addChild(coreG);

  const cx = centerTile.x * tileSize + tileSize / 2;
  const cy = centerTile.y * tileSize + tileSize / 2;
  const left = (centerTile.x - radiusTiles) * tileSize;
  const top = (centerTile.y - radiusTiles) * tileSize;
  const side = (2 * radiusTiles + 1) * tileSize;
  const maxRingRadius = (radiusTiles + 0.9) * tileSize;

  let disposed = false;

  function tearDown(): void {
    if (disposed) return;
    disposed = true;
    root.destroy({ children: true });
  }

  return {
    update(now: number): boolean {
      if (disposed) return false;

      const elapsed = now - startTime;
      if (elapsed >= GROUND_AOE_VFX_DURATION_MS) {
        tearDown();
        return false;
      }

      const t = elapsed / GROUND_AOE_VFX_DURATION_MS;
      const fade = easeOutQuad(t);

      /* AoE square = Chebyshev disk (same as server) */
      areaG.clear();
      areaG.rect(left, top, side, side);
      areaG.fill({ color: AOE_EXPLOSION_AREA_COLOR, alpha: 0.38 * (1 - fade) });
      areaG.stroke({
        width: 2,
        color: AOE_EXPLOSION_RING_COLOR,
        alpha: 0.9 * (1 - t),
      });

      /* Expanding shockwave ring */
      waveG.clear();
      const ringT = Math.min(1, t * 1.75);
      const ringR = Math.max(6, ringT * maxRingRadius);
      waveG.circle(cx, cy, ringR);
      waveG.stroke({
        width: 2 + 3 * (1 - t),
        color: AOE_EXPLOSION_RING_COLOR,
        alpha: (1 - ringT) * 0.92,
      });

      if (t > 0.1) {
        const t2 = (t - 0.1) / 0.9;
        const ring2R = Math.max(4, easeOutQuad(Math.min(1, t2 * 1.4)) * maxRingRadius * 0.55);
        waveG.circle(cx, cy, ring2R);
        waveG.stroke({
          width: 2,
          color: AOE_EXPLOSION_CORE_COLOR,
          alpha: (1 - t2) * 0.45,
        });
      }

      /* Core flash — strong early, gone by ~40% */
      coreG.clear();
      const coreT = Math.min(1, t / 0.4);
      const coreAlpha = (1 - coreT) * (1 - coreT);
      if (coreAlpha > 0.03) {
        const rOuter = tileSize * 0.5 * (0.35 + 0.65 * coreT);
        coreG.circle(cx, cy, rOuter);
        coreG.fill({ color: 0xffffff, alpha: coreAlpha * 0.88 });
        coreG.circle(cx, cy, tileSize * 0.28);
        coreG.fill({ color: AOE_EXPLOSION_CORE_COLOR, alpha: coreAlpha * 0.9 });
      }

      return true;
    },

    dispose(): void {
      tearDown();
    },
  };
}

/**
 * Frost nova: same Chebyshev footprint as server, icy palette, softer expanding rings.
 */
function createFrostNovaAoEVfx(
  parent: Container,
  centerTile: { x: number; y: number },
  radiusTiles: number,
  tileSize: number,
  startTime: number,
): GroundAoEVfxHandle {
  const root = new Container();
  parent.addChild(root);

  const areaG = new Graphics();
  const waveG = new Graphics();
  const coreG = new Graphics();
  root.addChild(areaG);
  root.addChild(waveG);
  root.addChild(coreG);

  const cx = centerTile.x * tileSize + tileSize / 2;
  const cy = centerTile.y * tileSize + tileSize / 2;
  const left = (centerTile.x - radiusTiles) * tileSize;
  const top = (centerTile.y - radiusTiles) * tileSize;
  const side = (2 * radiusTiles + 1) * tileSize;
  const maxRingRadius = (radiusTiles + 0.9) * tileSize;

  let disposed = false;

  function tearDown(): void {
    if (disposed) return;
    disposed = true;
    root.destroy({ children: true });
  }

  return {
    update(now: number): boolean {
      if (disposed) return false;

      const elapsed = now - startTime;
      if (elapsed >= GROUND_AOE_VFX_DURATION_MS) {
        tearDown();
        return false;
      }

      const t = elapsed / GROUND_AOE_VFX_DURATION_MS;
      const fade = easeOutQuad(t);

      areaG.clear();
      areaG.rect(left, top, side, side);
      areaG.fill({ color: AOE_FROST_AREA_COLOR, alpha: 0.42 * (1 - fade) });
      areaG.stroke({
        width: 2,
        color: AOE_FROST_RING_COLOR,
        alpha: 0.85 * (1 - t * 0.95),
      });

      waveG.clear();
      const ringT = Math.min(1, t * 1.6);
      const ringR = Math.max(6, ringT * maxRingRadius);
      waveG.circle(cx, cy, ringR);
      waveG.stroke({
        width: 2 + 2.5 * (1 - t),
        color: AOE_FROST_RING_COLOR,
        alpha: (1 - ringT) * 0.75,
      });

      if (t > 0.08) {
        const t2 = (t - 0.08) / 0.92;
        const ring2R = Math.max(4, easeOutQuad(Math.min(1, t2 * 1.25)) * maxRingRadius * 0.5);
        waveG.circle(cx, cy, ring2R);
        waveG.stroke({
          width: 1.5,
          color: AOE_FROST_CORE_COLOR,
          alpha: (1 - t2) * 0.55,
        });
      }

      coreG.clear();
      const coreT = Math.min(1, t / 0.45);
      const coreAlpha = (1 - coreT) * (1 - coreT);
      if (coreAlpha > 0.03) {
        coreG.circle(cx, cy, tileSize * 0.48 * (0.3 + 0.7 * coreT));
        coreG.fill({ color: AOE_FROST_CORE_COLOR, alpha: coreAlpha * 0.75 });
        coreG.circle(cx, cy, tileSize * 0.22);
        coreG.fill({ color: 0xffffff, alpha: coreAlpha * 0.55 });
      }

      return true;
    },

    dispose(): void {
      tearDown();
    },
  };
}

/** Local duration (legacy / non-network) vs server `placedAt`/`expiresAt` sync. */
type PersistentVfxTiming =
  | { mode: "localDuration"; durationMs: number; startPerf: number }
  | { mode: "server"; placedAtMs: number; expiresAtMs: number; startPerf: number };

/**
 * Lingering zone: Chebyshev footprint with breathing alpha.
 * With `mode: "server"`, teardown and fade use wall-clock vs server expiry.
 */
function createPersistentBlazeFieldVfx(
  parent: Container,
  centerTile: { x: number; y: number },
  radiusTiles: number,
  tileSize: number,
  timing: PersistentVfxTiming,
): GroundAoEVfxHandle {
  const root = new Container();
  parent.addChild(root);

  const areaG = new Graphics();
  root.addChild(areaG);

  const left = (centerTile.x - radiusTiles) * tileSize;
  const top = (centerTile.y - radiusTiles) * tileSize;
  const side = (2 * radiusTiles + 1) * tileSize;

  let disposed = false;

  function tearDown(): void {
    if (disposed) return;
    disposed = true;
    root.destroy({ children: true });
  }

  return {
    update(now: number): boolean {
      if (disposed) return false;

      let fadeOut: number;
      const pulseBase = now - timing.startPerf;

      if (timing.mode === "server") {
        if (Date.now() >= timing.expiresAtMs) {
          tearDown();
          return false;
        }
        const elapsedWall = Date.now() - timing.placedAtMs;
        const totalWall = Math.max(1, timing.expiresAtMs - timing.placedAtMs);
        fadeOut = 1 - Math.min(1, elapsedWall / totalWall);
      } else {
        const elapsed = now - timing.startPerf;
        if (elapsed >= timing.durationMs) {
          tearDown();
          return false;
        }
        fadeOut = 1 - elapsed / timing.durationMs;
      }

      const pulse = 0.55 + 0.45 * Math.sin(pulseBase * 0.007);
      const alphaBase = 0.14 * pulse * (0.35 + 0.65 * fadeOut);

      areaG.clear();
      areaG.rect(left, top, side, side);
      areaG.fill({ color: AOE_PERSISTENT_BLAZE_AREA, alpha: alphaBase });
      areaG.stroke({
        width: 2,
        color: AOE_PERSISTENT_BLAZE_RING,
        alpha: 0.35 + 0.45 * pulse * fadeOut,
      });

      return true;
    },

    dispose(): void {
      tearDown();
    },
  };
}

/**
 * Lingering poison: smaller pulse, green fill + violet accent stroke (not blaze).
 */
function createPersistentPoisonCloudVfx(
  parent: Container,
  centerTile: { x: number; y: number },
  radiusTiles: number,
  tileSize: number,
  timing: PersistentVfxTiming,
): GroundAoEVfxHandle {
  const root = new Container();
  parent.addChild(root);

  const areaG = new Graphics();
  const hazeG = new Graphics();
  root.addChild(areaG);
  root.addChild(hazeG);

  const left = (centerTile.x - radiusTiles) * tileSize;
  const top = (centerTile.y - radiusTiles) * tileSize;
  const side = (2 * radiusTiles + 1) * tileSize;
  const cx = centerTile.x * tileSize + tileSize / 2;
  const cy = centerTile.y * tileSize + tileSize / 2;

  let disposed = false;

  function tearDown(): void {
    if (disposed) return;
    disposed = true;
    root.destroy({ children: true });
  }

  return {
    update(now: number): boolean {
      if (disposed) return false;

      let fadeOut: number;
      const pulseBase = now - timing.startPerf;

      if (timing.mode === "server") {
        if (Date.now() >= timing.expiresAtMs) {
          tearDown();
          return false;
        }
        const elapsedWall = Date.now() - timing.placedAtMs;
        const totalWall = Math.max(1, timing.expiresAtMs - timing.placedAtMs);
        fadeOut = 1 - Math.min(1, elapsedWall / totalWall);
      } else {
        const elapsed = now - timing.startPerf;
        if (elapsed >= timing.durationMs) {
          tearDown();
          return false;
        }
        fadeOut = 1 - elapsed / timing.durationMs;
      }

      const pulse = 0.5 + 0.5 * Math.sin(pulseBase * 0.0055);
      const alphaFill = 0.2 * pulse * (0.4 + 0.6 * fadeOut);

      areaG.clear();
      areaG.rect(left, top, side, side);
      areaG.fill({ color: AOE_PERSISTENT_POISON_AREA, alpha: alphaFill });
      areaG.stroke({
        width: 1.5,
        color: AOE_PERSISTENT_POISON_RING,
        alpha: 0.25 + 0.5 * pulse * fadeOut,
      });

      hazeG.clear();
      const bubble = 0.35 + 0.25 * Math.sin(pulseBase * 0.012);
      hazeG.circle(cx, cy, (radiusTiles + 0.35) * tileSize * bubble);
      hazeG.stroke({
        width: 1,
        color: AOE_PERSISTENT_POISON_ACCENT,
        alpha: 0.2 * pulse * fadeOut,
      });

      return true;
    },

    dispose(): void {
      tearDown();
    },
  };
}

/**
 * Persistent zone overlay from `ground.zone.spawn` — radius & style from `GROUND_EFFECT_REGISTRY`.
 */
export function createPersistentGroundZoneVfx(
  parent: Container,
  effectId: string,
  centerTile: { x: number; y: number },
  tileSize: number,
  placedAtMs: number,
  expiresAtMs: number,
  startPerf: number,
): GroundAoEVfxHandle | null {
  const ge = getGroundEffectDef(effectId);
  if (!ge) return null;
  const timing: PersistentVfxTiming = {
    mode: "server",
    placedAtMs,
    expiresAtMs,
    startPerf,
  };
  const variant = ge.persistentClientVfx ?? "blaze";
  if (variant === "poison") {
    return createPersistentPoisonCloudVfx(parent, centerTile, ge.radius, tileSize, timing);
  }
  return createPersistentBlazeFieldVfx(parent, centerTile, ge.radius, tileSize, timing);
}

/**
 * Spawn VFX for a ground-targeted spell. Returns null if spell is not ground type.
 */
export function createGroundSpellVfx(
  parent: Container,
  spellId: string,
  centerTile: { x: number; y: number },
  tileSize: number,
  now: number,
): GroundAoEVfxHandle | null {
  const def = getSpellDefClient(spellId);
  if (!def || def.targetType !== "ground") return null;

  /* Lingering spell zones use `ground.zone.spawn` + server `expiresAt`. */
  if (def.spawnsPersistentGroundEffectId) return null;

  const r = def.radius ?? 0;

  switch (spellId) {
    case "explosion":
      return createExplosionAoEVfx(parent, centerTile, r, tileSize, now);
    case "nova_helada":
      return createFrostNovaAoEVfx(parent, centerTile, r, tileSize, now);
    default:
      return createExplosionAoEVfx(parent, centerTile, r, tileSize, now);
  }
}

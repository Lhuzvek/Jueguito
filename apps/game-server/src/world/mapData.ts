/**
 * Definición de mapas stub con colisiones.
 * Cada mapa tiene dimensiones y una función para consultar si un tile está bloqueado.
 * La data de blocked tiles se almacena como un Set de "x,y" para acceso O(1).
 */

import { getGroundEffectDef, type MapGroundZoneHint } from "@ao-web/shared";

/** Persistent ground hazard placement — ids reference GROUND_EFFECT_REGISTRY. */
export interface MapPersistentGroundZoneDef {
  effectId: string;
  center: { x: number; y: number };
}

export interface MapDefinition {
  id: string;
  width: number;
  height: number;
  blockedSet: Set<string>;
  /** World-owned zones spawned at server start (`permanent` runtime flag). */
  persistentGroundZones?: MapPersistentGroundZoneDef[];
}

function key(x: number, y: number): string {
  return `${x},${y}`;
}

function buildBlockedSet(obstacles: Array<{ x: number; y: number; w: number; h: number }>): Set<string> {
  const s = new Set<string>();
  for (const rect of obstacles) {
    for (let dy = 0; dy < rect.h; dy++) {
      for (let dx = 0; dx < rect.w; dx++) {
        s.add(key(rect.x + dx, rect.y + dy));
      }
    }
  }
  return s;
}

/**
 * Mapa stub de prueba 100x100 con obstáculos claros:
 *
 *   - Bloque sólido 6x4 centrado cerca del spawn (44,46 → 49,49)
 *   - Pared horizontal de largo 20 en y=30 (x 40..59)
 *   - Pared vertical de largo 15 en x=70 (y 40..54)
 *   - Cuadrado 3x3 esquina noroeste (10,10)
 *   - Cuadrado 3x3 esquina sureste (85,85)
 *   - Borde inferior parcial (x 20..39, y=90)
 */
const stubObstacles: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 44, y: 46, w: 6, h: 4 },   // bloque cerca del spawn
  { x: 40, y: 30, w: 20, h: 1 },   // pared horizontal
  { x: 70, y: 40, w: 1, h: 15 },   // pared vertical
  { x: 10, y: 10, w: 3, h: 3 },    // cuadrado noroeste
  { x: 85, y: 85, w: 3, h: 3 },    // cuadrado sureste
  { x: 20, y: 90, w: 20, h: 1 },   // borde inferior parcial
];

/**
 * Test hazards south of default spawn (50,50): walk ~2 steps south to (50,52)
 * to stand in overlap of fire + ice (Chebyshev r=1 each, centers 2 apart).
 */
const stubPersistentGroundZones: MapPersistentGroundZoneDef[] = [
  { effectId: "hazard_fire_patch", center: { x: 49, y: 52 } },
  { effectId: "hazard_ice_patch", center: { x: 51, y: 52 } },
];

const stubMap: MapDefinition = {
  id: "stub-mapa-1",
  width: 100,
  height: 100,
  blockedSet: buildBlockedSet(stubObstacles),
  persistentGroundZones: stubPersistentGroundZones,
};

const maps = new Map<string, MapDefinition>([[stubMap.id, stubMap]]);

export function getMapDefinition(mapId: string): MapDefinition | undefined {
  return maps.get(mapId);
}

export function getAllMapDefinitions(): MapDefinition[] {
  return Array.from(maps.values());
}

/** Payload slice for game.spawn — skips unknown effect ids. */
export function buildMapGroundZoneHints(mapDef: MapDefinition): MapGroundZoneHint[] {
  const zones = mapDef.persistentGroundZones;
  if (!zones?.length) return [];

  const out: MapGroundZoneHint[] = [];
  for (const z of zones) {
    const def = getGroundEffectDef(z.effectId);
    if (!def) continue;
    out.push({
      effectId: z.effectId,
      centerX: z.center.x,
      centerY: z.center.y,
      radius: def.radius,
      category: def.category,
    });
  }
  return out;
}

export function isBlocked(mapDef: MapDefinition, x: number, y: number): boolean {
  return mapDef.blockedSet.has(key(x, y));
}

export function isInBounds(mapDef: MapDefinition, x: number, y: number): boolean {
  return x >= 0 && x < mapDef.width && y >= 0 && y < mapDef.height;
}

export function isWalkable(mapDef: MapDefinition, x: number, y: number): boolean {
  return isInBounds(mapDef, x, y) && !isBlocked(mapDef, x, y);
}

/**
 * Devuelve la lista de coordenadas bloqueadas como array plano [x1,y1,x2,y2,...].
 * Se envía al cliente en game.spawn para que pueda renderizar los tiles.
 */
export function getBlockedTilesFlat(mapDef: MapDefinition): number[] {
  const result: number[] = [];
  for (const k of mapDef.blockedSet) {
    const [xs, ys] = k.split(",");
    result.push(Number(xs), Number(ys));
  }
  return result;
}

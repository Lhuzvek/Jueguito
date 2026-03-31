/**
 * Spawns map-authored persistent ground zones once at server startup.
 */
import type { Logger } from "pino";
import { getAllMapDefinitions } from "./mapData.js";
import { spawnPersistentGroundEffect } from "./persistentGroundEffects.js";

export function bootstrapPersistentGroundZonesFromMaps(log: Logger): void {
  for (const map of getAllMapDefinitions()) {
    for (const zone of map.persistentGroundZones ?? []) {
      const inst = spawnPersistentGroundEffect({
        mapId: map.id,
        effectId: zone.effectId,
        center: zone.center,
        permanent: true,
      });
      if (!inst) {
        log.warn(
          { mapId: map.id, effectId: zone.effectId },
          "map ground zone: effect id not in GROUND_EFFECT_REGISTRY",
        );
      }
    }
  }
}

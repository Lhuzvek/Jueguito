/**
 * Visual effect tuning — AoE / ground spells, etc.
 */

/** Total duration of ground AoE impact VFX (ms). */
export const GROUND_AOE_VFX_DURATION_MS = 480;

/** Fill tint for explosion AoE footprint (Pixi hex). */
export const AOE_EXPLOSION_AREA_COLOR = 0xff5522;

/** Bright ring / outline (Pixi hex). */
export const AOE_EXPLOSION_RING_COLOR = 0xffcc66;

/** Hot core accent (Pixi hex). */
export const AOE_EXPLOSION_CORE_COLOR = 0xffeedd;

/** Frost nova AoE — area / rings / core (Pixi hex). */
export const AOE_FROST_AREA_COLOR = 0x3366aa;
export const AOE_FROST_RING_COLOR = 0x88ddff;
export const AOE_FROST_CORE_COLOR = 0xccffff;

/** Lingering ground fire field — pulsing footprint while server zone is active. */
export const AOE_PERSISTENT_BLAZE_AREA = 0xcc2208;
export const AOE_PERSISTENT_BLAZE_RING = 0xff6622;

/** Lingering poison cloud — green/violet mist, clearly not fire. */
export const AOE_PERSISTENT_POISON_AREA = 0x1a5530;
export const AOE_PERSISTENT_POISON_RING = 0x66cc66;
export const AOE_PERSISTENT_POISON_ACCENT = 0x8866cc;

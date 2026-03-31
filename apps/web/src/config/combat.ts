/**
 * Client-side combat visual constants.
 *
 * Timings, sizes, and colors for combat feedback rendering.
 * Balance values (damage, cooldowns, HP) are in @ao-web/shared/combat.
 */

/* ── Hit flash ── */

/** Hit flash overlay decay duration in ms. */
export const HIT_FLASH_DURATION_MS = 200;

/** Initial alpha of the hit flash overlay. */
export const HIT_FLASH_ALPHA = 0.6;

/* ── HP bar geometry (pixels, relative to entity container) ── */

export const HP_BAR_WIDTH = 24;
export const HP_BAR_HEIGHT = 3;

/* ── HP bar colors ── */

export const HP_BAR_BG_COLOR = 0x222233;
export const HP_BAR_BG_ALPHA = 0.7;
export const HP_COLOR_FULL = 0x44dd66;
export const HP_COLOR_MID = 0xddcc33;
export const HP_COLOR_LOW = 0xdd3333;

/** HP ratio thresholds for color transitions. */
export const HP_THRESHOLD_MID = 0.5;
export const HP_THRESHOLD_LOW = 0.25;

/* ── Death visual ── */

/** Opacity of the body when the entity is dead. */
export const DEAD_BODY_ALPHA = 0.25;

/* ── Damage numbers ── */

/** Total lifetime of a floating damage number (ms). */
export const DMG_NUMBER_DURATION_MS = 900;

/** How many pixels the number rises over its lifetime. */
export const DMG_NUMBER_RISE_PX = 28;

/** Font size for damage numbers. */
export const DMG_NUMBER_FONT_SIZE = 12;

/** Color for melee damage numbers. */
export const DMG_MELEE_COLOR = "#ff6633";

/** Color for ranged damage numbers. */
export const DMG_RANGED_COLOR = "#33bbff";

/** Color for spell damage numbers. */
export const DMG_SPELL_COLOR = "#cc66ff";

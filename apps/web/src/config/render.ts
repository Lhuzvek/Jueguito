/* ── Tile & viewport ── */

/** Pixels per tile side (32 = base). Un poco menor que 48 para más aire en pantalla sin cambiar el FOV en tiles. */
export const TILE_SIZE = 40;

/**
 * Character visual height in tiles.
 * The sprite extends upward from the foot tile. Movement, collisions,
 * melee and minimap are all based on the foot tile only.
 */
export const CHAR_VISUAL_TILES = 2;

/** Viewport 16:9 (ancho:alto en tiles). Alto base; el ancho se deriva. */
export const VIEWPORT_ASPECT_W = 16;
export const VIEWPORT_ASPECT_H = 9;
/** Alto visible en tiles. */
export const VISIBLE_TILES_H = 15;
/** Ancho visible en tiles (≈ 16:9 respecto a {@link VISIBLE_TILES_H}). */
export const VISIBLE_TILES_W = Math.round((VISIBLE_TILES_H * VIEWPORT_ASPECT_W) / VIEWPORT_ASPECT_H);

/* ── Scene colors ── */

export const CANVAS_BG = 0x0b0b1a;
export const GRID_COLOR = 0x1a1a2e;
export const GRID_LINE_ALPHA = 0.2;
export const BLOCKED_TILE_COLOR = 0x2a0e1e;

/* ── Remote entity interpolation ── */

/** Exponential lerp speed (higher = faster convergence). */
export const REMOTE_LERP_SPEED = 12;

/** Below this delta (tiles) snap to target to stop asymptotic drift. */
export const REMOTE_SNAP_THRESHOLD = 0.01;

/** Above this distance (tiles) snap instantly (teleport / initial spawn). */
export const REMOTE_SNAP_DISTANCE = 4;

/* ── Walk animation ── */

/** Vertical bounce amplitude in pixels during walk. */
export const WALK_BOUNCE_PX = 1.5;

/** Full walk-bounce cycle duration in ms. */
export const WALK_CYCLE_MS = 200;

/* ── Bump animation (blocked-move feedback) ── */

/** Max pixel displacement in the blocked direction. */
export const BUMP_DISTANCE_PX = 3;

/** Total bump animation duration in ms. */
export const BUMP_DURATION_MS = 120;

/* ── Minimap ── */

/** Minimap canvas resolution in pixels (square). */
export const MINIMAP_PX = 220;

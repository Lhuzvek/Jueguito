/**
 * General gameplay constants — shared between client and server.
 *
 * Movement, chat, tick rate, and spawn defaults live here.
 * Combat balance is in combat.ts.
 */

/** Duration of one tile-step in ms. Defines authoritative movement speed. */
export const MOVE_STEP_MS = 180;

/** Maximum chat message length (characters). Validated on both sides. */
export const CHAT_MAX_LENGTH = 200;

/** Server simulation tick rate sent in game.spawn payload. */
export const TICK_RATE = 20;

/** Default heading for spawned characters (SOUTH = 2). */
export const INITIAL_HEADING = 2;

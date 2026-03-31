/**
 * Dev/admin runtime balance tuning over WebSocket (alpha).
 * Snapshot matches server in-memory config; JWT `sub` must equal {@link DEV_ADMIN_ACCOUNT_ID}.
 */
import { z } from "zod";

/** Same `accountId` as mock user `admin` in game-server config (`sub` in JWT). */
export const DEV_ADMIN_ACCOUNT_ID = "account-admin-1";

const positiveInt = z.number().int().positive();
const nonnegativeInt = z.number().int().nonnegative();

/** Full authoritative balance state (server ↔ admin client). */
export const adminBalanceSnapshotSchema = z.object({
  meleeDamage: positiveInt.max(50_000),
  meleeCooldownMs: positiveInt.max(120_000),
  potionGlobalLockMs: nonnegativeInt.max(120_000),
  /** Shared tick for channel heal/mana + status sweep + persistent ground zones. */
  channelTickMs: positiveInt.max(10_000),
  channelHealHpPerTick: nonnegativeInt.max(5_000),
  channelManaPerTick: nonnegativeInt.max(5_000),
  manaRegenAmount: nonnegativeInt.max(5_000),
  manaRegenTickMs: positiveInt.max(120_000),
  playerMaxHp: positiveInt.max(1_000_000),
  playerMaxMana: positiveInt.max(1_000_000),
  spellInmoManaCost: nonnegativeInt.max(500_000),
  spellRayoHeladoManaCost: nonnegativeInt.max(500_000),
  spellRayoHeladoDamage: nonnegativeInt.max(500_000),
});

export type AdminBalanceSnapshot = z.infer<typeof adminBalanceSnapshotSchema>;

/** Partial update (all fields optional). */
export const adminBalancePatchSchema = adminBalanceSnapshotSchema.partial();

export type AdminBalancePatch = z.infer<typeof adminBalancePatchSchema>;

export const adminBalanceRequestPayloadSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get") }),
  z.object({ action: z.literal("reset") }),
  z.object({
    action: z.literal("patch"),
    patch: adminBalancePatchSchema,
  }),
]);

export type AdminBalanceRequestPayload = z.infer<typeof adminBalanceRequestPayloadSchema>;

export const adminBalanceResponsePayloadSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    config: adminBalanceSnapshotSchema,
  }),
  z.object({
    ok: z.literal(false),
    code: z.string(),
    message: z.string(),
  }),
]);

export type AdminBalanceResponsePayload = z.infer<typeof adminBalanceResponsePayloadSchema>;

/**
 * Admin runtime CRUD for player classes (in-memory on server, same auth as balance).
 */
import { z } from "zod";
import { playerClassIdSchema } from "./playerClasses.js";

const positiveInt = z.number().int().positive();

/** Editable class stats (id is separate on create). */
export const runtimeClassBodySchema = z.object({
  name: z.string().min(1).max(64),
  maxHp: positiveInt.max(1_000_000),
  maxMana: positiveInt.max(1_000_000),
  meleeDamage: positiveInt.max(50_000),
  magicDamageBonus: z.number().int().min(-5_000).max(5_000),
  canUseRanged: z.boolean(),
  /** Spell ids from global registry this class may equip. */
  allowedSpellIds: z.array(z.string().min(1)).max(40),
});

export type RuntimeClassBody = z.infer<typeof runtimeClassBodySchema>;

export const runtimeClassEntrySchema = runtimeClassBodySchema.extend({
  id: playerClassIdSchema,
});

export type RuntimeClassEntry = z.infer<typeof runtimeClassEntrySchema>;

export const runtimeClassPatchSchema = runtimeClassBodySchema.partial();

export type RuntimeClassPatch = z.infer<typeof runtimeClassPatchSchema>;

export const onlinePlayerClassRowSchema = z.object({
  entityId: z.string().uuid(),
  name: z.string(),
  classId: playerClassIdSchema,
});

export type OnlinePlayerClassRow = z.infer<typeof onlinePlayerClassRowSchema>;

export const playerClassCatalogEntrySchema = z.object({
  id: playerClassIdSchema,
  name: z.string(),
});

export type PlayerClassCatalogEntry = z.infer<typeof playerClassCatalogEntrySchema>;

export const adminClassesRequestPayloadSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({
    action: z.literal("create"),
    id: playerClassIdSchema,
    def: runtimeClassBodySchema,
  }),
  z.object({
    action: z.literal("update"),
    id: playerClassIdSchema,
    patch: runtimeClassPatchSchema,
  }),
  z.object({ action: z.literal("delete"), id: playerClassIdSchema }),
  z.object({
    action: z.literal("assignPlayer"),
    entityId: z.string().uuid(),
    classId: playerClassIdSchema,
  }),
  z.object({ action: z.literal("resetDefaults") }),
]);

export type AdminClassesRequestPayload = z.infer<typeof adminClassesRequestPayloadSchema>;

export const adminClassesSuccessPayloadSchema = z.object({
  ok: z.literal(true),
  classes: z.array(runtimeClassEntrySchema),
  onlinePlayers: z.array(onlinePlayerClassRowSchema),
});

export const adminClassesResponsePayloadSchema = z.discriminatedUnion("ok", [
  adminClassesSuccessPayloadSchema,
  z.object({
    ok: z.literal(false),
    code: z.string(),
    message: z.string(),
  }),
]);

export type AdminClassesResponsePayload = z.infer<typeof adminClassesResponsePayloadSchema>;

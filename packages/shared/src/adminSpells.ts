/**
 * Admin runtime CRUD for spell definitions (in-memory on server, same auth as balance/classes).
 */
import { z } from "zod";

const spellIdRegex = /^[a-z][a-z0-9_]{0,39}$/;

export const spellUiCategorySchema = z.enum(["Daño", "Control", "Soporte", "Área", "Zona"]);

const statusIdSchema = z.enum(["immobilize", "slow"]);
const targetTypeSchema = z.enum(["enemy", "self", "friendly", "ground"]);

const adminRuntimeSpellFieldsSchema = z.object({
  name: z.string().min(1).max(80),
  uiCategory: spellUiCategorySchema,
  description: z.string().max(600).optional(),
  cooldownMs: z.number().int().min(0).max(600_000),
  range: z.number().int().min(0).max(64),
  targetType: targetTypeSchema,
  manaCost: z.number().int().min(0).max(200_000).optional(),
  damage: z.number().int().min(0).max(100_000).optional(),
  radius: z.number().int().min(0).max(32).optional(),
  appliesStatus: statusIdSchema.optional(),
  statusDurationMs: z.number().int().min(0).max(300_000).optional(),
  cleansesDebuffs: z.boolean().optional(),
  spawnsPersistentGroundEffectId: z.string().min(1).max(80).optional(),
});

function refineSpellGround(
  data: z.infer<typeof adminRuntimeSpellFieldsSchema> & { id?: string },
  ctx: z.RefinementCtx,
): void {
  if (data.targetType !== "ground") return;
  if (data.spawnsPersistentGroundEffectId) {
    if (data.damage !== undefined || data.appliesStatus !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Zona persistente: no combines daño/status instantáneo con spawnsPersistentGroundEffectId",
      });
    }
    return;
  }
  if (data.damage === undefined && data.appliesStatus === undefined) {
    ctx.addIssue({
      code: "custom",
      message: "Suelo sin zona persistente: definí daño o estado, o usá spawnsPersistentGroundEffectId",
    });
  }
  if (
    (data.damage !== undefined || data.appliesStatus !== undefined) &&
    data.radius === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Hechizo de suelo instantáneo: radius es obligatorio",
    });
  }
}

/** Cuerpo de hechizo (sin id) — al crear se une con `id`. */
export const adminRuntimeSpellBodySchema =
  adminRuntimeSpellFieldsSchema.superRefine(refineSpellGround);

export type AdminRuntimeSpellBody = z.infer<typeof adminRuntimeSpellBodySchema>;

const spellIdField = z.string().min(1).max(40).regex(spellIdRegex);

export const spellDefWireSchema = z
  .object({ id: spellIdField })
  .merge(adminRuntimeSpellFieldsSchema)
  .superRefine(refineSpellGround);

export type SpellDefWire = z.infer<typeof spellDefWireSchema>;

export const spellCatalogSyncPayloadSchema = z.object({
  spells: z.array(spellDefWireSchema),
});

export type SpellCatalogSyncPayload = z.infer<typeof spellCatalogSyncPayloadSchema>;

export const adminSpellsRequestPayloadSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("resetDefaults") }),
  z.object({ action: z.literal("delete"), id: spellIdField }),
  z.object({
    action: z.literal("create"),
    id: spellIdField,
    def: adminRuntimeSpellBodySchema,
  }),
  z.object({
    action: z.literal("update"),
    id: spellIdField,
    /** Reemplazo completo del cuerpo (mismo id); evita merges ambiguos con JSON. */
    def: adminRuntimeSpellBodySchema,
  }),
]);

export type AdminSpellsRequestPayload = z.infer<typeof adminSpellsRequestPayloadSchema>;

export const adminSpellsSuccessPayloadSchema = z.object({
  ok: z.literal(true),
  spells: z.array(spellDefWireSchema),
});

export const adminSpellsResponsePayloadSchema = z.discriminatedUnion("ok", [
  adminSpellsSuccessPayloadSchema,
  z.object({
    ok: z.literal(false),
    code: z.string(),
    message: z.string(),
  }),
]);

export type AdminSpellsResponsePayload = z.infer<typeof adminSpellsResponsePayloadSchema>;

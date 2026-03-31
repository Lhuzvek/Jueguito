import { z } from "zod";

/** Categorías del panel de debug admin (alpha, sin persistencia). */
export const ADMIN_DEBUG_LOG_CATEGORIES = [
  "combat",
  "status",
  "ground",
  "admin",
  "error",
  "resource",
] as const;

export type AdminDebugLogCategory = (typeof ADMIN_DEBUG_LOG_CATEGORIES)[number];

export const adminDebugLogPayloadSchema = z.object({
  category: z.enum(ADMIN_DEBUG_LOG_CATEGORIES),
  message: z.string(),
  detail: z.string().optional(),
  timestamp: z.string(),
});

export type AdminDebugLogPayload = z.infer<typeof adminDebugLogPayloadSchema>;

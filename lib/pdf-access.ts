import { z } from "zod"
import type { PDFDto } from "@/lib/api/pdfs"

export type AccessLevel = NonNullable<PDFDto["accessLevel"]>

export const ACCESS_LEVELS = ["PUBLIC", "REGISTERED", "PREMIUM"] as const satisfies readonly AccessLevel[]

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
  PUBLIC: "Cualquiera (sin cuenta)",
  REGISTERED: "Con cuenta",
  PREMIUM: "Con plan",
}

// Los mismos límites y valores por defecto que el back.
export const MAX_PREVIEW_PAGES = 20
export const DEFAULT_PREVIEW_PAGES = 3
export const MAX_SUMMARY_LENGTH = 2000

const previewMessage = `Un número entre 0 y ${MAX_PREVIEW_PAGES}`
export const previewPagesSchema = z
  .number({ error: previewMessage })
  .int(previewMessage)
  .min(0, previewMessage)
  .max(MAX_PREVIEW_PAGES, previewMessage)

export const summarySchema = z.string().max(MAX_SUMMARY_LENGTH, `Máximo ${MAX_SUMMARY_LENGTH} caracteres`)

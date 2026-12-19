"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { PDF_KIND_ICONS } from "@/components/pdf-kind-badge"
import { MAX_EXAM_SESSION_LENGTH, PDF_KINDS, type PdfKind } from "@/lib/pdf-kind"

// Texto de cada opción del selector de tipo (#378).
const KIND_OPTION: Record<PdfKind, string> = {
  NOTES: "Apuntes",
  EXERCISES: "Ejercicios resueltos",
  EXAM: "Examen",
}

// Tipo de documento: apuntes, ejercicios resueltos o examen.
export function PdfKindSelect({
  idPrefix,
  kind,
  onKindChange,
  hint,
}: {
  idPrefix: string
  kind: PdfKind
  onKindChange: (kind: PdfKind) => void
  hint?: string
}) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={`${idPrefix}-kind`}>Tipo de documento</Label>
      <Select value={kind} onValueChange={(value) => onKindChange(value as PdfKind)}>
        <SelectTrigger id={`${idPrefix}-kind`} className="w-full cursor-pointer">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PDF_KINDS.map((option) => {
            const Icon = PDF_KIND_ICONS[option]
            return (
              <SelectItem key={option} value={option}>
                <Icon className="size-4" aria-hidden="true" />
                {KIND_OPTION[option]}
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

// Datos de un examen: curso (AAAA-AAAA), convocatoria y si lleva la solución. Los tres son opcionales.
export function ExamFields({
  idPrefix,
  academicYearProps,
  academicYearError,
  examSessionProps,
  examSessionError,
  hasSolutions,
  onHasSolutionsChange,
  compact,
}: {
  idPrefix: string
  academicYearProps: React.ComponentProps<typeof Input>
  academicYearError?: string
  examSessionProps: React.ComponentProps<typeof Input>
  examSessionError?: string
  hasSolutions: boolean
  onHasSolutionsChange: (value: boolean) => void
  // Dentro de la tarjeta de un fichero del lote: etiquetas más discretas.
  compact?: boolean
}) {
  const labelClass = compact ? "text-xs font-normal text-muted-foreground" : undefined
  return (
    <div className="space-y-3 rounded-md border border-dashed p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <Label htmlFor={`${idPrefix}-year`} className={labelClass}>
            Curso académico
          </Label>
          <Input id={`${idPrefix}-year`} inputMode="numeric" placeholder="2024-2025" maxLength={9} autoComplete="off" {...academicYearProps} />
          {academicYearError ? (
            <p className="text-sm text-destructive">{academicYearError}</p>
          ) : (
            <p className="text-xs text-muted-foreground">AAAA-AAAA con años seguidos. Opcional.</p>
          )}
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={`${idPrefix}-session`} className={labelClass}>
            Convocatoria
          </Label>
          <Input
            id={`${idPrefix}-session`}
            placeholder="Ordinaria de enero"
            maxLength={MAX_EXAM_SESSION_LENGTH}
            autoComplete="off"
            {...examSessionProps}
          />
          {examSessionError ? (
            <p className="text-sm text-destructive">{examSessionError}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Texto corto: «Extraordinaria de julio». Opcional.</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch id={`${idPrefix}-solutions`} checked={hasSolutions} onCheckedChange={onHasSolutionsChange} />
        <Label htmlFor={`${idPrefix}-solutions`} className={labelClass}>
          Incluye la solución
        </Label>
      </div>
    </div>
  )
}

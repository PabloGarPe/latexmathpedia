"use client"

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ACCESS_LEVELS, ACCESS_LEVEL_LABELS, MAX_PREVIEW_PAGES, type AccessLevel } from "@/lib/pdf-access"

// Quién puede ver el PDF entero y cuántas páginas se enseñan sin cuenta.
export function PdfVisibilityFields({
  idPrefix,
  accessLevel,
  onAccessLevelChange,
  previewPagesProps,
  previewPagesError,
}: {
  idPrefix: string
  accessLevel: AccessLevel
  onAccessLevelChange: (level: AccessLevel) => void
  previewPagesProps: React.ComponentProps<typeof Input>
  previewPagesError?: string
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <Label htmlFor={`${idPrefix}-access`}>Quién lo ve entero</Label>
        <Select value={accessLevel} onValueChange={(value) => onAccessLevelChange(value as AccessLevel)}>
          <SelectTrigger id={`${idPrefix}-access`} className="w-full cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACCESS_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {ACCESS_LEVEL_LABELS[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor={`${idPrefix}-preview`}>Páginas de vista previa</Label>
        <Input id={`${idPrefix}-preview`} type="number" min={0} max={MAX_PREVIEW_PAGES} {...previewPagesProps} />
        {previewPagesError ? (
          <p className="text-sm text-destructive">{previewPagesError}</p>
        ) : (
          <p className="text-xs text-muted-foreground">0 = sin vista previa. Nunca se enseña el documento entero.</p>
        )}
      </div>
    </div>
  )
}

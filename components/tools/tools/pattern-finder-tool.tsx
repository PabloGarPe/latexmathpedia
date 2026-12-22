"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { normalizeForSearch } from "@/lib/pdf-search"
import { SYMPTOMS, VARIATIONS } from "@/lib/tools/programming/design-symptoms"

const DEFAULTS = { q: "", grupo: "", variar: "" }
const GROUPS = [...new Set(SYMPTOMS.map((s) => s.group))]

export function PatternFinderTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const words = normalizeForSearch(values.q).split(/\s+/).filter(Boolean)
  const rows = useMemo(
    () =>
      SYMPTOMS.filter((s) => (values.grupo === "" || s.group === values.grupo) && words.every((w) => normalizeForSearch(`${s.see} ${s.ask} ${s.to}`).includes(w))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values.q, values.grupo],
  )
  const chosen = VARIATIONS.find((v) => v.vary === values.variar)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Quiero poder cambiar sin rediseñar…" value={values.variar} onChange={(v) => setValue("variar", v)} options={[{ value: "", label: "—" }, ...VARIATIONS.map((v) => ({ value: v.vary, label: v.vary }))]} />
          <TextField label="Lo que veo en el código" value={values.q} onChange={(v) => setValue("q", v)} placeholder="instanceof, switch, new, herencia…" hint="Busca en las descripciones de síntomas." />
          <SelectField label="Tipo de problema" value={values.grupo} onChange={(v) => setValue("grupo", v)} options={[{ value: "", label: "Todos" }, ...GROUPS.map((g) => ({ value: g, label: g }))]} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {chosen && <ResultCard label="Patrón para variar eso" value={chosen.pattern} detail={`Para poder cambiar ${chosen.vary} sin rediseñar el sistema.`} />}
      <DataTable
        caption={`${rows.length} de ${SYMPTOMS.length} síntomas`}
        columns={["En el código veo…", "Lo que decide", "Hacia"]}
        rows={rows.map((s, i) => ({ key: i, cells: [s.see, s.ask || "—", s.to], highlighted: chosen ? s.to.includes(chosen.pattern) : false }))}
      />
      <p className="text-sm text-muted-foreground">Un patrón no hace el sistema flexible en general: lo hace robusto ante un tipo concreto de cambio. Si nada va a cambiar, no hace falta ningún patrón. Fuente: «Del síntoma al patrón» de la chuleta de Diseño del Software.</p>
    </ToolLayout>
  )
}

"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseFormat, signals, suggestPatterns } from "@/lib/tools/programming/user-stories"

const DEFAULTS = { hist: "Como tesorero, quiero gestionar la información de los recibos de los socios y enviarlos al banco para cobrar las cuotas.", crit: "Puedo crear, modificar y eliminar recibos\nEl envío es rápido y correcto\nTambién se pueden exportar a Excel o a PDF" }

export function UserStoryTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const criteria = values.crit.split("\n").map((c) => c.trim()).filter(Boolean)
  const format = useMemo(() => parseFormat(values.hist), [values.hist])
  const sig = useMemo(() => signals(values.hist, criteria), [values.hist, values.crit]) // eslint-disable-line react-hooks/exhaustive-deps
  const patterns = useMemo(() => suggestPatterns(values.hist, criteria), [values.hist, values.crit]) // eslint-disable-line react-hooks/exhaustive-deps
  const formatOk = format.role !== null && format.action !== null && format.benefit !== null
  const big = sig.generic.length + sig.criteriaWithConnectors + (sig.connectors.some((c) => c.count > 1) ? 1 : 0)
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Historia de usuario" value={values.hist} onChange={(v) => setValue("hist", v)} hint="«Como <rol>, quiero <acción> para <beneficio>»." />
          <TextAreaField label="Criterios de aceptación (uno por línea)" value={values.crit} onChange={(v) => setValue("crit", v)} rows={6} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <ResultCard label="Formato de la historia" value={formatOk ? "Completo: rol, acción y beneficio" : "Incompleto"} detail={formatOk ? "Cumple «Como… quiero… para…»." : `Falta: ${[format.role === null && "el rol («Como …»)", format.action === null && "la acción («quiero …»)", format.benefit === null && "el beneficio («para …»)"].filter(Boolean).join(", ")}.`} />
      <StatGrid>
        <Stat label="Rol" value={format.role ?? "—"} />
        <Stat label="Acción" value={format.action ?? "—"} />
        <Stat label="Beneficio" value={format.benefit ?? "—"} />
        <Stat label="Señales de que es grande" value={big} />
      </StatGrid>
      <DataTable
        caption="Señales en el texto"
        columns={["Señal", "Dónde", "Por qué importa"]}
        rows={[
          ...sig.connectors.map((c) => ({ key: `c-${c.word}`, cells: [`«${c.word}» (${c.count})`, "historia o criterios", "Una conjunción suele esconder dos cosas distintas en una."] })),
          ...sig.generic.map((g) => ({ key: `g-${g}`, cells: [`«${g}»`, "historia o criterios", "Palabra genérica: concreta qué se hace exactamente."] })),
        ]}
      />
      {sig.connectors.length === 0 && sig.generic.length === 0 && <p className="text-sm text-muted-foreground">No se han encontrado conjunciones ni palabras genéricas: buena señal.</p>}
      <DataTable caption="Patrones de división que probar, en el orden de la guía" columns={["Patrón", "Pregunta", "Cómo se divide"]} rows={patterns.map((p) => ({ key: p.id, cells: [p.name, p.question, p.hint] }))} />
      <Callout>Una buena historia cumple INVEST: independiente, negociable, valiosa, estimable, pequeña y comprobable. Tras dividir, comprueba que las nuevas historias son parecidas en tamaño (de 1/10 a 1/6 de la velocidad), que alguna aporta valor temprano y que no queda desperdicio. Este análisis es solo por palabras: no entiende el dominio.</Callout>
    </ToolLayout>
  )
}

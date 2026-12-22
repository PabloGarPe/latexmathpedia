"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cohesion, parseClass } from "@/lib/tools/programming/design-metrics"

const DEFAULTS = { clase: "calcularSalario(): horas tarifa\nbonus(): horas tarifa\nimprimirNomina(): formato nombre\nexportarPdf(): formato nombre" }

export function CohesionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseClass(values.clase), [values.clase])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Métodos y atributos que usan" value={values.clase} onChange={(v) => setValue("clase", v)} rows={8} error={parsed.ok ? null : parsed.error} hint="Una línea por método: «método(): atributo1 atributo2». Entre 2 y 20 métodos." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results methods={parsed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ methods }: { methods: Parameters<typeof cohesion>[0] }) {
  const c = useMemo(() => cohesion(methods), [methods])
  const cohesive = c.lcom4 === 1
  return (
    <>
      <ResultCard label="Cohesión de la clase (LCOM4)" value={cohesive ? "Cohesiva: 1 componente" : `${c.lcom4} componentes: conviene dividirla`} detail={cohesive ? "Todos los métodos están conectados por los atributos que comparten." : `Hay ${c.lcom4} grupos de métodos que no comparten ningún atributo: cada uno es una responsabilidad candidata a ser su propia clase (SRP).`} />
      <StatGrid>
        <Stat label="LCOM4 (componentes)" value={c.lcom4} />
        <Stat label="LCOM1 (Chidamber–Kemerer)" value={c.lcom1} />
        <Stat label="LCOM* (Henderson-Sellers)" value={c.lcomHS === null ? "—" : String(c.lcomHS).replace(".", ",")} />
        <Stat label="Pares sin atributos comunes / con" value={`${c.disjointPairs} / ${c.sharingPairs}`} />
      </StatGrid>
      <DataTable caption="Grupos de métodos que podrían ser una clase" columns={["Grupo", "Métodos", "Atributos"]} rows={c.components.map((g, i) => ({ key: i, cells: [String(i + 1), g.join(", "), [...new Set(methods.filter((m) => g.includes(m.name)).flatMap((m) => m.attributes))].join(", ") || "—"] }))} />
      <Callout>LCOM4 cuenta las componentes conexas del grafo método–atributo (1 es lo ideal). LCOM1 resta los pares de métodos que comparten atributos de los que no. LCOM* vale 0 si todos los métodos usan todos los atributos y se acerca a 1 cuando cada uno usa los suyos. Es una medida de síntoma, no un veredicto: una clase con un grupo de métodos sin estado puede estar bien.</Callout>
    </>
  )
}

"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LpChart } from "@/components/tools/lp-chart"
import { LpFields, useLinearProgram, type LpDefaults } from "@/components/tools/lp-form"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { exact, tuple, withDecimal } from "@/lib/tools/optimization/format"
import { analyzeGraphical, pointText } from "@/lib/tools/optimization/graphical"
import type { LinearProgram } from "@/lib/tools/optimization/lp"
import { programTex } from "@/lib/tools/optimization/tex"

const DEFAULTS: LpDefaults = { modo: "max", fo: "3x1 + 5x2", r: "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18", metodo: "dos-fases", regla: "dantzig" }

export function GraphicalLpTool({ initial }: ToolProps) {
  const state = useLinearProgram(DEFAULTS, initial)
  const { reset, program } = state
  const variables = program.ok ? program.value.c.length : 2
  return (
    <ToolLayout
      inputs={
        <>
          <LpFields state={state} maxVariables={2} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {program.ok && variables === 2 ? <Results program={program.value} /> : <InvalidNotice>{program.ok ? "El método gráfico solo sirve con dos variables (x1 y x2)." : undefined}</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ program }: { program: LinearProgram }) {
  const model = useMemo(() => analyzeGraphical(program), [program])
  const maximize = program.sense === "max"
  const best = model.optimum
  const headline =
    model.status === "optimal" && best.length > 0
      ? {
          label: `${maximize ? "Máximo" : "Mínimo"} de z`,
          value: withDecimal(model.objective!),
          detail: best.length === 1 ? `En el vértice ${pointText(best[0])}.` : `En los vértices ${best.map(pointText).join(" y ")}, y en todo el segmento que los une.`,
        }
      : model.status === "unbounded"
        ? { label: "Resultado", value: "No acotado", detail: `La región es ilimitada en la dirección en la que z ${maximize ? "crece" : "decrece"}: desplazar la recta de nivel nunca deja de tocar la región.` }
        : model.status === "infeasible"
          ? { label: "Resultado", value: "Sin solución", detail: "Las restricciones no tienen ningún punto en común con x₁, x₂ ≥ 0: la región factible está vacía." }
          : { label: "Resultado", value: "Sin óptimo", detail: "No se ha podido determinar el óptimo." }

  const name = `Región factible ${model.vertices.length ? "(en naranja, el óptimo; la flecha, hacia donde mejora z)" : "vacía"}`
  return (
    <>
      <ResultCard label={headline.label} value={headline.value} detail={headline.detail} statement={<MathBlock tex={programTex(program)} className="text-sm" />} />
      {model.vertices.length > 0 || program.constraints.length > 0 ? <LpChart model={model} program={program} label={name} /> : null}
      <StatGrid>
        <Stat label="Vértices" value={String(model.vertices.length)} />
        <Stat label="Región" value={model.vertices.length === 0 ? "Vacía" : model.bounded ? "Acotada" : "No acotada"} />
        {model.status === "optimal" && best.length > 0 && <Stat label="Solución" value={tuple([best[0].x, best[0].y])} />}
      </StatGrid>
      {model.status === "optimal" && best.length === 2 && <Callout>La recta de nivel es paralela a una arista de la región: hay infinitos óptimos, todos los puntos del segmento entre los dos vértices.</Callout>}
      {model.status === "optimal" && model.optimumRay && <Callout>La región no está acotada y el óptimo se repite a lo largo de una semirrecta.</Callout>}
      {model.vertices.length > 0 && (
        <DataTable
          caption="Vértices de la región factible y valor de z en cada uno"
          columns={["Vértice", "x₁", "x₂", "z"]}
          rows={model.vertices.map((vertex, i) => ({
            key: i,
            highlighted: best.includes(vertex),
            cells: [`V${i + 1}`, exact(vertex.x), exact(vertex.y), exact(vertex.value)],
          }))}
        />
      )}
    </>
  )
}

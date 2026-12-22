"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LpFields, useLinearProgram, type LpDefaults } from "@/components/tools/lp-form"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import type { Fraction } from "@/lib/tools/algebra/fraction"
import { basicSolutions, optimalBasis, sensitivity, standardForm, type Range } from "@/lib/tools/optimization/basic-solutions"
import { exact, tuple } from "@/lib/tools/optimization/format"
import type { LinearProgram } from "@/lib/tools/optimization/lp"

const DEFAULTS: LpDefaults = { modo: "max", fo: "3x1 + 5x2", r: "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18", metodo: "dos-fases", regla: "dantzig" }

export function SensitivityTool({ initial }: ToolProps) {
  const state = useLinearProgram(DEFAULTS, initial)
  return (
    <ToolLayout
      inputs={
        <>
          <LpFields state={state} />
          <ToolActions onReset={state.reset} />
        </>
      }
    >
      {state.program.ok ? <Results program={state.program.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const range = (r: Range) => `${r.lo ? exact(r.lo) : "−∞"} ≤ · ≤ ${r.hi ? exact(r.hi) : "+∞"}`

function Results({ program }: { program: LinearProgram }) {
  const sf = useMemo(() => standardForm(program), [program])
  const found = useMemo(() => {
    const r = basicSolutions(sf)
    if ("error" in r) return { error: r.error }
    const best = optimalBasis(sf, r.solutions)
    if (!best) return { error: "No hay base óptima: el programa es infactible, no está acotado o tiene una solución degenerada sin base dual factible." }
    return { best, s: sensitivity(sf, best.basis)! }
  }, [sf])
  if ("error" in found) return <InvalidNotice>{found.error}</InvalidNotice>
  const { best, s } = found
  const label = (value: Fraction) => exact(value)
  return (
    <>
      <ResultCard label="Solución óptima" value={`z* = ${label(s.objective)} en ${tuple(best.best.point)}`} detail={`Base óptima {${s.basis.map((j) => sf.names[j]).join(", ")}}. Los análisis valen mientras la base siga siendo óptima.`} />
      <DataTable
        caption="Términos independientes bᵢ: precio sombra y rango de validez"
        columns={["Restricción", "Valor actual", "Precio sombra", "Rango en el que vale"]}
        rows={program.constraints.map((k, i) => ({ key: i, cells: [`${i + 1}`, label(k.b), label(s.shadow[i]), range(s.rhsRanges[i])], highlighted: s.shadow[i].n !== BigInt(0) }))}
      />
      <DataTable
        caption="Coeficientes de la función objetivo cⱼ: rango de optimalidad"
        columns={["Variable", "Valor actual", "En la base", "Rango que mantiene la base"]}
        rows={program.c.map((c, j) => ({ key: j, cells: [`x${j + 1}`, label(c), s.basis.includes(j) ? "Sí" : "No", range(s.costRanges[j])] }))}
      />
      <DataTable caption="Costes reducidos de cada variable" columns={["Variable", "Coste reducido", "Valor en el óptimo"]} rows={sf.names.map((name, j) => ({ key: j, cells: [name, label(s.reduced[j]), label(s.x[j])] }))} />
      <Callout>El precio sombra de una restricción es cuánto mejora z* por cada unidad más de su lado derecho (es la variable dual). Si bᵢ se mueve dentro de su rango, z* cambia linealmente con esa pendiente; fuera, la base cambia. Si c_j sale de su rango, otra solución pasa a ser óptima.</Callout>
    </>
  )
}

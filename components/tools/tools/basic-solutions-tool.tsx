"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LpFields, useLinearProgram, type LpDefaults } from "@/components/tools/lp-form"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { basicSolutions, optimalBasis, standardForm } from "@/lib/tools/optimization/basic-solutions"
import { exact, tuple } from "@/lib/tools/optimization/format"
import type { LinearProgram } from "@/lib/tools/optimization/lp"

const DEFAULTS: LpDefaults = { modo: "max", fo: "3x1 + 5x2", r: "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18", metodo: "dos-fases", regla: "dantzig" }

export function BasicSolutionsTool({ initial }: ToolProps) {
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

function Results({ program }: { program: LinearProgram }) {
  const sf = useMemo(() => standardForm(program), [program])
  const result = useMemo(() => basicSolutions(sf), [sf])
  if ("error" in result) return <InvalidNotice>{result.error}</InvalidNotice>
  const { solutions } = result
  const feasible = solutions.filter((s) => s.feasible)
  const best = optimalBasis(sf, solutions)
  const basisText = (basis: number[]) => `{${basis.map((j) => sf.names[j]).join(", ")}}`
  return (
    <>
      <ResultCard
        label="Óptimo entre los puntos extremos"
        value={best ? `${exact(best.best.objective)} en ${tuple(best.best.point)}` : feasible.length === 0 ? "Sin soluciones básicas factibles" : "Sin óptimo en un vértice"}
        detail={best ? `Base óptima ${basisText(best.basis)}. Si hay soluciones factibles y el óptimo existe, se alcanza en un punto extremo.` : "La región es vacía o la función objetivo no está acotada en ella."}
      />
      <StatGrid>
        <Stat label="Variables (con holguras)" value={sf.names.length} />
        <Stat label="Soluciones básicas" value={solutions.length} />
        <Stat label="Factibles = puntos extremos" value={feasible.length} />
        <Stat label="Degeneradas" value={feasible.filter((s) => s.degenerate).length} />
      </StatGrid>
      <DataTable
        caption="Todas las soluciones básicas"
        columns={["Base", `Valores de ${sf.names.join(", ")}`, "Factible", "Tipo", "Valor de z"]}
        rows={solutions.map((s, i) => ({
          key: i,
          cells: [basisText(s.basis), tuple(s.x), s.feasible ? "Sí" : "No", s.feasible ? (s.degenerate ? "Degenerada" : "No degenerada") : "Cae fuera", exact(s.objective)],
          highlighted: best?.best === s,
        }))}
      />
      <Callout>Con n variables y m restricciones se eligen m columnas como base (hay como mucho C(n, m) bases), se resuelve B·x_B = b y se pone a cero el resto. Si x_B ≥ 0 es factible y corresponde a un vértice del poliedro; una base degenerada tiene alguna variable básica nula.</Callout>
    </>
  )
}

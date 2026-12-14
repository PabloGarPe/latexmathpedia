"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LpFields, useLinearProgram, type LpDefaults } from "@/components/tools/lp-form"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { SimplexTables } from "@/components/tools/simplex-tableau"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { isZero } from "@/lib/tools/algebra/fraction"
import { exact, tuple, withDecimal } from "@/lib/tools/optimization/format"
import { complementarySlackness, solveDual } from "@/lib/tools/optimization/dual"
import type { LinearProgram } from "@/lib/tools/optimization/lp"
import { solveSimplex } from "@/lib/tools/optimization/simplex"
import { dualTex, programTex } from "@/lib/tools/optimization/tex"

const DEFAULTS: LpDefaults = { modo: "max", fo: "3x1 + 5x2", r: "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18", metodo: "dos-fases", regla: "dantzig" }

const SIGN_TEXT = { ge0: "≥ 0", le0: "≤ 0", free: "libre" } as const

export function DualTool({ initial }: ToolProps) {
  const state = useLinearProgram(DEFAULTS, initial)
  const { reset, program, method, rule } = state
  return (
    <ToolLayout
      inputs={
        <>
          <LpFields state={state} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {program.ok ? <Results program={program.value} method={method} rule={rule} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ program, method, rule }: { program: LinearProgram; method: "two-phase" | "big-m"; rule: "dantzig" | "bland" }) {
  const options = useMemo(() => ({ method, rule }), [method, rule])
  const primal = useMemo(() => solveSimplex(program, options), [program, options])
  const solved = useMemo(() => solveDual(program, options), [program, options])
  const { dual, result } = solved
  const both = primal.status === "optimal" && result.status === "optimal" && solved.y && primal.x
  const rows = useMemo(() => (both ? complementarySlackness(program, dual, primal.x!, solved.y!) : []), [both, program, dual, primal.x, solved.y])

  const headline = both
    ? { label: "Valor óptimo (primal = dual)", value: withDecimal(solved.objective!), detail: `y* = ${tuple(solved.y!)} (variables del dual) y x* = ${tuple(primal.x!)} (variables del primal).` }
    : primal.status === "unbounded"
      ? { label: "Resultado", value: "Primal no acotado", detail: "Si el primal no está acotado, el dual no tiene solución factible." }
      : primal.status === "infeasible"
        ? { label: "Resultado", value: "Primal infactible", detail: result.status === "unbounded" ? "El dual no está acotado." : "El dual también es infactible." }
        : { label: "Resultado", value: result.status === "optimal" ? withDecimal(solved.objective!) : "Sin óptimo", detail: "El símplex no ha terminado: prueba con la regla de Bland." }

  return (
    <>
      <ResultCard
        label={headline.label}
        value={headline.value}
        detail={headline.detail}
        statement={
          <div className="space-y-1.5 text-sm">
            <div>Primal</div>
            <MathBlock tex={programTex(program)} />
            <div className="pt-1">Dual</div>
            <MathBlock tex={dualTex(dual)} />
          </div>
        }
      />
      {both && (
        <StatGrid>
          <Stat label="Óptimo del primal" value={exact(primal.objective!)} />
          <Stat label="Óptimo del dual" value={exact(solved.objective!)} />
          <Stat label="Variables duales y*" value={tuple(solved.y!)} />
          <Stat label="Signos de y" value={dual.signs.map((kind, i) => `y${i + 1} ${SIGN_TEXT[kind]}`).join(", ")} />
        </StatGrid>
      )}
      {!both && <StatGrid><Stat label="Signos de y" value={dual.signs.map((kind, i) => `y${i + 1} ${SIGN_TEXT[kind]}`).join(", ")} /></StatGrid>}
      {result.status === "optimal" && dual.signs.some((kind) => kind !== "ge0") && (
        <Callout>
          Hay variables duales con otro signo: se resuelve con el cambio y = −y′ (si es ≤ 0) o y = y⁺ − y⁻ (si es libre), todas las variables nuevas ≥ 0, y se deshace al final.
        </Callout>
      )}
      {rows.length > 0 && (
        <DataTable
          caption="Holguras complementarias: cada variable por la holgura de su restricción asociada vale 0"
          columns={["Variable", "Valor", "Holgura de la restricción asociada", "Producto"]}
          rows={rows.map((row) => ({
            key: row.label,
            highlighted: !row.satisfied,
            cells: [row.label.replace(/(\d+)/, (d) => [...d].map((c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)]).join("")), exact(row.value), exact(row.slack), isZero(row.slack) || isZero(row.value) ? "0" : "≠ 0"],
          }))}
        />
      )}
      <Steps title="Ver el símplex del dual">
        {result.steps.length > 0 ? <SimplexTables result={result} /> : <p>No hay tablas.</p>}
        <p className="text-muted-foreground">Programa dual escrito con variables no negativas, resuelto con el mismo símplex.</p>
      </Steps>
    </>
  )
}

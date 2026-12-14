"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LpFields, useLinearProgram, type LpDefaults } from "@/components/tools/lp-form"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { SimplexTables } from "@/components/tools/simplex-tableau"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { exact, tuple, withDecimal } from "@/lib/tools/optimization/format"
import type { LinearProgram } from "@/lib/tools/optimization/lp"
import { solveSimplex, prettyName, type PivotRule, type SimplexMethod } from "@/lib/tools/optimization/simplex"
import { programTex, standardFormTex } from "@/lib/tools/optimization/tex"

const DEFAULTS: LpDefaults = { modo: "min", fo: "2x1 + 3x2", r: "x1 + x2 >= 4\nx1 + 3x2 >= 6", metodo: "dos-fases", regla: "dantzig" }


export function SimplexTool({ initial }: ToolProps) {
  const state = useLinearProgram(DEFAULTS, initial)
  const { reset, program, method, rule } = state
  return (
    <ToolLayout
      inputs={
        <>
          <LpFields state={state} withMethod />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {program.ok ? <Results program={program.value} method={method} rule={rule} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ program, method, rule }: { program: LinearProgram; method: SimplexMethod; rule: PivotRule }) {
  const result = useMemo(() => solveSimplex(program, { method, rule }), [program, method, rule])
  const standard = useMemo(() => standardFormTex(program, result.flipped, method), [program, result.flipped, method])
  const maximize = program.sense === "max"
  const methodName = result.method === "simple" ? "Símplex" : result.method === "two-phase" ? "Dos fases" : "Big M"
  const variable = (name: string) => prettyName(name)

  const headline =
    result.status === "optimal"
      ? { label: `${maximize ? "Máximo" : "Mínimo"} de z`, value: withDecimal(result.objective!), detail: `En x* = ${tuple(result.x!)}.` }
      : result.status === "unbounded"
        ? {
            label: "Resultado",
            value: "No acotado",
            detail: `${maximize ? "z crece" : "z decrece"} sin límite al aumentar ${variable(result.unboundedVariable ?? "x")}: su columna no tiene ningún elemento positivo.`,
          }
        : result.status === "infeasible"
          ? { label: "Resultado", value: "Sin solución", detail: "Las restricciones son incompatibles: la región factible está vacía." }
          : result.status === "cycling"
            ? { label: "Resultado", value: "El método cicla", detail: "Una base se repite. Elige la regla de Bland para que no pueda ciclar." }
            : { label: "Resultado", value: "Demasiadas iteraciones", detail: "Se ha superado el límite de iteraciones; prueba con la regla de Bland." }

  const slacks = result.slacks.flatMap((value, i) => (value === null ? [] : [`${variable(`s${i + 1}`)} = ${exact(value)}`]))
  const tableCount = result.steps.length

  return (
    <>
      <ResultCard label={headline.label} value={headline.value} detail={headline.detail} statement={<MathBlock tex={programTex(program)} className="text-sm" />} />

      {result.status === "optimal" && (
        <StatGrid>
          <Stat label="Solución óptima" value={tuple(result.x!)} />
          <Stat label="Holguras y excesos" value={slacks.length ? slacks.join(", ") : "—"} />
          <Stat label="Método" value={methodName} />
          <Stat label="Pivotes" value={String(result.pivots)} />
        </StatGrid>
      )}

      {result.method !== "simple" && (
        <Callout>
          {result.method === "two-phase"
            ? "Hay restricciones ≥ o =, que no dan una base inicial: se resuelve primero la fase 1 (minimizar la suma W de las artificiales) y, si W = 0, la fase 2 con la función original."
            : "Hay restricciones ≥ o =, que no dan una base inicial: las variables artificiales entran con una penalización M muy grande en la función objetivo, que las empuja a salir de la base."}
        </Callout>
      )}
      {result.flipped.some(Boolean) && (
        <Callout>
          Se ha multiplicado por −1 la restricción {result.flipped.flatMap((flip, i) => (flip ? [i + 1] : [])).join(", ")} para que su término independiente sea no negativo (y cambia el sentido de la desigualdad).
        </Callout>
      )}
      {result.redundantRows.length > 0 && (
        <Callout tone="warning">
          La restricción {result.redundantRows.join(", ")} es combinación de las demás (redundante): su fila quedó de ceros en la fase 1 y se elimina.
        </Callout>
      )}
      {result.status === "optimal" && result.degenerateAtEnd.length > 0 && (
        <Callout tone="warning">
          Solución degenerada: {result.degenerateAtEnd.map(variable).join(", ")} está en la base con valor 0. Puede haber pivotes que no mejoren z (con la regla de Bland no hay ciclado).
        </Callout>
      )}
      {result.status === "optimal" && result.alternative && (
        <Callout>
          {result.alternative.ray ? (
            <>Hay infinitos óptimos: {variable(result.alternative.variable)} no está en la base, su coste reducido es 0 y no tiene elementos positivos, así que el valor óptimo se mantiene a lo largo de una semirrecta.</>
          ) : (
            <>
              Óptimos múltiples: el coste reducido de {variable(result.alternative.variable)} es 0 estando fuera de la base. Haciéndola entrar se llega a otro vértice óptimo, {tuple(result.alternative.x)}, y todo el segmento entre ambos es óptimo.
            </>
          )}
        </Callout>
      )}

      <h2 className="sr-only">Tablas del símplex</h2>
      <SimplexTables result={result} />
      <p className="text-xs text-muted-foreground">
        {tableCount} {tableCount === 1 ? "tabla" : "tablas"}. Entra la columna con el coste reducido más negativo{rule === "bland" ? " (en la regla de Bland, la de menor índice con coste negativo)" : ""}; sale la fila de menor cociente b ÷ elemento (solo con elementos positivos).
        {result.method === "big-m" ? " M es un número positivo tan grande como haga falta: en los costes reducidos manda el término en M." : ""}
      </p>

      <Steps title="Ver la forma estándar">
        <p>Se añade una variable de holgura (+s) a cada ≤, una de exceso (−s) y una artificial (+a) a cada ≥, y una artificial a cada =:</p>
        <MathBlock tex={`\\begin{aligned}&${standard.objective}\\\\ &\\text{s. a:}\\\\ ${standard.rows.join("\\\\ ")}\\end{aligned}`} />
        <p className="text-muted-foreground">Todas las variables, incluidas las de holgura, exceso y artificiales, son no negativas.</p>
      </Steps>
    </>
  )
}

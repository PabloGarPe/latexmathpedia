"use client"

import { DataTable } from "@/components/tools/data-table"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { formatNumber } from "@/lib/tools/format"
import { aitken, convergenceTable, estimatedOrder, refineRoot, steffensen } from "@/lib/tools/numeric/convergence"
import type { CompiledFunction } from "@/lib/tools/numeric/expression"
import { bisection, falsePosition, fixedPoint, newton, secant, type RootMethod, type RootOptions, type RootResult } from "@/lib/tools/numeric/roots"

const NAMES: Record<RootMethod, string> = {
  biseccion: "Bisección",
  "falsa-posicion": "Falsa posición",
  newton: "Newton",
  secante: "Secante",
  "punto-fijo": "Punto fijo",
  aitken: "Aitken Δ²",
  steffensen: "Steffensen",
}

export type Starts = { a: number; b: number; x0: number; x1: number }

// Los métodos que resuelven la misma ecuación que el elegido, con los mismos datos de partida.
function comparison(method: RootMethod, fn: CompiledFunction, starts: Starts, options: RootOptions): { results: RootResult[]; from: string } {
  const { a, b, x0, x1 } = starts
  if (method === "punto-fijo" || method === "aitken" || method === "steffensen") {
    return {
      results: [fixedPoint(fn.withDerivative, x0, options), aitken(fn.value, x0, options), steffensen(fn.value, x0, options)],
      from: `x₀ = ${formatNumber(x0)}`,
    }
  }
  if (method === "biseccion" || method === "falsa-posicion") {
    return {
      results: [bisection(fn.value, a, b, options), falsePosition(fn.value, a, b, options), secant(fn.value, a, b, options), newton(fn.withDerivative, (a + b) / 2, options)],
      from: `[${formatNumber(a)}, ${formatNumber(b)}]; Newton desde el punto medio`,
    }
  }
  const second = method === "secante" ? x1 : x0 + 0.5
  return { results: [newton(fn.withDerivative, x0, options), secant(fn.value, x0, second, options)], from: `x₀ = ${formatNumber(x0)}; la secante con x₁ = ${formatNumber(second)}` }
}

export function RootsConvergence({ method, fn, result, starts, options }: { method: RootMethod; fn: CompiledFunction; result: RootResult; starts: Starts; options: RootOptions }) {
  const usesG = method === "punto-fijo" || method === "aitken" || method === "steffensen"
  const equation = usesG ? (x: number) => fn.value(x) - x : fn.value
  if (result.root == null) return null
  // La referencia para el error: la raíz del método afinada hasta el redondeo.
  const reference = refineRoot(equation, result.root)
  const table = convergenceTable(result.iterates, reference)
  const last = estimatedOrder(table)
  const { results, from } = comparison(method, fn, starts, options)
  const solved = results.filter((item) => item.root != null)

  return (
    <>
      <DataTable
        caption={`Error frente a x* ≈ ${formatNumber(reference, 12)}, orden estimado p y constante asintótica C = eₖ₊₁/eₖᵖ`}
        columns={["k", "xₖ", "eₖ = |xₖ − x*|", "p", "C"]}
        rows={table.map((row) => ({
          key: row.k,
          highlighted: row.k === last?.k,
          cells: [row.k, formatNumber(result.iterates[row.k], 10), formatNumber(row.error, 3), row.order == null ? "—" : formatNumber(row.order, 3), row.constant == null ? "—" : formatNumber(row.constant, 3)],
        }))}
      />
      <DataTable
        caption={`Comparación con los mismos datos (${from})`}
        columns={["Método", "Iteraciones", "Raíz", "Orden estimado"]}
        rows={results.map((item) => {
          const order = item.root == null ? null : estimatedOrder(convergenceTable(item.iterates, refineRoot(equation, item.root)))
          return {
            key: item.method,
            highlighted: item.method === method,
            cells: [
              NAMES[item.method],
              item.rows.length,
              item.root == null ? "no converge" : `${formatNumber(item.root, 10)}${item.converged ? "" : " (sin llegar a la tolerancia)"}`,
              order?.order == null ? "—" : formatNumber(order.order, 3),
            ],
          }
        })}
      />
      {solved.length > 0 && (
        <PlotChart
          yLog
          label="Error de cada método frente al número de iteración, en escala logarítmica"
          xLabel="iteración k"
          series={solved.map((item, i) => ({
            label: NAMES[item.method],
            markers: true,
            ...SERIES_STYLES[i % SERIES_STYLES.length],
            points: item.iterates.map((x, k) => ({ x: k, y: Math.abs(x - refineRoot(equation, item.root!)) })),
          }))}
        />
      )}
    </>
  )
}

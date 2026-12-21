"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import {
  ALGORITHMS,
  countOperations,
  estimateTime,
  exactCount,
  LEADING_TERM,
  MAX_COFACTOR_N,
  recurrence,
  totalOps,
  type Algorithm,
} from "@/lib/tools/numeric/op-count"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const OPTIONS = ALGORITHMS.map((value) => ({ value, label: LEADING_TERM[value].name }))
const DEFAULTS = { alg: "lu", n: "6", nt: "20", gflops: "10" }
const MAX_N = 64

// 1 234 567 con espacios duros; con más de 15 cifras, en notación científica.
function count(value: number): string {
  if (!Number.isFinite(value)) return "—"
  if (value >= 1e15) return formatNumber(value, 4)
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
}

export function AlgorithmCostTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm: Algorithm = ALGORITHMS.find((item) => item === values.alg) ?? "lu"
  const limit = algorithm === "determinante" ? MAX_COFACTOR_N : MAX_N
  const n = parseIntegerIn(values.n, "n", 1, limit)
  const target = parseIntegerIn(values.nt, "n", 1, 1000)
  const speed = parsePositive(values.gflops, "La velocidad")

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => setValue("alg", v)} options={OPTIONS} />
          <NumberField label={`Tamaño n (se ejecuta de verdad, hasta ${limit})`} value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint={algorithm === "determinante" ? "El determinante por menores cuesta n! operaciones: por eso el límite es pequeño." : "Matriz de n×n de ejemplo, simétrica definida positiva para que todos los algoritmos funcionen sin pivoteo."} />
          <NumberField label="n para estimar el tiempo" value={values.nt} onChange={(v) => setValue("nt", v)} error={target.ok ? null : target.error} hint="Aquí no se ejecuta: se usa la fórmula exacta." />
          <NumberField label="Velocidad (GFLOPS)" value={values.gflops} onChange={(v) => setValue("gflops", v)} error={speed.ok ? null : speed.error} hint="Mil millones de operaciones por segundo." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && target.ok && speed.ok ? <Results algorithm={algorithm} n={n.value} target={target.value} gflops={speed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ algorithm, n, target, gflops }: { algorithm: Algorithm; n: number; target: number; gflops: number }) {
  const counter = countOperations(algorithm, n)
  const total = totalOps(counter)
  const leading = LEADING_TERM[algorithm]
  const exact = exactCount(algorithm, n)
  const sizes = [2, 4, 8, 16, 32, 64].filter((size) => algorithm !== "determinante" || size <= MAX_COFACTOR_N)
  const growth = (algorithm === "determinante" ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : sizes).map((size) => {
    const operations = totalOps(countOperations(algorithm, size))
    return { size, operations, term: leading.value(size) }
  })

  return (
    <>
      <ResultCard
        label={`Operaciones de «${leading.name}» para n = ${n}`}
        value={count(total)}
        detail={`${counter.add} sumas o restas, ${counter.mul} productos, ${counter.div} divisiones y ${counter.sqrt} raíces cuadradas. Contadas ejecutando el algoritmo.`}
        statement={<MathBlock tex={`\\text{término principal: }${leading.tex}=${formatNumber(leading.value(n), 5)}`} />}
      />
      <StatGrid>
        <Stat label="Fórmula exacta" value={count(exact)} />
        <Stat label="Contadas = fórmula" value={total === exact ? "Sí" : "No"} />
        <Stat label="Contadas / término principal" value={formatNumber(total / leading.value(n), 4)} />
      </StatGrid>
      <DataTable
        caption={`Cómo se acerca al término principal ${leading.name} al crecer n (el cociente tiende a 1)`}
        columns={["n", "Operaciones", "Término principal", "Cociente"]}
        rows={growth.map((row) => ({ key: row.size, highlighted: row.size === n, cells: [row.size, count(row.operations), count(row.term), formatNumber(row.operations / row.term, 4)] }))}
      />
      <PlotChart
        xLog
        yLog
        label="Operaciones frente al tamaño n, en escala logarítmica en los dos ejes"
        xLabel="n"
        series={[
          { label: "Contadas", markers: true, ...SERIES_STYLES[0], points: growth.map((row) => ({ x: row.size, y: row.operations })) },
          { label: `Término principal ${leading.name}`, dash: "5 4", ...SERIES_STYLES[1], points: growth.map((row) => ({ x: row.size, y: row.term })) },
        ]}
      />
      <TimeTable target={target} gflops={gflops} />
      {algorithm === "determinante" && <Recurrence />}
      <Steps title="Cómo se cuenta">
        <p>El contador suma una operación cada vez que el algoritmo hace una suma o resta, un producto, una división o una raíz.</p>
        <MathBlock tex="\text{LU: }\sum_{k=1}^{n-1}(n-k)\big(2(n-k)+1\big)=\tfrac{n(n-1)(4n+1)}{6}\sim\tfrac23n^3" />
        <MathBlock tex="\text{LDL}^T:\ \tfrac{n(n-1)(n+4)}{3}\sim\tfrac13n^3,\qquad \text{Cholesky: } n^3-\tfrac{n(n-1)(4n+1)}{6}\sim\tfrac13n^3" />
        <MathBlock tex="\text{QR (Gram-Schmidt, } m\times n):\ \sim2mn^2" />
      </Steps>
    </>
  )
}

function TimeTable({ target, gflops }: { target: number; gflops: number }) {
  const rows = ALGORITHMS.map((algorithm) => {
    const operations = exactCount(algorithm, target)
    return { algorithm, operations, time: estimateTime(operations, gflops) }
  })
  return (
    <DataTable
      caption={`Tiempo estimado con n = ${target} a ${formatNumber(gflops, 4)} GFLOPS (operaciones ÷ velocidad)`}
      columns={["Algoritmo", "Operaciones", "Tiempo"]}
      rows={rows.map((row) => ({ key: row.algorithm, highlighted: row.algorithm === "determinante", cells: [LEADING_TERM[row.algorithm].name, count(row.operations), row.time.text] }))}
    />
  )
}

function Recurrence() {
  const rows = Array.from({ length: 10 }, (_, i) => i + 1).map((n) => ({ n, t: recurrence(n), e: Math.E * factorial(n) }))
  return (
    <>
      <MathBlock tex="T(1)=0,\qquad T(n)=n\,T(n-1)+2n-1\ \Longrightarrow\ T(n)=n!\sum_{k=2}^{n}\frac{2k-1}{k!}\sim e\cdot n!" />
      <DataTable
        caption="La recurrencia del determinante por menores frente a e·n!"
        columns={["n", "T(n)", "e·n!"]}
        rows={rows.map((row) => ({ key: row.n, cells: [row.n, count(row.t), count(row.e)] }))}
      />
    </>
  )
}

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

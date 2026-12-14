"use client"

import { DataTable } from "@/components/tools/data-table"
import { FunctionChart } from "@/components/tools/function-chart"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { fractionText, fractionTex, parseFraction, toNumber } from "@/lib/tools/algebra/fraction"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { referenceIntegral } from "@/lib/tools/numeric/integration"
import { applyRule, cotesRule, cotesWeights, degreeOfPrecision, romberg } from "@/lib/tools/numeric/newton-cotes"

type Problem = { fn: (x: number) => number; tex: string; a: number; b: number }

const integralTex = ({ tex, a, b }: Problem) => `\\int_{${texNumber(a)}}^{${texNumber(b)}}${tex}\\,dx`

export function CotesResults({ problem, nodes, open }: { problem: Problem; nodes: number; open: boolean }) {
  const { fn, a, b } = problem
  const rule = cotesRule(nodes, open, a, b)
  const weights = cotesWeights(nodes, open)
  const value = applyRule(rule, fn)
  const reference = referenceIntegral(fn, a, b)
  const precision = degreeOfPrecision(rule, a, b)
  const sum = rule.reduce((total, node) => total + Math.abs(node.weight), 0)
  const negative = rule.some((node) => node.weight < 0)
  const h = (b - a) / (open ? nodes + 1 : nodes - 1)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={integralTex(problem)} />}
        label={`Newton-Cotes ${open ? "abierta" : "cerrada"} de ${nodes} ${nodes === 1 ? "nodo" : "nodos"}`}
        value={formatNumber(value, 10)}
        detail={`h = ${formatNumber(h)} · error ${formatNumber(Math.abs(value - reference), 3)}`}
      />
      <StatGrid>
        <Stat label="Grado de precisión" value={String(precision.degree)} />
        <Stat label="Σ|wᵢ| (con pesos positivos valdría b − a)" value={formatNumber(sum, 6)} />
        <Stat label="Valor de referencia" value={formatNumber(reference, 10)} />
      </StatGrid>
      {negative && <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">Hay pesos negativos: la fórmula amplifica los errores de los valores de f y por eso no conviene subir el número de nodos.</p>}
      <DataTable
        caption="Nodos y pesos; el peso es h por la fracción exacta"
        columns={["i", "xᵢ", "wᵢ / h", "wᵢ", "f(xᵢ)"]}
        rows={rule.map((node, i) => ({ key: i, cells: [i, formatNumber(node.x), fractionText(weights[i]), formatNumber(node.weight, 8), formatNumber(fn(node.x), 8)] }))}
      />
      <FunctionChart fn={fn} domain={[a - (b - a) * 0.08, b + (b - a) * 0.08]} points={rule.map((node) => ({ x: node.x, y: fn(node.x) }))} label="Función y nodos de la fórmula" />
      <Steps>
        <MathBlock tex={`w_i=\\int_a^b L_i(x)\\,dx,\\qquad x_i=a+${open ? "(i+1)" : "i"}h,\\quad h=\\frac{b-a}{${open ? nodes + 1 : nodes - 1}}`} />
        <MathBlock tex={`\\int_a^b f\\approx h\\left(${weights.map((w, i) => `${i ? "+" : ""}\\left(${fractionTex(w)}\\right)f(x_{${i}})`).join("")}\\right)`} />
      </Steps>
    </>
  )
}

export function RombergResults({ problem, levels }: { problem: Problem; levels: number }) {
  const { fn, a, b } = problem
  const table = romberg(fn, a, b, levels)
  const value = table[levels - 1][levels - 1]
  const reference = referenceIntegral(fn, a, b)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={integralTex(problem)} />}
        label={`Romberg R(${levels - 1}, ${levels - 1})`}
        value={formatNumber(value, 12)}
        detail={`${2 ** (levels - 1) + 1} evaluaciones de f · error ${formatNumber(Math.abs(value - reference), 3)}`}
      />
      <DataTable
        caption="Tabla de Romberg: la primera columna es el trapecio con 2ᵏ subintervalos"
        columns={["k", ...table.map((_, j) => `j = ${j}`)]}
        rows={table.map((row, k) => ({ key: k, cells: [k, ...table.map((_, j) => (j <= k ? formatNumber(row[j], 11) : ""))] }))}
      />
      <PlotChart
        yLog
        label="Error del trapecio y de la extrapolación de Romberg al aumentar k"
        xLabel="k"
        series={[
          { label: "Trapecio R(k, 0)", markers: true, ...SERIES_STYLES[1], points: table.map((row, k) => ({ x: k, y: Math.abs(row[0] - reference) })) },
          { label: "Romberg R(k, k)", markers: true, ...SERIES_STYLES[0], points: table.map((row, k) => ({ x: k, y: Math.abs(row[k] - reference) })) },
        ]}
      />
      <Steps>
        <MathBlock tex={"R_{k,j}=R_{k,j-1}+\\frac{R_{k,j-1}-R_{k-1,j-1}}{4^j-1}"} />
      </Steps>
    </>
  )
}

const MAX_FORMULA_NODES = 12

// «-1/sqrt(3) 1»: cada línea, un nodo y su peso, como números o expresiones constantes.
export function parseFormula(text: string): { rule: { x: number; weight: number }[]; error: string | null } {
  const rule: { x: number; weight: number }[] = []
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length > MAX_FORMULA_NODES) return { rule, error: `Como mucho ${MAX_FORMULA_NODES} nodos.` }
  for (const [index, line] of lines.entries()) {
    const values = line.split(/[\s;]+/).map((part) => {
      const exact = parseFraction(part)
      if (exact) return toNumber(exact)
      const compiled = compileFunction(part)
      return compiled.ok && compiled.value.value(0) === compiled.value.value(1) ? compiled.value.value(0) : NaN
    })
    if (values.length !== 2 || !values.every(Number.isFinite)) return { rule, error: `Línea ${index + 1}: escribe el nodo y su peso, sin espacios dentro de cada uno.` }
    rule.push({ x: values[0], weight: values[1] })
  }
  return { rule, error: rule.length === 0 ? "Escribe al menos un nodo con su peso." : null }
}

export function PrecisionResults({ rule, a, b }: { rule: { x: number; weight: number }[]; a: number; b: number }) {
  const check = degreeOfPrecision(rule, a, b)
  const outside = rule.some((node) => node.x < a - 1e-12 || node.x > b + 1e-12)

  return (
    <>
      <ResultCard
        label="Grado de precisión de la fórmula"
        value={check.degree < 0 ? "Ninguno" : String(check.degree)}
        detail={
          check.degree < 0
            ? "Ni siquiera integra las constantes: los pesos no suman b − a."
            : `Exacta para todos los polinomios de grado ≤ ${check.degree} y falla con alguno de grado ${check.degree + 1}. El máximo con ${rule.length} nodos es ${2 * rule.length - 1}.`
        }
      />
      {outside && <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">Algún nodo está fuera de [a, b]: el grado se calcula igual, pero la fórmula evalúa f fuera del intervalo.</p>}
      <DataTable
        caption="Se prueba con los monomios centrados en el punto medio y escalados, p(x) = ((x − c)/r)ᵏ"
        columns={["k", "Integral exacta", "Fórmula", "¿Exacta?"]}
        rows={check.rows.map((row) => ({ key: row.k, highlighted: !row.ok, cells: [row.k, formatNumber(row.exact, 10), formatNumber(row.approx, 10), row.ok ? "Sí" : "No"] }))}
      />
    </>
  )
}

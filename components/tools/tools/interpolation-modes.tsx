"use client"

import { DataTable } from "@/components/tools/data-table"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { polynomialTex } from "@/lib/tools/algebra/eigen"
import { equals, fraction, fractionText, parseFraction, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { evaluateExact, trim } from "@/lib/tools/algebra/polynomial"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { barycentric, hermiteTable, interpolationNodes, maxDifference, newtonCoefficients, nodeQuality, type HermiteNode, type NodeKind } from "@/lib/tools/numeric/interpolation-extra"
import { factorial, maxDerivative, type DifferentiableFunction } from "@/lib/tools/numeric/taylor"

const MAX_HERMITE = 6

// Un número, o una expresión constante («e», «sqrt(2)»), como fracción.
function parseValue(text: string): Fraction | null {
  const exact = parseFraction(text)
  if (exact) return exact
  const compiled = compileFunction(text)
  if (!compiled.ok || compiled.value.value(0) !== compiled.value.value(1)) return null
  const value = compiled.value.value(0)
  return Number.isFinite(value) ? parseFraction(String(value)) : null
}

export function parseHermite(text: string): { nodes: HermiteNode[]; error: string | null } {
  const nodes: HermiteNode[] = []
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length > MAX_HERMITE) return { nodes, error: `Como mucho ${MAX_HERMITE} nodos.` }
  for (const [index, line] of lines.entries()) {
    const parts = line.split(/[\s;]+/).filter(Boolean)
    const values = parts.map(parseValue)
    if (parts.length < 2 || parts.length > 3 || values.some((value) => !value)) return { nodes, error: `Línea ${index + 1}: escribe x, y y, si la tienes, y′.` }
    const [x, y, dy = null] = values as Fraction[]
    if (nodes.some((node) => equals(node.x, x))) return { nodes, error: `Línea ${index + 1}: esa x está repetida.` }
    nodes.push({ x, y, dy })
  }
  return { nodes, error: nodes.length === 0 ? "Hace falta al menos un nodo." : null }
}

const short = (value: Fraction) => {
  const text = fractionText(value)
  return text.length > 14 ? formatNumber(toNumber(value), 8) : text
}

export function HermiteResults({ nodes, x0 }: { nodes: HermiteNode[]; x0: Fraction | null }) {
  const { xs, table } = hermiteTable(nodes)
  const polynomial = trim(newtonCoefficients(xs, table))
  const coefficients = polynomial.map(toNumber)
  const value = (x: number) => coefficients.reduceRight((sum, c) => sum * x + c, 0)
  const points = nodes.map((node) => toNumber(node.x))
  const at = x0 ? toNumber(x0) : null
  const low = Math.min(...points, at ?? Infinity)
  const high = Math.max(...points, at ?? -Infinity)
  const margin = (high - low) * 0.15 || 1
  const from = low - margin
  const to = high + margin
  // Los coeficientes exactos de datos irracionales son fracciones enormes: entonces se ponen decimales.
  const exact = polynomial.every((c) => fractionText(c).length <= 14)
  const tex = exact
    ? polynomialTex(polynomial.length ? polynomial : [fraction(0)], "x")
    : coefficients.map((c, i) => `${c < 0 ? "-" : i ? "+" : ""}${texNumber(Math.abs(c))}${i === 0 ? "" : i === 1 ? "x" : `x^{${i}}`}`).join("")

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`P(x)=${tex}`} />}
        label={x0 ? `P(x₀) en x₀ = ${fractionText(x0)}` : "Grado del polinomio de Hermite"}
        value={x0 ? formatNumber(toNumber(evaluateExact(polynomial, x0)), 10) : String(Math.max(0, polynomial.length - 1))}
        detail={`${xs.length} condiciones: grado como mucho ${xs.length - 1}`}
      />
      <PlotChart
        label="Polinomio de Hermite con los nodos y las tangentes pedidas"
        series={[
          { label: "P(x)", ...SERIES_STYLES[0], points: Array.from({ length: 201 }, (_, i) => ({ x: from + ((to - from) * i) / 200, y: value(from + ((to - from) * i) / 200) })) },
          ...nodes.flatMap((node, i) => {
            if (!node.dy) return []
            const [x, y, slope] = [toNumber(node.x), toNumber(node.y), toNumber(node.dy)]
            const half = (to - from) * 0.08
            return [{ label: `Tangente en x = ${short(node.x)}`, ...SERIES_STYLES[1 + (i % 5)], points: [{ x: x - half, y: y - slope * half }, { x: x + half, y: y + slope * half }] }]
          }),
          { label: "Nodos", className: "fill-foreground", dots: true, points: nodes.map((node) => ({ x: toNumber(node.x), y: toNumber(node.y) })) },
        ]}
      />
      <DataTable
        caption="Diferencias divididas con nodos repetidos (f[x, x] = f′(x)); la primera fila da los coeficientes de Newton"
        columns={["x", "f[xᵢ]", ...table.slice(1).map((_, k) => `Orden ${k + 1}`)]}
        rows={xs.map((x, i) => ({ key: i, cells: [short(x), ...table.map((column) => (column[i] ? short(column[i]) : ""))] }))}
      />
    </>
  )
}

export function ChebyshevResults({ f, a, b, count }: { f: DifferentiableFunction; a: number; b: number; count: number }) {
  const kinds: { kind: NodeKind; label: string }[] = [
    { kind: "equiespaciados", label: "Equiespaciados" },
    { kind: "chebyshev", label: "Chebyshev" },
  ]
  // max |f⁽ⁿ⁾| para la cota del error; NaN si no existe en algún punto.
  const bound = maxDerivative(f, a, b, count)
  const data = kinds.map(({ kind, label }) => {
    const xs = interpolationNodes(kind, a, b, count)
    const p = barycentric(xs, xs.map(f.value))
    const quality = nodeQuality(xs, a, b)
    return { kind, label, xs, p, ...quality, error: maxDifference(f.value, p, a, b), bound: (bound / factorial(count)) * quality.omega }
  })
  const samples = Array.from({ length: 301 }, (_, i) => a + ((b - a) * i) / 300)
  const values = samples.map(f.value).filter(Number.isFinite)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const room = (high - low || 1) * 0.6

  return (
    <>
      <ResultCard label={`Error máximo con ${count} nodos de Chebyshev`} value={formatNumber(data[1].error, 4)} detail={`Con nodos equiespaciados: ${formatNumber(data[0].error, 4)}`} />
      <PlotChart
        label="La función y sus interpoladores con nodos equiespaciados y de Chebyshev"
        height={320}
        window={{ y: [low - room, high + room] }}
        series={[
          { label: "f(x)", className: "stroke-foreground fill-foreground", points: samples.map((x) => ({ x, y: f.value(x) })) },
          { label: "Equiespaciados", ...SERIES_STYLES[3], points: samples.map((x) => ({ x, y: data[0].p(x) })) },
          { label: "Chebyshev", ...SERIES_STYLES[0], points: samples.map((x) => ({ x, y: data[1].p(x) })) },
          { label: "Nodos de Chebyshev", className: "fill-primary", dots: true, points: data[1].xs.map((x) => ({ x, y: f.value(x) })) },
        ]}
      />
      <StatGrid>
        <Stat label={`max |f⁽${count}⁾| en [a, b]`} value={formatNumber(bound, 4)} />
        <Stat label="Mínimo posible de max |ω|" value={formatNumber(2 * ((b - a) / 4) ** count, 4)} />
      </StatGrid>
      <DataTable
        caption="Lo que depende de los nodos: ω(x) = ∏(x − xᵢ) acota el error y la constante de Lebesgue, cuánto amplifican los errores de los datos"
        columns={["Nodos", "Error máximo", "Cota del error", "max |ω|", "Lebesgue Λ"]}
        rows={data.map((item) => ({
          key: item.kind,
          highlighted: item.kind === "chebyshev",
          cells: [item.label, formatNumber(item.error, 4), formatNumber(item.bound, 4), formatNumber(item.omega, 4), formatNumber(item.lebesgue, 4)],
        }))}
      />
      <Steps title="Nodos y cota del error">
        <MathBlock tex={`x_i=\\frac{a+b}{2}-\\frac{b-a}{2}\\cos\\frac{(2i+1)\\pi}{2\\cdot ${count}},\\qquad i=0,\\dots,${count - 1}`} />
        <MathBlock tex={`|f(x)-P(x)|\\le\\frac{\\max|f^{(${count})}|}{${count}!}\\,\\max|\\omega(x)|`} />
        <MathBlock tex={data[1].xs.map((x, i) => `x_{${i}}=${texNumber(x)}`).join(",\\ ")} />
      </Steps>
    </>
  )
}

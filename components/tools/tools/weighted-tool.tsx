"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { polynomialTex } from "@/lib/tools/algebra/eigen"
import { fractionTex, isZero, neg, parseFraction, sign, type Fraction } from "@/lib/tools/algebra/fraction"
import { numericRoots, type Polynomial } from "@/lib/tools/algebra/polynomial"
import { formatNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import {
  applyRule,
  hasInteriorNode,
  isPositiveRule,
  MAX_WEIGHTED_NODES,
  orthogonalPolynomials,
  weightedIntegral,
  weightedRule,
  WEIGHTS,
  type WeightId,
} from "@/lib/tools/numeric/weighted"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const OPTIONS = (Object.keys(WEIGHTS) as WeightId[]).map((value) => ({ value, label: WEIGHTS[value].label }))

const DEFAULTS = { peso: "chebyshev1", n: "2", fijos: "", f: "x^2 ln(1 + x^2)" }

function parsePrescribed(text: string, max: number): { values: Fraction[]; error: string | null } {
  const values: Fraction[] = []
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const value = parseFraction(token)
    if (!value) return { values, error: `No entiendo «${token.slice(0, 12)}».` }
    if (values.some((other) => other.n === value.n && other.d === value.d)) return { values, error: "Hay un nodo prefijado repetido." }
    values.push(value)
  }
  return { values, error: values.length > max ? "No puede haber más nodos prefijados que nodos en total." : null }
}

export function WeightedTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const weight: WeightId = OPTIONS.find((item) => item.value === values.peso)?.value ?? "chebyshev1"
  const n = parseIntegerIn(values.n, "El número de nodos", 1, MAX_WEIGHTED_NODES)
  const prescribed = parsePrescribed(values.fijos, n.ok ? n.value : MAX_WEIGHTED_NODES)
  const fn = useMemo(() => (values.f.trim() ? compileFunction(values.f) : null), [values.f])

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Función peso ω(x)" value={weight} onChange={(v) => setValue("peso", v)} options={OPTIONS} />
          <NumberField label="Número de nodos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <TextField label="Nodos prefijados (opcional)" value={values.fijos} onChange={(v) => setValue("fijos", v)} error={prescribed.error} hint="Separados por espacios. Ej.: -1 (Radau), -1 1 (Lobatto)." />
          <TextField label="Integrando f(x), sin el peso (opcional)" value={values.f} onChange={(v) => setValue("f", v)} error={fn && !fn.ok ? fn.error : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && !prescribed.error && (!fn || fn.ok) ? <Results id={weight} n={n.value} prescribed={prescribed.values} f={fn?.ok ? fn.value.value : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const abs = (value: Fraction) => (sign(value) < 0 ? neg(value) : value)

// ∏(x − tⱼ) escrito como producto, con el signo que hace positivo el peso modificado.
function modifiedWeightTex(id: WeightId, prescribed: Fraction[]) {
  const [left] = WEIGHTS[id].support
  // Con un nodo a la derecha del intervalo (x − t) es negativo: se escribe (t − x).
  return prescribed
    .map((node) => {
      const t = Number(node.n) / Number(node.d)
      if (isZero(node)) return "x"
      if (t > left) return `(${fractionTex(node)}-x)`
      return sign(node) < 0 ? `(x+${fractionTex(abs(node))})` : `(x-${fractionTex(node)})`
    })
    .join("")
}

const rootsText = (p: Polynomial) =>
  numericRoots(p)
    .map((root) => root.re)
    .sort((a, b) => a - b)
    .map((root) => formatNumber(Math.abs(root) < 1e-10 ? 0 : root, 6))
    .join("; ")

// ⟨xᵏ,pⱼ⟩/⟨pⱼ,pⱼ⟩ · pⱼ para cada proyección que no sea nula.
function gramSchmidtTex(k: number, projections: Fraction[], polynomials: Polynomial[]) {
  const terms = projections
    .map((c, j) => {
      if (isZero(c)) return ""
      const coefficient = fractionTex(abs(c))
      const factor = j === 0 ? "" : `\\left(${polynomialTex(polynomials[j], "x")}\\right)`
      return `${sign(c) < 0 ? "+" : "-"}${j > 0 && coefficient === "1" ? "" : coefficient}${factor}`
    })
    .join("")
  return `p_{${k}}=${k === 1 ? "x" : `x^{${k}}`}${terms}${terms ? `=${polynomialTex(polynomials[k], "x")}` : ""}`
}

function Results({ id, n, prescribed, f }: { id: WeightId; n: number; prescribed: Fraction[]; f: ((x: number) => number) | null }) {
  const weight = WEIGHTS[id]
  const orthogonal = useMemo(() => orthogonalPolynomials(id, n), [id, n])
  const result = useMemo(() => weightedRule(id, n, prescribed), [id, n, prescribed])
  const reference = useMemo(() => (f ? weightedIntegral(id, f) : null), [id, f])
  const free = n - prescribed.length
  const interior = hasInteriorNode(id, prescribed)
  const approximation = result.ok && f ? applyRule(result.value, f) : null
  const convergence =
    f && reference != null
      ? Array.from({ length: MAX_WEIGHTED_NODES }, (_, i) => i + 1)
          .filter((count) => count >= prescribed.length)
          .map((count) => {
            const rule = weightedRule(id, count, prescribed)
            return { count, value: rule.ok ? applyRule(rule.value, f) : null }
          })
      : []
  const number = (value: number, digits = 8) => (Number.isFinite(value) ? formatNumber(value, digits) : "no se puede calcular")

  return (
    <>
      {result.ok ? (
        <>
          <ResultCard
            statement={<MathBlock tex={`\\int f(x)\\,\\omega(x)\\,dx\\approx\\sum_{i=1}^{${n}}\\lambda_if(x_i),\\qquad ${weight.tex}`} />}
            label={approximation == null ? "Grado de precisión de la fórmula" : "Aproximación de la integral"}
            value={approximation == null ? String(result.value.degree) : number(approximation, 10)}
            detail={
              approximation == null || reference == null
                ? `n + m − 1 con n = ${n} nodos y m = ${free} libres`
                : `Valor de referencia ${number(reference, 10)} · error ${number(Math.abs(approximation - reference), 3)}`
            }
          />
          <StatGrid>
            <Stat label="Nodos libres (m)" value={String(free)} />
            <Stat label="Grado de precisión" value={String(result.value.degree)} />
            <Stat label="¿Pesos positivos?" value={isPositiveRule(result.value) ? "Sí" : "No"} />
            <Stat label="Kₙ = Σ|λᵢ|" value={formatNumber(result.value.nodes.reduce((sum, node) => sum + Math.abs(node.weight), 0), 8)} />
          </StatGrid>
          {interior && (
            <p className="rounded-xl border border-amber-600/40 bg-amber-600/5 p-4 text-sm">
              Hay un nodo prefijado dentro de (α, β). Los apuntes exigen que estén fuera o en los extremos: así el teorema asegura que la fórmula existe y alcanza el grado n + m − 1.
            </p>
          )}
          <DataTable
            caption="Nodos y pesos"
            columns={["i", "xᵢ", "λᵢ", "Nodo"]}
            rows={result.value.nodes.map((node, i) => ({ key: i, highlighted: node.prescribed, cells: [i + 1, formatNumber(node.x, 12), formatNumber(node.weight, 12), node.prescribed ? "prefijado" : "libre"] }))}
          />
        </>
      ) : (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {result.error}
        </p>
      )}
      {convergence.length > 1 && (
        <DataTable
          caption="La misma fórmula con más nodos"
          columns={["Nodos n", "Aproximación", "Error absoluto"]}
          rows={convergence.map((row) => ({
            key: row.count,
            highlighted: row.count === n,
            cells: [row.count, row.value == null ? "—" : number(row.value, 8), row.value == null ? "—" : number(Math.abs(row.value - reference!), 2)],
          }))}
        />
      )}
      <DataTable
        caption="Polinomios ortogonales mónicos respecto de ω"
        columns={["k", "pₖ(x)", "Raíces"]}
        rows={orthogonal.polynomials.map((p, k) => ({ key: k, cells: [k, <MathBlock key="p" tex={polynomialTex(p, "x")} display={false} />, k === 0 ? "—" : rootsText(p)] }))}
      />
      <Steps title="Cómo se obtienen (Gram-Schmidt)">
        <MathBlock tex={"\\langle p,q\\rangle=\\int_\\alpha^\\beta p(x)\\,q(x)\\,\\omega(x)\\,dx,\\qquad p_0=1,\\qquad p_k=x^k-\\sum_{j<k}\\frac{\\langle x^k,p_j\\rangle}{\\langle p_j,p_j\\rangle}p_j"} />
        {orthogonal.polynomials.slice(1, 6).map((_, i) => (
          <MathBlock key={i} tex={gramSchmidtTex(i + 1, orthogonal.projections[i + 1], orthogonal.polynomials)} />
        ))}
        {prescribed.length === 0 ? (
          <p>Sin nodos prefijados, los nodos de la fórmula de Gauss son las raíces de pₙ.</p>
        ) : (
          result.ok &&
          !interior && (
            <>
              <p>Con nodos prefijados, los libres son las raíces del polinomio de grado m ortogonal respecto del peso modificado:</p>
              <MathBlock tex={`\\hat\\omega(x)=${modifiedWeightTex(id, prescribed)}\\,\\omega(x),\\qquad q_{${free}}(x)=${polynomialTex(result.value.free, "x")}`} />
            </>
          )
        )}
        <MathBlock tex={"\\lambda_i=\\int_\\alpha^\\beta L_i(x)\\,\\omega(x)\\,dx,\\qquad L_i(x)=\\prod_{j\\ne i}\\frac{x-x_j}{x_i-x_j}"} />
      </Steps>
    </>
  )
}

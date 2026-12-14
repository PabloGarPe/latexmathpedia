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
import { fractionTex, isZero, parseFraction, type Fraction } from "@/lib/tools/algebra/fraction"
import { formatNumber } from "@/lib/tools/format"
import { isPositiveRule, MAX_WEIGHTED_NODES, nodesInSupport, orthogonalPolynomials, weightedRule, WEIGHTS, type WeightId } from "@/lib/tools/numeric/weighted"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const OPTIONS = (Object.keys(WEIGHTS) as WeightId[]).map((value) => ({ value, label: WEIGHTS[value].label }))

const DEFAULTS = { peso: "legendre", n: "3", fijos: "" }

function parsePrescribed(text: string, max: number): { values: Fraction[]; error: string | null } {
  const values: Fraction[] = []
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const value = parseFraction(token)
    if (!value) return { values, error: `No entiendo «${token.slice(0, 12)}».` }
    if (values.some((other) => other.n === value.n && other.d === value.d)) return { values, error: "Hay un nodo fijo repetido." }
    values.push(value)
  }
  return { values, error: values.length > max ? "No puede haber más nodos fijos que nodos en total." : null }
}

export function WeightedTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const weight: WeightId = OPTIONS.find((item) => item.value === values.peso)?.value ?? "legendre"
  const n = parseIntegerIn(values.n, "El número de nodos", 1, MAX_WEIGHTED_NODES)
  const prescribed = parsePrescribed(values.fijos, n.ok ? n.value : MAX_WEIGHTED_NODES)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Función peso" value={weight} onChange={(v) => setValue("peso", v)} options={OPTIONS} />
          <NumberField label="Número de nodos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <TextField label="Nodos prefijados (opcional)" value={values.fijos} onChange={(v) => setValue("fijos", v)} error={prescribed.error} hint="Separados por espacios. Ej.: -1 (Radau), -1 1 (Lobatto), 0." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && !prescribed.error ? <Results id={weight} n={n.value} prescribed={prescribed.values} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ id, n, prescribed }: { id: WeightId; n: number; prescribed: Fraction[] }) {
  const weight = WEIGHTS[id]
  const orthogonal = useMemo(() => orthogonalPolynomials(id, n), [id, n])
  const result = useMemo(() => weightedRule(id, n, prescribed), [id, n, prescribed])
  const expected = 2 * n - 1 - prescribed.length
  const times = (tex: string) => (weight.constantTex ? `${weight.constantTex}\\cdot ${tex}` : tex)

  return (
    <>
      {result.ok ? (
        <>
          <ResultCard
            statement={<MathBlock tex={`\\int w(x)f(x)\\,dx\\approx\\sum_{i=1}^{${n}}w_if(x_i),\\qquad ${weight.tex}`} />}
            label="Grado de precisión de la fórmula"
            value={String(result.value.degree)}
            detail={`Nodos libres: ${n - prescribed.length} · fijos: ${prescribed.length} · se espera al menos 2n − 1 − m = ${Math.max(expected, n - 1)}`}
          />
          <StatGrid>
            <Stat label="¿Pesos positivos?" value={isPositiveRule(result.value) ? "Sí" : "No"} />
            <Stat label="Σ|wᵢ|" value={formatNumber(result.value.nodes.reduce((sum, node) => sum + Math.abs(node.weight), 0), 8)} />
            <Stat label="¿Nodos dentro del soporte?" value={nodesInSupport(id, result.value) ? "Sí" : "No"} />
          </StatGrid>
          <DataTable
            caption="Nodos y pesos"
            columns={["i", "xᵢ", "wᵢ", "Nodo"]}
            rows={result.value.nodes.map((node, i) => ({ key: i, highlighted: node.prescribed, cells: [i + 1, formatNumber(node.x, 12), formatNumber(node.weight, 12), node.prescribed ? "fijo" : "libre"] }))}
          />
          {result.value.free.length > 1 && <MathBlock tex={`\\text{Nodos libres: raíces de }q(x)=${polynomialTex(result.value.free, "x")}`} />}
        </>
      ) : (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {result.error}
        </p>
      )}
      <DataTable
        caption="Polinomios ortogonales mónicos y coeficientes de la recurrencia pₖ₊₁ = (x − αₖ)pₖ − βₖpₖ₋₁"
        columns={["k", "pₖ(x)", "αₖ", "βₖ"]}
        rows={orthogonal.polynomials.map((p, k) => ({
          key: k,
          cells: [
            k,
            <MathBlock key="p" tex={polynomialTex(p, "x")} display={false} />,
            orthogonal.alpha[k] ? <MathBlock key="a" tex={fractionTex(orthogonal.alpha[k])} display={false} /> : "",
            orthogonal.beta[k] && !isZero(orthogonal.beta[k]) ? <MathBlock key="b" tex={fractionTex(orthogonal.beta[k])} display={false} /> : "—",
          ],
        }))}
      />
      <Steps title="Momentos y condiciones">
        <MathBlock tex={`\\mu_k=\\int w(x)x^k\\,dx:\\quad ${Array.from({ length: Math.min(2 * n, 8) }, (_, k) => `\\mu_{${k}}=${isZero(weight.moment(k)) ? "0" : times(fractionTex(weight.moment(k)))}`).join(",\\ ")}`} />
        <MathBlock tex={"\\int w(x)\\,q(x)\\prod_{j=1}^{m}(x-t_j)\\,x^k\\,dx=0,\\qquad k=0,\\dots,n-m-1"} />
        <p>Los nodos libres son las raíces de q, mónico de grado n − m, y los pesos, las integrales de los polinomios de Lagrange: wᵢ = ∫ w·Lᵢ.</p>
      </Steps>
    </>
  )
}

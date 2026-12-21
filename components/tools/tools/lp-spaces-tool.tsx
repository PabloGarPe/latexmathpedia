"use client"

import { useMemo } from "react"
import { curvePoints, errorOf, integralText, numberTex, numberText, readConstant, readExponent, Why } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { conjugate, holder, lpNorm, minkowski, type Inequality } from "@/lib/tools/analysis/lp-spaces"
import type { Integral } from "@/lib/tools/analysis/quadrature"
import { compileOfX, type CompiledField } from "@/lib/tools/numeric/expression"

const DEFAULTS = { f: "1/sqrt(x)", g: "x", a: "0", b: "1", p: "3/2" }
const EXAMPLES = [
  { label: "1/√x en (0, 1)", values: { ...DEFAULTS } },
  { label: "1/x en (1, ∞)", values: { f: "1/x", g: "1/x^2", a: "1", b: "inf", p: "2" } },
  { label: "Igualdad en Hölder", values: { f: "x", g: "x^2", a: "0", b: "1", p: "3" } },
  { label: "sen y cos", values: { f: "sin(x)", g: "cos(x)", a: "0", b: "2*pi", p: "2" } },
]
const EXPONENTS = [1, 1.5, 2, 3, 4, 10, Infinity]

export function LpSpacesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const f = useMemo(() => compileOfX(values.f), [values.f])
  const g = useMemo(() => compileOfX(values.g), [values.g])
  const a = useMemo(() => readConstant(values.a, true), [values.a])
  const b = useMemo(() => readConstant(values.b, true), [values.b])
  const p = useMemo(() => readExponent(values.p), [values.p])
  const order = a.ok && b.ok && a.value >= b.value ? "Tiene que ser mayor que a." : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(f)} />
          <TextField label="g(x)" value={values.g} onChange={(v) => setValue("g", v)} error={errorOf(g)} hint="Para Hölder y Minkowski." />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Desde a" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(a)} />
            <TextField label="Hasta b" value={values.b} onChange={(v) => setValue("b", v)} error={errorOf(b) ?? order} hint="Puede ser inf." />
          </div>
          <TextField label="p" value={values.p} onChange={(v) => setValue("p", v)} error={errorOf(p)} hint="De 1 a 100, o inf." />
          <ExampleButtons examples={EXAMPLES} onPick={(example) => Object.entries(example).forEach(([key, value]) => setValue(key as keyof typeof DEFAULTS, value))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && g.ok && a.ok && b.ok && p.ok && !order ? <Results f={f.value} g={g.value} a={a.value} b={b.value} p={p.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const membership = (norm: Integral) => (norm.status === "finita" ? "Sí" : norm.status === "diverge" ? "No" : "Sin decidir")

function Results({ f: field, g: other, a, b, p }: { f: CompiledField; g: CompiledField; a: number; b: number; p: number }) {
  const data = useMemo(() => {
    const [f, g] = [(x: number) => field.value(x, 0), (x: number) => other.value(x, 0)]
    const list = [...new Set([...EXPONENTS, p])].sort((x, y) => x - y)
    return { f, g, norms: list.map((q) => ({ p: q, f: lpNorm(f, a, b, q), g: lpNorm(g, a, b, q) })), holder: holder(f, g, a, b, p), minkowski: minkowski(f, g, a, b, p) }
  }, [field, other, a, b, p])
  const { f, g, norms } = data
  if (norms.some((row) => row.f.status === "indefinida" || row.g.status === "indefinida")) return <InvalidNotice>f o g no está definida en todo el intervalo.</InvalidNotice>
  const own = norms.find((row) => row.p === p)!
  const star = conjugate(p)
  const measure = b - a
  const inside = norms.filter((row) => row.f.status === "finita").map((row) => row.p)
  const [left, right] = [Number.isFinite(a) ? a : Number.isFinite(b) ? b - 10 : -5, Number.isFinite(b) ? b : Number.isFinite(a) ? a + 10 : 5]
  const values = [...curvePoints(f, left, right, [], 300), ...curvePoints(g, left, right, [], 300)].map((point) => point.y).filter(Number.isFinite).sort((x, y) => x - y)
  const [bottom, top] = [Math.min(0, values[Math.floor(values.length * 0.02)]), values[Math.floor(values.length * 0.97)]]
  const q = numberText(p, 4)
  return (
    <>
      <ResultCard
        label={`‖f‖ₚ en (${numberText(a, 4)}, ${numberText(b, 4)}), con p = ${q}`}
        value={own.f.status === "diverge" ? "∞" : integralText(own.f)}
        detail={own.f.status === "finita" ? `f ∈ Lₚ con p = ${q}.` : own.f.status === "diverge" ? `f ∉ Lₚ con p = ${q}: ${p === Infinity ? "no está acotada" : "∫ |f|ᵖ es infinita"}.` : "Con números no se puede decidir si la integral es finita."}
        statement={<MathBlock tex={p === Infinity ? "\\|f\\|_\\infty=\\operatorname{ess\\,sup}|f|" : `\\|f\\|_{p}=\\left(\\int_{${numberTex(a, 4)}}^{${numberTex(b, 4)}}|f(x)|^{p}\\,dx\\right)^{1/p}`} />}
      />
      <DataTable
        caption="Normas para varios exponentes"
        columns={["p", "‖f‖ₚ", "¿f ∈ Lₚ?", "‖g‖ₚ", "¿g ∈ Lₚ?"]}
        rows={norms.map((row) => ({ key: row.p, highlighted: row.p === p, cells: [numberText(row.p, 4), integralText(row.f), membership(row.f), integralText(row.g), membership(row.g)] }))}
      />
      <Callout>
        {Number.isFinite(measure)
          ? `El intervalo tiene medida finita, ${numberText(measure, 4)}, así que los espacios están encajados: si r < s, Lₛ ⊂ Lᵣ${measure === 1 ? " y ‖f‖ᵣ ≤ ‖f‖ₛ, porque la medida es 1" : ` y ‖f‖ᵣ ≤ ‖f‖ₛ · ${numberText(measure, 4)}^(1/r − 1/s)`}.`
          : "El intervalo tiene medida infinita y los espacios Lₚ no están encajados: ninguno contiene a otro."}{" "}
        {inside.length === 0 ? "f no está en ninguno de la tabla." : inside.length === norms.length ? "f está en todos los de la tabla." : `De los de la tabla, f está en los de p = ${inside.map((r) => numberText(r, 4)).join("; ")}.`}
      </Callout>
      <DataTable
        caption={`Desigualdades con p = ${q} y su conjugado p* = ${numberText(star, 4)}`}
        columns={["Desigualdad", "Izquierda", "Derecha", "Qué se ve"]}
        rows={[
          row("Hölder: ‖fg‖₁ ≤ ‖f‖ₚ ‖g‖ₚ*", data.holder, p > 1 && p < Infinity ? "Se da la igualdad: |f|ᵖ y |g|ᵖ* son proporcionales." : "Se da la igualdad."),
          row("Minkowski: ‖f + g‖ₚ ≤ ‖f‖ₚ + ‖g‖ₚ", data.minkowski, "Se da la igualdad: aquí f y g tiran en la misma dirección."),
        ]}
      />
      <StatGrid>
        <Stat label="p" value={q} />
        <Stat label="p* (conjugado)" value={numberText(star, 4)} />
        <Stat label="‖g‖ₚ*" value={integralText(data.holder.g)} />
      </StatGrid>
      <PlotChart
        label="f y g"
        window={top > bottom ? { y: [bottom, top * 1.1 + 1e-9] } : undefined}
        series={[
          { label: "f", ...SERIES_STYLES[0], points: curvePoints(f, left, right) },
          { label: "g", ...SERIES_STYLES[1], points: curvePoints(g, left, right) },
        ]}
      />
      <Steps title="De dónde salen">
        <MathBlock tex={`\\frac1p+\\frac1{p^*}=1\\quad\\Rightarrow\\quad p^*=${p === 1 ? "\\infty" : p === Infinity ? "1" : `\\frac{p}{p-1}=${numberTex(star, 5)}`}`} />
        <p>Hölder sale de integrar la desigualdad de Young, uv ≤ uᵖ/p + vᵖ*/p*, con f y g divididas por sus normas. Con p = 2 es la de Cauchy-Schwarz.</p>
        <p>Minkowski es la desigualdad triangular de la norma. Para p &lt; 1 falla, y por eso Lₚ solo es un espacio normado con p ≥ 1.</p>
      </Steps>
    </>
  )
}

const row = (name: string, inequality: Inequality, equality: string) => ({
  key: name,
  cells: [
    name,
    integralText(inequality.left),
    numberText(inequality.right),
    <Why key="w">{!Number.isFinite(inequality.right) || Number.isNaN(inequality.right) ? "La derecha es infinita: no dice nada." : inequality.equality ? equality : `Desigualdad estricta. La izquierda es el ${numberText((inequality.left.value / inequality.right) * 100, 3)} % de la derecha.`}</Why>,
  ],
})

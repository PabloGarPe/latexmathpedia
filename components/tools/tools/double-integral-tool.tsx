"use client"

import { useMemo } from "react"
import { errorOf, integralTex, integralText, numberTex, numberText, readConstant } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { crossSection, doubleIntegral, polarIntegral, type InnerVariable } from "@/lib/tools/analysis/double-integral"
import type { Integral } from "@/lib/tools/analysis/quadrature"
import { compileField, evaluate, constant, parseExpression, tex, type CompiledField, type Node } from "@/lib/tools/numeric/expression"

const MODES = [
  { value: "y", label: "a ≤ x ≤ b, y entre dos curvas" },
  { value: "x", label: "c ≤ y ≤ d, x entre dos curvas" },
  { value: "polar", label: "Polares o elípticas" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "y", f: "x*y", a: "0", b: "1", g1: "x^2", g2: "x", ex: "1", ey: "1" }
const EXAMPLES = [
  { label: "xy entre x² y x", values: { ...DEFAULTS } },
  { label: "e^(x/y), x ≤ y²", values: { ...DEFAULTS, modo: "x", f: "exp(x/y)", a: "0", b: "1", g1: "0", g2: "y^2" } },
  { label: "x/√y, no acotada", values: { ...DEFAULTS, f: "x/sqrt(y)", g1: "0", g2: "x" } },
  { label: "No se puede intercambiar", values: { ...DEFAULTS, f: "(x^2-y^2)/(x^2+y^2)^2", g1: "0", g2: "1" } },
  { label: "arcsen(x² + y²), ρ ≤ √sen θ", values: { ...DEFAULTS, modo: "polar", f: "asin(x^2+y^2)", a: "0", b: "pi/2", g1: "0", g2: "sqrt(sin(t))" } },
  { label: "Volumen del elipsoide", values: { ...DEFAULTS, modo: "polar", f: "2*sqrt(1-x^2/4-y^2/9)", a: "0", b: "2*pi", g1: "0", g2: "1", ex: "2", ey: "3" } },
]
const VARIABLE: Record<Mode, string> = { y: "x", x: "y", polar: "t" }

export function DoubleIntegralTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "y"
  const f = useMemo(() => compileField(values.f, "Escribe f(x, y), por ejemplo x*y."), [values.f])
  const a = useMemo(() => readConstant(values.a), [values.a])
  const b = useMemo(() => readConstant(values.b), [values.b])
  const order = a.ok && b.ok && a.value >= b.value ? "Tiene que ser mayor que el primero." : null
  const outer = VARIABLE[mode]
  const limits = useMemo(() => [values.a, values.b].map(limitTex) as [string, string], [values.a, values.b])
  const low = useMemo(() => parseExpression(values.g1, [outer], "Escribe una función."), [values.g1, outer])
  const high = useMemo(() => parseExpression(values.g2, [outer], "Escribe una función."), [values.g2, outer])
  const ex = useMemo(() => readConstant(values.ex), [values.ex])
  const ey = useMemo(() => readConstant(values.ey), [values.ey])
  const axis = (parsed: typeof ex) => errorOf(parsed) ?? (parsed.ok && parsed.value <= 0 ? "Tiene que ser positivo." : null)
  const ready = f.ok && a.ok && b.ok && !order && low.ok && high.ok
  const inner = mode === "polar" ? "ρ" : mode
  const outerName = mode === "polar" ? "θ" : outer
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Recinto M" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextField label="f(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(f)} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label={`${outerName} desde`} value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(a)} />
            <TextField label={`${outerName} hasta`} value={values.b} onChange={(v) => setValue("b", v)} error={errorOf(b) ?? order} />
          </div>
          <TextField label={`${inner} desde`} value={values.g1} onChange={(v) => setValue("g1", v)} error={errorOf(low)} hint={mode === "polar" ? "En función de t, que es el ángulo θ." : `En función de ${outer}.`} />
          <TextField label={`${inner} hasta`} value={values.g2} onChange={(v) => setValue("g2", v)} error={errorOf(high)} />
          {mode === "polar" && (
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Semieje en x" value={values.ex} onChange={(v) => setValue("ex", v)} error={axis(ex)} hint="1 y 1: polares." />
              <TextField label="Semieje en y" value={values.ey} onChange={(v) => setValue("ey", v)} error={axis(ey)} />
            </div>
          )}
          <ExampleButtons examples={EXAMPLES} onPick={(example) => Object.entries(example).forEach(([key, value]) => setValue(key as keyof typeof DEFAULTS, value))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? (
        <InvalidNotice />
      ) : mode === "polar" ? (
        ex.ok && ey.ok && ex.value > 0 && ey.value > 0 ? (
          <Polar f={f.value} limits={limits} from={a.value} to={b.value} low={low.value} high={high.value} ex={ex.value} ey={ey.value} />
        ) : (
          <InvalidNotice />
        )
      ) : (
        <Cartesian f={f.value} inner={mode} limits={limits} from={a.value} to={b.value} low={low.value} high={high.value} />
      )}
    </ToolLayout>
  )
}

// El límite tal como se ha escrito, «\\frac{\\pi}{2}» y no «1,571».
function limitTex(text: string): string {
  const node = parseExpression(text, [], "")
  if (node.ok) return tex(node.value)
  const value = readConstant(text, true)
  return value.ok ? numberTex(value.value) : ""
}

// La función de una variable de un árbol, se llame como se llame.
const functionOf = (node: Node) => (u: number) => evaluate(node, constant(u), constant(u)).v

function verdict(value: Integral, absolute: Integral, sign: string) {
  if (absolute.status === "finita") {
    return sign === "cambia"
      ? { tone: "info" as const, text: `∬ |f| = ${integralText(absolute)} es finita, así que f ∈ L₁(M) y vale el teorema de Fubini: los dos órdenes dan lo mismo.` }
      : { tone: "info" as const, text: `f no cambia de signo en M, así que basta con el teorema de Tonelli: los dos órdenes dan lo mismo, y al salir finito f ∈ L₁(M).` }
  }
  if (sign !== "cambia") return { tone: "info" as const, text: value.status === "diverge" ? "f no cambia de signo, así que por Tonelli la integral existe en cualquier orden, pero vale infinito: f ∉ L₁(M)." : "f no cambia de signo, así que por Tonelli los dos órdenes coinciden, pero con números no se puede decidir si la integral es finita." }
  return { tone: "warning" as const, text: "∬ |f| no sale finita, así que Fubini no se aplica. Las integrales reiteradas pueden existir y dar valores distintos." }
}

function Cartesian({ f, inner, limits, from, to, low, high }: { f: CompiledField; inner: InnerVariable; limits: [string, string]; from: number; to: number; low: Node; high: Node }) {
  const region = useMemo(() => ({ inner, from, to, low: functionOf(low), high: functionOf(high) }), [inner, from, to, low, high])
  const report = useMemo(() => doubleIntegral(f, region), [f, region])
  if ("error" in report) return <InvalidNotice>{report.error}</InvalidNotice>
  const outer = inner === "y" ? "x" : "y"
  const check = verdict(report.value, report.absolute, report.sign)
  const agree = report.swapped && Math.abs(report.swapped.value - report.value.value) <= 1e-3 * Math.max(1, Math.abs(report.value.value))
  const flip = (u: number, v: number) => (inner === "y" ? { x: u, y: v } : { x: v, y: u })
  const samples = Array.from({ length: 201 }, (_, i) => from + ((to - from) * i) / 200)
  const strips = Array.from({ length: 160 }, (_, i) => {
    const [u0, u1] = [from + ((to - from) * i) / 160, from + ((to - from) * (i + 1)) / 160]
    const middle = (u0 + u1) / 2
    const [v0, v1] = [region.low(middle), region.high(middle)]
    return inner === "y" ? { x0: u0, x1: u1, y0: v0, y1: v1 } : { x0: v0, x1: v1, y0: u0, y1: u1 }
  }).filter((rect) => Object.values(rect).every(Number.isFinite))
  const iterated = `\\int_{${limits[0]}}^{${limits[1]}}\\!\\left(\\int_{${tex(low)}}^{${tex(high)}}${f.tex}\\,d${inner}\\right)d${outer}`
  const range = report.range
  const others = range && Number.isFinite(range.min + range.max) ? [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => range.min + t * (range.max - range.min)) : []
  return (
    <>
      <ResultCard label="∬ f sobre M" value={integralText(report.value)} detail={report.value.status === "dudosa" ? "La integral no se estabiliza: puede ser infinita o converger muy despacio." : `Integrando primero en ${inner} y luego en ${outer}.`} statement={<MathBlock tex={iterated} />} />
      <Callout tone={check.tone}>{check.text}</Callout>
      <StatGrid>
        <Stat label={`Primero en ${inner}`} value={integralText(report.value)} />
        <Stat label={`Primero en ${outer}`} value={report.swapped ? integralText(report.swapped) : "—"} />
        <Stat label="∬ |f|" value={integralText(report.absolute)} />
        <Stat label="Área de M" value={integralText(report.area)} />
      </StatGrid>
      {report.swapped && !agree && report.absolute.status !== "finita" && Number.isFinite(report.swapped.value + report.value.value) && (
        <Callout tone="warning">Los dos órdenes dan resultados distintos. No hay contradicción con Fubini, porque f no está en L₁(M).</Callout>
      )}
      <PlotChart
        label="Recinto de integración"
        square
        rects={strips}
        series={[
          { label: `${inner} = ${inner === "y" ? "curva de abajo" : "curva izquierda"}`, ...SERIES_STYLES[0], points: samples.map((u) => flip(u, region.low(u))) },
          { label: `${inner} = ${inner === "y" ? "curva de arriba" : "curva derecha"}`, ...SERIES_STYLES[1], points: samples.map((u) => flip(u, region.high(u))) },
        ]}
      />
      <DataTable
        caption={`Secciones con ${outer} fijo, y la integral de f en cada una`}
        columns={[outer, `${inner} desde`, `${inner} hasta`, "φ = ∫ f en la sección"]}
        rows={report.sections.map((section) => ({ key: section.u, cells: [numberText(section.u, 4), numberText(section.low, 4), numberText(section.high, 4), integralText(section.phi)] }))}
      />
      {range && others.length > 0 && (
        <DataTable
          caption={`Para cambiar el orden: ${inner} va de ${numberText(range.min, 4)} a ${numberText(range.max, 4)}, y ${outer} recorre la sección`}
          columns={[inner, `Sección en ${outer}`]}
          rows={others.map((v) => ({ key: v, cells: [numberText(v, 4), <span key="s" className="whitespace-nowrap">{crossSection(region, v).map(([p, q]) => `[${numberText(p, 4)}, ${numberText(q, 4)}]`).join(" ∪ ") || "vacía"}</span>] }))}
        />
      )}
      <Steps title="Cómo se hace a mano">
        <p>1. Dibuja M y escribe las secciones: para cada {outer} fijo, los {inner} que están en M.</p>
        <p>2. Mira si f cambia de signo en M. Si no cambia, Tonelli permite integrar en cualquier orden. Si cambia, comprueba antes que ∬ |f| es finita.</p>
        <p>3. Elige el orden que deje la primitiva de dentro más fácil. Con e^(x/y), por ejemplo, integrar primero en x es inmediato y primero en y no tiene primitiva elemental.</p>
        <MathBlock tex={`${iterated}=${integralTex(report.value)}`} />
      </Steps>
    </>
  )
}

function Polar({ f, limits, from, to, low, high, ex, ey }: { f: CompiledField; limits: [string, string]; from: number; to: number; low: Node; high: Node; ex: number; ey: number }) {
  const region = useMemo(() => ({ a: ex, b: ey, from, to, low: functionOf(low), high: functionOf(high) }), [ex, ey, from, to, low, high])
  const report = useMemo(() => polarIntegral(f, region), [f, region])
  const wide = to - from > 2 * Math.PI + 1e-9
  if ("error" in report) return <InvalidNotice>{report.error}</InvalidNotice>
  const angles = Array.from({ length: 241 }, (_, i) => from + ((to - from) * i) / 240)
  const at = (r: number, theta: number) => ({ x: ex * r * Math.cos(theta), y: ey * r * Math.sin(theta) })
  const [first, last] = [angles[0], angles[240]]
  const outline = [at(region.low(first), first), ...angles.map((t) => at(region.high(t), t)), ...[...angles].reverse().map((t) => at(region.low(t), t)), at(region.low(last), last)]
  const theta = (node: Node) => tex(node).replace(/(?<![a-zA-Z\\])t(?![a-zA-Z])/g, "\\theta")
  const jacobian = ex * ey === 1 ? "\\rho" : `${numberTex(ex * ey, 4)}\\,\\rho`
  const coordinate = (scale: number, name: string) => `${scale === 1 ? "" : numberTex(scale, 4)}\\rho\\${name}\\theta`
  const sign = Math.abs(report.absolute.value - Math.abs(report.value.value)) < 1e-6 * Math.max(1, report.absolute.value) ? "igual" : "cambia"
  const check = verdict(report.value, report.absolute, sign)
  return (
    <>
      <ResultCard
        label="∬ f sobre M"
        value={integralText(report.value)}
        detail={`El determinante del jacobiano es ${ex * ey === 1 ? "" : `${numberText(ex * ey, 4)}·`}ρ.`}
        statement={<MathBlock tex={`\\int_{${limits[0]}}^{${limits[1]}}\\!\\int_{${theta(low)}}^{${theta(high)}}f(${coordinate(ex, "cos")},\\,${coordinate(ey, "operatorname{sen}")})\\;${jacobian}\\;d\\rho\\,d\\theta`} />}
      />
      {wide && <Callout tone="warning">El ángulo recorre más de una vuelta: M se cuenta más de una vez.</Callout>}
      <Callout tone={check.tone}>{check.text}</Callout>
      <StatGrid>
        <Stat label="∬ f" value={integralText(report.value)} />
        <Stat label="∬ |f|" value={integralText(report.absolute)} />
        <Stat label="Área de M" value={integralText(report.area)} />
      </StatGrid>
      <PlotChart label="Contorno del recinto en coordenadas x, y" square series={[{ label: "Contorno de M", ...SERIES_STYLES[0], points: outline }]} />
      <Steps title="El cambio de variable">
        <MathBlock tex={`x=${coordinate(ex, "cos")},\\quad y=${coordinate(ey, "operatorname{sen}")},\\qquad |\\det J|=${jacobian}`} />
        <p>El cambio es inyectivo con θ en un intervalo de longitud 2π y ρ &gt; 0. Lo que se pierde, el origen y una semirrecta, tiene medida nula y no afecta a la integral.</p>
        <p>El fallo típico es olvidar el jacobiano. Sin él no se obtiene ni el área: con f = 1 tiene que salir {integralText(report.area)}.</p>
      </Steps>
    </>
  )
}

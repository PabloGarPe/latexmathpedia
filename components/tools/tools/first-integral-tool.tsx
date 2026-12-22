"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PhasePortrait, type PortraitOrbit } from "@/components/tools/phase-portrait"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { compileField, type CompiledField } from "@/lib/tools/numeric/expression"
import { checkFirstIntegral, independent, levelsAt } from "@/lib/tools/ode/first-integral"
import { planarOrbit, type Point, type Window } from "@/lib/tools/ode/integrate"
import { zeroSet } from "@/lib/tools/ode/phase"
import { parsePoints } from "@/lib/tools/ode/planar"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "y", g: "-sin(x)", h: "y^2/2 - cos(x)", k: "", xa: "-4", xb: "4", ya: "-3", yb: "3", p: "1 0; 0 1,5; 0 2,5" }

export function FirstIntegralTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const F = useMemo(() => compileField(values.f, "Escribe F(x, y)."), [values.f])
  const G = useMemo(() => compileField(values.g, "Escribe G(x, y)."), [values.g])
  const H = useMemo(() => compileField(values.h, "Escribe H(x, y)."), [values.h])
  const K = useMemo(() => (values.k.trim() ? compileField(values.k, "Escribe K(x, y).") : null), [values.k])
  const xa = parseReal(values.xa, "x mín.")
  const xb = parseReal(values.xb, "x máx.")
  const ya = parseReal(values.ya, "y mín.")
  const yb = parseReal(values.yb, "y máx.")
  const points = useMemo(() => parsePoints(values.p), [values.p])
  const window = useMemo<Window | null>(() => (xa.ok && xb.ok && ya.ok && yb.ok && xa.value < xb.value && ya.value < yb.value ? { x: [xa.value, xb.value], y: [ya.value, yb.value] } : null), [values.xa, values.xb, values.ya, values.yb]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="x′ = F(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={F.ok ? null : F.error} />
          <TextField label="y′ = G(x, y)" value={values.g} onChange={(v) => setValue("g", v)} error={G.ok ? null : G.error} />
          <TextField label="Candidata H(x, y)" value={values.h} onChange={(v) => setValue("h", v)} error={H.ok ? null : H.error} hint="Comprueba si es constante a lo largo de las soluciones." />
          <TextField label="Segunda candidata K(x, y) (opcional)" value={values.k} onChange={(v) => setValue("k", v)} error={K && !K.ok ? K.error : null} hint="Para ver si H y K son funcionalmente independientes." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x mín." value={values.xa} onChange={(v) => setValue("xa", v)} error={xa.ok ? null : xa.error} />
            <NumberField label="x máx." value={values.xb} onChange={(v) => setValue("xb", v)} error={xb.ok ? null : xb.error} />
            <NumberField label="y mín." value={values.ya} onChange={(v) => setValue("ya", v)} error={ya.ok ? null : ya.error} />
            <NumberField label="y máx." value={values.yb} onChange={(v) => setValue("yb", v)} error={yb.ok ? null : yb.error} />
          </div>
          <TextField label="Puntos de partida" value={values.p} onChange={(v) => setValue("p", v)} hint="«x y» separados por punto y coma: de cada uno se dibuja la órbita y la curva de nivel de H." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {F.ok && G.ok && H.ok && (!K || K.ok) && window ? <Results F={F.value} G={G.value} H={H.value} K={K && K.ok ? K.value : null} window={window} points={points} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ F, G, H, K, window, points }: { F: CompiledField; G: CompiledField; H: CompiledField; K: CompiledField | null; window: Window; points: Point[] }) {
  const report = useMemo(() => checkFirstIntegral(H, F, G, window, points), [H, F, G, window, points])
  const indep = useMemo(() => (K ? independent(H, K, window) : null), [H, K, window])
  const field = useMemo(() => (x: number, y: number): [number, number] => [F.value(x, y), G.value(x, y)], [F, G])
  const orbits = useMemo<PortraitOrbit[]>(() => points.map((p) => ({ ...planarOrbit(field, p, window), className: "stroke-primary", fillClassName: "fill-primary", width: 2.2, marker: true })), [field, points, window])
  const levels = useMemo(() => levelsAt(H, points), [H, points])
  const curves = useMemo(() => levels.map((c) => ({ segments: zeroSet((x, y) => H.value(x, y) - c, window), className: "stroke-emerald-500" })), [H, levels, window])
  const yes = report.verdict === "yes"
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\dot H=\\partial_xH\\,F+\\partial_yH\\,G=${report.derivativeTex}`} />}
        label="¿H es integral primera?"
        value={yes ? "Sí: Ḣ = 0" : report.verdict === "no" ? "No: Ḣ no se anula" : "No se pudo decidir"}
        detail={report.symbolicZero ? "La derivada a lo largo del flujo se simplifica a 0." : yes ? `Se anula en los ${report.checked} puntos de la malla (máximo ${report.worst.toExponential(1)}).` : `En la malla llega a ${report.worst.toExponential(2)} relativo: H cambia a lo largo de las soluciones.`}
      />
      <StatGrid>
        <Stat label="Puntos comprobados" value={report.checked} />
        <Stat label="Máx. |Ḣ| relativo" value={report.worst.toExponential(1)} />
        {points.length > 0 && <Stat label="Variación de H en las órbitas" value={report.drift.toExponential(1)} />}
        {indep && <Stat label="H y K independientes" value={indep.verdict === "yes" ? "Sí" : indep.verdict === "no" ? "No" : "?"} />}
      </StatGrid>
      <PhasePortrait window={window} field={field} orbits={orbits} nullclines={yes ? curves : []} label="Órbitas y curvas de nivel de H" caption={<>Las órbitas (<span className="text-primary">azul</span>) {yes ? <>coinciden con las curvas de nivel de H (<span className="text-emerald-600">verde</span>)</> : "no siguen las curvas de nivel porque H no es integral primera"}.</>} />
      <Callout>Una integral primera reduce el sistema a una dimensión: las órbitas viven en las curvas de nivel H = c. Dos integrales primeras son funcionalmente independientes si sus gradientes no son paralelos; en el plano no puede haber más de una independiente. Cerca de un atractor o repulsor no hay integrales primeras continuas, porque todas las órbitas convergen al mismo punto.</Callout>
    </>
  )
}

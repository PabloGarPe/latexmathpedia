"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyzeFamily, bernstein, bernsteinErrors, parseFamily, parseLimit } from "@/lib/tools/analysis/uniform-sequences"
import { formatNumber } from "@/lib/tools/format"
import { parseReal } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "uniforme", label: "Convergencia puntual y uniforme de fₙ(x)" },
  { value: "bernstein", label: "Polinomios de Bernstein (Weierstrass)" },
] as const

const DEFAULTS = { modo: "uniforme", fn: "x^n", lim: "", a: "0", b: "1", g: "abs(x - 0,5)" }

export function FunctionSequenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "bernstein" ? "bernstein" : "uniforme"
  const family = useMemo(() => parseFamily(values.fn), [values.fn])
  const limit = values.lim.trim() === "" ? null : parseLimit(values.lim)
  const g = useMemo(() => parseLimit(values.g), [values.g])
  const a = parseReal(values.a, "El extremo a")
  const b = parseReal(values.b, "El extremo b")
  const order = a.ok && b.ok && a.value >= b.value ? "Hace falta a < b." : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué estudiar" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "uniforme" ? (
            <>
              <TextField label="fₙ(x)" value={values.fn} onChange={(v) => setValue("fn", v)} error={family.ok ? null : family.error} hint="Con x y n, + − * / ^, sin, cos, exp, ln, sqrt, abs. Por ejemplo x^n, n*x*exp(-n*x) o sin(n*x)/n." />
              <TextField label="Límite f(x) (opcional)" value={values.lim} onChange={(v) => setValue("lim", v)} error={limit && !limit.ok ? limit.error : null} hint="Vacío: se estima como fₙ(x) para n muy grande." />
              <NumberField label="Extremo a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
              <NumberField label="Extremo b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
            </>
          ) : (
            <TextField label="f(x) en [0, 1]" value={values.g} onChange={(v) => setValue("g", v)} error={g.ok ? null : g.error} hint="Función continua en [0, 1]." />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "uniforme" ? (
        family.ok && a.ok && b.ok && !order && (!limit || limit.ok) ? <Uniform f={family.value} a={a.value} b={b.value} limit={limit && limit.ok ? limit.value : undefined} /> : <InvalidNotice />
      ) : g.ok ? (
        <Bernstein f={g.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Uniform({ f, a, b, limit }: { f: Parameters<typeof analyzeFamily>[0]; a: number; b: number; limit?: (x: number) => number }) {
  const r = useMemo(() => analyzeFamily(f, a, b, limit), [f, a, b, limit])
  return (
    <>
      <ResultCard label={`Convergencia en [${formatNumber(a, 4)}, ${formatNumber(b, 4)}]`} value={r.verdict === "uniforme" ? "Uniforme" : r.verdict === "puntual, no uniforme" ? "Puntual, no uniforme" : "No converge puntualmente"} detail={r.explanation} />
      <DataTable caption={r.limitKnown ? "Límite dado" : "Límite puntual estimado"} columns={["x", "f(x) = lím fₙ(x)"]} rows={r.samples.map((s, i) => ({ key: i, cells: [formatNumber(s.x, 5), s.limit === null ? "no existe" : formatNumber(s.limit, 6)] }))} />
      {r.norms.length > 0 && <DataTable caption="Norma del supremo ‖fₙ − f‖∞ (en una malla fina)" columns={["n", "‖fₙ − f‖∞", "Se alcanza cerca de x ="]} rows={r.norms.map((s) => ({ key: s.n, cells: [String(s.n), formatNumber(s.sup, 6), formatNumber(s.at, 6)] }))} />}
      <Callout>fₙ → f uniformemente en el intervalo si y solo si ‖fₙ − f‖∞ → 0. Si las fₙ son continuas y el límite puntual no lo es, la convergencia no puede ser uniforme. La norma se estima en una malla y cerca de los extremos: un «uniforme» es «no se ha visto fallar».</Callout>
    </>
  )
}

function Bernstein({ f }: { f: (x: number) => number }) {
  const errors = useMemo(() => bernsteinErrors(f), [f])
  const xs = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]
  return (
    <>
      <ResultCard label="Teorema de aproximación de Weierstrass" value={`‖Bₙ f − f‖∞ = ${formatNumber(errors[errors.length - 1].sup, 4)} con n = ${errors[errors.length - 1].n}`} detail="Bₙ(f)(x) = Σ f(k/n)·C(n, k)·xᵏ(1−x)ⁿ⁻ᵏ converge a f uniformemente en [0, 1] para toda f continua." />
      <DataTable caption="Error máximo" columns={["n", "‖Bₙ f − f‖∞", "Se alcanza cerca de x ="]} rows={errors.map((e) => ({ key: e.n, cells: [String(e.n), formatNumber(e.sup, 6), formatNumber(e.at, 5)] }))} />
      <DataTable caption="Valores de Bₙ f" columns={["x", "f(x)", "B₅", "B₂₀", "B₁₀₀"]} rows={xs.map((x) => ({ key: x, cells: [String(x).replace(".", ","), formatNumber(f(x), 6), formatNumber(bernstein(f, 5, x), 6), formatNumber(bernstein(f, 20, x), 6), formatNumber(bernstein(f, 100, x), 6)] }))} />
    </>
  )
}

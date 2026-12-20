"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { amdahl, amdahlCurve, arithmeticMean, averageAccess, averageAccessParallel, geometricMean, harmonicMean, idealPipeline, ironLaw, weightedCpi, type Improvement, type Level, type Mix } from "@/lib/tools/digital/ac-performance"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "hierro", label: "Ley de hierro: tiempo, CPI y MIPS" },
  { value: "amdahl", label: "Ley de Amdahl (una o varias mejoras)" },
  { value: "medias", label: "Medias de un benchmark" },
  { value: "segmentacion", label: "Segmentación ideal" },
  { value: "memoria", label: "Tiempo medio de acceso a memoria" },
] as const

const DEFAULTS = {
  modo: "hierro",
  n: "1e9", mix: "ALU 0,5 1\nCarga/almacén 0,3 2\nSalto 0,2 5", f: "2", fb: "", cpib: "",
  mej: "0,4 4\n0,3 3",
  x: "1,355 1,24",
  k: "5", ni: "100", ts: "1", tn: "5",
  niv: "Caché 0,9 1\nMemoria 1 10", par: "0",
}

const num = (text: string) => parseNumber(text.replace(",", "."))

// Líneas «nombre a b»: el nombre puede llevar espacios (se lee desde el final).
function parseRows(text: string, count: number): { rows: { name: string; v: number[] }[]; error: string | null } {
  const rows: { name: string; v: number[] }[] = []
  for (const [i, line] of text.split(/\n/).entries()) {
    if (!line.trim()) continue
    const tokens = line.trim().split(/\s+/)
    const nums = tokens.slice(-count).map((t) => num(t))
    if (tokens.length < count || nums.some((v) => v == null)) return { rows, error: `Línea ${i + 1}: escribe «nombre` + " número".repeat(count) + "»." }
    rows.push({ name: tokens.slice(0, -count).join(" ") || `${rows.length + 1}`, v: nums as number[] })
  }
  return { rows, error: rows.length === 0 ? "Escribe al menos una línea." : null }
}

export function AcPerformanceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = MODES.some((m) => m.value === values.modo) ? values.modo : "hierro"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "hierro" && <HierroInputs values={values} setValue={setValue} />}
          {mode === "amdahl" && <TextAreaField label="Mejoras (fracción y aceleración por línea)" value={values.mej} onChange={(v) => setValue("mej", v)} hint="Cada línea: fracción del tiempo original (0 a 1) y cuánto se acelera esa parte. Se admite un nombre delante." rows={5} />}
          {mode === "medias" && <TextAreaField label="Valores (tiempos o aceleraciones)" value={values.x} onChange={(v) => setValue("x", v)} hint="Separados por espacios; la coma es el decimal." rows={4} />}
          {mode === "segmentacion" && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Etapas (k)" value={values.k} onChange={(v) => setValue("k", v)} />
              <NumberField label="Instrucciones (n)" value={values.ni} onChange={(v) => setValue("ni", v)} />
              <NumberField label="Tiempo de etapa (ns)" value={values.ts} onChange={(v) => setValue("ts", v)} />
              <NumberField label="Tiempo sin segmentar (ns)" value={values.tn} onChange={(v) => setValue("tn", v)} />
            </div>
          )}
          {mode === "memoria" && (
            <>
              <TextAreaField label="Niveles (nombre, tasa de aciertos y tiempo)" value={values.niv} onChange={(v) => setValue("niv", v)} hint="De más rápido a más lento; el último nivel acierta siempre (tasa 1)." rows={5} />
              <SelectField label="Modelo de acceso" value={values.par} onChange={(v) => setValue("par", v)} options={[{ value: "0", label: "t = A·tc + (1 − A)·t_resto (de los apuntes)" }, { value: "1", label: "El fallo paga también el acceso al nivel" }]} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "hierro" && <Hierro values={values} />}
      {mode === "amdahl" && <Amdahl text={values.mej} />}
      {mode === "medias" && <Medias text={values.x} />}
      {mode === "segmentacion" && <Segmentacion values={values} />}
      {mode === "memoria" && <Memoria text={values.niv} parallel={values.par === "0"} />}
    </ToolLayout>
  )
}

type Values = typeof DEFAULTS
type SetValue = (key: keyof Values, value: string) => void

function HierroInputs({ values, setValue }: { values: Values; setValue: SetValue }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Instrucciones (N)" value={values.n} onChange={(v) => setValue("n", v)} />
        <NumberField label="Frecuencia (GHz)" value={values.f} onChange={(v) => setValue("f", v)} />
      </div>
      <TextAreaField label="Mezcla de instrucciones (tipo, fracción y CPI)" value={values.mix} onChange={(v) => setValue("mix", v)} hint="Una línea por tipo. Si solo sabes el CPI medio, una línea «Todas 1 2,5»." rows={4} />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Otra máquina: frecuencia (GHz)" value={values.fb} onChange={(v) => setValue("fb", v)} hint="Opcional, para la aceleración." />
        <NumberField label="Otra máquina: CPI" value={values.cpib} onChange={(v) => setValue("cpib", v)} />
      </div>
    </>
  )
}

function Hierro({ values }: { values: Values }) {
  const n = parsePositive(values.n.replace(",", "."), "N")
  const f = parsePositive(values.f.replace(",", "."), "La frecuencia")
  const mix = parseRows(values.mix, 2)
  if (!n.ok || !f.ok || mix.error) return <InvalidNotice>{!n.ok ? n.error : !f.ok ? f.error : mix.error}</InvalidNotice>
  const parts: Mix[] = mix.rows.map((r) => ({ name: r.name, fraction: r.v[0], cpi: r.v[1] }))
  const total = parts.reduce((s, p) => s + p.fraction, 0)
  if (Math.abs(total - 1) > 1e-6) return <InvalidNotice>Las fracciones suman {formatNumber(total, 4)}; tienen que sumar 1.</InvalidNotice>
  const cpi = weightedCpi(parts)
  const a = ironLaw(n.value, cpi, f.value * 1e9)
  const fb = values.fb.trim() ? parsePositive(values.fb.replace(",", "."), "La frecuencia de la otra máquina") : null
  const cb = values.cpib.trim() ? parsePositive(values.cpib.replace(",", "."), "El CPI de la otra máquina") : null
  const other = fb?.ok && cb?.ok ? ironLaw(n.value, cb.value, fb.value * 1e9) : null
  return (
    <>
      <ResultCard label="Tiempo de CPU  T = N · CPI / f" value={`${formatNumber(a.time, 6)} s`} detail={`CPI medio = ${formatNumber(cpi, 6)} · ${formatNumber(a.mips, 6)} MIPS`} />
      <StatGrid>
        <Stat label="CPI medio" value={formatNumber(cpi, 6)} />
        <Stat label="MIPS" value={formatNumber(a.mips, 6)} />
        <Stat label="Instr. por segundo" value={formatNumber(a.ips, 6)} />
        <Stat label="Ciclo" value={`${formatNumber(1 / f.value, 6)} ns`} />
        <Stat label="IPC" value={formatNumber(1 / cpi, 6)} />
      </StatGrid>
      {other && <ResultCard peek={false} label="Aceleración de esta máquina respecto a la otra" value={formatNumber(other.time / a.time, 6)} detail={`La otra tarda ${formatNumber(other.time, 6)} s (${formatNumber(other.mips, 6)} MIPS). Ojo: los MIPS no sirven para comparar máquinas con distinto repertorio.`} />}
      <DataTable caption="Contribución de cada tipo al CPI" columns={["Tipo", "Fracción", "CPI", "Fracción · CPI"]} rows={parts.map((p, i) => ({ key: i, cells: [p.name, formatPercent(p.fraction, 4), formatNumber(p.cpi, 6), formatNumber(p.fraction * p.cpi, 6)] }))} />
    </>
  )
}

function Amdahl({ text }: { text: string }) {
  const rows = parseRows(text, 2)
  if (rows.error) return <InvalidNotice>{rows.error}</InvalidNotice>
  const parts: Improvement[] = rows.rows.map((r) => ({ name: r.name, fraction: r.v[0], speedup: r.v[1] }))
  const r = amdahl(parts)
  if ("error" in r) return <InvalidNotice>{r.error}</InvalidNotice>
  const curve = parts.length === 1 ? amdahlCurve(parts[0].fraction, Math.max(10, parts[0].speedup * 2), 12) : []
  return (
    <>
      <ResultCard label="Aceleración global  1 / ((1 − ΣF) + ΣF/S)" value={formatNumber(r.speedup, 6)} detail={`El tiempo nuevo es el ${formatPercent(r.improved, 4)} del original${Number.isFinite(r.limit) ? ` · límite con aceleración infinita: ${formatNumber(r.limit, 6)}` : ""}`} />
      <StatGrid>
        <Stat label="Parte sin mejorar" value={formatPercent(r.unaffected, 4)} />
        <Stat label="Tiempo nuevo (relativo)" value={formatNumber(r.improved, 6)} />
      </StatGrid>
      <DataTable caption="Reparto del tiempo nuevo" columns={["Parte", "Tiempo original", "Aceleración", "Tiempo nuevo"]} rows={[...parts.map((p, i) => ({ key: i, cells: [p.name, formatNumber(p.fraction, 6), formatNumber(p.speedup, 6), formatNumber(p.fraction / p.speedup, 6)] })), { key: "resto", cells: ["Sin mejorar", formatNumber(r.unaffected, 6), "1", formatNumber(r.unaffected, 6)] }]} />
      {curve.length > 0 && <DataTable caption="Rendimientos decrecientes: aceleración global según la de la parte mejorada" columns={["Aceleración de la parte", "Aceleración global"]} rows={curve.map((c, i) => ({ key: i, cells: [formatNumber(c.speedup, 4), formatNumber(c.global, 4)] }))} />}
    </>
  )
}

function Medias({ text }: { text: string }) {
  const values: number[] = []
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const v = num(token)
    if (v == null || v <= 0) return <InvalidNotice>«{token.slice(0, 20)}» no es un número positivo.</InvalidNotice>
    values.push(v)
  }
  if (values.length < 2) return <InvalidNotice>Escribe al menos dos valores.</InvalidNotice>
  return (
    <>
      <ResultCard label="Media geométrica (la que no depende de la máquina de referencia)" value={formatNumber(geometricMean(values), 6)} detail="Para razones de tiempos (SPEC) es la media correcta; la aritmética es para tiempos y la armónica para velocidades." />
      <StatGrid>
        <Stat label="Aritmética" value={formatNumber(arithmeticMean(values), 6)} />
        <Stat label="Armónica" value={formatNumber(harmonicMean(values), 6)} />
        <Stat label="Valores" value={values.length} />
      </StatGrid>
    </>
  )
}

function Segmentacion({ values }: { values: Values }) {
  const k = parseIntegerIn(values.k, "Las etapas", 1, 64)
  const n = parseIntegerIn(values.ni, "Las instrucciones", 1, 1e9)
  const ts = parsePositive(values.ts.replace(",", "."), "El tiempo de etapa")
  const tn = parsePositive(values.tn.replace(",", "."), "El tiempo sin segmentar")
  const bad = [k, n, ts, tn].find((p) => !p.ok)
  if (bad && !bad.ok) return <InvalidNotice>{bad.error}</InvalidNotice>
  if (!k.ok || !n.ok || !ts.ok || !tn.ok) return null
  const r = idealPipeline(k.value, n.value, ts.value, tn.value)
  return (
    <>
      <ResultCard label="Aceleración de la segmentación" value={formatNumber(r.speedup, 6)} detail={`${r.cycles} ciclos = k + n − 1 · ${formatNumber(r.pipelined, 6)} ns frente a ${formatNumber(r.sequential, 6)} ns · límite con n → ∞: ${formatNumber(r.limit, 6)}`} />
      <StatGrid>
        <Stat label="Ciclos" value={r.cycles} />
        <Stat label="Tiempo segmentado" value={`${formatNumber(r.pipelined, 6)} ns`} />
        <Stat label="Tiempo sin segmentar" value={`${formatNumber(r.sequential, 6)} ns`} />
      </StatGrid>
    </>
  )
}

function Memoria({ text, parallel }: { text: string; parallel: boolean }) {
  const rows = parseRows(text, 2)
  if (rows.error) return <InvalidNotice>{rows.error}</InvalidNotice>
  const levels: Level[] = rows.rows.map((r) => ({ name: r.name, hit: r.v[0], time: r.v[1] }))
  if (levels.some((l) => l.hit < 0 || l.hit > 1 || l.time < 0)) return <InvalidNotice>Las tasas de acierto van de 0 a 1 y los tiempos no pueden ser negativos.</InvalidNotice>
  if (levels.length < 2) return <InvalidNotice>Hacen falta al menos dos niveles.</InvalidNotice>
  const t = parallel ? averageAccessParallel(levels) : averageAccess(levels)
  return (
    <>
      <ResultCard label="Tiempo medio de acceso" value={formatNumber(t, 6)} detail={`Frente a ${formatNumber(levels[levels.length - 1].time, 6)} de ir siempre al último nivel: aceleración ${formatNumber(levels[levels.length - 1].time / t, 6)}`} />
      <DataTable caption="Niveles" columns={["Nivel", "Tasa de aciertos", "Tiempo"]} rows={levels.map((l, i) => ({ key: i, cells: [l.name, formatNumber(l.hit, 6), formatNumber(l.time, 6)] }))} />
    </>
  )
}

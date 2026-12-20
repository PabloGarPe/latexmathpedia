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
import { curvePoints, ledResistor, seriesCircuit, thermalVoltage, zenerDesign, zenerPoint, type DiodeModel, type ZenerSpec } from "@/lib/tools/electronics/diode"
import { firstError, siNonNegative, siPositive, siReal } from "@/lib/tools/electronics/inputs"
import { formatSI } from "@/lib/tools/electronics/si"
import { formatNumber } from "@/lib/tools/format"
import type { Parsed } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "punto", label: "Punto de trabajo del diodo (recta de carga)" },
  { value: "zener", label: "Regulador con diodo Zener" },
  { value: "led", label: "Resistencia de un LED" },
] as const
const MODELS = [
  { value: "ideal", label: "Ideal (interruptor)" },
  { value: "cvd", label: "Tensión constante Vγ (y RB)" },
  { value: "exp", label: "Exponencial (Shockley, con Newton)" },
] as const

const DEFAULTS = {
  modo: "punto",
  vs: "10",
  r: "100",
  modelo: "cvd",
  vf: "0,7",
  rb: "0",
  is: "1p",
  n: "1",
  temp: "300",
  vinmin: "10",
  vinmax: "14",
  rs: "84",
  vz: "5,1",
  rlmin: "100",
  rlmax: "400",
  izmin: "5m",
  pzmax: "500m",
  vled: "2",
  iled: "20m",
  nled: "1",
}

type Mode = (typeof MODES)[number]["value"]

// Valor de un campo ya validado (los que fallan no llegan a usarse).
const num = (parsed: Parsed<number>) => (parsed.ok ? parsed.value : Number.NaN)

export function DiodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.some((m) => m.value === values.modo) ? (values.modo as Mode) : "punto"
  const field = (key: keyof typeof DEFAULTS, label: string, hint?: string, error?: string | null) => <NumberField label={label} value={values[key]} onChange={(v) => setValue(key, v)} hint={hint} error={error} />
  const errors: Record<string, string | null> = {}
  const check = <T,>(key: string, result: Parsed<T>): Parsed<T> => {
    errors[key] = result.ok ? null : result.error
    return result
  }

  let body: React.ReactNode = <InvalidNotice />
  let fields: React.ReactNode = null

  if (mode === "punto") {
    const vs = check("vs", siReal(values.vs, "La tensión de la fuente"))
    const r = check("r", siPositive(values.r, "La resistencia"))
    const vf = check("vf", siNonNegative(values.vf, "Vγ"))
    const rb = check("rb", siNonNegative(values.rb, "RB"))
    const is = check("is", siPositive(values.is, "IS"))
    const n = check("n", siPositive(values.n, "n"))
    const temp = check("temp", siPositive(values.temp, "La temperatura"))
    const model = values.modelo
    const relevant = model === "ideal" ? [vs, r] : model === "cvd" ? [vs, r, vf, rb] : [vs, r, is, n, temp]
    fields = (
      <>
        {field("vs", "Fuente VS (V)", "Admite prefijos: 4k7, 10m, 100n…", errors.vs)}
        {field("r", "Resistencia en serie R (Ω)", undefined, errors.r)}
        <SelectField label="Modelo del diodo" value={model as "ideal" | "cvd" | "exp"} onChange={(v) => setValue("modelo", v)} options={MODELS} />
        {model === "cvd" && (
          <>
            {field("vf", "Vγ (V)", "0,7 V en el silicio.", errors.vf)}
            {field("rb", "RB (Ω)", "0 = segunda aproximación; >0 = tercera.", errors.rb)}
          </>
        )}
        {model === "exp" && (
          <>
            {field("is", "Corriente de saturación IS (A)", "1p = 10⁻¹² A.", errors.is)}
            {field("n", "Coeficiente de emisión n", "Entre 1 y 2 (los apuntes usan 2 para el Si).", errors.n)}
            {field("temp", "Temperatura (K)", undefined, errors.temp)}
          </>
        )}
      </>
    )
    const error = firstError(...relevant)
    if (!error) body = <PointResults vs={num(vs)} r={num(r)} model={model as "ideal" | "cvd" | "exp"} vf={vf.ok ? vf.value : 0.7} rb={rb.ok ? rb.value : 0} is={is.ok ? is.value : 1e-12} n={n.ok ? n.value : 1} temperature={temp.ok ? temp.value : 300} />
  } else if (mode === "zener") {
    const vinmin = check("vinmin", siPositive(values.vinmin, "Vin mínima"))
    const vinmax = check("vinmax", siPositive(values.vinmax, "Vin máxima"))
    const rs = check("rs", siPositive(values.rs, "RS"))
    const vz = check("vz", siPositive(values.vz, "VZ"))
    const rlmin = check("rlmin", siPositive(values.rlmin, "RL mínima"))
    const rlmaxText = values.rlmax.trim()
    const rlmax = check("rlmax", rlmaxText === "" || /^(inf|∞)/i.test(rlmaxText) ? ({ ok: true, value: Infinity } as Parsed<number>) : siPositive(values.rlmax, "RL máxima"))
    const izmin = check("izmin", siNonNegative(values.izmin, "IZmín"))
    const pzmax = check("pzmax", siPositive(values.pzmax, "PZmáx"))
    if (vinmin.ok && vinmax.ok && vinmin.value > vinmax.value) errors.vinmax = "No puede ser menor que la mínima."
    if (rlmin.ok && rlmax.ok && rlmin.value > rlmax.value) errors.rlmax = "No puede ser menor que la mínima."
    fields = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {field("vinmin", "Vin mín. (V)", undefined, errors.vinmin)}
          {field("vinmax", "Vin máx. (V)", "Igual a la mínima si es fija.", errors.vinmax)}
        </div>
        {field("rs", "Resistencia serie RS (Ω)", undefined, errors.rs)}
        {field("vz", "Tensión Zener VZ (V)", undefined, errors.vz)}
        <div className="grid grid-cols-2 gap-3">
          {field("rlmin", "RL mín. (Ω)", "Carga más exigente.", errors.rlmin)}
          {field("rlmax", "RL máx. (Ω)", "Vacío = sin carga.", errors.rlmax)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("izmin", "IZmín (A)", "Para seguir en ruptura.", errors.izmin)}
          {field("pzmax", "PZmáx (W)", "De la hoja de datos.", errors.pzmax)}
        </div>
      </>
    )
    const error = firstError(vinmin, vinmax, rs, vz, rlmin, rlmax, izmin, pzmax) ?? errors.vinmax ?? errors.rlmax ?? null
    if (!error) {
      body = <ZenerResults spec={{ vinMin: num(vinmin), vinMax: num(vinmax), rs: num(rs), vz: num(vz), rlMin: num(rlmin), rlMax: num(rlmax), izMin: num(izmin), pzMax: num(pzmax) }} />
    }
  } else {
    const vs = check("vs", siPositive(values.vs, "La alimentación"))
    const vled = check("vled", siPositive(values.vled, "VLED"))
    const iled = check("iled", siPositive(values.iled, "ILED"))
    const nled = check("nled", siPositive(values.nled, "El número de LED"))
    if (nled.ok && !Number.isInteger(nled.value)) errors.nled = "El número de LED tiene que ser entero."
    fields = (
      <>
        {field("vs", "Alimentación (V)", undefined, errors.vs)}
        {field("vled", "Caída del LED VLED (V)", "≈1,8 V rojo, 2,1 V verde, 3 V azul y blanco.", errors.vled)}
        {field("iled", "Corriente ILED (A)", "Nominal: 20 mA.", errors.iled)}
        {field("nled", "LED en serie", undefined, errors.nled)}
      </>
    )
    if (!firstError(vs, vled, iled, nled) && !errors.nled) body = <LedResults vs={num(vs)} vled={num(vled)} current={num(iled)} count={num(nled)} />
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {fields}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {body}
    </ToolLayout>
  )
}

const modelOf = (kind: "ideal" | "cvd" | "exp", vf: number, rb: number, is: number, n: number, temperature: number): DiodeModel =>
  kind === "ideal" ? { kind } : kind === "cvd" ? { kind, vf, rb } : { kind, is, n, temperature }

function PointResults({ vs, r, model, vf, rb, is, n, temperature }: { vs: number; r: number; model: "ideal" | "cvd" | "exp"; vf: number; rb: number; is: number; n: number; temperature: number }) {
  const chosen = modelOf(model, vf, rb, is, n, temperature)
  const result = seriesCircuit(vs, r, chosen)
  const models: { key: string; label: string; model: DiodeModel }[] = [
    { key: "ideal", label: "Ideal", model: { kind: "ideal" } },
    { key: "cvd", label: `Tensión constante (${formatNumber(vf, 3)} V)`, model: { kind: "cvd", vf, rb: 0 } },
    ...(rb > 0 ? [{ key: "cvd-rb", label: `Tensión constante y RB = ${formatSI(rb, "Ω")}`, model: { kind: "cvd", vf, rb } as DiodeModel }] : []),
    { key: "exp", label: "Exponencial", model: { kind: "exp", is, n, temperature } },
  ]
  const nvt = n * thermalVoltage(temperature)
  const iMax = Math.max(vs / r, 1e-9) * 1000
  const xMax = vs > 0 ? Math.min(vs, Math.max(1.2, result.vd * 1.6)) : 1
  const forward = vs > 0
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Fuente {formatSI(vs, "V")} · resistencia {formatSI(r, "Ω")}</span>}
        label="Corriente del diodo ID"
        value={formatSI(result.id, "A")}
        detail={result.conducts ? `VD = ${formatSI(result.vd, "V")} · VR = ${formatSI(result.vr, "V")}` : `El diodo está cortado: soporta ${formatSI(result.vd, "V")}.`}
      />
      <StatGrid>
        <Stat label="Tensión del diodo VD" value={formatSI(result.vd, "V")} />
        <Stat label="Tensión en R (salida)" value={formatSI(result.vr, "V")} />
        <Stat label="Potencia en el diodo" value={formatSI(Math.abs(result.vd * result.id), "W")} />
        <Stat label={model === "exp" && result.rd ? "Resistencia dinámica rd" : "Potencia en R"} value={model === "exp" && result.rd ? formatSI(result.rd, "Ω") : formatSI(result.id * result.id * r, "W")} />
      </StatGrid>
      <DataTable
        caption="El mismo circuito con cada modelo"
        columns={["Modelo", "ID", "VD", "V en R"]}
        rows={models.map((m) => {
          const x = seriesCircuit(vs, r, m.model)
          return { key: m.key, highlighted: m.model.kind === chosen.kind && (m.key !== "cvd" || rb === 0) && (m.key !== "cvd-rb" || rb > 0), cells: [m.label, formatSI(x.id, "A"), formatSI(x.vd, "V"), formatSI(x.vr, "V")] }
        })}
      />
      {forward && (
        <PlotChart
          label="Recta de carga y característica del diodo: se cortan en el punto de trabajo"
          xLabel="VD (V); corriente en mA"
          window={{ x: [0, xMax], y: [0, iMax * 1.2] }}
          series={[
            { label: "Recta de carga", ...SERIES_STYLES[1], points: [{ x: 0, y: (vs / r) * 1000 }, { x: vs, y: 0 }] },
            { label: "Diodo", ...SERIES_STYLES[0], points: curvePoints(chosen, xMax, iMax * 1.2) },
            { label: "Punto de trabajo", ...SERIES_STYLES[4], dots: true, points: [{ x: result.vd, y: result.id * 1000 }] },
          ]}
        />
      )}
      {model === "exp" && result.iterations && result.iterations.length > 0 && (
        <Steps title="Ver las iteraciones de Newton">
          <p className="mb-2 text-sm text-muted-foreground">
            Se resuelve <span className="font-mono">g(VD) = (VS − VD)/R − IS(e^(VD/nVT) − 1) = 0</span> con n·VT = {formatSI(nvt, "V")} (VT = kT/q = {formatSI(thermalVoltage(temperature), "V")}). Cada paso: VD ← VD − g/g′. Arranca de la tensión que daría la corriente VS/R.
          </p>
          <DataTable
            caption="Iteraciones"
            columns={["Iteración", "VD (V)", "ID (mA)", "g(VD) (mA)"]}
            rows={result.iterations.map((it) => ({ key: it.step, cells: [it.step, formatNumber(it.vd, 9), formatNumber(it.id * 1000, 9), formatNumber(it.residual * 1000, 3)] }))}
            moreLabel={`Ver las ${result.iterations.length} iteraciones`}
          />
        </Steps>
      )}
    </>
  )
}

function ZenerResults({ spec }: { spec: ZenerSpec }) {
  const design = zenerDesign(spec)
  const corners = [
    { key: "a", label: "Vin mínima, RL mínima", vin: spec.vinMin, rl: spec.rlMin },
    { key: "b", label: "Vin mínima, RL máxima", vin: spec.vinMin, rl: spec.rlMax },
    { key: "c", label: "Vin máxima, RL mínima", vin: spec.vinMax, rl: spec.rlMin },
    { key: "d", label: "Vin máxima, RL máxima", vin: spec.vinMax, rl: spec.rlMax },
  ].map((c) => ({ ...c, point: zenerPoint(c.vin, spec.rs, spec.vz, c.rl) }))
  const out = corners.map((c) => c.point.vo)
  const verdict = design.ok ? "Regula en todo el margen" : !design.holdsMinimum ? "Deja de regular (IZ < IZmín) con Vin mínima y la carga máxima" : "Se pasa de potencia (IZ > IZmáx) con Vin máxima y sin carga"
  const curves = [spec.rlMin, spec.rlMax].filter((v, i, all) => all.indexOf(v) === i).map((rl, i) => ({
    label: Number.isFinite(rl) ? `RL = ${formatSI(rl, "Ω")}` : "Sin carga",
    ...SERIES_STYLES[i],
    points: Array.from({ length: 61 }, (_, k) => {
      const vin = (spec.vinMax * 1.25 * k) / 60
      return { x: vin, y: zenerPoint(vin, spec.rs, spec.vz, rl).vo }
    }),
  }))
  return (
    <>
      <ResultCard
        label="Margen de la resistencia serie"
        value={design.feasible ? `${formatSI(design.rsMin, "Ω")} ≤ RS ≤ ${formatSI(design.rsMax, "Ω")}` : "Sin solución"}
        detail={design.feasible ? `Con RS = ${formatSI(spec.rs, "Ω")}: ${verdict}.` : "Con Vin mínima y la carga más exigente no llega corriente suficiente: sube Vin, baja VZ o aligera la carga."}
      />
      <StatGrid>
        <Stat label="Tensión de salida" value={Math.max(...out) - Math.min(...out) < 1e-9 ? formatSI(spec.vz, "V") : `${formatSI(Math.min(...out), "V")} – ${formatSI(Math.max(...out), "V")}`} />
        <Stat label="IZ mínima / máxima" value={`${formatSI(Math.min(...corners.map((c) => c.point.iz)), "A")} / ${formatSI(Math.max(...corners.map((c) => c.point.iz)), "A")}`} />
        <Stat label="IZmáx = PZmáx / VZ" value={formatSI(design.izMax, "A")} />
        <Stat label="RL mínima admisible" value={design.rlMin == null ? "—" : formatSI(design.rlMin, "Ω")} />
      </StatGrid>
      <DataTable
        caption="Las cuatro esquinas del margen de entrada y de carga"
        columns={["Caso", "Zener", "Vout", "IS", "IL", "IZ", "PZ"]}
        rows={corners.map((c) => ({
          key: c.key,
          cells: [c.label, c.point.state === "regula" ? "regula" : "cortado", formatSI(c.point.vo, "V"), formatSI(c.point.is, "A"), formatSI(c.point.il, "A"), formatSI(c.point.iz, "A"), formatSI(c.point.pz, "W")],
        }))}
      />
      <PlotChart label="Tensión de salida frente a la de entrada: se aplana en VZ cuando el Zener entra en ruptura" xLabel="Vin (V); salida en V" series={curves} />
      <Steps title="Ver las condiciones">
        <MathBlock tex={`I_Z=\\frac{V_{in}-V_Z}{R_S}-\\frac{V_Z}{R_L}\\qquad R_S\\le\\frac{V_{in,\\min}-V_Z}{I_{Z,\\min}+V_Z/R_{L,\\min}}\\qquad R_S\\ge\\frac{V_{in,\\max}-V_Z}{I_{Z,\\max}+V_Z/R_{L,\\max}}`} />
        <p className="mt-2 text-sm text-muted-foreground">
          El Zener se modela con la fuente de tensión VZ de los apuntes (IZ &gt; 0). Si Vin·RL/(RS + RL) no pasa de VZ, está en circuito abierto y la salida es ese divisor.
        </p>
      </Steps>
    </>
  )
}

function LedResults({ vs, vled, current, count }: { vs: number; vled: number; current: number; count: number }) {
  const led = ledResistor(vs, vled, current, count)
  if (!led) return <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">La alimentación no supera la caída de {count === 1 ? "el LED" : `los ${count} LED`} ({formatSI(count * vled, "V")}): el LED no se enciende.</div>
  return (
    <>
      <ResultCard
        statement={<MathBlock tex="R=\frac{V_{fuente}-V_{LED}}{I_{LED}}" display={false} />}
        label="Resistencia limitadora"
        value={formatSI(led.resistance, "Ω")}
        detail={`Disipa ${formatSI(led.power, "W")}: ${led.power <= 0.25 ? "basta una de ¼ W" : "hace falta una de más potencia"}.`}
      />
      <DataTable
        caption="Valor normalizado inmediato superior (la corriente queda algo por debajo de la nominal)"
        columns={["Serie", "R normalizada", "Corriente real", "Potencia en R"]}
        rows={led.standard.map((s) => ({ key: s.series, cells: [s.series, formatSI(s.value, "Ω"), formatSI(s.current, "A"), formatSI(s.power, "W")] }))}
      />
    </>
  )
}

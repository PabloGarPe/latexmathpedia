"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { firstError, siList, siNonNegative, siPositive, siReal } from "@/lib/tools/electronics/inputs"
import {
  ampModel,
  bode,
  closedLoopBandwidth,
  comparator,
  integratorOutput,
  isBalanced,
  output,
  saturationLevels,
  schmittLoop,
  schmittResponse,
  schmittThresholds,
  timeToSaturation,
  toDecibels,
  virtualNode,
  type Amp,
  type Integrator,
  type Schmitt,
} from "@/lib/tools/electronics/opamp"
import { formatSI } from "@/lib/tools/electronics/si"
import { formatNumber } from "@/lib/tools/format"
import type { Parsed } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "inversor", label: "Amplificador inversor" },
  { value: "no-inversor", label: "Amplificador no inversor" },
  { value: "seguidor", label: "Seguidor (buffer)" },
  { value: "sumador", label: "Sumador inversor" },
  { value: "diferencial", label: "Amplificador diferencial" },
  { value: "integrador", label: "Integrador" },
  { value: "schmitt-inv", label: "Disparador de Schmitt inversor" },
  { value: "schmitt-no", label: "Disparador de Schmitt no inversor" },
  { value: "comparador", label: "Comparador simple (sin realimentación)" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = {
  modo: "inversor",
  r1: "1k",
  rf: "10k",
  vin: "0,5",
  rs: "1k 2k 5k",
  vins: "0,1 0,2 0,3",
  r2: "1k",
  r3: "10k",
  r4: "10k",
  vm: "0,5",
  vp: "0,8",
  ri: "10k",
  c: "100n",
  vo0: "0",
  rpar: "",
  t: "1m",
  sr1: "1k",
  sr2: "9k",
  vref: "0",
  seq: "-3 -2 -1 0 1 2 3 2 1 0 -1 -2",
  vcc: "15",
  drop: "2",
  a0: "200k",
  gbw: "1M",
}

const num = (parsed: Parsed<number>) => (parsed.ok ? parsed.value : Number.NaN)
const tex = (value: number) => formatNumber(value, 4).replace(".", "{,}")

export function OpAmpTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.some((m) => m.value === values.modo) ? (values.modo as Mode) : "inversor"
  const errors: Record<string, string | null> = {}
  const check = <T,>(key: string, result: Parsed<T>): Parsed<T> => {
    errors[key] = result.ok ? null : result.error
    return result
  }
  const field = (key: keyof typeof DEFAULTS, label: string, hint?: string) => <NumberField label={label} value={values[key]} onChange={(v) => setValue(key, v)} hint={hint} error={errors[key]} />
  const wide = (key: keyof typeof DEFAULTS, label: string, hint?: string) => <TextField label={label} value={values[key]} onChange={(v) => setValue(key, v)} hint={hint} error={errors[key]} />

  const vcc = check("vcc", siPositive(values.vcc, "VCC"))
  const drop = check("drop", siNonNegative(values.drop, "La caída"))
  const a0 = check("a0", siPositive(values.a0, "A₀"))
  const gbw = check("gbw", siPositive(values.gbw, "El GBW"))
  const supply = firstError(vcc, drop, a0, gbw) ?? (vcc.ok && drop.ok && drop.value >= vcc.value ? (errors.drop = "Tiene que ser menor que VCC.") : null)

  let fields: React.ReactNode = null
  let body: React.ReactNode = <InvalidNotice />
  const common = { vcc: num(vcc), drop: num(drop), a0: num(a0), gbw: num(gbw) }

  if (mode === "inversor" || mode === "no-inversor") {
    const r1 = check("r1", siPositive(values.r1, "R₁"))
    const rf = check("rf", siPositive(values.rf, "Rf"))
    const vin = check("vin", siReal(values.vin, "vin"))
    fields = (
      <>
        {field("r1", "R₁ (Ω)", "Admite prefijos: 4k7, 10m, 100n…")}
        {field("rf", "Rf (Ω)")}
        {field("vin", "Entrada vin (V)")}
      </>
    )
    if (!firstError(r1, rf, vin) && !supply) body = <AmpResults amp={{ kind: mode, r1: num(r1), rf: num(rf) }} vin={[num(vin)]} {...common} />
  } else if (mode === "seguidor") {
    const vin = check("vin", siReal(values.vin, "vin"))
    fields = field("vin", "Entrada vin (V)")
    if (!firstError(vin) && !supply) body = <AmpResults amp={{ kind: "seguidor" }} vin={[num(vin)]} {...common} />
  } else if (mode === "sumador") {
    const rf = check("rf", siPositive(values.rf, "Rf"))
    const rs = check("rs", siList(values.rs, "las resistencias de entrada", 8))
    const vins = check("vins", siList(values.vins, "las tensiones de entrada", 8))
    const sizeError = rs.ok && vins.ok && rs.value.length !== vins.value.length ? "Tiene que haber una tensión por resistencia." : null
    if (sizeError) errors.vins = sizeError
    const positive = rs.ok && rs.value.every((r) => r > 0)
    if (rs.ok && !positive) errors.rs = "Las resistencias tienen que ser positivas."
    fields = (
      <>
        {field("rf", "Rf (Ω)")}
        {wide("rs", "Resistencias R₁, R₂… (Ω)", "Separadas por espacios.")}
        {wide("vins", "Tensiones v₁, v₂… (V)", "Una por resistencia, en el mismo orden.")}
      </>
    )
    if (!firstError(rf, rs, vins) && !sizeError && positive && !supply) body = <AmpResults amp={{ kind: "sumador", rf: num(rf), rs: (rs as { value: number[] }).value }} vin={(vins as { value: number[] }).value} {...common} />
  } else if (mode === "diferencial") {
    const r1 = check("r1", siPositive(values.r1, "R₁"))
    const r2 = check("r2", siPositive(values.r2, "R₂"))
    const r3 = check("r3", siPositive(values.r3, "R₃"))
    const r4 = check("r4", siPositive(values.r4, "R₄"))
    const vm = check("vm", siReal(values.vm, "v⁻"))
    const vp = check("vp", siReal(values.vp, "v⁺"))
    fields = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {field("r1", "R₁ (Ω)", "Entrada v⁻")}
          {field("r3", "R₃ (Ω)", "Realimentación")}
          {field("r2", "R₂ (Ω)", "Entrada v⁺")}
          {field("r4", "R₄ (Ω)", "v⁺ a tierra")}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("vm", "v⁻ (V)")}
          {field("vp", "v⁺ (V)")}
        </div>
      </>
    )
    if (!firstError(r1, r2, r3, r4, vm, vp) && !supply) body = <AmpResults amp={{ kind: "diferencial", r1: num(r1), r2: num(r2), r3: num(r3), r4: num(r4) }} vin={[num(vm), num(vp)]} {...common} />
  } else if (mode === "integrador") {
    const r = check("ri", siPositive(values.ri, "R"))
    const c = check("c", siPositive(values.c, "C"))
    const vin = check("vin", siReal(values.vin, "vin"))
    const vo0 = check("vo0", siReal(values.vo0, "vo(0)"))
    const rpar = values.rpar.trim() === "" ? ({ ok: true, value: Number.NaN } as Parsed<number>) : check("rpar", siPositive(values.rpar, "La resistencia en paralelo"))
    const t = check("t", siPositive(values.t, "El instante"))
    fields = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {field("ri", "R (Ω)")}
          {field("c", "C (F)", "100n = 100 nF.")}
        </div>
        {field("vin", "Entrada constante vin (V)")}
        {field("vo0", "Salida inicial vo(0) (V)")}
        {field("rpar", "R en paralelo con C (Ω, opcional)", "La que evita la deriva; vacío = integrador puro.")}
        {field("t", "Instante t (s)", "1m = 1 ms.")}
      </>
    )
    if (!firstError(r, c, vin, vo0, rpar, t) && !supply) body = <IntegratorResults r={num(r)} c={num(c)} vin={num(vin)} vo0={num(vo0)} rf={Number.isNaN(num(rpar)) ? null : num(rpar)} t={num(t)} {...common} />
  } else {
    const inverting = mode === "schmitt-inv"
    const schmitt = mode !== "comparador"
    const r1 = check("sr1", siPositive(values.sr1, "R₁"))
    const r2 = check("sr2", siPositive(values.sr2, "R₂"))
    const vref = check("vref", siReal(values.vref, "Vref"))
    const seq = check("seq", siList(values.seq, "las tensiones de entrada", 40))
    fields = (
      <>
        {schmitt && (
          <div className="grid grid-cols-2 gap-3">
            {field("sr1", "R₁ (Ω)", inverting ? "De + a Vref." : "De la entrada a +.")}
            {field("sr2", "R₂ (Ω)", inverting ? "De la salida a +." : "De la salida a +.")}
          </div>
        )}
        {field("vref", "Tensión de referencia Vref (V)")}
        {wide("seq", "Entradas vin en orden (V)", "Una señal que sube y baja; separadas por espacios.")}
      </>
    )
    if (!firstError(r1, r2, vref, seq) && !supply) {
      body = schmitt ? (
        <SchmittResults schmitt={{ kind: inverting ? "inversor" : "no-inversor", r1: num(r1), r2: num(r2), vref: num(vref), ...satOf(common) }} sequence={(seq as { value: number[] }).value} />
      ) : (
        <ComparatorResults vref={num(vref)} sequence={(seq as { value: number[] }).value} {...satOf(common)} />
      )
    }
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Circuito" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {fields}
          <p className="text-xs font-medium text-muted-foreground">Amplificador real</p>
          <div className="grid grid-cols-2 gap-3">
            {field("vcc", "Alimentación ±VCC (V)")}
            {field("drop", "Caída a saturación (V)", "VCC − 2 V en el 741.")}
            {field("a0", "Ganancia A₀", "200k = 106 dB (741).")}
            {field("gbw", "GBW (Hz)", "1 MHz en el 741.")}
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {body}
    </ToolLayout>
  )
}

const satOf = (c: { vcc: number; drop: number }) => ({ vsatPos: c.vcc - c.drop, vsatNeg: -(c.vcc - c.drop) })

type Supply = { vcc: number; drop: number; a0: number; gbw: number }

function AmpResults({ amp, vin, vcc, drop, a0, gbw }: { amp: Amp; vin: number[] } & Supply) {
  const model = ampModel(amp)
  const out = output(amp, vin, vcc, drop, a0)
  const { positive, negative } = saturationLevels(vcc, drop)
  const bandwidth = closedLoopBandwidth(gbw, model.noiseGain, a0)
  const vNode = virtualNode(amp, vin)
  // Barrido de la primera entrada que cambia (la última, en el diferencial: v⁺; las demás se quedan fijas).
  const sweepIndex = amp.kind === "diferencial" ? 1 : 0
  const gainSweep = model.gains[sweepIndex]
  const span = Math.max(Math.abs(positive) / Math.max(Math.abs(gainSweep), 1e-9), 1e-6) * 1.4
  const curve = (finite: boolean, clip: boolean) =>
    Array.from({ length: 81 }, (_, k) => {
      const x = -span + (2 * span * k) / 80
      const inputs = vin.map((v, i) => (i === sweepIndex ? x : v))
      const o = output(amp, inputs, vcc, drop, finite ? a0 : Infinity)
      return { x, y: clip ? o.clipped : o.real }
    })
  const curves = bode(model.gains.length === 1 ? model.gains[0] : Math.max(...model.gains.map(Math.abs)), model.noiseGain, a0, gbw)
  const balanced = amp.kind === "diferencial" ? isBalanced(amp) : null
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={model.equation} display={false} />}
        label={out.saturated ? "Salida vo (saturada)" : "Salida vo"}
        value={formatSI(out.clipped, "V")}
        detail={
          out.saturated
            ? `La fórmula daría ${formatSI(out.real, "V")}, pero el amplificador no pasa de ${formatSI(out.real > 0 ? positive : negative, "V")}.`
            : `Ideal: ${formatSI(out.ideal, "V")}${Number.isFinite(a0) && Math.abs(out.error) > 1e-9 ? ` · con A₀ finita: ${formatSI(out.real, "V")}` : ""}`
        }
      />
      <StatGrid>
        <Stat label={model.gains.length === 1 ? "Ganancia" : "Ganancias por entrada"} value={model.gains.map((g, i) => (model.gains.length === 1 ? formatNumber(g, 5) : `${formatNumber(g, 4)} (${model.inputs[i].replace(/[{}_\\]/g, "")})`).replace("-", "−")).join(" · ")} />
        <Stat label="Ganancia de ruido NG" value={formatNumber(model.noiseGain, 5)} />
        <Stat label="Ancho de banda (−3 dB)" value={formatSI(bandwidth, "Hz")} />
        <Stat label="Tensión en las entradas (v⁺ = v⁻)" value={formatSI(vNode, "V")} />
      </StatGrid>
      {balanced != null && (
        <p className="text-sm text-muted-foreground">
          {balanced ? "Las resistencias están balanceadas (R₃/R₁ = R₄/R₂): vo = (R₃/R₁)·(v⁺ − v⁻) y se rechaza la tensión de modo común." : "Las resistencias no están balanceadas (R₃/R₁ ≠ R₄/R₂): las dos entradas no se restan con el mismo peso y una tensión común se cuela a la salida."}
        </p>
      )}
      <PlotChart
        label="Salida frente a entrada: recta de pendiente la ganancia, recortada en la saturación"
        xLabel={`${amp.kind === "diferencial" ? "v⁺" : model.gains.length > 1 ? "v₁" : "vin"} (V); salida en V`}
        window={{ y: [negative * 1.35, positive * 1.35] }}
        series={[
          { label: "Salida real (satura)", ...SERIES_STYLES[0], points: curve(true, true) },
          { label: "Fórmula ideal", ...SERIES_STYLES[1], points: curve(false, false) },
          { label: "Esta entrada", ...SERIES_STYLES[4], dots: true, points: [{ x: vin[sweepIndex], y: out.clipped }] },
        ]}
      />
      <PlotChart
        label="Respuesta en frecuencia: el lazo cerrado es plano hasta que corta a la ganancia en lazo abierto, que cae 20 dB por década"
        xLabel="f (Hz); ganancia |A| en V/V"
        xLog
        yLog
        window={{ x: [1, 1e8], y: [0.5, a0 * 1.5] }}
        series={[
          { label: "Lazo abierto A(f)", ...SERIES_STYLES[1], points: curves.open },
          { label: "Lazo cerrado", ...SERIES_STYLES[0], points: curves.closed },
        ]}
      />
      <Steps title="Ver el ancho de banda y los errores">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            El producto ganancia–ancho de banda es constante: fc = GBW/NG = {formatSI(gbw, "Hz")}/{formatNumber(model.noiseGain, 4)} = {formatSI(gbw / model.noiseGain, "Hz")}. Cuenta la ganancia de <strong>ruido</strong> NG = 1 + Rf/R₁ (la de la entrada no inversora), no la de la señal: un inversor de ganancia −10 tiene NG = 11.
          </li>
          <li>
            Con A₀ = {formatSI(a0, "")} ({formatNumber(toDecibels(a0), 4)} dB) la ganancia real es la ideal dividida entre 1 + NG/A₀ = {formatNumber(1 + model.noiseGain / a0, 8)}; el error relativo es {formatNumber(100 * (1 / (1 + model.noiseGain / a0) - 1), 3)} %.
          </li>
          <li>
            Saturación: la salida no puede pasar de ±(VCC − caída) = ±{formatSI(positive, "V")}; la tabla de los apuntes da VCC − 2 V para el 741.
          </li>
        </ul>
      </Steps>
    </>
  )
}

function IntegratorResults({ r, c, vin, vo0, rf, t, vcc, drop }: { r: number; c: number; vin: number; vo0: number; rf: number | null; t: number } & Supply) {
  const integrator: Integrator = { r, c, vin, vo0, rf }
  const { positive, negative } = saturationLevels(vcc, drop)
  const raw = integratorOutput(integrator, t)
  const clipped = Math.min(positive, Math.max(negative, raw))
  const tau = rf == null ? r * c : rf * c
  const tSat = timeToSaturation(integrator, positive, negative)
  const horizon = Math.max(t, tSat ?? 0, 5 * tau * (rf == null ? 0 : 1)) * (tSat != null && tSat > t ? 1.15 : 1.5)
  const points = Array.from({ length: 81 }, (_, k) => {
    const time = (horizon * k) / 80
    return { x: time, y: Math.min(positive, Math.max(negative, integratorOutput(integrator, time))) }
  })
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={rf == null ? "v_o(t)=v_o(0)-\\frac{1}{RC}\\int_0^t v_{in}\\,d\\tau" : "v_o(t)=-\\frac{R_f}{R}v_{in}+\\left(v_o(0)+\\frac{R_f}{R}v_{in}\\right)e^{-t/(R_fC)}"} display={false} />}
        label={`Salida en t = ${formatSI(t, "s")}`}
        value={formatSI(clipped, "V")}
        detail={raw !== clipped ? `Sin saturar valdría ${formatSI(raw, "V")}: el amplificador se queda en ${formatSI(clipped, "V")}.` : rf == null ? `Rampa de ${formatSI(-vin / (r * c), "V/s")}` : `Tiende a ${formatSI(-(rf / r) * vin, "V")}`}
      />
      <StatGrid>
        <Stat label={rf == null ? "Constante RC" : "Constante Rf·C"} value={formatSI(tau, "s")} />
        <Stat label={rf == null ? "Pendiente −vin/(RC)" : "Ganancia en continua −Rf/R"} value={rf == null ? formatSI(-vin / (r * c), "V/s") : formatNumber(-rf / r, 5)} />
        <Stat label="Tiempo hasta saturar" value={tSat == null ? "no satura" : tSat < 0 ? "ya saturado" : formatSI(tSat, "s")} />
        <Stat label="Saturación" value={`±${formatSI(positive, "V")}`} />
      </StatGrid>
      <PlotChart
        label="Salida del integrador con la entrada constante, recortada en la saturación"
        xLabel="t (s); salida en V"
        window={{ y: [negative * 1.2, positive * 1.2] }}
        series={[
          { label: "vo(t)", ...SERIES_STYLES[0], points },
          { label: "Instante pedido", ...SERIES_STYLES[4], dots: true, points: [{ x: t, y: clipped }] },
        ]}
      />
      {rf == null && (
        <p className="text-sm text-muted-foreground">
          Como indican los apuntes, en la práctica hace falta una resistencia en paralelo con C: sin ella las corrientes de polarización (offset) integradas llevan la salida a saturación aunque no haya señal. Pruébalo escribiendo un valor en «R en paralelo con C».
        </p>
      )}
    </>
  )
}

function SchmittResults({ schmitt, sequence }: { schmitt: Schmitt; sequence: number[] }) {
  const { high, low } = schmittThresholds(schmitt)
  const span = Math.max(Math.abs(high - schmitt.vref), Math.abs(low - schmitt.vref), ...sequence.map((v) => Math.abs(v - schmitt.vref)), 1e-6)
  const loop = schmittLoop(schmitt, schmitt.vref - span * 1.3, schmitt.vref + span * 1.3)
  const inverting = schmitt.kind === "inversor"
  const start = inverting ? 1 : -1
  const trace = schmittResponse(schmitt, sequence, start)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={inverting ? "V_{H,L}=V_{ref}+\\frac{R_1}{R_1+R_2}\\,(\\pm V_{sat}-V_{ref})" : "V_{H,L}=V_{ref}-\\frac{R_1}{R_2}\\,(\\mp V_{sat}-V_{ref})"} display={false} />}
        label="Umbrales de conmutación"
        value={`${formatSI(low, "V")} y ${formatSI(high, "V")}`}
        detail={`Histéresis VH − VL = ${formatSI(high - low, "V")}: una entrada con ruido menor de ${formatSI((high - low) / 2, "V")} (pico) no hace conmutar la salida.`}
      />
      <StatGrid>
        <Stat label="Umbral superior VH (al subir)" value={formatSI(high, "V")} />
        <Stat label="Umbral inferior VL (al bajar)" value={formatSI(low, "V")} />
        <Stat label="Histéresis" value={formatSI(high - low, "V")} />
        <Stat label="Saturación" value={`${formatSI(schmitt.vsatNeg, "V")} / ${formatSI(schmitt.vsatPos, "V")}`} />
      </StatGrid>
      <PlotChart
        label="Ciclo de histéresis: la salida cambia en un umbral al subir y en otro distinto al bajar"
        xLabel="vin (V); salida en V"
        series={[
          { label: "Entrada subiendo", ...SERIES_STYLES[0], points: loop.rising },
          { label: "Entrada bajando", ...SERIES_STYLES[3], points: loop.falling },
        ]}
        window={{ y: [schmitt.vsatNeg * 1.3, schmitt.vsatPos * 1.3] }}
      />
      <DataTable
        caption={`Respuesta a la señal (parte de vo = ${formatSI(start === 1 ? schmitt.vsatPos : schmitt.vsatNeg, "V")})`}
        columns={["Paso", "vin", "vo", "Cambio"]}
        rows={trace.map((row, i) => ({ key: i, highlighted: row.switched, cells: [i + 1, formatSI(row.vin, "V"), formatSI(row.vo, "V"), row.switched ? "conmuta" : "—"] }))}
      />
    </>
  )
}

function ComparatorResults({ vref, sequence, vsatPos, vsatNeg }: { vref: number; sequence: number[]; vsatPos: number; vsatNeg: number }) {
  const outputs = sequence.map((v) => comparator(v, vref, vsatPos, vsatNeg))
  const changes = outputs.filter((o, i) => i > 0 && o !== outputs[i - 1]).length
  const span = Math.max(...sequence.map((v) => Math.abs(v - vref)), 1)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`v_{in}>V_{ref}\\Rightarrow v_o=+V_{sat},\\qquad v_{in}<V_{ref}\\Rightarrow v_o=-V_{sat}`} display={false} />}
        label="Cambios de nivel con esta señal"
        value={changes}
        detail="Sin histéresis, cualquier ruido que cruce Vref hace oscilar la salida; el Schmitt lo evita con dos umbrales."
      />
      <PlotChart
        label="Característica de transferencia del comparador"
        xLabel="vin (V); salida en V"
        series={[{ label: "vo", ...SERIES_STYLES[0], points: [{ x: vref - span * 1.3, y: vsatNeg }, { x: vref, y: vsatNeg }, { x: vref, y: vsatPos }, { x: vref + span * 1.3, y: vsatPos }] }]}
        window={{ y: [vsatNeg * 1.3, vsatPos * 1.3] }}
      />
      <DataTable
        caption="Salida para cada entrada"
        columns={["Paso", "vin", "vo"]}
        rows={sequence.map((v, i) => ({ key: i, highlighted: i > 0 && outputs[i] !== outputs[i - 1], cells: [i + 1, formatSI(v, "V"), formatSI(outputs[i], "V")] }))}
      />
    </>
  )
}

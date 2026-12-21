"use client"

import { useMemo } from "react"
import { CmosFigure } from "@/components/tools/cmos-figure"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { evaluateExpression, rowValues } from "@/lib/tools/digital/boolean"
import {
  currentFanout,
  designGate,
  estimateDelays,
  loadCapacitance,
  maxFanoutForDelay,
  netlist,
  noiseMargins,
  powerBreakdown,
  seriesDepth,
  simulateGate,
  type CmosDesign,
} from "@/lib/tools/electronics/cmos"
import { firstError, siNonNegative, siPositive, siReal } from "@/lib/tools/electronics/inputs"
import { formatSI } from "@/lib/tools/electronics/si"
import { formatNumber } from "@/lib/tools/format"
import type { Parsed } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "puerta", label: "Diseño de la puerta (PUN y PDN)" },
  { value: "consumo", label: "Potencia, retardos y fan-out" },
  { value: "ruido", label: "Márgenes de ruido y fan-out de TTL" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = {
  modo: "puerta",
  f: "(A·B + C)'",
  vdd: "5",
  freq: "10M",
  alpha: "1",
  cpd: "10p",
  cin: "5p",
  fanout: "4",
  cwire: "10p",
  leak: "1u",
  rn: "1k",
  rp: "2k",
  tmax: "",
  vol: "0",
  vil: "1,5",
  vih: "3,5",
  voh: "5",
  ioh: "400u",
  iih: "40u",
  iol: "16m",
  iil: "1,6m",
}

const num = (parsed: Parsed<number>) => (parsed.ok ? parsed.value : Number.NaN)

export function CmosTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.some((m) => m.value === values.modo) ? (values.modo as Mode) : "puerta"
  const result = useMemo(() => designGate(values.f), [values.f])
  const text = (key: keyof typeof DEFAULTS, label: string, hint?: string, error?: string | null) => <NumberField label={label} value={values[key]} onChange={(v) => setValue(key, v)} hint={hint} error={error} />

  let body: React.ReactNode = <InvalidNotice />
  let extra: React.ReactNode = null

  if (mode === "ruido") {
    const vol = siReal(values.vol, "VOL")
    const vil = siReal(values.vil, "VIL")
    const vih = siReal(values.vih, "VIH")
    const voh = siReal(values.voh, "VOH")
    const vdd = siPositive(values.vdd, "VDD")
    const ioh = siPositive(values.ioh, "IOH")
    const iih = siPositive(values.iih, "IIH")
    const iol = siPositive(values.iol, "IOL")
    const iil = siPositive(values.iil, "IIL")
    extra = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {text("vol", "VOL (V)", undefined, vol.ok ? null : vol.error)}
          {text("vil", "VIL (V)", undefined, vil.ok ? null : vil.error)}
          {text("vih", "VIH (V)", undefined, vih.ok ? null : vih.error)}
          {text("voh", "VOH (V)", undefined, voh.ok ? null : voh.error)}
        </div>
        {text("vdd", "Alimentación VDD (V)", "Para dibujar los niveles.", vdd.ok ? null : vdd.error)}
        <p className="text-xs text-muted-foreground">Fan-out de TTL (por corriente):</p>
        <div className="grid grid-cols-2 gap-3">
          {text("ioh", "IOH (A)", undefined, ioh.ok ? null : ioh.error)}
          {text("iih", "IIH (A)", undefined, iih.ok ? null : iih.error)}
          {text("iol", "IOL (A)", undefined, iol.ok ? null : iol.error)}
          {text("iil", "IIL (A)", undefined, iil.ok ? null : iil.error)}
        </div>
      </>
    )
    if (!firstError(vol, vil, vih, voh, vdd, ioh, iih, iol, iil)) {
      body = <NoiseResults vol={num(vol)} vil={num(vil)} vih={num(vih)} voh={num(voh)} vdd={num(vdd)} ioh={num(ioh)} iih={num(iih)} iol={num(iol)} iil={num(iil)} />
    }
  } else if (mode === "consumo") {
    const vdd = siPositive(values.vdd, "VDD")
    const freq = siPositive(values.freq, "La frecuencia")
    const alpha = siNonNegative(values.alpha, "α")
    const cpd = siNonNegative(values.cpd, "Cpd")
    const cin = siPositive(values.cin, "Cin")
    const fanout = siNonNegative(values.fanout, "El fan-out")
    const cwire = siNonNegative(values.cwire, "Ccable")
    const leak = siNonNegative(values.leak, "Ifugas")
    const rn = siPositive(values.rn, "RN")
    const rp = siPositive(values.rp, "RP")
    const tmax = values.tmax.trim() === "" ? ({ ok: true, value: Number.NaN } as Parsed<number>) : siPositive(values.tmax, "El retardo máximo")
    const alphaError = alpha.ok && alpha.value > 1 ? "α va de 0 a 1." : alpha.ok ? null : alpha.error
    const fanoutError = fanout.ok && !Number.isInteger(fanout.value) ? "Tiene que ser un número entero." : fanout.ok ? null : fanout.error
    extra = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {text("vdd", "VDD (V)", undefined, vdd.ok ? null : vdd.error)}
          {text("freq", "Frecuencia f (Hz)", "10M = 10 MHz.", freq.ok ? null : freq.error)}
          {text("alpha", "Actividad α", "1 = conmuta cada ciclo (apuntes).", alphaError)}
          {text("leak", "Fugas Ileak (A)", undefined, leak.ok ? null : leak.error)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {text("cpd", "Cpd interna (F)", "10p = 10 pF.", cpd.ok ? null : cpd.error)}
          {text("cin", "Cin de cada entrada (F)", undefined, cin.ok ? null : cin.error)}
          {text("fanout", "Fan-out N", "Puertas colgadas de la salida.", fanoutError)}
          {text("cwire", "Ccable (F)", undefined, cwire.ok ? null : cwire.error)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {text("rn", "RN en ON (Ω)", "Por transistor NMOS.", rn.ok ? null : rn.error)}
          {text("rp", "RP en ON (Ω)", "Por transistor PMOS.", rp.ok ? null : rp.error)}
        </div>
        {text("tmax", "Retardo máximo tp (s, opcional)", "Para calcular el fan-out máximo: 5n = 5 ns.", tmax.ok ? null : tmax.error)}
      </>
    )
    if (!firstError(vdd, freq, alpha, cpd, cin, fanout, cwire, leak, rn, rp, tmax) && !alphaError && !fanoutError && result.ok) {
      body = <PowerResults design={result.design} vdd={num(vdd)} f={num(freq)} alpha={num(alpha)} cpd={num(cpd)} cin={num(cin)} fanout={num(fanout)} cwire={num(cwire)} leak={num(leak)} rn={num(rn)} rp={num(rp)} tmax={num(tmax)} />
    }
  } else if (result.ok) body = <GateResults design={result.design} expression={result.expression} />

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode !== "ruido" && (
            <TextField
              label="Función lógica F"
              value={values.f}
              onChange={(v) => setValue("f", v)}
              error={result.ok ? null : result.error}
              hint="Variables de una letra: AB (o A·B), A+B, A' (negado), ⊕. Con ( )' una sola etapa."
            />
          )}
          {extra}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {body}
    </ToolLayout>
  )
}

const STRATEGY = {
  directa: "Una sola etapa: F es la inversa de la función de la PDN.",
  "inversor-salida": "F no es inversora: se construye ¬F con una etapa y un inversor devuelve F.",
  general: "F necesita variables negadas: la PDN sale de la suma de productos mínima de ¬F y los inversores dan A′.",
} as const

function GateResults({ design, expression }: { design: CmosDesign; expression: Parameters<typeof evaluateExpression>[0] }) {
  const list = netlist(design)
  const nmos = list.filter((t) => t.kind === "NMOS").length
  const rows = 2 ** design.variables.length
  const main = design.stages[0]
  const names = (stage: number, role: "PDN" | "PUN") => list.filter((t) => t.stage === stage && t.role === role).map((t) => t.name)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`F=${expressionTex(design)}`} display={false} />}
        label="Transistores de la puerta"
        value={design.transistors}
        detail={STRATEGY[design.strategy]}
      />
      <StatGrid>
        <Stat label="NMOS / PMOS" value={`${nmos} / ${list.length - nmos}`} />
        <Stat label="En serie en la PDN / PUN" value={`${seriesDepth(main.pdn)} / ${seriesDepth(main.pun)}`} />
        <Stat label="Etapas" value={design.stages.length} />
        <Stat label="Inversores de entrada" value={design.inverters.length === 0 ? "ninguno" : design.inverters.map((v) => `${v}′`).join(", ")} />
      </StatGrid>
      {design.inverters.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Cada inversor de entrada ({design.inverters.map((v) => `${v}′`).join(", ")}) son 2 transistores más y están ya contados.
        </p>
      )}
      {design.stages.map((stage, index) => (
        <ToolFigure
          key={stage.output}
          caption={design.stages.length > 1 ? `Etapa ${index + 1}: salida ${stage.output}. Los PMOS (con círculo) conducen con la puerta a 0 y los NMOS con la puerta a 1.` : "Los PMOS (con círculo) conducen con la puerta a 0 y los NMOS con la puerta a 1. La salida es 1 si conduce la PUN y 0 si conduce la PDN."}
        >
          {() => (
            <div className="overflow-x-auto">
              <CmosFigure pun={stage.pun} pdn={stage.pdn} punNames={names(index, "PUN")} pdnNames={names(index, "PDN")} output={stage.output} label={`Esquema CMOS de la etapa ${index + 1}`} />
            </div>
          )}
        </ToolFigure>
      ))}
      <DataTable
        caption={`Tabla de verdad con el estado de la ${design.stages.length > 1 ? "primera etapa" : "puerta"}: nunca conducen las dos redes a la vez ni ninguna`}
        columns={[...design.variables, "F", "PDN", "PUN"]}
        rows={Array.from({ length: rows }, (_, row) => {
          const values = rowValues(design.variables, row)
          const sim = simulateGate(design, values)
          const first = sim.trace[0]
          return {
            key: row,
            cells: [...design.variables.map((v) => (values[v] ? 1 : 0)), sim.value ? 1 : 0, first.pdnOn ? "conduce" : "abierta", first.punOn ? "conduce" : "abierta"],
            highlighted: sim.value !== evaluateExpression(expression, values),
          }
        })}
      />
      <DataTable
        caption="Lista de transistores"
        columns={["Transistor", "Tipo", "Puerta", "Red"]}
        rows={list.map((t) => ({ key: t.name, cells: [t.name, t.kind, t.gate, t.role === "inversor" ? "inversor de entrada" : `${t.role}${design.stages.length > 1 ? ` (etapa ${t.stage + 1})` : ""}`] }))}
      />
      <Steps title="Ver la regla de diseño">
        <p className="text-sm">
          <strong>PDN</strong> (NMOS, lleva la salida a tierra cuando F = 0): AND → serie, OR → paralelo. <strong>PUN</strong> (PMOS, la lleva a VDD cuando F = 1): es la red <em>dual</em>, AND → paralelo y OR → serie, con las mismas señales de puerta. Por las leyes de De Morgan, si una conduce la otra no.
        </p>
        <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
          <li>La PDN de esta puerta conduce con: <span className="font-mono">{netTexText(main.pdn)}</span></li>
          <li>La PUN conduce con: <span className="font-mono">{netTexText(main.pun, true)}</span> (los PMOS, con la puerta a 0)</li>
        </ul>
      </Steps>
    </>
  )
}

function netTexText(net: CmosDesign["stages"][number]["pdn"], negated = false): string {
  if (net.type === "leaf") return negated ? `${net.signal}′` : net.signal
  const joiner = net.type === "series" ? "·" : " + "
  const parts = net.children.map((child) => {
    const inner = netTexText(child, negated)
    return child.type !== "leaf" && child.type !== net.type ? `(${inner})` : inner
  })
  return parts.join(joiner)
}

function expressionTex(design: CmosDesign) {
  const main = design.stages[0]
  if (design.strategy === "directa" && design.stages.length === 1) return `\\overline{${netTexText(main.pdn).replace(/′/g, "'")}}`
  return netTexText(main.pdn).replace(/′/g, "'")
}

function PowerResults({ design, vdd, f, alpha, cpd, cin, fanout, cwire, leak, rn, rp, tmax }: { design: CmosDesign; vdd: number; f: number; alpha: number; cpd: number; cin: number; fanout: number; cwire: number; leak: number; rn: number; rp: number; tmax: number }) {
  const cLoad = loadCapacitance(fanout, cin, cwire)
  const power = powerBreakdown({ alpha, cInternal: cpd, cLoad, vdd, frequency: f, leakage: leak })
  const delays = estimateDelays(design, rn, rp, cLoad + cpd)
  const table = Array.from({ length: 11 }, (_, n) => {
    const c = loadCapacitance(n, cin, cwire)
    const d = estimateDelays(design, rn, rp, c + cpd)
    return { n, c, tp: d.tp, power: powerBreakdown({ alpha, cInternal: cpd, cLoad: c, vdd, frequency: f, leakage: leak }).total }
  })
  // tp(N) = ln 2 · Rmedio · (Cpd + N·Cin + Ccable), con Rmedio = (depth_PDN·RN + depth_PUN·RP)/2.
  const rAverage = (delays.depthPdn * rn + delays.depthPun * rp) / 2
  const maxFanout = Number.isFinite(tmax) ? maxFanoutForDelay(tmax, rAverage, cin, cwire, cpd) : null
  return (
    <>
      <ResultCard
        statement={<MathBlock tex="P_D=\alpha\,(C_{pd}+C_L)\,V_{DD}^2\,f" display={false} />}
        label="Potencia total"
        value={formatSI(power.total, "W")}
        detail={`${formatSI(power.dynamic, "W")} dinámica + ${formatSI(power.staticPower, "W")} estática: la dinámica es el ${formatNumber((100 * power.dynamic) / power.total, 3)} %`}
      />
      <StatGrid>
        <Stat label="Capacidad de carga CL" value={formatSI(cLoad, "F")} />
        <Stat label="Energía por ciclo" value={formatSI(power.energyPerCycle, "J")} />
        <Stat label="tPHL / tPLH" value={`${formatSI(delays.tphl, "s")} / ${formatSI(delays.tplh, "s")}`} />
        <Stat label="Retardo medio tp" value={formatSI(delays.tp, "s")} />
        {maxFanout != null && <Stat label={`Fan-out máximo con tp ≤ ${formatSI(tmax, "s")}`} value={maxFanout === 0 ? "ni una puerta" : `${maxFanout} puertas`} />}
      </StatGrid>
      <DataTable
        caption="Efecto del fan-out: más puertas, más capacidad y más lenta la salida"
        columns={["Fan-out N", "CL", "tp", "Potencia total"]}
        rows={table.map((row) => ({ key: row.n, highlighted: row.n === fanout, cells: [row.n, formatSI(row.c, "F"), formatSI(row.tp, "s"), formatSI(row.power, "W")] }))}
      />
      <PlotChart
        label="Potencia frente a frecuencia: la dinámica crece en línea recta con f y la estática es constante"
        xLabel="f (MHz); potencia en mW"
        series={[
          { label: "Total", ...SERIES_STYLES[0], points: Array.from({ length: 41 }, (_, k) => ({ x: (f * 2 * k) / 40 / 1e6, y: powerBreakdown({ alpha, cInternal: cpd, cLoad, vdd, frequency: (f * 2 * k) / 40, leakage: leak }).total * 1000 })) },
          { label: "Estática", ...SERIES_STYLES[1], points: [{ x: 0, y: power.staticPower * 1000 }, { x: (2 * f) / 1e6, y: power.staticPower * 1000 }] },
        ]}
        window={{ x: [0, (2 * f) / 1e6] }}
      />
      <Steps title="Ver cómo se calcula">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            CL = N·Cin + Ccable = {fanout}·{formatSI(cin, "F")} + {formatSI(cwire, "F")} = {formatSI(cLoad, "F")}. La capacitancia total que se carga y descarga es Cpd + CL = {formatSI(power.capacitance, "F")}.
          </li>
          <li>
            Pdinámica = α·C·VDD²·f = {alpha}·{formatSI(power.capacitance, "F")}·({vdd} V)²·{formatSI(f, "Hz")} = {formatSI(power.dynamic, "W")}; Pestática = Ileak·VDD = {formatSI(power.staticPower, "W")}.
          </li>
          <li>
            Retardos: t ≈ ln 2·R·C. En esta puerta hay {delays.depthPdn} NMOS en serie en el peor camino de la PDN y {delays.depthPun} PMOS en la PUN: tPHL = ln 2·{delays.depthPdn}·{formatSI(rn, "Ω")}·{formatSI(cLoad + cpd, "F")} = {formatSI(delays.tphl, "s")} y tPLH = ln 2·{delays.depthPun}·{formatSI(rp, "Ω")}·{formatSI(cLoad + cpd, "F")} = {formatSI(delays.tplh, "s")}; tp = (tPHL + tPLH)/2.
          </li>
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Los retardos son una estimación de primer orden (RC sin redimensionar los transistores): sirven para comparar, no para sustituir una simulación.</p>
      </Steps>
    </>
  )
}

function NoiseResults({ vol, vil, vih, voh, vdd, ioh, iih, iol, iil }: { vol: number; vil: number; vih: number; voh: number; vdd: number; ioh: number; iih: number; iol: number; iil: number }) {
  const margins = noiseMargins(vol, vil, vih, voh)
  const ttl = currentFanout(ioh, iih, iol, iil)
  const top = Math.max(vdd, voh, vih) * 1.05
  return (
    <>
      <ResultCard
        statement={<MathBlock tex="NM_L=V_{IL}-V_{OL}\qquad NM_H=V_{OH}-V_{IH}" display={false} />}
        label="Margen de ruido (el menor de los dos)"
        value={formatSI(Math.min(margins.low, margins.high), "V")}
        detail={`NML = ${formatSI(margins.low, "V")} · NMH = ${formatSI(margins.high, "V")}${margins.consistent ? "" : " · ¡los niveles no son coherentes!"}`}
      />
      {!margins.consistent && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
          Tiene que cumplirse VOL &lt; VIL &lt; VIH &lt; VOH; con estos valores un nivel lógico caería dentro de la zona de incertidumbre.
        </div>
      )}
      <StatGrid>
        <Stat label="NML = VIL − VOL" value={formatSI(margins.low, "V")} />
        <Stat label="NMH = VOH − VIH" value={formatSI(margins.high, "V")} />
        <Stat label="Fan-out TTL (corriente)" value={`${ttl.fanout} puertas`} />
        <Stat label="IOH/IIH · IOL/IIL" value={`${formatNumber(ttl.high, 3)} · ${formatNumber(ttl.low, 3)}`} />
      </StatGrid>
      <ToolFigure caption="Niveles lógicos: la zona gris es la región de incertidumbre, donde el comportamiento no es digital.">
        {({ width }) => {
          const H = 220
          const y = (v: number) => 12 + (1 - v / top) * (H - 24)
          const x0 = 70
          const w = Math.max(160, width - x0 - 120)
          return (
            <svg width={width} height={H} role="img" aria-label="Niveles lógicos y márgenes de ruido" className="block max-w-full">
              <rect x={x0} y={y(vih)} width={w} height={Math.max(0, y(vil) - y(vih))} className="fill-muted" />
              {[["VOH", voh], ["VIH", vih], ["VIL", vil], ["VOL", vol]].map(([name, v]) => (
                <g key={name as string}>
                  <line x1={x0 - 6} x2={x0 + w} y1={y(v as number)} y2={y(v as number)} className="stroke-foreground" strokeDasharray="4 3" />
                  <text x={x0 - 10} y={y(v as number) + 4} textAnchor="end" fontSize="12" className="fill-foreground">{name as string}</text>
                  <text x={x0 + w + 8} y={y(v as number) + 4} fontSize="12" className="fill-muted-foreground">{formatSI(v as number, "V")}</text>
                </g>
              ))}
              <text x={x0 + w / 2} y={(y(vil) + y(vih)) / 2 + 4} textAnchor="middle" fontSize="12" className="fill-muted-foreground">zona prohibida</text>
              <text x={x0 + w / 2} y={(y(voh) + y(vih)) / 2 + 4} textAnchor="middle" fontSize="12" className="fill-emerald-700 dark:fill-emerald-300">«1» · NMH</text>
              <text x={x0 + w / 2} y={(y(vil) + y(vol)) / 2 + 4} textAnchor="middle" fontSize="12" className="fill-sky-700 dark:fill-sky-300">«0» · NML</text>
            </svg>
          )
        }}
      </ToolFigure>
      <Steps title="Ver el fan-out de TTL">
        <MathBlock tex={`\\text{Fan-out}=\\min\\!\\left(\\frac{I_{OH}}{I_{IH}},\\frac{I_{OL}}{I_{IL}}\\right)=\\min(${formatNumber(ttl.high, 4).replace(".", "{,}")},\\ ${formatNumber(ttl.low, 4).replace(".", "{,}")})`} />
        <p className="mt-2 text-sm text-muted-foreground">En CMOS las entradas casi no consumen corriente estática, así que el límite no es la corriente sino la capacidad que se suma en la salida (modo «Potencia, retardos y fan-out»).</p>
      </Steps>
    </>
  )
}

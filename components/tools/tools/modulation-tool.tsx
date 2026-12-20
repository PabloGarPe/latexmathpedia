"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseBitString } from "@/lib/tools/digital/errors"
import { BITS_PER_SYMBOL, bitRate, carrierSamples, demodulate, MAX_MODULATION_BITS, modulate, PAM5_LEVELS, QPSK_PHASES, type Scheme } from "@/lib/tools/digital/modulation"
import { formatNumber } from "@/lib/tools/format"
import { parseReal } from "@/lib/tools/stats/inputs"

const SCHEMES = [
  { value: "qpsk", label: "QPSK (4 fases)" },
  { value: "pam5", label: "PAM-5 (5 niveles de amplitud)" },
] as const

const DEFAULTS = { m: "qpsk", bits: "0011100100", baud: "125", canales: "4" }

export function ModulationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const scheme: Scheme = values.m === "pam5" ? "pam5" : "qpsk"
  const data = parseBitString(values.bits, MAX_MODULATION_BITS)
  const baud = parseReal(values.baud, "Los baudios")
  const channels = parseReal(values.canales, "Los canales")
  const oddBits = data.ok && data.bits.length % 2 === 1
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Modulación" value={scheme} onChange={(v) => setValue("m", v)} options={SCHEMES} />
          <TextField label="Bits a transmitir" value={values.bits} onChange={(v) => setValue("bits", v)} error={data.ok ? (oddBits ? "Hace falta un número par de bits: cada símbolo lleva 2." : null) : data.error} />
          <NumberField label="Velocidad de símbolo (Mbaudios)" value={values.baud} onChange={(v) => setValue("baud", v)} error={baud.ok && baud.value > 0 ? null : "Un número positivo."} />
          <NumberField label="Canales en paralelo (pares de hilos)" value={values.canales} onChange={(v) => setValue("canales", v)} error={channels.ok && Number.isInteger(channels.value) && channels.value >= 1 ? null : "Un entero de 1 en adelante."} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!data.ok || oddBits || !baud.ok || baud.value <= 0 || !channels.ok || !Number.isInteger(channels.value) || channels.value < 1 ? (
        <InvalidNotice />
      ) : (
        <Result scheme={scheme} bits={data.bits} baud={baud.value} channels={channels.value} />
      )}
    </ToolLayout>
  )
}

function Result({ scheme, bits, baud, channels }: { scheme: Scheme; bits: string; baud: number; channels: number }) {
  const symbols = modulate(bits, scheme)
  const rate = bitRate(baud * 1e6, BITS_PER_SYMBOL, channels)
  const back = demodulate(symbols.map((s) => s.value), scheme)
  const table = scheme === "qpsk" ? QPSK_PHASES : PAM5_LEVELS
  const unit = scheme === "qpsk" ? "°" : ""
  return (
    <>
      <ResultCard
        label="Velocidad de transmisión"
        value={`${formatNumber(rate / 1e6, 10)} Mbit/s`}
        detail={`${formatNumber(baud, 10)} Mbaudios × ${BITS_PER_SYMBOL} bits por símbolo × ${channels} canal${channels === 1 ? "" : "es"}.`}
      />
      <Chart scheme={scheme} values={symbols.map((s) => s.value)} />
      <DataTable
        caption={scheme === "qpsk" ? "Cada pareja de bits fija la fase de la portadora" : "Cada pareja de bits fija un nivel de amplitud; el nivel 0 no se usa para datos"}
        columns={["Símbolo", "Bits", scheme === "qpsk" ? "Fase" : "Nivel"]}
        rows={symbols.map((s) => ({ key: s.index, cells: [s.index, <span key="b" className="font-mono">{s.bits}</span>, `${s.value}${unit}`] }))}
      />
      <StatGrid>
        <Stat label="Símbolos" value={symbols.length} />
        <Stat label="Bits recuperados" value={back === bits ? "los mismos" : "distintos"} />
        <Stat label="Tabla" value={Object.entries(table).map(([b, v]) => `${b}→${v}${unit}`).join("  ")} />
      </StatGrid>
    </>
  )
}

const H = 150
const PAD = 12

function Chart({ scheme, values }: { scheme: Scheme; values: number[] }) {
  return (
    <ToolFigure caption={scheme === "qpsk" ? "Portadora de 2 ciclos por símbolo: cada símbolo desplaza la fase de la onda." : "Nivel de tensión en cada símbolo (modulación en banda base con 5 niveles)."} captionHidden={false}>
      {({ width }) => {
        const inner = Math.max(120, width - 2 * PAD)
        const unitWidth = inner / Math.max(values.length, 1)
        const mid = H / 2
        const amp = H / 2 - 14
        if (scheme === "pam5") {
          const y = (v: number) => mid - (v / 2) * amp
          let path = ""
          values.forEach((v, i) => {
            const x0 = PAD + i * unitWidth
            path += `${i === 0 ? "M" : "L"}${x0},${y(v)} L${x0 + unitWidth},${y(v)} `
            if (i < values.length - 1) path += `L${x0 + unitWidth},${y(values[i + 1])} `
          })
          return (
            <svg width={width} height={H} role="img" aria-label="Señal PAM-5" className="block max-w-full">
              {[-2, -1, 0, 1, 2].map((level) => (
                <g key={level}>
                  <line x1={PAD} x2={width - PAD} y1={y(level)} y2={y(level)} className="stroke-border" strokeDasharray="2 3" />
                  <text x={2} y={y(level) - 2} fontSize="10" className="fill-muted-foreground">
                    {level}
                  </text>
                </g>
              ))}
              <path d={path} fill="none" strokeWidth="2" className="stroke-primary" />
            </svg>
          )
        }
        const samples = 24
        let path = ""
        values.forEach((phase, i) => {
          carrierSamples(phase, 2, samples).forEach((s, k) => {
            path += `${i === 0 && k === 0 ? "M" : "L"}${PAD + (i + k / samples) * unitWidth},${mid - s * amp} `
          })
        })
        return (
          <svg width={width} height={H} role="img" aria-label="Señal QPSK" className="block max-w-full">
            {values.map((_, i) => (
              <line key={i} x1={PAD + i * unitWidth} x2={PAD + i * unitWidth} y1={4} y2={H - 4} className="stroke-border" strokeDasharray="2 3" />
            ))}
            <line x1={PAD} x2={width - PAD} y1={mid} y2={mid} className="stroke-border" />
            <path d={path} fill="none" strokeWidth="2" className="stroke-primary" />
          </svg>
        )
      }}
    </ToolFigure>
  )
}

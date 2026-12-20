"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { connection, slidingWindow } from "@/lib/tools/digital/tcp"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "conexion", label: "Conexión: apertura, datos y cierre" },
  { value: "ventana", label: "Ventana deslizante y retransmisión" },
] as const

const DEFAULTS = { modo: "conexion", x: "1000", y: "5000", ab: "300", ba: "0", total: "1000", mss: "200", ventana: "600", perdidos: "3" }

export function TcpTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "ventana" ? "ventana" : "conexion"
  const x = parseIntegerIn(values.x, "X", 0, 2 ** 32 - 1)
  const y = parseIntegerIn(values.y, "Y", 0, 2 ** 32 - 1)
  const ab = parseIntegerIn(values.ab, "Los bytes de A a B", 0, 1_000_000)
  const ba = parseIntegerIn(values.ba, "Los bytes de B a A", 0, 1_000_000)
  const total = parseIntegerIn(values.total, "Los bytes a enviar", 1, 1_000_000)
  const mss = parseIntegerIn(values.mss, "El MSS", 1, 65535)
  const window = parseIntegerIn(values.ventana, "La ventana", 1, 1_000_000)
  const lostTokens = values.perdidos.split(/[\s,;]+/).filter(Boolean)
  const lostError = lostTokens.some((t) => !/^\d{1,4}$/.test(t) || Number(t) < 1) ? "Números de segmento (1, 2, 3…) separados por espacios." : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué simular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "conexion" ? (
            <>
              <NumberField label="Secuencia inicial de A (X)" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
              <NumberField label="Secuencia inicial de B (Y)" value={values.y} onChange={(v) => setValue("y", v)} error={y.ok ? null : y.error} />
              <NumberField label="Bytes de A a B" value={values.ab} onChange={(v) => setValue("ab", v)} error={ab.ok ? null : ab.error} />
              <NumberField label="Bytes de B a A" value={values.ba} onChange={(v) => setValue("ba", v)} error={ba.ok ? null : ba.error} />
            </>
          ) : (
            <>
              <NumberField label="Bytes a enviar" value={values.total} onChange={(v) => setValue("total", v)} error={total.ok ? null : total.error} />
              <NumberField label="Tamaño de segmento (MSS)" value={values.mss} onChange={(v) => setValue("mss", v)} error={mss.ok ? null : mss.error} />
              <NumberField label="Ventana del receptor" value={values.ventana} onChange={(v) => setValue("ventana", v)} error={window.ok ? null : window.error} />
              <TextField label="Segmentos que se pierden (la primera vez)" value={values.perdidos} onChange={(v) => setValue("perdidos", v)} error={lostError} hint="Vacío si no se pierde ninguno." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "conexion" ? (
        x.ok && y.ok && ab.ok && ba.ok ? <Connection x={x.value} y={y.value} ab={ab.value} ba={ba.value} /> : <InvalidNotice />
      ) : total.ok && mss.ok && window.ok && !lostError ? (
        <Window total={total.value} mss={mss.value} window={window.value} lost={lostTokens.map(Number)} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Connection({ x, y, ab, ba }: { x: number; y: number; ab: number; ba: number }) {
  const segments = connection(x, y, ab, ba)
  return (
    <>
      <ResultCard label="Segmentos de la conexión" value={segments.length} detail="Tres para abrir, los de datos con sus confirmaciones y cuatro para cerrar. SYN y FIN gastan un número de secuencia aunque no lleven datos." />
      <DataTable
        caption="Cada segmento, de A a B o de B a A"
        columns={["#", "Sentido", "Banderas", "Secuencia", "ACK", "Datos", "Qué pasa"]}
        rows={segments.map((s, i) => ({ key: i, cells: [i + 1, `${s.from} → ${s.to}`, s.flags.join(" + "), s.seq, s.ack ?? "—", s.length, s.note] }))}
      />
    </>
  )
}

const ZONE_STYLE = {
  confirmado: "bg-emerald-300 dark:bg-emerald-700",
  recibido: "bg-sky-300 dark:bg-sky-700",
  perdido: "bg-rose-400 dark:bg-rose-600",
  descartado: "bg-amber-300 dark:bg-amber-700",
  pendiente: "bg-muted",
} as const

// La ventana del emisor al empezar cada ronda: segmentos ya confirmados, segmentos en vuelo (con su suerte) y segmentos sin enviar.
function WindowZones({ rounds, segments, mss }: { rounds: Extract<ReturnType<typeof slidingWindow>, { ok: true }>["rounds"]; segments: number; mss: number }) {
  return (
    <figure className="rounded-xl border bg-card p-4">
      <div className="space-y-2">
        {rounds.map((round) => {
          const sent = new Map(round.sent.map((s) => [s.index, s.status]))
          return (
            <div key={round.round} className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-xs text-muted-foreground">Ronda {round.round}</span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-0.5" role="img" aria-label={`Ronda ${round.round}: ${round.sent.length} segmentos en vuelo desde el byte ${round.base}`}>
                {Array.from({ length: segments }, (_, i) => {
                  const index = i + 1
                  const zone = i * mss < round.base ? "confirmado" : (sent.get(index) ?? "pendiente")
                  return <span key={index} title={`Segmento ${index}: ${zone}`} className={`h-4 w-3 rounded-sm ${ZONE_STYLE[zone]}`} />
                })}
              </div>
            </div>
          )
        })}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(["confirmado", "recibido", "perdido", "descartado", "pendiente"] as const).map((zone) => (
          <span key={zone} className="inline-flex items-center gap-1.5">
            <span className={`inline-block size-2.5 rounded-sm ${ZONE_STYLE[zone]}`} aria-hidden="true" />
            {zone === "pendiente" ? "sin enviar" : zone === "recibido" ? "en vuelo, recibido" : zone === "perdido" ? "en vuelo, perdido" : zone === "descartado" ? "en vuelo, descartado" : "confirmado"}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

function Window({ total, mss, window, lost }: { total: number; mss: number; window: number; lost: number[] }) {
  const result = slidingWindow({ total, mss, window, lost })
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const sentCount = result.rounds.reduce((sum, round) => sum + round.sent.length, 0)
  return (
    <>
      <ResultCard
        label="Rondas hasta confirmar todo"
        value={result.rounds.length}
        detail={`${result.segments} segmentos distintos, ${sentCount} envíos en total (${sentCount - result.segments} retransmitidos). En cada ronda se envía todo lo que cabe en la ventana; si falta un segmento, el receptor solo confirma hasta él, descarta los siguientes y el emisor reenvía desde ahí.`}
      />
      <WindowZones rounds={result.rounds} segments={result.segments} mss={mss} />
      <DataTable
        caption="Ronda a ronda (los segmentos se numeran desde 1; el ACK es el siguiente byte que espera el receptor)"
        columns={["Ronda", "Base", "Envía", "Resultado", "ACK recibido"]}
        rows={result.rounds.map((round) => ({
          key: round.round,
          highlighted: round.timeout,
          cells: [
            round.round,
            round.base,
            round.sent.map((s) => `${s.index}${s.retransmission ? "′" : ""} (${s.from}–${s.to})`).join(", "),
            round.sent.map((s) => `${s.index}: ${s.status}`).join(", "),
            round.ack,
          ],
        }))}
      />
    </>
  )
}

"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { DISK_ALGORITHMS, MAX_CYLINDERS, parseRequests, scheduleDisk, type DiskAlgorithm, type DiskRun } from "@/lib/tools/os/disk"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { alg: "sstf", cil: "200", cab: "53", dir: "up", cola: "98 183 37 122 14 124 65 67", todas: "1" }
const DIRECTIONS = [
  { value: "up", label: "Hacia cilindros mayores" },
  { value: "down", label: "Hacia cilindros menores" },
] as const

export function DiskSchedulingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm = (DISK_ALGORITHMS.some((a) => a.value === values.alg) ? values.alg : "sstf") as DiskAlgorithm
  const direction = values.dir === "down" ? "down" : "up"
  const cylinders = parseIntegerIn(values.cil, "El número de cilindros", 2, MAX_CYLINDERS)
  const head = parseIntegerIn(values.cab, "La posición inicial", 0, cylinders.ok ? cylinders.value - 1 : MAX_CYLINDERS)
  const requests = cylinders.ok ? parseRequests(values.cola, cylinders.value) : null
  const needsDirection = algorithm !== "fcfs" && algorithm !== "sstf"
  const run = cylinders.ok && head.ok && requests?.ok ? scheduleDisk(requests.value, head.value, direction, algorithm, cylinders.value) : null
  const circular = algorithm === "cscan" || algorithm === "clook"

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => setValue("alg", v)} options={DISK_ALGORITHMS} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Cilindros del disco" value={values.cil} onChange={(v) => setValue("cil", v)} error={cylinders.ok ? null : cylinders.error} hint={cylinders.ok ? `Van del 0 al ${cylinders.value - 1}.` : undefined} />
            <NumberField label="Cabeza en el cilindro" value={values.cab} onChange={(v) => setValue("cab", v)} error={head.ok ? null : head.error} />
          </div>
          {needsDirection && <SelectField label="Sentido inicial del brazo" value={direction} onChange={(v) => setValue("dir", v)} options={DIRECTIONS} />}
          <TextAreaField label="Cola de peticiones" value={values.cola} onChange={(v) => setValue("cola", v)} error={requests && !requests.ok ? requests.error : null} hint="Cilindros en orden de llegada." rows={3} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {run && cylinders.ok && requests?.ok ? (
        <>
          <ResultCard
            label="Cilindros recorridos"
            value={String(run.movement)}
            detail={
              circular
                ? `Incluye el retorno de ${Math.abs(run.path.find((p) => p.jump)!.cylinder - run.path[run.path.findIndex((p) => p.jump) - 1].cylinder)} cilindros; sin contarlo, ${run.movementWithoutReturn}.`
                : `Movimiento medio por petición: ${formatNumber(run.movement / requests.value.length, 4)}`
            }
          />
          <DiskPath run={run} cylinders={cylinders.value} />
          <StatGrid>
            <Stat label="Peticiones" value={String(requests.value.length)} />
            <Stat label="Paradas del brazo" value={String(run.path.length - 1)} />
            <Stat label="Por petición" value={formatNumber(run.movement / requests.value.length, 4)} />
          </StatGrid>
          <DataTable
            caption="Recorrido del brazo, parada a parada"
            columns={["Paso", "Cilindro", "Se mueve", "Qué hace"]}
            rows={run.path.map((stop, i) => ({
              key: i,
              highlighted: stop.jump,
              cells: [i, stop.cylinder, i === 0 ? "—" : Math.abs(stop.cylinder - run.path[i - 1].cylinder), i === 0 ? "Posición inicial" : stop.jump ? "Retorno sin atender" : stop.serves ? "Atiende una petición" : "Llega al extremo"],
            }))}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const ROW = 24
const PAD_X = 14
const PAD_TOP = 26
const PAD_BOTTOM = 8

// El brazo en horizontal (cilindros) y el tiempo hacia abajo: cada parada es un punto y los retornos van a trazos.
function DiskPath({ run, cylinders }: { run: DiskRun; cylinders: number }) {
  const stops = run.path
  return (
    <ToolFigure caption="Recorrido del brazo: de arriba abajo, una fila por parada; los trazos son el retorno sin atender." captionHidden={false}>
      {({ width }) => {
        const height = PAD_TOP + (stops.length - 1) * ROW + PAD_BOTTOM + 8
        const inner = Math.max(120, width - 2 * PAD_X)
        const x = (cylinder: number) => PAD_X + (cylinder / (cylinders - 1)) * inner
        const y = (i: number) => PAD_TOP + i * ROW
        const ticks = [0, Math.round((cylinders - 1) / 2), cylinders - 1]
        return (
          <svg width={width} height={height} role="img" aria-label={`Recorrido del brazo por los cilindros ${stops.map((s) => s.cylinder).join(", ")}`} className="block">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={x(tick)} x2={x(tick)} y1={PAD_TOP - 8} y2={height - PAD_BOTTOM} stroke="currentColor" strokeOpacity={0.12} />
                <text x={x(tick)} y={12} textAnchor={tick === 0 ? "start" : tick === cylinders - 1 ? "end" : "middle"} fontSize={12} className="fill-muted-foreground tabular-nums">
                  {tick}
                </text>
              </g>
            ))}
            {stops.slice(1).map((stop, i) => (
              <line key={i} x1={x(stops[i].cylinder)} y1={y(i)} x2={x(stop.cylinder)} y2={y(i + 1)} stroke="currentColor" strokeOpacity={stop.jump ? 0.4 : 0.85} strokeDasharray={stop.jump ? "5 4" : undefined} strokeWidth={1.75} className="text-primary" />
            ))}
            {stops.map((stop, i) => (
              <g key={i}>
                <circle cx={x(stop.cylinder)} cy={y(i)} r={4} className={stop.serves ? "fill-primary" : i === 0 ? "fill-foreground" : "fill-background stroke-primary"} strokeWidth={1.5} />
                {(stops.length <= 14 || stop.serves || i === 0) && stops.length <= 40 && (
                  <text x={Math.min(Math.max(x(stop.cylinder), PAD_X + 10), width - PAD_X - 10)} y={y(i) - 8} textAnchor="middle" fontSize={11} className="fill-foreground tabular-nums">
                    {stop.cylinder}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

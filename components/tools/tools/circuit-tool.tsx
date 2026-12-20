"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionText, isZero, sign, toNumber, ZERO, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex } from "@/lib/tools/algebra/matrix"
import {
  deactivate,
  equivalent,
  GROUND,
  loadFromEquivalent,
  nodeName,
  parseCircuit,
  solveCircuit,
  superposition,
  totalPower,
  voltageBetween,
  type Component,
  type Solution,
} from "@/lib/tools/electronics/circuit"
import { formatSI, parseSIFraction } from "@/lib/tools/electronics/si"

const MODES = [
  { value: "nodal", label: "Tensiones, corrientes y potencias" },
  { value: "thevenin", label: "Equivalente de Thévenin y Norton" },
  { value: "superposicion", label: "Superposición fuente a fuente" },
] as const
type Mode = (typeof MODES)[number]["value"]

const EXAMPLE = "V1 vcc 0 10\nR1 vcc a 1k\nI1 0 a 2m\nR2 a 0 4k"
const DEFAULTS = { circuito: EXAMPLE, modo: "nodal" as string, p: "a", q: "0", carga: "" }

const volts = (value: Fraction) => formatSI(toNumber(value), "V")
const amps = (value: Fraction) => formatSI(toNumber(value), "A")
const watts = (value: Fraction) => formatSI(toNumber(value), "W")
const ohms = (value: Fraction | null) => (value == null ? "∞" : formatSI(toNumber(value), "Ω"))
const exact = (value: Fraction, unit: string) => `${fractionText(value)} ${unit}`

export function CircuitTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.some((m) => m.value === values.modo) ? (values.modo as Mode) : "nodal"
  const parsed = useMemo(() => parseCircuit(values.circuito), [values.circuito])
  const p = nodeName(values.p.trim() || GROUND)
  const q = nodeName(values.q.trim() || GROUND)
  const nodes = parsed.ok ? parsed.nodes : []
  const terminalError = !parsed.ok ? null : !nodes.includes(p) ? `«${values.p}» no es un nudo del circuito.` : !nodes.includes(q) ? `«${values.q}» no es un nudo del circuito.` : p === q ? "Elige dos nudos distintos." : null
  const load = values.carga.trim() === "" ? null : parseSIFraction(values.carga)
  const loadError = load == null && values.carga.trim() !== "" ? "No entiendo la carga (usa 1k, 4k7…)." : load && load.n <= BigInt(0) ? "La carga tiene que ser positiva." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextAreaField
            label="Circuito (un componente por línea)"
            value={values.circuito}
            onChange={(v) => setValue("circuito", v)}
            rows={8}
            error={parsed.ok ? null : parsed.error}
            hint="Nombre nudo1 nudo2 valor: R1 a b 1k · V1 a 0 10 (a es el +) · I1 0 a 2m (inyecta 2 mA en a). El nudo 0 es la tierra."
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Terminal +" value={values.p} onChange={(v) => setValue("p", v)} error={terminalError} />
            <TextField label="Terminal −" value={values.q} onChange={(v) => setValue("q", v)} />
          </div>
          {mode === "thevenin" && <TextField label="Resistencia de carga (opcional)" value={values.carga} onChange={(v) => setValue("carga", v)} error={loadError} hint="Entre los dos terminales; deja vacío para no conectar ninguna." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !terminalError && !loadError ? <Results components={parsed.components} mode={mode} p={p} q={q} load={load} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ components, mode, p, q, load }: { components: Component[]; mode: Mode; p: string; q: string; load: Fraction | null }) {
  if (mode === "thevenin") return <TheveninResults components={components} p={p} q={q} load={load} />
  if (mode === "superposicion") return <SuperpositionResults components={components} p={p} q={q} />
  return <NodalResults components={components} p={p} q={q} />
}

function Failure({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
      {message}
    </div>
  )
}

const terminalLabel = (p: string, q: string) => `V(${p}) − V(${q})`

function nodeRows(solution: Solution) {
  return [...solution.voltage].map(([node, value]) => ({ key: node, highlighted: node === GROUND, cells: [node === GROUND ? "0 (tierra)" : node, volts(value), exact(value, "V")] }))
}

function NodalResults({ components, p, q }: { components: Component[]; p: string; q: string }) {
  const result = useMemo(() => solveCircuit(components), [components])
  if (!result.ok) return <Failure message={result.error} />
  const { solution } = result
  const terminal = voltageBetween(solution, p, q)
  const residual = totalPower(solution)
  const delivered = components.reduce((sum, c) => sum + Math.max(0, -toNumber(solution.power.get(c.name)!)), 0)
  const augmentedAt = solution.matrix.length
  return (
    <>
      <ResultCard label={terminalLabel(p, q)} value={volts(terminal)} detail={terminal.d === BigInt(1) ? undefined : `= ${fractionText(terminal)} V`} />
      <StatGrid>
        <Stat label="Nudos (sin tierra)" value={solution.voltage.size - 1} />
        <Stat label="Componentes" value={components.length} />
        <Stat label="Potencia entregada por las fuentes" value={formatSI(delivered, "W")} />
        <Stat label="Σ potencias absorbidas" value={isZero(residual) ? "0 W (cuadra)" : watts(residual)} />
      </StatGrid>
      <DataTable caption="Tensión de cada nudo respecto a tierra" columns={["Nudo", "Tensión", "Valor exacto"]} rows={nodeRows(solution)} />
      <DataTable
        caption="Corriente (de a a b por dentro del componente), tensión y potencia. Potencia positiva: absorbe; negativa: entrega"
        columns={["Componente", "Entre", "Tensión", "Corriente", "Potencia", "Papel"]}
        rows={components.map((c) => {
          const power = solution.power.get(c.name)!
          const s = sign(power)
          return {
            key: c.name,
            cells: [c.name, `${c.a} → ${c.b}`, volts(voltageBetween(solution, c.a, c.b)), amps(solution.current.get(c.name)!), watts(power), s < 0 ? "entrega" : s > 0 ? "absorbe" : "—"],
          }
        })}
      />
      <Steps title="Ver el sistema de ecuaciones (análisis nodal)">
        <p className="mb-2 text-sm text-muted-foreground">
          Una ecuación por nudo (ley de corrientes: lo que sale suma cero) y una por fuente de tensión (su tensión fija la diferencia entre sus nudos). Incógnitas: {solution.unknowns.join(", ")}.
        </p>
        <MathBlock tex={`${matrixTex(solution.matrix, augmentedAt)}`} />
        <p className="mt-2 text-sm text-muted-foreground">Resuelto con fracciones exactas (eliminación de Gauss-Jordan), sin errores de redondeo.</p>
      </Steps>
    </>
  )
}

function TheveninResults({ components, p, q, load }: { components: Component[]; p: string; q: string; load: Fraction | null }) {
  const eq = useMemo(() => equivalent(components, p, q), [components, p, q])
  if (!eq.ok) return <Failure message={eq.error} />
  const { vth, rth, isc } = eq
  const rthZero = rth != null && isZero(rth)
  const norton = rth != null && !rthZero ? isc : null
  const lines = [
    `VTH = ${volts(vth)}`,
    `RTH = ${ohms(rth)}`,
    isc ? `IN = ${amps(isc)}` : "IN: el cortocircuito no tiene solución",
  ]
  const loadResult = load && rth ? loadFromEquivalent(vth, rth, load) : null
  const maxPower = rth && !rthZero ? (toNumber(vth) ** 2) / (4 * toNumber(rth)) : null
  const dead = deactivate(components)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`V_{TH}=${terminalLabel(p, q)}\\Big|_{\\text{abierto}}`} display={false} />}
        label="Tensión de Thévenin"
        value={volts(vth)}
        detail={`RTH = ${ohms(rth)}${norton ? ` · IN = ${amps(norton)}` : ""}`}
      />
      {rth == null && <Failure message="La resistencia vista desde los terminales es infinita (no hay camino entre ellos con las fuentes apagadas): no existe el equivalente de Thévenin con una resistencia finita." />}
      {rthZero && <Failure message="RTH = 0: entre los terminales hay un cortocircuito con las fuentes apagadas. Existe el equivalente de Thévenin (una fuente de tensión) pero no el de Norton." />}
      <StatGrid>
        <Stat label="VTH (circuito abierto)" value={volts(vth)} />
        <Stat label="RTH = RN" value={ohms(rth)} />
        <Stat label="IN (cortocircuito)" value={isc ? amps(isc) : "—"} />
        <Stat label="P máxima en la carga" value={maxPower == null ? "—" : formatSI(maxPower, "W")} />
      </StatGrid>
      {loadResult && load && (
        <DataTable
          caption={`Con una carga de ${formatSI(toNumber(load), "Ω")} entre los terminales`}
          columns={["Magnitud", "Valor"]}
          rows={[
            { key: "v", cells: ["Tensión en la carga", volts(loadResult.voltage)] },
            { key: "i", cells: ["Corriente por la carga", amps(loadResult.current)] },
            { key: "p", cells: ["Potencia en la carga", watts(loadResult.power)] },
          ]}
        />
      )}
      <Steps title="Ver cómo se obtiene">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            <strong>VTH</strong>: con los terminales en abierto se resuelve el circuito y se mide {terminalLabel(p, q)} = {volts(vth)}.
          </li>
          <li>
            <strong>RTH</strong>: se apagan las fuentes ({components.filter((c) => c.kind === "V").length} de tensión en cortocircuito, {components.filter((c) => c.kind === "I").length} de corriente en abierto), se inyecta 1 A entre los terminales y se mide la tensión: RTH = {ohms(rth)}. Quedan {dead.filter((c) => c.kind === "R").length} resistencias
            {dead.some((c) => c.kind === "V") ? " y los cortocircuitos" : ""}.
          </li>
          <li>
            <strong>Norton</strong>: IN = VTH / RTH = {norton ? amps(norton) : "—"}; se comprueba cortocircuitando los terminales: {isc ? amps(isc) : "—"}. Ambos equivalentes tienen la misma resistencia, RN = RTH.
          </li>
        </ol>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{lines.join("\n")}</pre>
      </Steps>
    </>
  )
}

function SuperpositionResults({ components, p, q }: { components: Component[]; p: string; q: string }) {
  const full = useMemo(() => solveCircuit(components), [components])
  const sp = useMemo(() => superposition(components, p, q), [components, p, q])
  if (!full.ok) return <Failure message={full.error} />
  if ("error" in sp) return <Failure message={sp.error} />
  const nodes = [...full.solution.voltage.keys()].filter((n) => n !== GROUND)
  const total = voltageBetween(full.solution, p, q)
  const columns = ["Fuente activa", ...nodes.map((n) => `V(${n})`), terminalLabel(p, q)]
  const row = (key: string, label: string, voltage: Map<string, Fraction>, terminal: Fraction, highlighted = false) => ({
    key,
    highlighted,
    cells: [label, ...nodes.map((n) => volts(voltage.get(n)!)), volts(terminal)],
  })
  const safe = (map: Map<string, Fraction>) => new Map(nodes.map((n) => [n, map.get(n) ?? ZERO]))
  return (
    <>
      <ResultCard label={terminalLabel(p, q)} value={volts(total)} detail={`Suma de ${sp.contributions.length} contribuciones: ${sp.contributions.map((c) => volts(c.terminal!)).join(" + ")}`} />
      <DataTable
        caption="Cada fila apaga las demás fuentes (tensión → cortocircuito, corriente → abierto)"
        columns={columns}
        rows={[
          ...sp.contributions.map((c) => row(c.source, `${c.source} (${c.kind === "V" ? "tensión" : "corriente"})`, safe(c.voltage), c.terminal!)),
          row("total", "Suma = circuito completo", safe(sp.total), total, true),
        ]}
      />
      <Steps title="Ver cómo se obtiene">
        <p className="text-sm">
          El circuito es lineal, así que la respuesta es la suma de las respuestas a cada fuente por separado. La última fila coincide con resolver el circuito entero a la vez ({volts(total)}), que es la comprobación.
        </p>
      </Steps>
    </>
  )
}

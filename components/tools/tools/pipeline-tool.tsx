"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PipelineChart } from "@/components/tools/pipeline-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseInitialRegisters, parseProgram, type Instr } from "@/lib/tools/digital/mips"
import { BASE_CONFIG, simulate, type ForwardMode, type PipelineConfig, type PipelineResult } from "@/lib/tools/digital/pipeline"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const FORWARDING = [
  { value: "none", label: "Sin rutas de reenvío" },
  { value: "exex", label: "Solo EX → EX" },
  { value: "memex", label: "Solo MEM → EX" },
  { value: "basic", label: "EX → EX y MEM → EX" },
  { value: "all", label: "Todas (también hacia ID, para saltos)" },
] as const
const BRANCH_EVAL = [
  { value: "mem", label: "En MEM (clásica, 3 ciclos)" },
  { value: "id", label: "En ID (agresiva, 1 ciclo)" },
] as const
const PREDICTION = [
  { value: "none", label: "Sin predicción" },
  { value: "nt", label: "Siempre no tomado" },
  { value: "bht", label: "Dinámica de 2 bits (BHT)" },
] as const
const BHT_STATES = [
  { value: "0", label: "00 · fuertemente no tomado" },
  { value: "1", label: "01 · débilmente no tomado" },
  { value: "2", label: "10 · débilmente tomado" },
  { value: "3", label: "11 · fuertemente tomado" },
] as const
const YES_NO = (yes: string, no: string) => [
  { value: "0", label: no },
  { value: "1", label: yes },
] as const

const DEFAULTS = {
  prog: "dmul r2, r5, r6\nxor r1, r10, r3\ndmul r4, r6, r8\nld r3, 100(r2)",
  ini: "",
  fw: "none",
  ev: "mem",
  pred: "none",
  init: "1",
  mul: "4",
  mulp: "0",
  fpl: "6",
  fpp: "1",
  prec: "0",
  ren: "0",
  ghz: "",
}

const STATE_NAMES = ["00", "01", "10", "11"]

export function PipelineTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const program = parseProgram(values.prog)
  const registers = parseInitialRegisters(values.ini)
  const mul = parseIntegerIn(values.mul, "La latencia de la multiplicación", 1, 40)
  const fpl = parseIntegerIn(values.fpl, "La latencia de coma flotante", 1, 40)
  const ghz = values.ghz.trim() === "" ? null : parsePositive(values.ghz, "La frecuencia")
  const freqError = ghz && !ghz.ok ? ghz.error : null

  const config: PipelineConfig | null = mul.ok && fpl.ok
    ? {
        forwarding: values.fw in { none: 1, exex: 1, memex: 1, basic: 1, all: 1 } ? (values.fw as ForwardMode) : "none",
        branchEval: values.ev === "id" ? "id" : "mem",
        prediction: values.pred === "nt" ? "nt" : values.pred === "bht" ? "bht" : "none",
        bhtInit: Math.min(3, Math.max(0, Number(values.init) || 0)),
        mulLatency: mul.value,
        mulPipelined: values.mulp === "1",
        fpLatency: fpl.value,
        fpPipelined: values.fpp === "1",
        precise: values.prec === "1",
        rename: values.ren === "1",
      }
    : null
  const programError = program.ok ? null : program.errors.slice(0, 3).map((e) => `Línea ${e.line}: ${e.message}`).join(" ")
  const registersError = registers.ok ? null : registers.error

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Programa MIPS64" value={values.prog} onChange={(v) => setValue("prog", v)} error={programError} hint="Una instrucción por línea, con etiquetas (loop:) y comentarios con ;. Los saltos se siguen de verdad." rows={9} />
          <TextField label="Registros iniciales (para los saltos)" value={values.ini} onChange={(v) => setValue("ini", v)} error={registersError} hint="Por ejemplo r1=3 r2=0x10. El resto vale 0." />
          <SelectField label="Rutas de reenvío" value={values.fw} onChange={(v) => setValue("fw", v)} options={FORWARDING} />
          <SelectField label="Evaluación de saltos" value={values.ev} onChange={(v) => setValue("ev", v)} options={BRANCH_EVAL} />
          <SelectField label="Predicción de saltos" value={values.pred} onChange={(v) => setValue("pred", v)} options={PREDICTION} />
          {values.pred === "bht" && <SelectField label="Estado inicial de cada entrada de la BHT" value={String(config?.bhtInit ?? 1)} onChange={(v) => setValue("init", v)} options={BHT_STATES} />}
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Latencia dmul/ddiv" value={values.mul} onChange={(v) => setValue("mul", v)} error={mul.ok ? null : mul.error} />
            <SelectField label="Unidad EXB" value={values.mulp} onChange={(v) => setValue("mulp", v)} options={YES_NO("Segmentada", "No segmentada")} />
            <NumberField label="Latencia coma flotante" value={values.fpl} onChange={(v) => setValue("fpl", v)} error={fpl.ok ? null : fpl.error} />
            <SelectField label="Unidad EXF" value={values.fpp} onChange={(v) => setValue("fpp", v)} options={YES_NO("Segmentada", "No segmentada")} />
          </div>
          <SelectField label="Excepciones precisas" value={values.prec} onChange={(v) => setValue("prec", v)} options={YES_NO("Soportadas (terminación en orden)", "No soportadas (fuera de orden)")} />
          <SelectField label="Renombrado de registros" value={values.ren} onChange={(v) => setValue("ren", v)} options={YES_NO("Con renombrado (rr32 a rr63)", "Sin renombrado")} />
          <NumberField label="Frecuencia (GHz, opcional)" value={values.ghz} onChange={(v) => setValue("ghz", v)} error={freqError} hint="Para dar el tiempo de ejecución." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {program.ok && registers.ok && config && !freqError ? <Results program={program.program} initial={registers.values} config={config} ghz={ghz && ghz.ok ? ghz.value : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ program, initial, config, ghz }: { program: Instr[]; initial: Map<number, bigint>; config: PipelineConfig; ghz: number | null }) {
  const result = simulate(program, config, initial)
  const stallTotal = result.stalls.reduce((s, x) => s + x.cycles, 0)
  const fmt = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 3 })
  const hasBranch = program.some((i) => i.kind === "branch" || i.kind === "jump")
  return (
    <>
      <ResultCard
        label="Ciclos de reloj"
        value={result.cycles}
        detail={
          <>
            {result.count} instrucciones ejecutadas · CPI = {fmt(result.cpi)}; sin el transitorio inicial (4 ciclos), CPI = ({result.cycles} − 4) / {result.count} = {fmt(result.cpiSteady)}
            {ghz != null && <> · tiempo = {fmt(result.cycles / ghz)} ns a {fmt(ghz)} GHz</>}
          </>
        }
      />
      {result.truncated && <InvalidNotice>El programa no termina en 5000 instrucciones: se ha cortado ahí.</InvalidNotice>}
      <PipelineChart result={result} config={config} />
      <StatGrid>
        <Stat label="Detenciones" value={stallTotal} />
        {result.stalls.filter((s) => s.cycles > 0).map((s) => (
          <Stat key={s.kind} label={`Por ${KIND_NAMES[s.kind]}`} value={s.cycles} />
        ))}
      </StatGrid>
      {result.stallList.length > 0 && (
        <DataTable
          caption="Detenciones: qué instrucción las sufre y de qué tipo"
          columns={["Instrucción", "Tipo", "Ciclos"]}
          rows={result.stallList.map((s, i) => ({ key: i, cells: [result.timings[s.seq].instr.text, KIND_LABELS[s.kind], s.cycles] }))}
        />
      )}
      {result.routes.length > 0 && (
        <DataTable
          caption="Rutas de reenvío que se activan"
          columns={["Ruta", "Registro", "Productor", "Consumidor"]}
          rows={result.routes.map((u, i) => ({ key: i, cells: [u.route, u.register, `${result.timings[u.from].instr.text} (ciclo ${u.fromCycle})`, `${result.timings[u.to].instr.text} (ciclo ${u.toCycle})`] }))}
        />
      )}
      {result.dependencies.length > 0 && (
        <DataTable
          caption="Dependencias de datos del programa tal y como está escrito"
          columns={["Tipo", "Registro", "Anterior", "Posterior"]}
          rows={result.dependencies.map((d, i) => ({ key: i, cells: [d.type, d.register, program[d.from].text, program[d.to].text] }))}
        />
      )}
      {hasBranch && config.prediction !== "none" && (
        <p className="text-sm text-muted-foreground">
          Predicciones acertadas: {result.predicted} · falladas: {result.mispredicted}
        </p>
      )}
      {result.bht.length > 0 && (
        <DataTable
          caption="BHT al terminar: estado de 2 bits de cada salto que ha aparecido"
          columns={["Salto", "Destino", "Estado"]}
          rows={result.bht.map((e) => ({ key: e.index, cells: [program[e.index].text, e.target != null ? (program[e.target]?.text ?? "fin del programa") : "—", STATE_NAMES[e.state]] }))}
        />
      )}
      {result.rename && (
        <DataTable
          caption="Renombrado: registros que acaban asociados a un físico distinto"
          columns={["Simbólico", "Físico"]}
          rows={result.rename.changed.map((c) => ({ key: c.arch, cells: [c.arch, c.phys] }))}
        />
      )}
      <Contribution program={program} initial={initial} config={config} base={result} />
    </>
  )
}

const KIND_NAMES = { datos: "datos (RAW)", estructural: "recurso", control: "control", WAW: "escritura (WAW)", orden: "terminación en orden" } as const
const KIND_LABELS = { datos: "Datos (RAW)", estructural: "Estructural", control: "Control", WAW: "Datos (WAW)", orden: "Terminación en orden" } as const

// Qué aporta cada mejora: ciclos al quitar solo esa mejora.
function Contribution({ program, initial, config, base }: { program: Instr[]; initial: Map<number, bigint>; config: PipelineConfig; base: PipelineResult }) {
  const options: { name: string; active: boolean; without: Partial<PipelineConfig> }[] = [
    { name: "Rutas de reenvío", active: config.forwarding !== "none", without: { forwarding: "none" } },
    { name: "Evaluación de saltos en ID", active: config.branchEval === "id", without: { branchEval: "mem" } },
    { name: "Predicción de saltos", active: config.prediction !== "none", without: { prediction: "none" } },
    { name: "Unidad de multiplicación segmentada", active: config.mulPipelined, without: { mulPipelined: false } },
    { name: "Renombrado de registros", active: config.rename, without: { rename: false } },
    { name: "Excepciones precisas (las encarece)", active: config.precise, without: { precise: false } },
  ]
  const active = options.filter((o) => o.active)
  if (active.length === 0) return null
  const basic = simulate(program, { ...BASE_CONFIG, mulLatency: config.mulLatency, fpLatency: config.fpLatency }, initial)
  return (
    <DataTable
      caption={`Qué aporta cada mejora: ciclos al quitar solo esa (cauce básico: ${basic.cycles})`}
      columns={["Mejora", "Sin ella", "Con ella", "Diferencia"]}
      rows={active.map((o) => {
        const without = simulate(program, { ...config, ...o.without }, initial).cycles
        return { key: o.name, cells: [o.name, without, base.cycles, without - base.cycles > 0 ? `−${without - base.cycles}` : String(without - base.cycles).replace("-", "+")] }
      })}
    />
  )
}

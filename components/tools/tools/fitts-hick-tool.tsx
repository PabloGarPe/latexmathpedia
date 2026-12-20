"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { FittsExperiment } from "@/components/tools/fitts-experiment"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { entropy, FITTS_VARIANTS, fittsIndex, fittsTime, hickEqual, hickWeighted, parseKlm, parseProbabilities, practiceTime, throughput, trialsToReach, TYPIST_SPEEDS, type FittsVariant } from "@/lib/tools/hci/laws"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseIntegerIn, parseNonNegative, parsePositive, parseReal, type Parsed } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "fitts", label: "Ley de Fitts" },
  { value: "hick", label: "Ley de Hick-Hyman" },
  { value: "practica", label: "Ley de la práctica" },
  { value: "klm", label: "KLM-GOMS: tiempo de una tarea" },
  { value: "experimento", label: "Experimento de Fitts (tus tiempos)" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = {
  modo: "fitts",
  a: "50",
  b: "150",
  d: "256",
  w: "32",
  formula: "shannon",
  n: "7",
  p: "",
  ha: "200",
  hb: "150",
  t1: "10",
  alpha: "0,4",
  meta: "3",
  seq: "H P BB H M 12K",
  tecla: "0.28",
}

export function FittsHickTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "fitts") as Mode
  const variant = (FITTS_VARIANTS.some((v) => v.value === values.formula) ? values.formula : "shannon") as FittsVariant

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres usar" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "fitts" && (
            <>
              <SelectField label="Índice de dificultad" value={variant} onChange={(v) => setValue("formula", v)} options={FITTS_VARIANTS} />
              <NumberField label="Distancia D" value={values.d} onChange={(v) => setValue("d", v)} hint="Al centro del objetivo, en cualquier unidad (píxeles, mm…)." />
              <NumberField label="Anchura W" value={values.w} onChange={(v) => setValue("w", v)} hint="En el eje del movimiento, en la misma unidad." />
              <NumberField label="Ordenada a (ms)" value={values.a} onChange={(v) => setValue("a", v)} />
              <NumberField label="Pendiente b (ms/bit)" value={values.b} onChange={(v) => setValue("b", v)} hint="Sale de tu propia recta: usa el experimento." />
            </>
          )}
          {mode === "hick" && (
            <>
              <NumberField label="Número de opciones" value={values.n} onChange={(v) => setValue("n", v)} />
              <TextField label="Probabilidades (opcional)" value={values.p} onChange={(v) => setValue("p", v)} hint="Separadas por espacios, en tanto por uno o en %. Si las pones, sustituyen al número de opciones." />
              <NumberField label="Ordenada a (ms)" value={values.ha} onChange={(v) => setValue("ha", v)} />
              <NumberField label="Pendiente b (ms/bit)" value={values.hb} onChange={(v) => setValue("hb", v)} />
            </>
          )}
          {mode === "practica" && (
            <>
              <NumberField label="Tiempo del primer ensayo T₁" value={values.t1} onChange={(v) => setValue("t1", v)} hint="En cualquier unidad." />
              <NumberField label="Exponente α" value={values.alpha} onChange={(v) => setValue("alpha", v)} hint="Suele estar entre 0,2 y 0,6." />
              <NumberField label="Tiempo que quieres alcanzar" value={values.meta} onChange={(v) => setValue("meta", v)} />
            </>
          )}
          {mode === "klm" && (
            <>
              <TextAreaField label="Secuencia de operadores" value={values.seq} onChange={(v) => setValue("seq", v)} rows={4} hint="K tecla, P apuntar, H cambiar de mano, M pensar, B botón, BB clic, R2,5 espera del sistema. Un número delante repite: 12K." />
              <SelectField label="Velocidad de tecleo" value={values.tecla} onChange={(v) => setValue("tecla", v)} options={TYPIST_SPEEDS} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "fitts" && <FittsView values={values} variant={variant} />}
      {mode === "hick" && <HickView values={values} />}
      {mode === "practica" && <PracticeView values={values} />}
      {mode === "klm" && <KlmView seq={values.seq} key={values.tecla} typing={Number(values.tecla) || 0.28} />}
      {mode === "experimento" && (
        <FittsExperiment
          onUse={(a, b) => {
            setValue("a", String(a).replace(".", ","))
            setValue("b", String(b).replace(".", ","))
            setValue("modo", "fitts")
          }}
        />
      )}
    </ToolLayout>
  )
}

type Values = typeof DEFAULTS

const firstError = (...items: Parsed<number>[]) => {
  for (const item of items) if (!item.ok) return item.error
  return undefined
}
const bitsText = (value: number) => `${formatNumber(value, 4)} bits`

function FittsView({ values, variant }: { values: Values; variant: FittsVariant }) {
  const d = parsePositive(values.d, "La distancia")
  const w = parsePositive(values.w, "La anchura")
  const a = parseReal(values.a, "La ordenada")
  const b = parseNonNegative(values.b, "La pendiente")
  if (!d.ok || !w.ok || !a.ok || !b.ok) return <InvalidNotice>{firstError(d, w, a, b)}</InvalidNotice>
  const id = fittsIndex(d.value, w.value, variant)
  if (!(id > 0)) return <InvalidNotice>Con esa fórmula el índice de dificultad no es positivo: la distancia tiene que ser mayor que la mitad de la anchura.</InvalidNotice>
  const mt = fittsTime(a.value, b.value, id)
  const widths = [w.value / 4, w.value / 2, w.value, w.value * 2, w.value * 4]
  return (
    <>
      <ResultCard
        label="Tiempo de movimiento previsto"
        statement={<span className="font-mono text-sm">{`MT = ${formatNumber(a.value, 4)} + ${formatNumber(b.value, 4)} · ${formatNumber(id, 4)}`}</span>}
        value={`${formatNumber(mt, 4)} ms`}
        detail={mt > 0 ? `Throughput ${formatNumber(throughput(id, mt), 3)} bits/s.` : "Con esa recta el tiempo no es positivo: revisa a y b."}
      />
      <StatGrid>
        <Stat label="Índice de dificultad" value={bitsText(id)} />
        <Stat label="D / W" value={formatNumber(d.value / w.value, 4)} />
        <Stat label="Throughput" value={mt > 0 ? `${formatNumber(throughput(id, mt), 3)} bits/s` : "—"} />
      </StatGrid>
      <DataTable
        caption="Qué pasa si cambia el tamaño del objetivo, con la misma distancia"
        columns={["W", "ID (bits)", "MT (ms)"]}
        rows={widths.map((width) => {
          const index = fittsIndex(d.value, width, variant)
          return { key: width, highlighted: width === w.value, cells: [formatNumber(width, 4), formatNumber(index, 4), formatNumber(fittsTime(a.value, b.value, index), 4)] }
        })}
      />
    </>
  )
}

function HickView({ values }: { values: Values }) {
  const a = parseReal(values.ha, "La ordenada")
  const b = parseNonNegative(values.hb, "La pendiente")
  if (!a.ok || !b.ok) return <InvalidNotice>{(!a.ok ? a.error : !b.ok ? b.error : undefined)}</InvalidNotice>
  if (values.p.trim()) {
    const list = parseNumberList(values.p)
    if (list.invalid) return <InvalidNotice>«{list.invalid}» no es un número.</InvalidNotice>
    const probabilities = parseProbabilities(list.values)
    if (!probabilities.ok) return <InvalidNotice>{probabilities.error}</InvalidNotice>
    const h = hickWeighted(probabilities.value)
    const hyman = entropy(probabilities.value)
    return (
      <>
        <ResultCard
          label="Tiempo de decisión previsto"
          statement={<span className="font-mono text-sm">{`T = ${formatNumber(a.value, 4)} + ${formatNumber(b.value, 4)} · ${formatNumber(h, 4)}`}</span>}
          value={`${formatNumber(a.value + b.value * h, 4)} ms`}
          detail={`${probabilities.value.length} opciones con las probabilidades dadas.`}
        />
        <StatGrid>
          <Stat label="H de Hick: Σ p·log₂(1/p + 1)" value={bitsText(h)} />
          <Stat label="Entropía: Σ p·log₂(1/p)" value={bitsText(hyman)} />
          <Stat label="Si fueran equiprobables" value={bitsText(hickEqual(probabilities.value.length))} />
        </StatGrid>
      </>
    )
  }
  const n = parseIntegerIn(values.n, "El número de opciones", 1, 10000)
  if (!n.ok) return <InvalidNotice>{n.error}</InvalidNotice>
  const rows = [1, 2, 4, 8, 16, 32, 64, 128].map((count) => ({ count, h: hickEqual(count) }))
  return (
    <>
      <ResultCard
        label="Tiempo de decisión previsto"
        statement={<span className="font-mono text-sm">{`T = ${formatNumber(a.value, 4)} + ${formatNumber(b.value, 4)} · log₂(${n.value} + 1)`}</span>}
        value={`${formatNumber(a.value + b.value * hickEqual(n.value), 4)} ms`}
        detail={`Información a procesar: ${bitsText(hickEqual(n.value))}.`}
      />
      <DataTable
        caption="El tiempo crece con el logaritmo del número de opciones, no con el número"
        columns={["Opciones", "log₂(n + 1)", "T (ms)"]}
        rows={rows.map((row) => ({ key: row.count, cells: [row.count, formatNumber(row.h, 4), formatNumber(a.value + b.value * row.h, 4)] }))}
      />
    </>
  )
}

function PracticeView({ values }: { values: Values }) {
  const t1 = parsePositive(values.t1, "El primer tiempo")
  const alpha = parsePositive(values.alpha, "El exponente")
  const goal = parsePositive(values.meta, "El tiempo objetivo")
  if (!t1.ok || !alpha.ok || !goal.ok) return <InvalidNotice>{firstError(t1, alpha, goal)}</InvalidNotice>
  const reaches = goal.value < t1.value
  const needed = reaches ? trialsToReach(t1.value, alpha.value, goal.value) : 1
  return (
    <>
      <ResultCard
        label={`Ensayos para bajar a ${formatNumber(goal.value, 4)}`}
        statement={<span className="font-mono text-sm">{`T(n) = ${formatNumber(t1.value, 4)} · n^(−${formatNumber(alpha.value, 3)})`}</span>}
        value={reaches ? formatNumber(Math.ceil(needed), 6) : "Ya lo cumple"}
        detail={reaches ? `Hacen falta ${formatNumber(needed, 4)} ensayos (se redondea hacia arriba).` : "El tiempo objetivo no es menor que el del primer ensayo."}
      />
      <DataTable
        caption="Tiempo en cada ensayo según la ley de la práctica"
        columns={["Ensayo n", "T(n)", "% del primero"]}
        rows={[1, 2, 5, 10, 20, 50, 100, 1000].map((n) => ({ key: n, cells: [n, formatNumber(practiceTime(t1.value, alpha.value, n), 4), `${formatNumber((practiceTime(t1.value, alpha.value, n) / t1.value) * 100, 3)} %`] }))}
      />
    </>
  )
}

function KlmView({ seq, typing }: { seq: string; typing: number }) {
  const result = parseKlm(seq, typing)
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { total, lines, operators } = result.value
  return (
    <>
      <ResultCard label="Tiempo estimado de la tarea" value={`${formatNumber(total, 4)} s`} detail={`${operators} operador${operators === 1 ? "" : "es"} de un usuario experto, sin errores.`} />
      <DataTable
        caption="Operadores de la secuencia"
        columns={["Operador", "Veces", "Tiempo cada uno (s)", "Subtotal (s)"]}
        rows={lines.map((line) => ({
          key: line.operator,
          cells: [
            <span key="o" title={line.label}>
              <span className="font-mono font-medium">{line.operator}</span> <span className="text-xs text-muted-foreground">{line.label}</span>
            </span>,
            line.count,
            formatNumber(line.each, 3),
            formatNumber(line.total, 4),
          ],
        }))}
      />
      <Steps title="Valores de los operadores">
        <p>Tiempos medios de Card, Moran y Newell: K 0,28 s (depende de la velocidad que elijas), P 1,10 s, H 0,40 s, M 1,35 s, B 0,10 s y BB 0,20 s. La espera R la pones tú en segundos.</p>
      </Steps>
    </>
  )
}

"use client"

import { useMemo } from "react"
import { errorOf, numberText, Why } from "@/components/tools/analysis-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LineSetFigure } from "@/components/tools/line-set-figure"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { add, equals, fraction, fractionText, ONE, parseFraction, sign, sub, toNumber, ZERO, type Fraction } from "@/lib/tools/algebra/fraction"
import {
  cantorMeasure,
  cantorSteps,
  dyadicIntervals,
  dyadicSquares,
  dyadicTotal,
  innerCompact,
  lebesgueMeasure,
  MAX_CANTOR_STEPS,
  MAX_ORDER_LINE,
  MAX_ORDER_PLANE,
  openCover,
  PLANE_SHAPES,
  squaresArea,
  ternary,
  type PlaneShape,
} from "@/lib/tools/analysis/lebesgue"
import { boundary, interior, isOpen, lineText, parseLineSet, runs, type LineSet } from "@/lib/tools/topology/real-line"

const MODES = [
  { value: "conjunto", label: "Medida de un conjunto de ℝ" },
  { value: "diadicos", label: "Abierto de ℝ en intervalos diádicos" },
  { value: "plano", label: "Abierto de ℝ² en cuadrados diádicos" },
  { value: "cantor", label: "Conjunto de Cantor" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "conjunto", a: "(0, 1] U {3} U [4, 13/2)", eps: "1/10", o: "(0, 1) U (3/2, 9/4)", orden: "5", figura: "disco", alfa: "1", pasos: "5", x: "1/4" }
const SHAPES = (Object.keys(PLANE_SHAPES) as PlaneShape[]).map((id) => ({ value: id, label: PLANE_SHAPES[id].label }))
const upTo = (n: number) => Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))
const pick = (text: string, max: number, fallback: number) => (/^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= max ? Number(text) : fallback)
const show = (x: Fraction | null) => (x ? fractionText(x).replace("-", "−") : "∞")
// Fracción y, si no es entera ni corta, su decimal.
const both = (x: Fraction) => {
  if (x.d === BigInt(1)) return show(x)
  const decimal = numberText(toNumber(x))
  const exact = parseFraction(decimal.replace("−", "-"))
  return `${String(x.d).length <= 5 ? `${show(x)} ${exact && equals(exact, x) ? "=" : "≈"} ` : ""}${decimal}`
}

function readBetween(text: string, high: Fraction | null, name: string): { ok: true; value: Fraction } | { ok: false; error: string } {
  const value = parseFraction(text)
  if (!value) return { ok: false, error: "Escribe un número, como 1/2." }
  if (sign(value) <= 0) return { ok: false, error: `${name} tiene que ser mayor que 0.` }
  if (high && sign(sub(value, high)) > 0) return { ok: false, error: `${name} no puede pasar de ${show(high)}.` }
  return { ok: true, value }
}

export function LebesgueMeasureTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "conjunto"
  const set = useMemo(() => parseLineSet(values.a), [values.a])
  const epsilon = useMemo(() => readBetween(values.eps, null, "ε"), [values.eps])
  const open = useMemo(() => {
    const parsed = parseLineSet(values.o)
    if (!parsed.ok) return parsed
    if (!isOpen(parsed.value, "usual")) return { ok: false as const, error: "Tiene que ser abierto: intervalos sin sus extremos." }
    const list = runs(parsed.value)
    if (list.some((run) => !run.low || !run.high)) return { ok: false as const, error: "Tiene que estar acotado para poder dibujarlo." }
    if (list.reduce((sum, run) => sum + toNumber(sub(run.high!, run.low!)), 0) > 20) return { ok: false as const, error: "Demasiado largo: como mucho 20 en total." }
    return parsed
  }, [values.o])
  const alpha = useMemo(() => readBetween(values.alfa, ONE, "α"), [values.alfa])
  const x = useMemo(() => {
    const value = parseFraction(values.x)
    if (!value) return { ok: false as const, error: "Escribe una fracción, como 1/4." }
    if (sign(value) < 0 || sign(sub(ONE, value)) < 0) return { ok: false as const, error: "Tiene que estar en [0, 1]." }
    return { ok: true as const, value }
  }, [values.x])
  const shape = SHAPES.find((item) => item.value === values.figura)?.value ?? "disco"
  const maxOrder = mode === "plano" ? MAX_ORDER_PLANE : MAX_ORDER_LINE
  const order = pick(values.orden, maxOrder, 5)
  const steps = pick(values.pasos, MAX_CANTOR_STEPS, 5)
  const ternarySet = alpha.ok && equals(alpha.value, ONE)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "conjunto" && (
            <>
              <TextField label="Conjunto A" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(set)} hint="Intervalos y puntos: (0, 1] U {3} U [4, inf)." />
              <TextField label="ε" value={values.eps} onChange={(v) => setValue("eps", v)} error={errorOf(epsilon)} hint="Margen del abierto que lo recubre y del compacto que cabe dentro." />
              <ExampleButtons
                examples={[
                  { label: "Un punto", values: { a: "{0}" } },
                  { label: "ℝ menos dos puntos", values: { a: "R \\ {0, 1}" } },
                  { label: "Tres trozos", values: { a: "(0, 1] U {3} U [4, 13/2)" } },
                ]}
                onPick={(v) => setValue("a", v.a)}
              />
            </>
          )}
          {mode === "diadicos" && <TextField label="Abierto O" value={values.o} onChange={(v) => setValue("o", v)} error={errorOf(open)} hint="Unión de intervalos abiertos, como (0, 1) U (3/2, 9/4)." />}
          {mode === "plano" && <SelectField label="Abierto O" value={shape} onChange={(v) => setValue("figura", v)} options={SHAPES} />}
          {(mode === "diadicos" || mode === "plano") && <SelectField label="Orden máximo" value={String(order)} onChange={(v) => setValue("orden", v)} options={upTo(maxOrder)} />}
          {mode === "cantor" && (
            <>
              <TextField label="α, longitud total que se quita" value={values.alfa} onChange={(v) => setValue("alfa", v)} error={errorOf(alpha)} hint="Entre 0 y 1. Con α = 1 es el ternario." />
              <SelectField label="Pasos" value={String(steps)} onChange={(v) => setValue("pasos", v)} options={upTo(MAX_CANTOR_STEPS)} />
              {ternarySet && <TextField label="¿Está x en el ternario?" value={values.x} onChange={(v) => setValue("x", v)} error={errorOf(x)} hint="Una fracción de [0, 1]." />}
              <ExampleButtons examples={[{ label: "Ternario", values: { alfa: "1" } }, { label: "Medida 1/2", values: { alfa: "1/2" } }, { label: "Medida 9/10", values: { alfa: "1/10" } }]} onPick={(v) => setValue("alfa", v.alfa)} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "conjunto" && (set.ok && epsilon.ok ? <SetResults set={set.value} epsilon={epsilon.value} /> : <InvalidNotice />)}
      {mode === "diadicos" && (open.ok ? <DyadicLine set={open.value} order={order} /> : <InvalidNotice />)}
      {mode === "plano" && <DyadicPlane shape={shape} order={order} />}
      {mode === "cantor" && (alpha.ok ? <Cantor alpha={alpha.value} steps={steps} x={ternarySet && x.ok ? x.value : null} /> : <InvalidNotice />)}
    </ToolLayout>
  )
}

const runText = (low: Fraction, high: Fraction, left = "(", right = ")") => <span className="whitespace-nowrap">{`${left}${show(low)}, ${show(high)}${right}`}</span>

function SetResults({ set, epsilon }: { set: LineSet; epsilon: Fraction }) {
  const measure = lebesgueMeasure(set)
  const cover = openCover(set, epsilon)
  const compact = innerCompact(set, epsilon)
  const list = runs(set)
  const inside = interior(set, "usual")
  return (
    <>
      <ResultCard label={`m(${lineText(set)})`} value={measure ? show(measure) : "∞"} detail={measure ? "La suma de las longitudes de los trozos. Un punto suelto mide 0." : "Contiene una semirrecta, y su longitud es infinita."} />
      {list.length > 0 && <LineSetFigure rows={[{ label: "A", set }]} caption="Extremo relleno si está en A y hueco si no: quitar o poner extremos no cambia la medida." />}
      {list.length > 0 && (
        <DataTable
          caption="Trozo a trozo"
          columns={["Trozo", "Longitud", cover ? "Abierto que lo recubre" : "Recubrimiento"]}
          rows={list.map((run, i) => ({
            key: i,
            cells: [
              <span key="r" className="whitespace-nowrap">{lineText({ cuts: [...(run.low ? [run.low] : []), ...(run.high && !(run.low && equals(run.low, run.high)) ? [run.high] : [])], cells: cellsOf(run) })}</span>,
              run.low && run.high ? show(sub(run.high, run.low)) : "∞",
              cover ? runText(cover.intervals[i].low, cover.intervals[i].high) : "—",
            ],
          }))}
        />
      )}
      {cover && compact && measure && (
        <StatGrid>
          <Stat label="m(A)" value={both(measure)} />
          <Stat label="Suma del recubrimiento" value={both(cover.total)} />
          <Stat label="Compacto K ⊂ A: m(K)" value={both(sub(measure, compact.lost))} />
        </StatGrid>
      )}
      <StatGrid>
        <Stat label="Interior" value={lineText(inside)} />
        <Stat label="m(interior)" value={show(lebesgueMeasure(inside))} />
        <Stat label="m(frontera)" value={show(lebesgueMeasure(boundary(set, "usual")))} />
      </StatGrid>
      <Steps title="Por qué sale eso">
        <p>La medida exterior es el ínfimo de las sumas de longitudes de los recubrimientos numerables por intervalos abiertos. Alargando cada trozo ε/2^(i+1) en total se consigue un recubrimiento que se pasa de m(A) en menos de ε = {show(epsilon)}.</p>
        <p>Por dentro pasa lo mismo con compactos: recortando los extremos que no están en A queda un compacto K ⊂ A con m(A ∖ K) &lt; ε. Eso es la regularidad de la medida de Lebesgue.</p>
        <p>Los conjuntos numerables miden 0, también ℚ, que es denso: medida nula y «pequeño» en sentido topológico son cosas distintas.</p>
      </Steps>
    </>
  )
}
function cellsOf(run: { low: Fraction | null; high: Fraction | null; closedLow: boolean; closedHigh: boolean }): boolean[] {
  if (run.low && run.high && equals(run.low, run.high)) return [false, true, false]
  if (!run.low && !run.high) return [true]
  if (!run.low) return [true, run.closedHigh, false]
  if (!run.high) return [false, run.closedLow, true]
  return [false, run.closedLow, true, run.closedHigh, false]
}

const TONES = ["fill-primary/80", "fill-sky-500/75", "fill-emerald-500/75", "fill-amber-500/75", "fill-rose-500/70", "fill-violet-500/70", "fill-primary/50", "fill-sky-500/45"]

function DyadicLine({ set, order }: { set: LineSet; order: number }) {
  const list = dyadicIntervals(set, order)
  const total = lebesgueMeasure(set)!
  const covered = dyadicTotal(list)
  const list2 = runs(set)
  const [low, high] = [toNumber(list2[0].low!), toNumber(list2[list2.length - 1].high!)]
  const counts = Array.from({ length: order }, (_, i) => list.filter((item) => item.order === i + 1))
  let sum = ZERO
  return (
    <>
      <ResultCard label={`Hasta el orden ${order}, los intervalos elegidos miden`} value={both(covered)} detail={`Son ${list.length} intervalos disjuntos de los ${show(total)} que mide O. Falta ${both(sub(total, covered))}, que tiende a 0 al subir el orden.`} />
      <ToolFigure caption="Cada fila, los intervalos de un orden: los más grandes primero, y solo los que no estaban ya cubiertos.">
        {({ width }) => {
          const label = 30
          const at = (value: number) => label + ((value - low) / (high - low)) * (width - label - 8)
          return (
            <svg className="block max-w-full" width={width} height={order * 26 + 34} role="img" aria-label="Intervalos diádicos por orden">
              {counts.map((items, i) => (
                <g key={i}>
                  <text x={0} y={i * 26 + 17} className="fill-muted-foreground text-[12px]">{i + 1}</text>
                  <line x1={label} x2={width - 8} y1={i * 26 + 20} y2={i * 26 + 20} className="stroke-border" />
                  {items.map(({ j }) => (
                    <rect key={j} x={at(j / 2 ** (i + 1))} width={Math.max(at((j + 1) / 2 ** (i + 1)) - at(j / 2 ** (i + 1)) - 1, 1)} y={i * 26 + 6} height={14} className={TONES[i % TONES.length]} />
                  ))}
                </g>
              ))}
              {list2.map((run, i) => (
                <line key={i} x1={at(toNumber(run.low!))} x2={at(toNumber(run.high!))} y1={order * 26 + 10} y2={order * 26 + 10} strokeWidth={4} className="stroke-foreground" />
              ))}
              <text x={0} y={order * 26 + 14} className="fill-foreground text-[12px]">O</text>
              <text x={label} y={order * 26 + 30} className="fill-muted-foreground text-[12px]">{numberText(low, 4)}</text>
              <text x={width - 8} y={order * 26 + 30} textAnchor="end" className="fill-muted-foreground text-[12px]">{numberText(high, 4)}</text>
            </svg>
          )
        }}
      </ToolFigure>
      <DataTable
        caption="Intervalos [(j − 1)/2ⁿ, j/2ⁿ) elegidos en cada orden"
        columns={["n", "Cuántos", "Longitud", "Acumulado"]}
        rows={counts.map((items, i) => {
          const part = fraction(items.length, 2 ** (i + 1))
          sum = add(sum, part)
          return { key: i + 1, cells: [i + 1, items.length, show(part), both(sum)] }
        })}
      />
      <DyadicSteps />
    </>
  )
}

function DyadicSteps() {
  return (
    <Steps title="Cómo se eligen">
      <p>De orden 1 se toman los cubos diádicos cuya clausura cabe en O. De orden 2, los que cumplen lo mismo y no están dentro de uno ya elegido, y así sucesivamente.</p>
      <p>Dos cubos diádicos son disjuntos o uno contiene al otro, así que los elegidos son disjuntos dos a dos.</p>
      <p>Cada punto de O acaba dentro de alguno porque O es abierto: alrededor del punto cabe una bola, y en ella un cubo de orden suficientemente alto. Por eso todo abierto es unión numerable y disjunta de cubos diádicos.</p>
    </Steps>
  )
}

function DyadicPlane({ shape, order }: { shape: PlaneShape; order: number }) {
  const squares = useMemo(() => dyadicSquares(shape, order), [shape, order])
  const { area, box, label, outline } = PLANE_SHAPES[shape]
  const covered = squaresArea(squares)
  const outlines = useMemo(() => {
    const points = Array.from({ length: 361 }, (_, i) => outline(i / 360))
    return points[0].map((_, k) => points.map((list) => list[k]))
  }, [outline])
  return (
    <>
      <ResultCard label={`Hasta el orden ${order}, los cuadrados elegidos cubren`} value={numberText(covered)} detail={`Es el ${numberText((covered / area) * 100, 4)} % del área de O, que mide ${numberText(area)}. Son ${squares.length} cuadrados disjuntos.`} />
      <ToolFigure caption={`${label} y sus cuadrados diádicos. Los más grandes son los de orden menor.`}>
        {({ width }) => {
          const side = Math.min(width, 440)
          const unit = (side - 16) / (box[1] - box[0])
          const [x, y] = [(value: number) => 8 + (value - box[0]) * unit, (value: number) => side - 8 - (value - box[0]) * unit]
          return (
            <svg width={side} height={side} role="img" aria-label={`Cuadrados diádicos dentro de: ${label}`} className="mx-auto block max-w-full">
              {squares.map(({ order: n, i, j }) => {
                const s = 1 / 2 ** n
                return <rect key={`${n}|${i}|${j}`} x={x(i * s)} y={y((j + 1) * s)} width={s * unit} height={s * unit} className={`${TONES[n - 1]} stroke-card`} strokeWidth={n > 5 ? 0.5 : 1} />
              })}
              {outlines.map((points, k) => (
                <path key={k} d={points.map(([a, b], i) => `${i === 0 ? "M" : "L"}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join("") + "Z"} fill="none" strokeWidth={1.5} className="stroke-foreground" />
              ))}
            </svg>
          )
        }}
      </ToolFigure>
      <DataTable
        caption="Cuadrados elegidos en cada orden, de lado 1/2ⁿ"
        columns={["n", "Cuántos", "Área", "Acumulado"]}
        rows={Array.from({ length: order }, (_, i) => {
          const count = squares.filter((item) => item.order === i + 1).length
          return { key: i + 1, cells: [i + 1, count, numberText(count / 4 ** (i + 1)), numberText(squaresArea(squares.filter((item) => item.order <= i + 1)))] }
        })}
      />
      <DyadicSteps />
    </>
  )
}

function Cantor({ alpha, steps, x }: { alpha: Fraction; steps: number; x: Fraction | null }) {
  const list = cantorSteps(alpha, steps)
  const last = list[steps]
  const classic = equals(alpha, ONE)
  const measure = cantorMeasure(alpha)
  const base3 = x && ternary(x)
  return (
    <>
      <ResultCard label={classic ? "Medida del conjunto ternario de Cantor" : `Medida del conjunto de Cantor con α = ${show(alpha)}`} value={show(measure)} detail={classic ? "Se quitan intervalos que suman 1, y lo que queda no es numerable: tiene tantos puntos como ℝ." : `Es cerrado y no contiene ningún intervalo, pero su medida es 1 − α = ${show(measure)}.`} />
      <ToolFigure caption="Cada fila es un paso. En el paso n se quita el centro de cada intervalo, un abierto de longitud α/3ⁿ.">
        {({ width }) => (
          <svg className="block max-w-full" width={width} height={(steps + 1) * 24 + 18} role="img" aria-label="Pasos de la construcción del conjunto de Cantor">
            {list.map(({ step, intervals }) => (
              <g key={step}>
                <text x={0} y={step * 24 + 16} className="fill-muted-foreground text-[12px]">{step}</text>
                {intervals.map(({ low, high }, i) => (
                  <rect key={i} x={20 + toNumber(low) * (width - 28)} width={Math.max(toNumber(sub(high, low)) * (width - 28), 0.6)} y={step * 24 + 5} height={14} className="fill-primary" />
                ))}
              </g>
            ))}
            <text x={20} y={(steps + 1) * 24 + 14} className="fill-muted-foreground text-[12px]">0</text>
            <text x={width - 8} y={(steps + 1) * 24 + 14} textAnchor="end" className="fill-muted-foreground text-[12px]">1</text>
          </svg>
        )}
      </ToolFigure>
      <DataTable
        caption={`Quedan 2ⁿ intervalos que suman 1 − α(1 − (2/3)ⁿ)`}
        columns={["n", "Intervalos", "Longitud de cada uno", "Se quita", "Queda"]}
        rows={list.map(({ step, intervals, removed, measure: rest }) => ({ key: step, cells: [step, intervals.length, both(sub(intervals[0].high, intervals[0].low)), both(removed), both(rest)] }))}
      />
      {steps <= 3 && (
        <DataTable caption={`Intervalos del paso ${steps}`} columns={["#", "Intervalo"]} rows={last.intervals.map(({ low, high }, i) => ({ key: i, cells: [i + 1, runText(low, high, "[", "]")] }))} />
      )}
      {x && base3 && (
        <DataTable
          caption="Un número está en el ternario si tiene algún desarrollo en base 3 sin la cifra 1"
          columns={["x", "En base 3", "¿Está?"]}
          rows={[{ key: "x", cells: [show(x), <Why key="t">{ternaryText(base3)}</Why>, base3.inCantor ? "Sí" : "No"] }]}
        />
      )}
      <Steps title="La cuenta de la medida">
        <p>En el paso n hay 2^(n−1) intervalos y a cada uno se le quita α/3ⁿ, así que se quita (α/3)·(2/3)^(n−1). La suma de esa serie geométrica es α.</p>
        <p>Con α = 1 el resultado tiene medida 0 sin ser numerable. Con α &lt; 1 es un cerrado de interior vacío con medida positiva, y su complementario en [0, 1] es un abierto denso de medida α &lt; 1.</p>
      </Steps>
    </>
  )
}

function ternaryText({ digits, inCantor, periodStart }: ReturnType<typeof ternary>): string {
  if (!inCantor) return `0,${digits.join("")}… (la cifra ${digits.length} es un 1 y no se puede evitar)`
  if (periodStart === null) return `0,${digits.join("")}…`
  return `0,${digits.slice(0, periodStart).join("")}(${digits.slice(periodStart).join("")}) y se repite lo del paréntesis`
}

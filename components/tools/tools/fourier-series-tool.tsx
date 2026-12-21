"use client"

import { useMemo } from "react"
import { curvePoints, errorOf, numberTex, numberText, readConstant, subscript } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { atPoint, dirichletKernel, exactSeries, exactTex, fejerKernel, fourierSeries, gibbs, MAX_TERMS, parseval, partialSum, type Fourier } from "@/lib/tools/analysis/fourier"
import { piTex } from "@/lib/tools/analysis/pi-number"
import { parsePieces, piecesTex, type Piece } from "@/lib/tools/analysis/piecewise"

const MODES = [
  { value: "serie", label: "Serie de Fourier de una función" },
  { value: "nucleos", label: "Núcleos de Dirichlet y Fejér" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "serie", f: "de 0 a pi: 0\nde pi a 2*pi: 1", n: "7", x0: "pi" }
const EXAMPLES = [
  { label: "Escalón", values: { f: "de 0 a pi: 0\nde pi a 2*pi: 1", x0: "pi" } },
  { label: "x en [0, 2π)", values: { f: "de 0 a 2*pi: x", x0: "0" } },
  { label: "x²/2 − πx", values: { f: "de 0 a 2*pi: x^2/2 - pi*x", x0: "0" } },
  { label: "|x|", values: { f: "de -pi a 0: -x\nde 0 a pi: x", x0: "0" } },
  { label: "Pulso de periodo 1", values: { f: "de 0 a 1/4: 1\nde 1/4 a 1: 0", x0: "1/4" } },
  { label: "eˣ", values: { f: "de -pi a pi: exp(x)", x0: "pi" } },
]

export function FourierSeriesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "serie"
  const pieces = useMemo(() => parsePieces(values.f), [values.f])
  const series = useMemo(() => (pieces.ok ? fourierSeries(pieces.value) : null), [pieces])
  const exact = useMemo(() => (pieces.ok ? exactSeries(pieces.value) : null), [pieces])
  const n = /^\d{1,3}$/.test(values.n.trim()) && Number(values.n) >= 1 && Number(values.n) <= MAX_TERMS ? Number(values.n) : null
  const x0 = useMemo(() => readConstant(values.x0), [values.x0])
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "serie" && <TextAreaField label="f en un periodo, un tramo por línea" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(pieces)} rows={3} hint="«de 0 a pi: x». El periodo va del primer extremo al último; en los huecos vale 0." />}
          <TextField label="N, términos de la suma" value={values.n} onChange={(v) => setValue("n", v)} error={n === null ? `Un entero de 1 a ${MAX_TERMS}.` : null} />
          {mode === "serie" && <TextField label="Punto x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={errorOf(x0)} hint="Para ver a qué converge la serie ahí." />}
          {mode === "serie" && (
            <ExampleButtons
              examples={EXAMPLES}
              onPick={(example) => {
                setValue("f", example.f)
                setValue("x0", example.x0)
              }}
            />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n === null || (mode === "serie" && (!pieces.ok || !series || !x0.ok)) ? (
        <InvalidNotice />
      ) : mode === "nucleos" ? (
        <Kernels n={n} />
      ) : "error" in series! ? (
        <InvalidNotice>{series.error}</InvalidNotice>
      ) : (
        pieces.ok && x0.ok && <Results pieces={pieces.value} series={series!} exact={exact} n={n} x0={x0.value} />
      )}
    </ToolLayout>
  )
}

const same = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b))

function Results({ pieces, series, exact, n, x0 }: { pieces: Piece[]; series: Fourier; exact: ReturnType<typeof exactSeries>; n: number; x0: number }) {
  const { a, b, omega, period, start } = series
  const standard = same(period, 2 * Math.PI)
  const angle = (k: string) => (standard ? `${k}x` : `\\tfrac{2\\pi ${k}x}{${numberTex(period, 5)}}`)
  const size = Math.max(...a.map(Math.abs), ...b.map(Math.abs), 1e-300)
  const zero = (list: number[]) => list.slice(1).every((value) => Math.abs(value) < 1e-9 * size)
  const [even, odd] = [zero(b), zero(a)]
  const [from, to] = [start - period / 2, start + (3 * period) / 2]
  const breaks = [-1, 0, 1].flatMap((k) => series.breaks.map((x) => x + k * period)).sort((x, y) => x - y)
  const samples = Math.min(1600, 300 + 14 * n)
  const curve = (fejer: boolean) => Array.from({ length: samples + 1 }, (_, i) => from + ((to - from) * i) / samples).map((x) => ({ x, y: partialSum(series, n, x, fejer) }))
  const point = atPoint(series, x0)
  const report = gibbs(series, n)
  const energy = parseval(series, n)
  const inL2 = Number.isFinite(series.norm2)
  const statement = `f(x)=${piecesTex(pieces)}`
  const shown = Math.max(8, Math.min(n, 20))
  return (
    <>
      <ResultCard
        label={`Suma parcial S${subscript(n)} en x₀ = ${numberText(x0, 5)}`}
        value={numberText(partialSum(series, n, x0))}
        detail={
          point.mean === null
            ? "f no tiene límites laterales finitos en ese punto, así que el criterio de Dini con el valor medio no se aplica."
            : point.jump !== null && Math.abs(point.jump) > 1e-6
              ? `Ahí f salta de ${numberText(point.left!, 5)} a ${numberText(point.right!, 5)}: la serie converge al valor medio, ${numberText(point.mean, 5)}.`
              : `f es continua ahí y la serie converge a ${numberText(point.mean, 5)}${Math.abs(point.value - point.mean) > 1e-6 ? `, aunque hayas puesto f(x₀) = ${numberText(point.value, 5)}` : ""}.`
        }
        statement={<MathBlock tex={statement} />}
      />
      <PlotChart
        label={`f, la suma parcial S${subscript(n)} y la media de Fejér σ${subscript(n)}`}
        series={[
          { label: "f, extendida con su periodo", ...SERIES_STYLES[1], points: curvePoints(series.f, from, to, breaks, 500) },
          { label: `S${subscript(n)}`, ...SERIES_STYLES[0], points: curve(false) },
          { label: `σ${subscript(n)} (Fejér)`, ...SERIES_STYLES[2], points: curve(true) },
        ]}
      />
      {exact ? (
        <section className="space-y-1 rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Coeficientes exactos</h2>
          <MathBlock tex={`a_0=${piTex(exact.a0)}`} />
          <MathBlock tex={`a_n=${exactTex(exact.a)}`} />
          <MathBlock tex={`b_n=${exactTex(exact.b)}`} />
          <p className="text-sm text-muted-foreground">Para n ≥ 1. El término constante de la serie es a₀/2, la media de f en un periodo.</p>
        </section>
      ) : (
        <Callout>No hay fórmula exacta: solo se da si cada tramo es un polinomio y los cortes son fracciones del periodo. Los coeficientes de la tabla están calculados numéricamente.</Callout>
      )}
      <DataTable
        caption={even && odd ? "Coeficientes de Fourier" : even ? "Los bₙ son 0: f es par (o se vuelve par al extenderla)" : odd ? "Los aₙ con n ≥ 1 son 0: f menos su media es impar" : "Coeficientes de Fourier"}
        columns={["n", "aₙ", "bₙ", "√(aₙ² + bₙ²)"]}
        moreLabel={`Ver hasta n = ${shown}`}
        rows={Array.from({ length: shown + 1 }, (_, k) => ({ key: k, cells: [k, numberText(a[k]), k === 0 ? "—" : numberText(b[k]), k === 0 ? "—" : numberText(Math.hypot(a[k], b[k]), 4)] }))}
      />
      <StatGrid>
        <Stat label="‖f‖² = ∫ f²" value={inL2 ? numberText(series.norm2) : "∞: f ∉ L₂"} />
        <Stat label={`Recogido hasta N = ${n}`} value={inL2 ? `${numberText((energy.captured / (series.norm2 || 1)) * 100, 4)} %` : "—"} />
        <Stat label={`‖f − S${subscript(n)}‖²`} value={inL2 ? numberText(energy.rest, 4) : "—"} />
        {exact && inL2 && <Stat label="‖f‖² exacta" value={<MathBlock tex={piTex(exact.norm2)} display={false} />} />}
      </StatGrid>
      {report ? (
        <Callout>
          Fenómeno de Gibbs: junto al salto de x = {numberText(report.x, 4)}, S{subscript(n)} se pasa un {numberText(report.overshoot * 100, 3)} % del salto. Al crecer N el pico se estrecha pero no baja: tiende al 8,95 %. Por eso la convergencia no es uniforme. Las medias de Fejér no se pasan nunca.
        </Callout>
      ) : (
        <Callout>f no tiene saltos al extenderla con su periodo, así que no hay fenómeno de Gibbs.</Callout>
      )}
      <Steps title="Las fórmulas y la serie">
        <MathBlock tex={standard ? "a_n=\\frac1\\pi\\int f(x)\\cos nx\\,dx,\\qquad b_n=\\frac1\\pi\\int f(x)\\operatorname{sen}nx\\,dx" : `a_n=\\frac2T\\int f(x)\\cos\\tfrac{2\\pi nx}{T}\\,dx,\\quad b_n=\\frac2T\\int f(x)\\operatorname{sen}\\tfrac{2\\pi nx}{T}\\,dx,\\qquad T=${numberTex(period, 5)}`} />
        <MathBlock tex={`S_{${Math.min(n, 5)}}(x)=${sumTex(series, Math.min(n, 5), angle)}`} />
        <p>Parseval: ∫ f² = (T/2)·(a₀²/2 + Σ(aₖ² + bₖ²)). Lo que falta hasta N es justo ‖f − S_N‖², y ningún otro polinomio trigonométrico de grado N se acerca más a f en L₂.</p>
        {!standard && <p>Los apuntes usan periodo 2π. Con otro periodo T se cambia nx por 2πnx/T, y {numberText(omega, 5)} es la frecuencia 2π/T.</p>}
      </Steps>
    </>
  )
}

function sumTex({ a, b }: Fourier, n: number, angle: (k: string) => string): string {
  const parts: string[] = []
  const push = (value: number, factor: string) => {
    if (value === 0) return
    parts.push(`${value < 0 ? "-" : parts.length > 0 ? "+" : ""}${numberTex(Math.abs(value), 4)}${factor}`)
  }
  push(a[0] / 2, "")
  for (let k = 1; k <= n; k++) {
    push(a[k], `\\cos ${angle(k === 1 ? "" : String(k))}`)
    push(b[k], `\\operatorname{sen}${angle(k === 1 ? "" : String(k))}`)
  }
  return parts.join("") || "0"
}

function Kernels({ n }: { n: number }) {
  const samples = Math.min(1600, 400 + 16 * n)
  const grid = Array.from({ length: samples + 1 }, (_, i) => -Math.PI + (2 * Math.PI * i) / samples)
  // ∫ |D_N| en un periodo, entre π: la constante de Lebesgue, que crece como (4/π²)·ln N.
  const step = (2 * Math.PI) / 20000
  const lebesgue = Array.from({ length: 20000 }, (_, i) => Math.abs(dirichletKernel(n, -Math.PI + (i + 0.5) * step))).reduce((sum, value) => sum + value, 0) * step / Math.PI
  return (
    <>
      <ResultCard label={`D${subscript(n)}(0)`} value={numberText(n + 0.5)} detail={`El pico del núcleo de Dirichlet es N + 1/2 en t = 2πk. El de Fejér es (N + 1)/2 = ${numberText((n + 1) / 2)}.`} statement={<MathBlock tex={`D_N(t)=\\frac12+\\sum_{k=1}^{N}\\cos kt=\\frac{\\operatorname{sen}\\left((N+\\frac12)t\\right)}{2\\operatorname{sen}\\frac t2}`} />} />
      <PlotChart
        label={`Núcleos de Dirichlet y Fejér con N = ${n}`}
        xLabel="t"
        series={[
          { label: `D${subscript(n)} (Dirichlet)`, ...SERIES_STYLES[0], points: grid.map((t) => ({ x: t, y: dirichletKernel(n, t) })) },
          { label: `F${subscript(n)} (Fejér)`, ...SERIES_STYLES[1], points: grid.map((t) => ({ x: t, y: fejerKernel(n, t) })) },
        ]}
      />
      <StatGrid>
        <Stat label="(1/π)·∫ D_N" value="1" />
        <Stat label="(1/π)·∫ F_N" value="1" />
        <Stat label="(1/π)·∫ |D_N|" value={numberText(lebesgue, 4)} />
        <Stat label="(1/π)·∫ |F_N|" value="1" />
      </StatGrid>
      <Callout>El núcleo de Fejér es ≥ 0 y el de Dirichlet no. Por eso ∫ |D_N| crece sin límite, como (4/π²)·ln N, y hay funciones continuas cuya serie de Fourier no converge en algún punto. Con las medias de Fejér eso no pasa: σ_N → f uniformemente si f es continua.</Callout>
      <Steps title="Para qué sirven">
        <MathBlock tex="S_N(x)=\frac1\pi\int_{-\pi}^{\pi}f(x+t)\,D_N(t)\,dt,\qquad \sigma_N(x)=\frac1\pi\int_{-\pi}^{\pi}f(x+t)\,F_N(t)\,dt" />
        <MathBlock tex="F_N(t)=\frac{1}{N+1}\sum_{k=0}^{N}D_k(t)=\frac{2\operatorname{sen}^2\frac{(N+1)t}{2}}{(N+1)\left(2\operatorname{sen}\frac t2\right)^2}" />
        <p>Las sumas parciales son medias de f alrededor de x con pesos D_N. Al crecer N el peso se concentra en t = 0.</p>
      </Steps>
    </>
  )
}

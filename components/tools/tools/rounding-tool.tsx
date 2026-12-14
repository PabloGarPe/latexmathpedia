"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseFraction, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compensatedSum, cosineQuotient, machineEpsilon, operationError, quadraticRoots, relativeError, rootDifference, type Operation, type Precision } from "@/lib/tools/numeric/rounding"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "operacion", label: "Error de una operación" },
  { value: "cancelacion", label: "Cancelación catastrófica" },
  { value: "kahan", label: "Suma compensada de Kahan" },
] as const
type Mode = (typeof MODES)[number]["value"]

const PRECISIONS = [
  { value: "doble", label: "Doble (53 bits)" },
  { value: "simple", label: "Simple (24 bits)" },
] as const

const OPERATIONS = [
  { value: "+", label: "a + b" },
  { value: "-", label: "a − b" },
  { value: "*", label: "a · b" },
  { value: "/", label: "a / b" },
] as const

const EXAMPLES = [
  { value: "raices", label: "√(x+1) − √x" },
  { value: "coseno", label: "(1 − cos x)/x²" },
  { value: "cuadratica", label: "Raíces de x² + bx + c" },
] as const
type Example = (typeof EXAMPLES)[number]["value"]

const DEFAULTS = { modo: "operacion", precision: "doble", a: "0,1", b: "0,2", op: "+", ejemplo: "raices", x: "1e12", cb: "100000000", cc: "1", v: "0,1", n: "100000" }
const MAX_TERMS = 1_000_000

export function RoundingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "operacion"
  const precision: Precision = values.precision === "simple" ? "simple" : "doble"
  const operation: Operation = OPERATIONS.find((item) => item.value === values.op)?.value ?? "+"
  const example: Example = EXAMPLES.find((item) => item.value === values.ejemplo)?.value ?? "raices"
  const a = parseFraction(values.a)
  const b = parseFraction(values.b)
  const x = parsePositive(values.x, "x")
  const cb = parseReal(values.cb, "b")
  const cc = parseReal(values.cc, "c")
  const v = parseFraction(values.v)
  const n = parseIntegerIn(values.n, "El número de sumandos", 1, MAX_TERMS)
  const notNumber = "Tiene que ser un número."

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(value) => setValue("modo", value)} options={MODES} />
          <SelectField label="Precisión" value={precision} onChange={(value) => setValue("precision", value)} options={PRECISIONS} />
          {mode === "operacion" && (
            <>
              <NumberField label="a" value={values.a} onChange={(value) => setValue("a", value)} error={a ? null : notNumber} />
              <SelectField label="Operación" value={operation} onChange={(value) => setValue("op", value)} options={OPERATIONS} />
              <NumberField label="b" value={values.b} onChange={(value) => setValue("b", value)} error={b ? null : notNumber} />
            </>
          )}
          {mode === "cancelacion" && (
            <>
              <SelectField label="Ejemplo" value={example} onChange={(value) => setValue("ejemplo", value)} options={EXAMPLES} />
              {example === "cuadratica" ? (
                <div className="grid grid-cols-2 gap-3">
                  <NumberField label="b" value={values.cb} onChange={(value) => setValue("cb", value)} error={cb.ok ? null : cb.error} />
                  <NumberField label="c" value={values.cc} onChange={(value) => setValue("cc", value)} error={cc.ok ? null : cc.error} />
                </div>
              ) : (
                <NumberField label="x" value={values.x} onChange={(value) => setValue("x", value)} error={x.ok ? null : x.error} hint={example === "raices" ? "Prueba con 1e12 o 1e15." : "Prueba con 1e-4 o 1e-8."} />
              )}
            </>
          )}
          {mode === "kahan" && (
            <>
              <NumberField label="Sumando" value={values.v} onChange={(value) => setValue("v", value)} error={v ? null : notNumber} />
              <NumberField label="Número de veces" value={values.n} onChange={(value) => setValue("n", value)} error={n.ok ? null : n.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "operacion" && (a && b ? <OperationResults a={a} b={b} operation={operation} precision={precision} /> : <InvalidNotice />)}
      {mode === "cancelacion" && example === "cuadratica" && (cb.ok && cc.ok ? <QuadraticResults b={cb.value} c={cc.value} precision={precision} /> : <InvalidNotice />)}
      {mode === "cancelacion" && example !== "cuadratica" && (x.ok ? <CancellationResults example={example} x={x.value} precision={precision} /> : <InvalidNotice />)}
      {mode === "kahan" && (v && n.ok ? <KahanResults value={v} n={n.value} precision={precision} /> : <InvalidNotice />)}
    </ToolLayout>
  )
}

const DIGITS = { doble: 17, simple: 9 }

function Epsilon({ precision }: { precision: Precision }) {
  const { epsilon, bits } = machineEpsilon(precision)
  return (
    <StatGrid>
      <Stat label="Épsilon de máquina" value={`${formatNumber(epsilon, 4)} = 2⁻${bits}`} />
      <Stat label="Unidad de redondeo u = ε/2" value={formatNumber(epsilon / 2, 4)} />
    </StatGrid>
  )
}

function OperationResults({ a, b, operation, precision }: { a: Fraction; b: Fraction; operation: Operation; precision: Precision }) {
  const result = operationError(a, b, operation, precision)
  if (!result) return <InvalidNotice>No se puede calcular: división entre cero o resultado fuera de rango.</InvalidNotice>
  const u = machineEpsilon(precision).epsilon / 2
  const digits = DIGITS[precision]

  return (
    <>
      <ResultCard
        label="Error relativo del resultado en coma flotante"
        value={result.relative == null ? "—" : result.relative === 0 ? "0 (exacto)" : formatNumber(result.relative, 4)}
        detail={result.relative == null ? "El resultado exacto es 0: solo tiene sentido el error absoluto." : `Unas ${formatNumber(result.relative / u, 3)} veces u`}
      />
      <DataTable
        caption="Lo que hace la máquina: redondea a y b, opera y redondea otra vez"
        columns={["Cantidad", "Valor"]}
        rows={[
          { key: "x", cells: ["fl(a)", result.x.toPrecision(digits).replace(".", ",")] },
          { key: "y", cells: ["fl(b)", result.y.toPrecision(digits).replace(".", ",")] },
          { key: "c", highlighted: true, cells: ["Resultado calculado", result.computed.toPrecision(digits).replace(".", ",")] },
          { key: "e", cells: ["Resultado exacto (redondeado al mostrarlo)", result.exact.toPrecision(digits).replace(".", ",")] },
          { key: "abs", cells: ["Error absoluto", formatNumber(result.absolute, 4)] },
        ]}
      />
      <Epsilon precision={precision} />
      <Steps>
        <MathBlock tex={"fl(x)=x(1+\\delta),\\quad |\\delta|\\le u"} />
        <MathBlock tex={"fl\\big(fl(a)\\circ fl(b)\\big)=\\big(a(1+\\delta_1)\\circ b(1+\\delta_2)\\big)(1+\\delta_3)"} />
        <p>El error exacto se calcula con fracciones: el valor de cada número en coma flotante es un racional conocido.</p>
      </Steps>
    </>
  )
}

function CancellationResults({ example, x, precision }: { example: "raices" | "coseno"; x: number; precision: Precision }) {
  const compute = example === "raices" ? rootDifference : cosineQuotient
  const result = compute(x, precision)
  const tex =
    example === "raices"
      ? { naive: "\\sqrt{x+1}-\\sqrt{x}", stable: "\\frac{1}{\\sqrt{x+1}+\\sqrt{x}}" }
      : { naive: "\\frac{1-\\cos x}{x^2}", stable: "\\frac{2\\sin^2(x/2)}{x^2}" }
  const points = Array.from({ length: 121 }, (_, i) => 10 ** (example === "raices" ? i / 8 : -10 + (i * 10) / 120))
  const sweep = points.map((at) => ({ x: at, ...compute(at, precision) }))
  const floor = machineEpsilon(precision).epsilon / 4

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${tex.naive}\\quad\\text{con }x=${texNumber(x)}`} />}
        label="Fórmula tal cual"
        value={formatNumber(result.naive, 12)}
        detail={`Error relativo ${formatNumber(relativeError(result.naive, result.reference), 3)}`}
      />
      <StatGrid>
        <Stat label="Reformulada (estable)" value={formatNumber(result.stable, 12)} />
        <Stat label="Su error relativo" value={formatNumber(relativeError(result.stable, result.reference), 3)} />
      </StatGrid>
      <PlotChart
        xLog
        yLog
        label="Error relativo de las dos fórmulas frente a x en escala logarítmica"
        xLabel="x"
        series={[
          { label: "Tal cual", ...SERIES_STYLES[4], points: sweep.map((row) => ({ x: row.x, y: Math.max(floor, relativeError(row.naive, row.reference)) })) },
          { label: "Estable", ...SERIES_STYLES[0], points: sweep.map((row) => ({ x: row.x, y: Math.max(floor, relativeError(row.stable, row.reference)) })) },
        ]}
      />
      <Steps title="Por qué falla y cómo se arregla">
        <MathBlock tex={`${tex.naive}=${tex.stable}`} />
        <p>Al restar dos números casi iguales se cancelan las cifras que coinciden y solo quedan las afectadas por el redondeo. La segunda forma es la misma función sin esa resta.</p>
      </Steps>
    </>
  )
}

function QuadraticResults({ b, c, precision }: { b: number; c: number; precision: Precision }) {
  const result = quadraticRoots(b, c, precision)
  if (!result) return <InvalidNotice>El discriminante es negativo: no hay raíces reales.</InvalidNotice>
  const errors = (roots: number[]) => roots.map((root, i) => relativeError(root, result.reference[i]))

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`x^2+\\left(${texNumber(b)}\\right)x+\\left(${texNumber(c)}\\right)=0`} />}
        label="Raíces estables"
        value={result.stable.map((root) => formatNumber(root, 8)).join("  y  ")}
      />
      <DataTable
        caption="Las dos formas de calcular las raíces y su error relativo"
        columns={["Método", "x₁", "x₂", "Error de x₁", "Error de x₂"]}
        rows={[
          { key: "naive", cells: ["(−b ± √Δ)/2", ...result.naive.map((root) => formatNumber(root, 10)), ...errors(result.naive).map((e) => formatNumber(e, 3))] },
          { key: "stable", highlighted: true, cells: ["x₁·x₂ = c", ...result.stable.map((root) => formatNumber(root, 10)), ...errors(result.stable).map((e) => formatNumber(e, 3))] },
        ]}
      />
      <Steps title="La reformulación">
        <MathBlock tex={"q=-\\frac{b+\\operatorname{sgn}(b)\\sqrt{b^2-4c}}{2},\\qquad x_1=q,\\quad x_2=\\frac{c}{q}"} />
        <p>Cuando b² ≫ 4c, √Δ casi coincide con |b| y una de las dos restas de la fórmula habitual cancela. q solo suma cantidades del mismo signo.</p>
      </Steps>
    </>
  )
}

function KahanResults({ value, n, precision }: { value: Fraction; n: number; precision: Precision }) {
  const result = compensatedSum(value, n, precision)
  const floor = machineEpsilon(precision).epsilon / 4

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\sum_{i=1}^{${n}}${texNumber(toNumber(value))}=${texNumber(result.exact, 12)}`} />}
        label="Suma con compensación de Kahan"
        value={formatNumber(result.kahan, 12)}
        detail={`Error relativo ${formatNumber(relativeError(result.kahan, result.exact), 3)}`}
      />
      <StatGrid>
        <Stat label="Suma ingenua" value={formatNumber(result.naive, 12)} />
        <Stat label="Su error relativo" value={formatNumber(relativeError(result.naive, result.exact), 3)} />
      </StatGrid>
      <PlotChart
        yLog
        label="Error relativo acumulado de la suma ingenua y de la de Kahan según el número de sumandos"
        xLabel="sumandos"
        series={[
          { label: "Ingenua", ...SERIES_STYLES[4], points: result.history.map((row) => ({ x: row.n, y: Math.max(floor, row.naive) })) },
          { label: "Kahan", ...SERIES_STYLES[0], points: result.history.map((row) => ({ x: row.n, y: Math.max(floor, row.kahan) })) },
        ]}
      />
      <Steps title="El algoritmo">
        <pre className="overflow-x-auto font-mono text-xs">{"s = 0; c = 0\npara cada x:\n    y = x − c\n    t = s + y\n    c = (t − s) − y     # lo que se ha perdido al sumar\n    s = t"}</pre>
      </Steps>
    </>
  )
}

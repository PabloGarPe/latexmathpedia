"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseFraction, sign, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { formatNumber } from "@/lib/tools/format"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import { checkMetric, comparable, diameter, distanceToSet, parsePlanePoints, PLANE_METRICS, planePosition, position, realDistance, type PlaneMetric, type Point } from "@/lib/tools/topology/metric"

const MODES = [
  { value: "plano", label: "Bolas en ℝ²" },
  { value: "matriz", label: "¿Es una métrica? (tabla de distancias)" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "plano", metrica: "suma", centro: "(0, 0)", r: "2", a: "(1, 1) (2, 0) (1, -2) (3, 1) (0, 1)", d: "0 1 4\n1 0 1\n4 1 0", i: "1", rf: "1" }
const METRICS = PLANE_METRICS.map((item) => ({ value: item.id, label: item.label }))
const FORMULAS: Record<PlaneMetric, string> = {
  usual: "d(x,y)=\\sqrt{(x_1-y_1)^2+(x_2-y_2)^2}",
  suma: "d(x,y)=|x_1-y_1|+|x_2-y_2|",
  maximo: "d(x,y)=\\max\\{|x_1-y_1|,\\,|x_2-y_2|\\}",
  discreta: "d(x,y)=\\begin{cases}1&\\text{si }x\\neq y\\\\0&\\text{si }x=y\\end{cases}",
}

const MATRIX_EXAMPLES = [
  { label: "|x − y|² (falla D.4)", values: { d: "0 1 4\n1 0 1\n4 1 0" } },
  { label: "|x − y|", values: { d: "0 1 2\n1 0 1\n2 1 0" } },
  { label: "máx{1, |x − y|} (falla D.2)", values: { d: "1 1 3\n1 1 2\n3 2 1" } },
  { label: "Discreta", values: { d: "0 1 1 1\n1 0 1 1\n1 1 0 1\n1 1 1 0" } },
]

const fractionText = (x: Fraction) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`).replace("-", "−")
const pointText = (p: Point) => `(${p.map(fractionText).join(", ")})`

export function MetricSpaceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = values.modo === "matriz" ? "matriz" : "plano"
  const metric = PLANE_METRICS.find((item) => item.id === values.metrica)?.id ?? "suma"
  const center = useMemo(() => parsePlanePoints(values.centro, 1), [values.centro])
  const points = useMemo(() => parsePlanePoints(values.a), [values.a])
  const radius = parseFraction(values.r)
  const radiusError = !radius ? "Escribe un número." : sign(radius) <= 0 ? "El radio tiene que ser positivo." : null
  const matrix = useMemo(() => parseMatrix(values.d), [values.d])
  const matrixError = !matrix.ok ? matrix.error : matrix.value.length !== matrix.value[0].length ? "La tabla tiene que ser cuadrada: una fila y una columna por punto." : null
  const n = matrix.ok ? matrix.value.length : 0
  const chosen = Math.min(Math.max(1, Number.parseInt(values.i) || 1), Math.max(1, n))
  const finiteRadius = parseFraction(values.rf)
  const finiteRadiusError = !finiteRadius ? "Escribe un número." : sign(finiteRadius) <= 0 ? "El radio tiene que ser positivo." : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "plano" ? (
            <>
              <SelectField label="Métrica" value={metric} onChange={(v) => setValue("metrica", v)} options={METRICS} />
              <TextField label="Centro x" value={values.centro} onChange={(v) => setValue("centro", v)} error={center.ok ? null : center.error} />
              <NumberField label="Radio ε" value={values.r} onChange={(v) => setValue("r", v)} error={radiusError} />
              <TextAreaField label="Conjunto finito A" value={values.a} onChange={(v) => setValue("a", v)} rows={2} error={points.ok ? null : points.error} hint="Puntos como (1, 2) (3, 0). Con coma decimal, (0,5; 2)." />
            </>
          ) : (
            <>
              <TextAreaField label="Tabla de distancias" value={values.d} onChange={(v) => setValue("d", v)} rows={5} error={matrixError} hint="Una fila por punto; hasta 8 puntos. En la fila i, columna j va d(xᵢ, xⱼ)." />
              {!matrixError && <SelectField label="Centro de la bola" value={String(chosen)} onChange={(v) => setValue("i", v)} options={Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: `x${sub(i)}` }))} />}
              <NumberField label="Radio ε" value={values.rf} onChange={(v) => setValue("rf", v)} error={finiteRadiusError} />
              <ExampleButtons examples={MATRIX_EXAMPLES} onPick={(example) => setValue("d", example.d)} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "plano" ? (
        center.ok && points.ok && radius && !radiusError ? <PlaneResults metric={metric} center={center.value[0]} radius={radius} set={points.value} /> : <InvalidNotice />
      ) : matrix.ok && !matrixError && finiteRadius && !finiteRadiusError ? (
        <MatrixResults d={matrix.value} center={chosen - 1} radius={finiteRadius} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const DIGITS = "₀₁₂₃₄₅₆₇₈₉"
const sub = (i: number) => DIGITS[i + 1]
const PLACE = { ball: "en la bola", sphere: "en la esfera", outside: "fuera" }

function PlaneResults({ metric, center, radius, set }: { metric: PlaneMetric; center: Point; radius: Fraction; set: Point[] }) {
  const near = distanceToSet(metric, center, set)
  const wide = diameter(metric, set)
  const places = set.map((p) => planePosition(metric, center, p, radius))
  const ball = set.filter((_, i) => places[i] === "ball")
  const r = toNumber(radius)
  const shape =
    metric === "discreta"
      ? r > 1
        ? "Con ε > 1 la bola es todo ℝ² y la esfera es vacía."
        : r === 1
          ? "Con ε = 1 la bola es solo el centro, la esfera es todo lo demás y el disco es ℝ²."
          : "Con ε < 1 la bola y el disco son solo el centro, y la esfera es vacía."
      : { usual: "Es el interior de un círculo.", suma: "Es el interior de un rombo.", maximo: "Es el interior de un cuadrado." }[metric]
  const value = (x: Fraction) => formatNumber(realDistance(metric, x), 6)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={FORMULAS[metric]} />}
        label={`Puntos de A en la bola B(x, ${fractionText(radius)}), con x = ${pointText(center)}`}
        value={`${ball.length} de ${set.length}`}
        detail={shape}
      />
      <PlaneFigure metric={metric} center={center} radius={radius} set={set} places={places} />
      <DataTable
        caption="Cada punto de A: d < ε está en la bola, d = ε en la esfera, y las dos juntas son el disco"
        columns={["a", "d(x, a)", "Dónde está"]}
        rows={set.map((p, i) => ({ key: i, highlighted: places[i] === "ball", cells: [pointText(p), value(comparable(metric, center, p)), PLACE[places[i]]] }))}
      />
      <StatGrid>
        <Stat label={`d(x, A), en ${pointText(set[near.index])}`} value={value(near.value)} />
        <Stat label={set.length > 1 ? `diam(A), entre ${wide.pair.map((i) => pointText(set[i])).join(" y ")}` : "diam(A)"} value={value(wide.value)} />
      </StatGrid>
      <DataTable
        caption="Las mismas cuentas con las cuatro métricas"
        columns={["Métrica", "Puntos en la bola", "d(x, A)", "diam(A)"]}
        rows={PLANE_METRICS.map((item) => ({
          key: item.id,
          highlighted: item.id === metric,
          cells: [
            item.label,
            set.filter((p) => planePosition(item.id, center, p, radius) === "ball").length,
            formatNumber(realDistance(item.id, distanceToSet(item.id, center, set).value), 6),
            formatNumber(realDistance(item.id, diameter(item.id, set).value), 6),
          ],
        }))}
      />
      <Steps title="Por qué importan las bolas">
        <p>Un conjunto es d-abierto si con cada punto contiene una bola centrada en él. Dos métricas son equivalentes si dan los mismos abiertos, y para eso basta que dentro de cada bola de una quepa una bola de la otra con el mismo centro.</p>
        <MathBlock tex="d_\infty(x,y)\le d_2(x,y)\le d_1(x,y)\le 2\,d_\infty(x,y)" />
        <p>Por esas desigualdades la usual, la de la suma y la del máximo son equivalentes en ℝ². La discreta no lo es: su bola de radio 1/2 es un punto, que no es abierto con las otras.</p>
      </Steps>
    </>
  )
}

const DOT = { ball: "fill-emerald-600 dark:fill-emerald-400", sphere: "fill-amber-500", outside: "fill-muted-foreground" }

function PlaneFigure({ metric, center, radius, set, places }: { metric: PlaneMetric; center: Point; radius: Fraction; set: Point[]; places: ("ball" | "sphere" | "outside")[] }) {
  const [cx, cy] = center.map(toNumber)
  const r = toNumber(radius)
  const points = set.map((p) => p.map(toNumber) as [number, number])
  const reach = Math.max(metric === "discreta" ? 0.5 : r, ...points.map(([x, y]) => Math.max(Math.abs(x - cx), Math.abs(y - cy)))) * 1.18
  return (
    <ToolFigure caption="La bola B(x, ε) sombreada y la esfera a trazos. En verde, los puntos de A de la bola; en ámbar, los de la esfera; en gris, los de fuera.">
      {({ width }) => {
        const height = Math.min(width, 380)
        const scale = (Math.min(width, height) / 2 - 22) / reach
        const X = (x: number) => width / 2 + (x - cx) * scale
        const Y = (y: number) => height / 2 - (y - cy) * scale
        const halfW = (width / 2 - 22) / scale
        // La misma separación en los dos ejes, para que se vea que la escala es la misma.
        const base = niceTicks(cy - reach, cy + reach, 6)
        const step = base.length > 1 ? base[1] - base[0] : reach
        const ticks = (from: number, to: number) => Array.from({ length: Math.floor(to / step) - Math.ceil(from / step) + 1 }, (_, i) => (Math.ceil(from / step) + i) * step)
        const xTicks = ticks(cx - halfW, cx + halfW)
        const yTicks = ticks(cy - reach, cy + reach)
        const clamp = (value: number, max: number) => Math.min(Math.max(value, 14), max - 14)
        const [axisX, axisY] = [clamp(X(0), width), clamp(Y(0), height)]
        const s = r * scale
        const label = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",").replace("-", "−")
        const shape = "fill-primary/15 stroke-primary"
        const halo = { className: "fill-muted-foreground stroke-card text-[12px]", strokeWidth: 3, paintOrder: "stroke" }
        const dash = { strokeWidth: 2, strokeDasharray: "6 4" }
        return (
          <svg width={width} height={height} role="img" aria-label={`Bola de radio ${label(r)} y puntos de A en el plano`}>
            {metric === "discreta" && r > 1 && <rect width={width} height={height} className="fill-primary/15" />}
            <line x1={0} x2={width} y1={axisY} y2={axisY} className="stroke-border" />
            <line y1={0} y2={height} x1={axisX} x2={axisX} className="stroke-border" />
            {metric === "usual" && <circle cx={X(cx)} cy={Y(cy)} r={s} className={shape} {...dash} />}
            {metric === "suma" && <polygon points={`${X(cx)},${Y(cy) - s} ${X(cx) + s},${Y(cy)} ${X(cx)},${Y(cy) + s} ${X(cx) - s},${Y(cy)}`} className={shape} {...dash} />}
            {metric === "maximo" && <rect x={X(cx) - s} y={Y(cy) - s} width={2 * s} height={2 * s} className={shape} {...dash} />}
            {xTicks.filter((t) => t !== 0).map((t) => (
              <text key={`x${t}`} x={X(t)} y={axisY + 14 > height - 2 ? axisY - 6 : axisY + 14} textAnchor="middle" {...halo}>{label(t)}</text>
            ))}
            {yTicks.filter((t) => t !== 0).map((t) => (
              <text key={`y${t}`} x={axisX < 40 ? axisX + 6 : axisX - 6} y={Y(t) + 4} textAnchor={axisX < 40 ? "start" : "end"} {...halo}>{label(t)}</text>
            ))}
            <path d={`M${X(cx) - 6},${Y(cy)} h12 M${X(cx)},${Y(cy) - 6} v12`} className="stroke-foreground" strokeWidth={2} />
            {points.map(([x, y], i) => (
              <circle key={i} cx={X(x)} cy={Y(y)} r={5} className={DOT[places[i]]} />
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

function MatrixResults({ d, center, radius }: { d: Fraction[][]; center: number; radius: Fraction }) {
  const check = useMemo(() => checkMetric(d), [d])
  const x = (i: number) => `x${sub(i)}`
  const at = (i: number, j: number) => fractionText(d[i][j])
  const names = d.map((_, i) => x(i))
  const pick = (test: (i: number) => boolean) => {
    const list = names.filter((_, i) => test(i))
    return list.length === 0 ? "∅" : `{${list.join(", ")}}`
  }
  const place = (i: number) => position(d[center][i], radius)
  const rows: [string, boolean, string][] = [
    ["D.1: d(x, y) ≥ 0", !check.negative, check.negative ? `d(${x(check.negative[0])}, ${x(check.negative[1])}) = ${at(...check.negative)}` : ""],
    ["D.2: d(x, y) = 0 ⟺ x = y", !check.identity, check.identity ? `d(${x(check.identity[0])}, ${x(check.identity[1])}) = ${at(...check.identity)}` : ""],
    ["D.3: d(x, y) = d(y, x)", !check.symmetry, check.symmetry ? `d(${x(check.symmetry[0])}, ${x(check.symmetry[1])}) = ${at(...check.symmetry)} y al revés ${at(check.symmetry[1], check.symmetry[0])}` : ""],
    [
      "D.4: d(x, z) ≤ d(x, y) + d(y, z)",
      !check.triangle,
      check.triangle
        ? `d(${x(check.triangle[0])}, ${x(check.triangle[2])}) = ${at(check.triangle[0], check.triangle[2])} > ${at(check.triangle[0], check.triangle[1])} + ${at(check.triangle[1], check.triangle[2])}, pasando por ${x(check.triangle[1])}`
        : "",
    ],
  ]
  return (
    <>
      <ResultCard
        label="¿Es una métrica?"
        value={check.holds ? "Sí" : "No"}
        detail={check.holds ? `Cumple los cuatro axiomas en los ${d.length} puntos.` : `Falla ${rows.filter((row) => !row[1]).map((row) => row[0].slice(0, 3)).join(" y ")}.`}
      />
      <DataTable
        caption="Los cuatro axiomas"
        columns={["Axioma", "¿Se cumple?", "Contraejemplo"]}
        rows={rows.map(([name, holds, why]) => ({ key: name, cells: [name, holds ? "Sí" : "No", <span key="w" className="block min-w-48 text-left whitespace-normal">{holds ? "—" : why}</span>] }))}
      />
      <DataTable caption="Tabla de distancias" columns={["d", ...names]} rows={d.map((row, i) => ({ key: i, highlighted: i === center, cells: [x(i), ...row.map(fractionText)] }))} />
      {check.holds && (
        <DataTable
          caption={`Con centro ${x(center)} y radio ${fractionText(radius)}`}
          columns={["Conjunto", "Puntos"]}
          rows={[
            { key: "b", cells: ["Bola: d < ε", pick((i) => place(i) === "ball")] },
            { key: "s", cells: ["Esfera: d = ε", pick((i) => place(i) === "sphere")] },
            { key: "d", cells: ["Disco: d ≤ ε", pick((i) => place(i) !== "outside")] },
          ]}
        />
      )}
      <Steps title="Cómo se hace a mano">
        <p>D.1, D.2 y D.3 se ven en la tabla: nada negativo, ceros en la diagonal y solo en ella, y simetría. La triangular hay que comprobarla con cada terna de puntos: ir de x a z pasando por y nunca es más corto.</p>
        <p>En un conjunto finito toda métrica da la topología discreta: con un radio menor que todas las distancias, la bola de cada punto es solo ese punto.</p>
      </Steps>
    </>
  )
}

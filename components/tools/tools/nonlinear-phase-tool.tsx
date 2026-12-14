"use client"

import { useMemo } from "react"
import { Eraser } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PhasePortrait, type PortraitOrbit } from "@/components/tools/phase-portrait"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileField, type CompiledField } from "@/lib/tools/numeric/expression"
import { planarOrbit, type Point, type Window } from "@/lib/tools/ode/integrate"
import { findEquilibria, separatrices, zeroSet, type Equilibrium } from "@/lib/tools/ode/phase"
import { parsePoints, pointsText } from "@/lib/tools/ode/planar"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "x(3 - x - 2y)", g: "y(2 - x - y)", xa: "-0,5", xb: "3,5", ya: "-0,5", yb: "2,5", p: "", nul: "si" }

const NULLCLINES = [
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
] as const

function verdictOf(point: Equilibrium) {
  const { kind, hyperbolic } = point.classification
  if (hyperbolic) return "Sí (hiperbólico)"
  if (kind === "center") return "No: centro o foco"
  return "No (autovalor nulo)"
}

const pointTex = (point: Equilibrium) => `(${texNumber(point.x, 4)},\\ ${texNumber(point.y, 4)})`

export function NonlinearPhaseTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const F = useMemo(() => compileField(values.f, "Escribe F(x, y)."), [values.f])
  const G = useMemo(() => compileField(values.g, "Escribe G(x, y)."), [values.g])
  const xa = parseReal(values.xa, "x mín.")
  const xb = parseReal(values.xb, "x máx.")
  const ya = parseReal(values.ya, "y mín.")
  const yb = parseReal(values.yb, "y máx.")
  const xOrder = xa.ok && xb.ok && xa.value >= xb.value ? "Tiene que ser mayor que x mín." : null
  const yOrder = ya.ok && yb.ok && ya.value >= yb.value ? "Tiene que ser mayor que y mín." : null
  const points = useMemo(() => parsePoints(values.p), [values.p])
  const window = useMemo<Window | null>(
    () => (xa.ok && xb.ok && ya.ok && yb.ok && !xOrder && !yOrder ? { x: [xa.value, xb.value], y: [ya.value, yb.value] } : null),
    // Los números salen de estos textos: así la ventana no cambia de identidad en cada render.
    [values.xa, values.xb, values.ya, values.yb],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="x′ = F(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={F.ok ? null : F.error} hint="Ej.: y, x(3 - x - 2y), x - x^3 - y." />
          <TextField label="y′ = G(x, y)" value={values.g} onChange={(v) => setValue("g", v)} error={G.ok ? null : G.error} hint="Ej.: -sin(x) - 0,3y, y(2 - x - y)." />
          <p className="text-sm font-medium">Ventana</p>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x mín." value={values.xa} onChange={(v) => setValue("xa", v)} error={xa.ok ? null : xa.error} />
            <NumberField label="x máx." value={values.xb} onChange={(v) => setValue("xb", v)} error={xb.ok ? xOrder : xb.error} />
            <NumberField label="y mín." value={values.ya} onChange={(v) => setValue("ya", v)} error={ya.ok ? null : ya.error} />
            <NumberField label="y máx." value={values.yb} onChange={(v) => setValue("yb", v)} error={yb.ok ? yOrder : yb.error} />
          </div>
          <SelectField label="Dibujar las nulclinas" value={values.nul === "no" ? "no" : "si"} onChange={(v) => setValue("nul", v)} options={NULLCLINES} />
          <TextField label="Puntos de partida de las órbitas" value={values.p} onChange={(v) => setValue("p", v)} placeholder="1 0,5; 2 2" hint="Pulsa en el retrato para añadir una órbita, o escribe «x y» separados por punto y coma." />
          {points.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setValue("p", "")} className="cursor-pointer">
              <Eraser aria-hidden="true" />
              Borrar mis órbitas
            </Button>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {F.ok && G.ok && window ? (
        <Results F={F.value} G={G.value} window={window} points={points} nullclines={values.nul !== "no"} onPick={(point) => setValue("p", pointsText([...points, point].slice(-12)))} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ F, G, window, points, nullclines, onPick }: { F: CompiledField; G: CompiledField; window: Window; points: Point[]; nullclines: boolean; onPick: (point: Point) => void }) {
  const equilibria = useMemo(() => findEquilibria(F, G, window), [F, G, window])
  const field = useMemo(() => (x: number, y: number): [number, number] => [F.value(x, y), G.value(x, y)], [F, G])
  const background = useMemo(() => {
    const seeds: Point[] = []
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) seeds.push({ x: window.x[0] + ((i + 0.5) / 4) * (window.x[1] - window.x[0]), y: window.y[0] + ((j + 0.5) / 4) * (window.y[1] - window.y[0]) })
    const automatic: PortraitOrbit[] = seeds.map((seed) => ({ ...planarOrbit(field, seed, window), className: "stroke-foreground/35", fillClassName: "fill-foreground/35" }))
    const separatrix: PortraitOrbit[] = equilibria.flatMap((point) =>
      separatrices(field, point, window).map((curve) => ({ points: curve.points, start: Math.min(curve.points.length - 1, 8), className: curve.stable ? "stroke-sky-600" : "stroke-rose-600", fillClassName: curve.stable ? "fill-sky-600" : "fill-rose-600", width: 2 })),
    )
    return [...automatic, ...separatrix]
  }, [field, window, equilibria])
  const mine = useMemo(() => points.map((point) => ({ ...planarOrbit(field, point, window), className: "stroke-primary", fillClassName: "fill-primary", width: 2.2, marker: true })), [field, window, points])
  const zeros = useMemo(
    () => (nullclines ? [{ segments: zeroSet(F.value, window), className: "stroke-violet-500" }, { segments: zeroSet(G.value, window), className: "stroke-amber-500" }] : []),
    [F, G, window, nullclines],
  )

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\begin{cases}x'=${F.tex}\\\\ y'=${G.tex}\\end{cases}`} />}
        label="Puntos de equilibrio en la ventana"
        value={equilibria.length === 0 ? "Ninguno" : String(equilibria.length)}
        detail={equilibria.length === 0 ? "Amplía la ventana si esperabas alguno." : equilibria.map((point) => `(${formatNumber(point.x, 4)}, ${formatNumber(point.y, 4)}): ${point.classification.name.toLowerCase()}`).join(" · ")}
      />
      {equilibria.length > 0 && (
        <DataTable
          caption="Cada punto de equilibrio con su jacobiana y el tipo del sistema linealizado"
          columns={["Punto", "Jacobiana", "Autovalores", "Linealización", "¿Decide?"]}
          rows={equilibria.map((point, i) => ({
            key: i,
            cells: [
              <MathBlock key="p" tex={pointTex(point)} display={false} />,
              <MathBlock key="j" tex={realMatrixTex(point.jacobian, 4)} display={false} />,
              <MathBlock key="l" tex={point.eigenvalues.map((value) => `${texNumber(value.re, 4)}${value.im ? `${value.im > 0 ? "+" : "-"}${texNumber(Math.abs(value.im), 4)}i` : ""}`).join(",\\ ")} display={false} />,
              point.classification.name,
              verdictOf(point),
            ],
          }))}
        />
      )}
      <PhasePortrait
        window={window}
        field={field}
        orbits={[...background, ...mine]}
        nullclines={zeros}
        equilibria={equilibria.map((point) => ({ x: point.x, y: point.y, filled: point.classification.behaviour === "attractor" }))}
        onPick={onPick}
        label="Retrato de fases del sistema no lineal"
        caption={
          <>
            Pulsa en el dibujo para trazar la órbita por ese punto. Separatrices de las sillas: <span className="text-sky-600">estables</span> y <span className="text-rose-600">inestables</span>
            {nullclines && (
              <>
                ; nulclinas <span className="text-violet-600">x′ = 0</span> y <span className="text-amber-600">y′ = 0</span>
              </>
            )}
            . Puntos rellenos: atractores.
          </>
        }
      />
      <p className="rounded-lg border p-3 text-sm">
        <strong>Hartman-Grobman:</strong> cerca de un punto hiperbólico el sistema es topológicamente conjugado a su linealización, así que el tipo coincide. Si la linealización es un centro o tiene un autovalor nulo, no decide: puede ser un centro, un foco o algo más raro, y hay que estudiarlo de otra forma (una integral primera, una función de Lyapunov).
      </p>
      <Steps>
        <p>1. Los equilibrios se buscan con el método de Newton en dos variables desde una malla de 14 × 14 semillas de la ventana.</p>
        <p>2. En cada uno se calcula la jacobiana (con derivadas exactas) y se clasifica como un campo lineal por su traza, su determinante y su discriminante.</p>
        <p>3. Las órbitas se integran con Runge-Kutta de orden 4 hacia delante y hacia atrás; las separatrices salen de cada silla un poco a lo largo de sus autovectores.</p>
        <p>4. Las nulclinas son las curvas F = 0 (el flujo es vertical) y G = 0 (horizontal): los equilibrios están en sus cortes.</p>
      </Steps>
    </>
  )
}

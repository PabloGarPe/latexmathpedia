"use client"

import { useMemo } from "react"
import { Eraser } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PhasePortrait, type PortraitLine, type PortraitOrbit } from "@/components/tools/phase-portrait"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { TraceDeterminantChart } from "@/components/tools/trace-determinant-chart"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { polynomialTex } from "@/lib/tools/algebra/eigen"
import { fractionTex, neg, ONE, toNumber } from "@/lib/tools/algebra/fraction"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { formatNumber } from "@/lib/tools/format"
import { analyzePlanar, linearOrbit, parsePoints, pointsText, ringPoints, type PlanarAnalysis, type Subspace, type SurdMatrix } from "@/lib/tools/ode/planar"
import { surdTex, value as surdValue, type Surd } from "@/lib/tools/ode/surd"
import { parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "-1 -2\n2 -1", l: "3", p: "" }

export const surdMatrixTex = (m: SurdMatrix, r: bigint) => `\\begin{pmatrix}${m.map((row) => row.map((x) => surdTex(x, r)).join(" & ")).join("\\\\")}\\end{pmatrix}`
const vectorTex = (v: Surd[], r: bigint) => `\\begin{pmatrix}${v.map((x) => surdTex(x, r)).join("\\\\")}\\end{pmatrix}`

function subspaceTex(name: string, space: Subspace, r: bigint) {
  if (space.dim === 0) return `${name}=\\{0\\}`
  if (space.dim === 2) return `${name}=\\mathbb{R}^2`
  return `${name}=\\left\\langle ${space.vectors.map((v) => vectorTex(v, r)).join(",")}\\right\\rangle`
}

function eigenvaluesTex(analysis: PlanarAnalysis): string {
  const { eigen, radicand: r } = analysis
  if (eigen.kind === "real") return `\\lambda_1=${surdTex(eigen.values[0], r)},\\quad \\lambda_2=${surdTex(eigen.values[1], r)}`
  if (eigen.kind === "double") return `\\lambda_1=\\lambda_2=${fractionTex(eigen.value)}`
  const im = surdTex(eigen.im, r)
  const re = toNumber(eigen.re) === 0 ? "" : fractionTex(eigen.re)
  return `\\lambda=${re}\\pm ${im === "1" ? "" : im}i`
}

const BEHAVIOUR = { attractor: "Atractor (asintóticamente estable)", repeller: "Repulsor", neither: "Ni atractor ni repulsor" }

export function PlanarFieldTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const box = parsePositive(values.l, "La ventana")
  const error = !parsed.ok ? parsed.error : parsed.value.length !== 2 || parsed.value[0].length !== 2 ? "La matriz tiene que ser 2×2: dos filas de dos números." : null
  const boxError = !box.ok ? box.error : box.value > 1000 ? "Como mucho 1000." : null
  const points = useMemo(() => parsePoints(values.p), [values.p])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A de x′ = Ax" value={values.a} onChange={(v) => setValue("a", v)} error={error} rows={2} hint="Dos filas de dos números; admite fracciones (1/2) y decimales." />
          <NumberField label="Ventana: |x|, |y| ≤" value={values.l} onChange={(v) => setValue("l", v)} error={boxError} />
          <TextField
            label="Puntos de partida de las órbitas"
            value={values.p}
            onChange={(v) => setValue("p", v)}
            placeholder="1 0,5; -2 1"
            hint="Pulsa en el retrato para añadir una órbita, o escribe «x y» separados por punto y coma."
          />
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
      {parsed.ok && !error && box.ok && !boxError ? (
        <Results matrix={parsed.value} box={box.value} points={points} onPick={(point) => setValue("p", pointsText([...points, point].slice(-12)))} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ matrix, box, points, onPick }: { matrix: Matrix; box: number; points: { x: number; y: number }[]; onPick: (point: { x: number; y: number }) => void }) {
  const analysis = useMemo(() => analyzePlanar(matrix), [matrix])
  const { classification, radicand: r, jordan, subspaces, eigen } = analysis
  const numeric = matrix.map((row) => row.map(toNumber))
  const T = toNumber(analysis.trace)
  const D = toNumber(analysis.det)

  const orbits: PortraitOrbit[] = useMemo(() => {
    const numeric = matrix.map((row) => row.map(toNumber))
    const automatic = ringPoints(box).map((point) => ({ ...linearOrbit(numeric, point.x, point.y, box), className: "stroke-foreground/40", fillClassName: "fill-foreground/40" }))
    const mine = points.map((point) => ({ ...linearOrbit(numeric, point.x, point.y, box), className: "stroke-primary", fillClassName: "fill-primary", width: 2.2, marker: true }))
    return [...automatic, ...mine]
  }, [matrix, box, points])

  // Rectas propias reales: estable, inestable o de puntos singulares.
  const lines: PortraitLine[] = []
  if (eigen.kind === "real") {
    eigen.values.forEach((lambda, i) => {
      const value = surdValue(lambda, r)
      const direction = eigen.vectors[i].map((x) => surdValue(x, r)) as [number, number]
      lines.push({ direction, className: value < 0 ? "stroke-sky-600" : value > 0 ? "stroke-rose-600" : "stroke-amber-500", dash: value === 0 ? undefined : "8 5" })
    })
  } else if (eigen.kind === "double" && eigen.vector) {
    lines.push({ direction: eigen.vector.map(toNumber) as [number, number], className: eigen.value.n === BigInt(0) ? "stroke-amber-500" : eigen.value.n < BigInt(0) ? "stroke-sky-600" : "stroke-rose-600", dash: eigen.value.n === BigInt(0) ? undefined : "8 5" })
  }
  const isolated = classification.kind !== "line" && classification.kind !== "nilpotent" && classification.kind !== "zero"

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`x'=Ax,\\qquad A=${matrixTex(matrix)}`} />}
        label="Tipo de campo"
        value={classification.name}
        detail={classification.description}
      />
      <StatGrid>
        <Stat label="Traza T" value={formatNumber(T)} />
        <Stat label="Determinante D" value={formatNumber(D)} />
        <Stat label="Discriminante T² − 4D" value={formatNumber(toNumber(analysis.disc))} />
        <Stat label="Hiperbólico" value={classification.hyperbolic ? "Sí" : "No"} />
        <Stat label="Comportamiento" value={BEHAVIOUR[classification.behaviour]} />
        {analysis.rotation && <Stat label="Sentido de giro" value={analysis.rotation === "antihorario" ? "Antihorario" : "Horario"} />}
      </StatGrid>
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Autovalores</h2>
        <MathBlock tex={eigenvaluesTex(analysis)} />
      </div>
      <PhasePortrait
        window={{ x: [-box, box], y: [-box, box] }}
        equalAspect
        field={(x, y) => [numeric[0][0] * x + numeric[0][1] * y, numeric[1][0] * x + numeric[1][1] * y]}
        orbits={orbits}
        lines={lines}
        equilibria={isolated ? [{ x: 0, y: 0, filled: classification.behaviour === "attractor" }] : []}
        onPick={onPick}
        label={`Retrato de fases: ${classification.name.toLowerCase()}`}
        caption={
          <>
            Pulsa en el dibujo para trazar la órbita que pasa por ese punto. En gris, órbitas de ejemplo; a trazos, las rectas propias (
            <span className="text-sky-600">estable</span>, <span className="text-rose-600">inestable</span>){!isolated && <>; en <span className="text-amber-600">ámbar</span>, la recta de puntos singulares</>}.
          </>
        }
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Forma de Jordan y cambio de base</h2>
        <div className="flex flex-wrap justify-center gap-x-8">
          <MathBlock tex={`J=${surdMatrixTex(jordan.J, r)}`} />
          <MathBlock tex={`P=${surdMatrixTex(jordan.P, r)}`} />
          <MathBlock tex={`P^{-1}=${surdMatrixTex(jordan.Pinv, r)}`} />
        </div>
        <MathBlock tex={`A=PJP^{-1}\\quad\\Longleftrightarrow\\quad J=P^{-1}AP`} />
        <p className="text-xs text-muted-foreground">
          {eigen.kind === "complex"
            ? "Con autovalores α ± βi se usa la forma real J = (α −β; β α). Si v = u + iw es autovector de α + βi, P = (w | u)."
            : eigen.kind === "double" && !analysis.scalar
              ? "Autovalor doble con un solo autovector v: P = (v | w), con (A − λI)w = v."
              : "Las columnas de P son autovectores, en el orden de los autovalores de J."}
        </p>
      </div>
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Subespacios invariantes</h2>
        <div className="flex flex-wrap justify-center gap-x-8">
          <MathBlock tex={subspaceTex("E^s", subspaces.stable, r)} />
          <MathBlock tex={subspaceTex("E^u", subspaces.unstable, r)} />
          <MathBlock tex={subspaceTex("E^c", subspaces.center, r)} />
        </div>
        <p className="text-xs text-muted-foreground">Eˢ: estable (autovalores de parte real negativa), Eᵘ: inestable (positiva), Eᶜ: central (nula).</p>
      </div>
      <TraceDeterminantChart trace={T} det={D} label={`Diagrama traza-determinante con el punto (T, D) = (${formatNumber(T)}; ${formatNumber(D)})`} />
      <Steps>
        <MathBlock tex={`p(\\lambda)=\\lambda^2-T\\lambda+D=${polynomialTex([analysis.det, neg(analysis.trace), ONE])}`} />
        <MathBlock tex={`\\lambda=\\frac{T\\pm\\sqrt{T^2-4D}}{2}\\ \\Rightarrow\\ ${eigenvaluesTex(analysis)}`} />
        <p>
          1. {D < 0 ? "D < 0: autovalores reales de distinto signo, silla." : D === 0 ? "D = 0: hay un autovalor nulo, así que hay una recta (o un plano) de puntos singulares." : `D > 0 y ${toNumber(analysis.disc) > 0 ? "T² − 4D > 0: reales distintos del mismo signo, nodo" : toNumber(analysis.disc) === 0 ? "T² − 4D = 0: autovalor doble, nodo de transición (estrella si A = λI)" : `T² − 4D < 0: complejos conjugados, ${T === 0 ? "centro (T = 0)" : "foco"}`}.`}
        </p>
        {D > 0 && T !== 0 && <p>2. El signo de la traza decide la estabilidad: T {T < 0 ? "< 0, estable (atractor)" : "> 0, inestable (repulsor)"}.</p>}
        {eigen.kind === "real" &&
          eigen.values.map((lambda, i) => <MathBlock key={i} tex={`\\lambda_${i + 1}=${surdTex(lambda, r)}:\\quad (A-\\lambda_${i + 1}I)v=0\\ \\Rightarrow\\ v_${i + 1}=${vectorTex(eigen.vectors[i], r)}`} />)}
      </Steps>
    </>
  )
}

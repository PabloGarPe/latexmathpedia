"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { quadraticRoots, quadraticTex, solveEquation, type EquationSolution } from "@/lib/tools/algebra/equations"
import { fractionTex } from "@/lib/tools/algebra/fraction"
import { parsePolynomial, polyTex, rationals, subP, trimP, type Parsed, type Poly } from "@/lib/tools/algebra/poly-ring"
import type { Fraction } from "@/lib/tools/algebra/fraction"
import { texNumber } from "@/lib/tools/format"
import type { Complex } from "@/lib/tools/algebra/polynomial"

const DEFAULTS = { f: "x^3 - 6x^2 + 11x - 6" }

// «x^2 = 5x - 6» se pasa a «x^2 - 5x + 6 = 0».
function parseEquation(text: string): Parsed<Poly<Fraction>> {
  const sides = text.split("=")
  if (sides.length > 2) return { ok: false, error: "Solo puede haber un signo =." }
  const left = parsePolynomial(rationals, sides[0], "El primer miembro")
  if (!left.ok) return left
  if (sides.length === 1 || sides[1].trim() === "") return left
  const right = parsePolynomial(rationals, sides[1], "El segundo miembro")
  if (!right.ok) return right
  return { ok: true, value: trimP(rationals, subP(rationals, left.value, right.value)) }
}

const clean = (x: number) => (Math.abs(x) < 1e-10 ? 0 : x)
function complexTex(z: Complex): string {
  const re = clean(z.re)
  const im = clean(z.im)
  const imag = Math.abs(im) === 1 ? "i" : `${texNumber(Math.abs(im))}i`
  if (im === 0) return texNumber(re)
  if (re === 0) return `${im < 0 ? "-" : ""}${imag}`
  return `${texNumber(re)}${im < 0 ? "-" : "+"}${imag}`
}

export function EquationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const polynomial = useMemo(() => parseEquation(values.f), [values.f])
  const solution = useMemo(() => (polynomial.ok ? solveEquation(polynomial.value) : null), [polynomial])
  const error = !polynomial.ok ? polynomial.error : solution && !solution.ok ? solution.error : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField
            label="Ecuación"
            value={values.f}
            onChange={(v) => setValue("f", v)}
            error={error}
            hint="Por ejemplo x^3 - 6x^2 + 11x - 6, o con igualdad: x^2 = 5x - 6. Coeficientes enteros, decimales o fracciones; grado hasta 24."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {polynomial.ok && solution?.ok ? <Results polynomial={polynomial.value} solution={solution.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ polynomial, solution }: { polynomial: Poly<Fraction>; solution: EquationSolution }) {
  const { quadratic, rational, numeric } = solution
  const complexCount = solution.roots.filter((r) => clean(r.im) !== 0).length
  const exactRoots = quadratic?.exact ? quadraticRoots(quadratic.exact) : null
  const rows = [
    ...rational.map(({ root, multiplicity }) => ({ tex: fractionTex(root), kind: "racional", multiplicity })),
    ...(quadratic?.exact && exactRoots
      ? [{ tex: quadraticTex(quadratic.exact), kind: quadratic.exact.imaginary ? "compleja" : quadratic.exact.m === BigInt(1) ? "racional" : "irracional", multiplicity: 1 }]
      : numeric.map(({ root, multiplicity }) => ({ tex: complexTex(root), kind: clean(root.im) === 0 ? "real (aproximada)" : "compleja (aproximada)", multiplicity }))),
  ]
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${polyTex(rationals, polynomial)}=0`} />}
        label="Soluciones"
        value={
          <div className="space-y-1">
            {rows.map((row, index) => (
              <MathBlock key={index} display={false} tex={`x=${row.tex}${row.multiplicity > 1 ? `\\quad(\\text{multiplicidad }${row.multiplicity})` : ""}`} className="block" />
            ))}
          </div>
        }
        detail={
          solution.note ??
          (solution.numeric.length > 0 && !quadratic?.exact
            ? "Las raíces racionales son exactas; las demás se han calculado numéricamente."
            : "Las raíces racionales y las de segundo grado salen exactas.")
        }
      />
      <StatGrid>
        <Stat label="Grado" value={solution.degree} />
        <Stat label="Raíces racionales" value={rational.reduce((total, r) => total + r.multiplicity, 0)} />
        <Stat label="Raíces complejas no reales" value={complexCount} />
        <Stat label="Coeficiente director" value={<MathBlock display={false} tex={fractionTex(solution.lead)} />} />
      </StatGrid>
      {quadratic && (
        <div className="space-y-2 rounded-xl border bg-card p-4 text-sm">
          <h2 className="text-sm font-semibold">Fórmula de segundo grado</h2>
          <MathBlock
            tex={`\\Delta=b^2-4ac=${String(quadratic.B)}^2-4\\cdot${String(quadratic.A)}\\cdot(${String(quadratic.C)})=${String(quadratic.discriminant)}`}
          />
          <p className="text-muted-foreground">
            {quadratic.kind === "dos reales distintas"
              ? "Δ > 0: dos raíces reales distintas."
              : quadratic.kind === "una doble"
                ? "Δ = 0: una raíz real doble."
                : "Δ < 0: dos raíces complejas conjugadas."}
          </p>
          {quadratic.exact && <MathBlock tex={`x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}=${quadraticTex(quadratic.exact)}`} />}
        </div>
      )}
      <DataTable
        caption="Raíces"
        columns={["Raíz", "Tipo", "Multiplicidad"]}
        rows={rows.map((row, index) => ({ key: index, cells: [<MathBlock key={index} display={false} tex={row.tex} />, row.kind, String(row.multiplicity)] }))}
      />
      <Steps title="Cómo se resuelve">
        <p>
          Se buscan primero las raíces racionales con el teorema de las raíces racionales: si p/q es raíz de un polinomio con coeficientes enteros, p divide al término
          independiente y q al coeficiente director. Cada raíz encontrada se divide fuera (Ruffini) y se cuenta su multiplicidad.
        </p>
        <p>
          Lo que queda, si es de segundo grado, se resuelve con la fórmula y el radical se simplifica; si es de grado mayor, las raíces no racionales se calculan
          numéricamente. Por el teorema fundamental del álgebra hay tantas raíces como el grado, contando multiplicidades, y las suma es −a₍ₙ₋₁₎/aₙ.
        </p>
      </Steps>
    </>
  )
}

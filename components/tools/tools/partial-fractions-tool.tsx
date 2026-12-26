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
import { fractionTex, type Fraction } from "@/lib/tools/algebra/fraction"
import { decompose, decompositionTex, integralTex, parseFraction2, type PartialFractions } from "@/lib/tools/algebra/partial-fractions"
import { polyTex, rationals, type Poly } from "@/lib/tools/algebra/poly-ring"

const DEFAULTS = { n: "x^2 + 3x + 5", d: "(x^3 - x)" }

export function PartialFractionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseFraction2(values.n, values.d), [values.n, values.d])
  const result = useMemo(() => (parsed.ok ? decompose(parsed.value.n, parsed.value.d) : null), [parsed])
  const error = !parsed.ok ? parsed.error : result && !result.ok ? result.error : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Numerador P(x)" value={values.n} onChange={(v) => setValue("n", v)} hint="Por ejemplo x^2 + 3x + 5." />
          <TextField label="Denominador Q(x)" value={values.d} onChange={(v) => setValue("d", v)} error={error} hint="Desarrollado: x^3 - x. Debe factorizar en ℚ con raíces racionales y, a lo sumo, un factor cuadrático." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && result?.ok ? <Results d={result.value} numerator={parsed.value.n} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ d, numerator }: { d: PartialFractions; numerator: Poly<Fraction> }) {
  const original = `\\frac{${polyTex(rationals, numerator)}}{${polyTex(rationals, d.denominator)}}`
  const rows = [
    ...d.linear.map((t) => ({ term: `\\frac{A}{${t.power === 1 ? "" : "("}x${t.root.n === BigInt(0) ? "" : t.root.n < BigInt(0) ? `+${fractionTex({ n: -t.root.n, d: t.root.d })}` : `-${fractionTex(t.root)}`}${t.power === 1 ? "" : `)^{${t.power}}`}}`, value: fractionTex(t.coefficient) })),
    ...(d.quadratic ? [{ term: `\\frac{Bx+C}{${polyTex(rationals, d.quadratic.factor)}}`, value: `B=${fractionTex(d.quadratic.b)},\\ C=${fractionTex(d.quadratic.c)}` }] : []),
  ]
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={original} />}
        label="Fracciones simples"
        value={<MathBlock tex={`${original}=${decompositionTex(d)}`} />}
        detail={d.quotient.length ? "Como grado P ≥ grado Q, primero se divide: la parte polinómica es el cociente." : "Grado P < grado Q: no hace falta dividir."}
      />
      <StatGrid>
        <Stat label="Incógnitas" value={d.unknowns} />
        <Stat label="Factores lineales" value={d.linear.length} />
        <Stat label="Factor cuadrático" value={d.quadratic ? "sí" : "no"} />
      </StatGrid>
      <ResultCard statement={<MathBlock tex={`\\int ${original}\\,dx`} />} label="Integral" value={<MathBlock tex={integralTex(d)} />} detail="Cada fracción simple tiene una primitiva inmediata." peek={false} />
      <DataTable
        caption="Coeficientes (de cada término)"
        columns={["Término", "Valor"]}
        rows={rows.map((row, i) => ({ key: i, cells: [<MathBlock key="t" display={false} tex={row.term} />, <MathBlock key="v" display={false} tex={row.value} />] }))}
      />
      <Steps title="Cómo se resuelve">
        <p>
          Si el grado del numerador no es menor que el del denominador, se divide. Después se factoriza Q con el teorema de las raíces racionales: cada raíz r de multiplicidad m
          da los términos A₁/(x − r) + … + Aₘ/(x − r)ᵐ, y un factor cuadrático irreducible da (Bx + C)/q(x).
        </p>
        <p>
          Se multiplica todo por Q y se igualan los coeficientes de cada potencia de x: es un sistema lineal con tantas incógnitas como el grado de Q, que se resuelve con
          fracciones exactas. Las primitivas son logaritmos, potencias negativas y, para el cuadrático, un logaritmo más un arco tangente.
        </p>
      </Steps>
    </>
  )
}

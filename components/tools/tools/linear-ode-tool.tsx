"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex, isZero, parseFraction, sign, type Fraction } from "@/lib/tools/algebra/fraction"
import type { Polynomial } from "@/lib/tools/algebra/polynomial"
import {
  analyzeLinearOde,
  ansatzTex,
  characteristicTex,
  forcingTex,
  operatorTex,
  parseLinearOperator,
  parsePolynomial,
  particularSolution,
  particularTex,
  systemTex,
  type Forcing,
} from "@/lib/tools/ode/linear-constant"
import { groupTex } from "@/lib/tools/ode/spectrum"

const DEFAULTS = { ec: "y'' - 2y' + y", p: "t", a: "1", b: "0", trig: "cos" }

const TRIG = [
  { value: "cos", label: "cos(bt)" },
  { value: "sin", label: "sen(bt)" },
] as const

function parseExact(text: string, name: string): { ok: true; value: Fraction } | { ok: false; error: string } {
  const value = parseFraction(text)
  return value ? { ok: true, value } : { ok: false, error: `${name} tiene que ser un número (admite fracciones).` }
}

export function LinearOdeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const operator = useMemo(() => parseLinearOperator(values.ec), [values.ec])
  const polynomial = useMemo(() => parsePolynomial(values.p), [values.p])
  const a = parseExact(values.a, "a")
  const b = parseExact(values.b, "b")
  const bError = b.ok && sign(b.value) < 0 ? "Usa b ≥ 0 (con b < 0, cambia el signo de P si es un seno)." : null
  const trig = values.trig === "sin" ? "sin" : "cos"
  const ready = operator.ok && polynomial.ok && a.ok && b.ok && !bError

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Lado izquierdo L(y)" value={values.ec} onChange={(v) => setValue("ec", v)} error={operator.ok ? null : operator.error} hint="Ej.: y'' + 4y, y''' - 3y'' + 3y' - y, y^(4) + y. Hasta orden 8." />
          <p className="text-sm font-medium">Término independiente f(t) = P(t)·e^(at)·cos(bt) o sen(bt)</p>
          <TextField label="P(t)" value={values.p} onChange={(v) => setValue("p", v)} error={polynomial.ok ? null : polynomial.error} hint="Un polinomio en t; vacío o 0 para la homogénea." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? bError : b.error} />
          </div>
          <SelectField label="Con b ≠ 0" value={trig} onChange={(v) => setValue("trig", v)} options={TRIG} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? <Results operator={operator.value} forcing={{ polynomial: polynomial.value, a: a.value, b: b.value, trig }} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ operator, forcing }: { operator: Polynomial; forcing: Forcing }) {
  const homogeneous = useMemo(() => analyzeLinearOde(operator), [operator])
  const particular = useMemo(() => particularSolution(operator, forcing), [operator, forcing])
  const n = operator.length - 1
  const basis = homogeneous.solutions.flatMap((item) => item.functions)
  const yh = basis.map((tex, i) => `C_{${i + 1}}${tex === "1" ? "" : tex}`).join("+")
  const hasForcing = forcing.polynomial.length > 0
  const d = forcing.polynomial.length - 1
  const mu = isZero(forcing.b) ? fractionTex(forcing.a) : `${isZero(forcing.a) ? "" : fractionTex(forcing.a)}${sign(forcing.a) !== 0 ? "+" : ""}${fractionTex(forcing.b) === "1" ? "" : fractionTex(forcing.b)}i`
  const allExact = homogeneous.groups.every((group) => group.kind !== "numeric")

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${operatorTex(operator)}=${forcingTex(forcing)}`} />}
        label={hasForcing ? "Coeficientes indeterminados" : "Ecuación homogénea"}
        value={!hasForcing ? `Orden ${n}` : particular?.s ? `Caso resonante (s = ${particular.s})` : "Caso no resonante"}
        detail={
          !hasForcing ? (
            `La solución general es combinación de ${n} funciones independientes.`
          ) : particular?.s ? (
            <>
              <MathBlock tex={`\\mu=${mu}`} display={false} /> es raíz de la ecuación característica con multiplicidad {particular.s}: la forma propuesta se multiplica por{" "}
              <MathBlock tex={particular.s === 1 ? "t" : `t^{${particular.s}}`} display={false} />.
            </>
          ) : (
            <>
              <MathBlock tex={`\\mu=${mu}`} display={false} /> no es raíz de la ecuación característica: la forma propuesta no lleva potencias de t delante.
            </>
          )
        }
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Solución general</h2>
        <MathBlock tex={`y(t)=${hasForcing && particular ? "y_h(t)+y_p(t)=" : ""}${yh}${hasForcing && particular ? `${particularTex(particular, forcing.a, forcing.b).startsWith("-") ? "" : "+"}${particularTex(particular, forcing.a, forcing.b)}` : ""}`} />
        {!allExact && <p className="text-xs text-muted-foreground">Algún factor de grado 3 o más no se resuelve con raíces cuadradas: sus raíces van en decimales.</p>}
      </div>
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Ecuación característica</h2>
        <MathBlock tex={`p(\\lambda)=${characteristicTex(operator)}=0`} />
      </div>
      <DataTable
        caption="Raíces con su multiplicidad y las funciones que aportan a la base de la homogénea"
        columns={["Raíz", "Multiplicidad", "Funciones"]}
        rows={homogeneous.solutions.map(({ group, functions }, i) => ({
          key: i,
          cells: [<MathBlock key="r" tex={groupTex(group)} display={false} />, group.multiplicity, <MathBlock key="f" tex={functions.join(",\\ ")} display={false} />],
        }))}
      />
      {hasForcing && particular && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Solución particular</h2>
          <MathBlock tex={`y_p(t)=${ansatzTex(d, particular.s, forcing.a, forcing.b)}`} />
          <MathBlock tex={`y_p(t)=${particularTex(particular, forcing.a, forcing.b)}`} />
        </div>
      )}
      {hasForcing && !particular && <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">No se ha podido resolver el sistema de los coeficientes.</p>}
      {hasForcing && particular && (
        <Steps>
          <p>
            1. Con <MathBlock tex={`\\mu=a+bi=${mu}`} display={false} />, se cuenta cuántas veces es raíz de p(λ): s = {particular.s}.
          </p>
          <p>2. Se propone la forma de arriba (grado {d} como P, multiplicada por tˢ), se sustituye en la ecuación y se igualan los coeficientes de cada término:</p>
          <MathBlock tex={systemTex(particular)} />
          <p>Las filas son, en orden, los coeficientes de {particular.rows.map((row, i) => <MathBlock key={i} tex={row} display={false} className="mx-1" />)}.</p>
          <MathBlock tex={particular.unknowns.map((name, i) => `${name}=${fractionTex(particular.values[i])}`).join(",\\quad ")} />
        </Steps>
      )}
    </>
  )
}

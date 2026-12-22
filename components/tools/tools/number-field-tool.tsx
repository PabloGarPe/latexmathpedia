"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionText, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex } from "@/lib/tools/algebra/matrix"
import { analyse, MAX_FIELD_DEGREE, mulMod, reduce } from "@/lib/tools/algebra/number-field"
import { parsePolynomial, polyTex, rationals, trimP } from "@/lib/tools/algebra/poly-ring"

const DEFAULTS = { f: "x^2 - 2", g: "1 + x", h: "" }

export function NumberFieldTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const f = useMemo(() => parsePolynomial(rationals, values.f, "f(x)"), [values.f])
  const g = useMemo(() => parsePolynomial(rationals, values.g, "g(x)"), [values.g])
  const h = useMemo(() => (values.h.trim() ? parsePolynomial(rationals, values.h, "h(x)") : null), [values.h])
  const degree = f.ok ? trimP(rationals, f.value).length - 1 : 0
  const error = f.ok && (degree < 1 || degree > MAX_FIELD_DEGREE) ? `El grado de f debe estar entre 1 y ${MAX_FIELD_DEGREE}.` : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Polinomio f(x) (el anillo es ℚ[x]/(f))" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? error : f.error} hint="Por ejemplo x^2 - 2, x^3 - 2 o x^2 + x + 1." />
          <TextField label="Elemento α = g(x)" value={values.g} onChange={(v) => setValue("g", v)} error={g.ok ? null : g.error} />
          <TextField label="Segundo elemento β = h(x) (opcional)" value={values.h} onChange={(v) => setValue("h", v)} error={h && !h.ok ? h.error : null} hint="Para calcular α·β módulo f." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && g.ok && !error && (!h || h.ok) ? <Results f={trimP(rationals, f.value)} g={g.value} h={h && h.ok ? h.value : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const tex = (p: Fraction[], v = "x") => (p.length ? polyTex(rationals, p, v) : "0")

function Results({ f, g, h }: { f: Fraction[]; g: Fraction[]; h: Fraction[] | null }) {
  const info = useMemo(() => analyse(g, f), [g, f])
  const alpha = reduce(g, f)
  const verdict = info.irreducibility.verdict
  return (
    <>
      <ResultCard
        label="Anillo cociente"
        value={info.isField ? "Es un cuerpo: f es irreducible" : verdict === "unknown" ? "No se pudo decidir si es cuerpo" : "No es un cuerpo"}
        detail={info.isField ? `ℚ[x]/(f) es una extensión de ℚ de grado ${info.degree}, con base 1, x, …, x${info.degree > 2 ? `^${info.degree - 1}` : ""}.` : verdict === "unknown" ? "f no tiene raíces racionales ni se ha podido probar la irreducibilidad con Eisenstein o con la reducción módulo p." : "f es reducible, así que hay divisores de cero y elementos sin inverso."}
        statement={<MathBlock tex={`\\mathbb{Q}[x]/(${tex(f)}),\\qquad \\alpha = ${tex(alpha)}`} />}
      />
      <StatGrid>
        <Stat label="Grado del mínimo de α" value={info.minimalDegree} />
        <Stat label="Traza" value={fractionText(info.trace)} />
        <Stat label="Norma" value={fractionText(info.norm)} />
        <Stat label="¿Invertible?" value={info.inverse.exists ? "Sí" : "No"} />
      </StatGrid>
      <MathBlock tex={`m_\\alpha(y)=${tex(info.minimal, "y")},\\qquad \\chi_\\alpha(y)=${tex(info.characteristic, "y")}`} />
      {info.inverse.exists ? <MathBlock tex={`\\alpha^{-1}=${tex(info.inverse.inverse)}`} /> : <Callout>α no es invertible: mcd(α, f) no es constante, así que α es 0 o un divisor de cero del anillo.</Callout>}
      {h && <MathBlock tex={`\\alpha\\beta \\equiv ${tex(mulMod(g, h, f))}\\pmod{f}`} />}
      <MathBlock tex={`\\text{Matriz de multiplicar por }\\alpha:\\quad ${matrixTex(info.matrix)}`} />
      <Callout>El polinomio mínimo divide al característico; coinciden si ℚ(α) = ℚ[x]/(f). La norma es el determinante de la matriz de multiplicación y la traza su traza: en ℚ(√2), α = a + b√2 tiene norma a² − 2b² y traza 2a.</Callout>
    </>
  )
}

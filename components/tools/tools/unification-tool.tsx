"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { applyTerm, composeSubst, parseSubstitution, parseTerm, substText, termText, unify, type Term } from "@/lib/tools/logic/predicate"

const MODES = [
  { value: "umg", label: "Unificador más general (umg)" },
  { value: "comp", label: "Composición de sustituciones" },
] as const

const DEFAULTS = {
  modo: "umg",
  t: "p(X, a, f(g(Y)))\np(f(Z), Z, f(U))",
  s1: "{Z/g(X, Y)}",
  s2: "{X/a, Y/b, W/c, Z/d}",
  e: "p(X, Y, Z, W)",
}

const mono = (text: string) => <span className="block text-left font-mono">{text}</span>

export function UnificationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "comp" ? "comp" : "umg"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "umg" ? (
            <TextAreaField
              label="Expresiones (una por línea)"
              value={values.t}
              onChange={(v) => setValue("t", v)}
              rows={5}
              hint="Variables en mayúscula (X, Y); constantes, funciones y predicados en minúscula: p(X, f(a))."
            />
          ) : (
            <>
              <TextField label="σ₁" value={values.s1} onChange={(v) => setValue("s1", v)} hint="Pares Variable/término: {X/a, Y/f(Z)}." />
              <TextField label="σ₂" value={values.s2} onChange={(v) => setValue("s2", v)} />
              <TextField label="Expresión E (opcional)" value={values.e} onChange={(v) => setValue("e", v)} hint="Para comprobar que E(σ₁σ₂) = (Eσ₁)σ₂." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "umg" ? <Mgu text={values.t} /> : <Composition first={values.s1} second={values.s2} expression={values.e} />}
    </ToolLayout>
  )
}

function Mgu({ text }: { text: string }) {
  const outcome = useMemo(() => {
    const lines = text.split("\n").filter((line) => line.trim())
    if (lines.length < 2) return { error: "Escribe al menos dos expresiones, una por línea." }
    const terms: Term[] = []
    for (const [index, line] of lines.entries()) {
      const parsed = parseTerm(line)
      if (!parsed.ok) return { error: `Línea ${index + 1}: ${parsed.error}` }
      terms.push(parsed.value)
    }
    return { terms, result: unify(terms) }
  }, [text])
  if ("error" in outcome) return <InvalidNotice>{outcome.error}</InvalidNotice>
  const { result } = outcome
  return (
    <>
      <ResultCard
        label={result.ok ? "Unificador más general" : "No son unificables"}
        statement={<span className="font-mono text-sm">{outcome.terms.map(termText).join("  ·  ")}</span>}
        value={result.ok ? <span className="font-mono">{result.mgu.length ? substText(result.mgu) : "{ } (ya son idénticas)"}</span> : "Fallo"}
        detail={result.ok ? `Todas quedan como ${termText(result.steps[result.steps.length - 1].instances[0])}.` : result.reason}
      />
      <DataTable
        caption="El algoritmo: desacuerdos de Tμᵢ, par x/t elegido y la nueva sustitución μᵢ₊₁ = μᵢδ"
        columns={["Paso", "Tμᵢ", "D(Tμᵢ)", "δ", "μᵢ"]}
        rows={result.steps.map((step, i) => ({
          key: i,
          cells: [
            String(i),
            <span key="t" className="block text-left font-mono">
              {step.instances.map((term, k) => (
                <span key={k} className="block">
                  {termText(term)}
                </span>
              ))}
            </span>,
            mono(step.disagreement ? `{${step.disagreement.map(termText).join(", ")}}` : "—"),
            mono(step.chosen ? `{${step.chosen[0]}/${termText(step.chosen[1])}}` : "—"),
            mono(substText(step.mu)),
          ],
        }))}
      />
    </>
  )
}

function Composition({ first, second, expression }: { first: string; second: string; expression: string }) {
  const s1 = useMemo(() => parseSubstitution(first), [first])
  const s2 = useMemo(() => parseSubstitution(second), [second])
  const e = useMemo(() => (expression.trim() ? parseTerm(expression) : null), [expression])
  if (!s1.ok) return <InvalidNotice>σ₁: {s1.error}</InvalidNotice>
  if (!s2.ok) return <InvalidNotice>σ₂: {s2.error}</InvalidNotice>
  if (e && !e.ok) return <InvalidNotice>E: {e.error}</InvalidNotice>
  const composed = composeSubst(s1.value, s2.value)
  const applied = s1.value.map(([v, t]) => `${v}/${termText(t)}σ₂ = ${v}/${termText(applyTerm(t, s2.value))}`)
  const kept = s2.value.filter(([v]) => !s1.value.some(([w]) => w === v))
  const dropped = s2.value.filter(([v]) => s1.value.some(([w]) => w === v))
  return (
    <>
      <ResultCard label="σ₁σ₂" statement={<span className="font-mono text-sm">{`${substText(s1.value)} ${substText(s2.value)}`}</span>} value={<span className="font-mono">{substText(composed)}</span>} />
      <DataTable
        caption="Cómo se construye"
        columns={["Paso", "Resultado"]}
        rows={[
          { key: 1, cells: ["1. σ₂ sobre los términos de σ₁", mono(applied.length ? applied.join(";  ") : "σ₁ no tiene pares")] },
          { key: 2, cells: ["2. Pares de σ₂ que se añaden", mono(kept.length ? substText(kept) : "ninguno")] },
          { key: 3, cells: ["3. Pares de σ₂ descartados (su variable ya está en σ₁)", mono(dropped.length ? substText(dropped) : "ninguno")] },
        ]}
      />
      {e?.ok && (
        <ResultCard
          peek={false}
          label="Comprobación en E"
          statement={<span className="font-mono text-sm">{termText(e.value)}</span>}
          value={<span className="font-mono">{termText(applyTerm(e.value, composed))}</span>}
          detail={`(Eσ₁)σ₂ = ${termText(applyTerm(applyTerm(e.value, s1.value), s2.value))}${termText(applyTerm(applyTerm(e.value, s1.value), s2.value)) === termText(applyTerm(e.value, composed)) ? ": coinciden." : ": no coinciden."}`}
        />
      )}
    </>
  )
}

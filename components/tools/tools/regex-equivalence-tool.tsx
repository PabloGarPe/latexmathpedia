"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { acceptsWord } from "@/lib/tools/automata/dfa"
import { countByLength, dfaOfRegex, enumerate, regexEquivalence } from "@/lib/tools/automata/language-ops"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "(a|b)*", b: "(a*b*)*", n: "5" }
const SYMBOLS = [
  { symbol: "|", title: "Unión" },
  { symbol: "*", title: "Cierre de Kleene" },
  { symbol: "(", title: "Paréntesis que abre" },
  { symbol: ")", title: "Paréntesis que cierra" },
  { symbol: "?", title: "Opcional" },
  { symbol: "ε", title: "Palabra vacía" },
  { symbol: "∅", title: "Lenguaje vacío" },
]

export function RegexEquivalenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const eq = regexEquivalence(values.a, values.b)
  const n = parseIntegerIn(values.n, "La longitud máxima", 0, 12)
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Primera expresión regular" value={values.a} onChange={(v) => setValue("a", v)} error={eq.ok || !eq.error.startsWith("Primera") ? null : eq.error} hint="Unión: + o |. Concatenación: yuxtaponer. Cierre: *. Opcional: ?. ε y ∅." />
          <TextField label="Segunda expresión regular" value={values.b} onChange={(v) => setValue("b", v)} error={eq.ok || !eq.error.startsWith("Segunda") ? null : eq.error} />
          <SymbolButtons label="Símbolos de la segunda" symbols={SYMBOLS} onInsert={(symbol) => setValue("b", `${values.b}${symbol}`)} />
          <NumberField label="Longitud máxima de las palabras" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!eq.ok ? (
        <InvalidNotice>{eq.error}</InvalidNotice>
      ) : (
        <Results a={values.a} b={values.b} eq={eq.value} max={n.ok ? n.value : 5} />
      )}
    </ToolLayout>
  )
}

function Results({ a, b, eq, max }: { a: string; b: string; eq: Extract<ReturnType<typeof regexEquivalence>, { ok: true }>["value"]; max: number }) {
  const { result } = eq
  const first = dfaOfRegex(a, eq.first.alphabet)
  const second = dfaOfRegex(b, eq.first.alphabet)
  const counts = first.ok && second.ok ? [countByLength(first.value, max), countByLength(second.value, max)] : null
  const words = first.ok ? enumerate(first.value, max, 40) : null
  return (
    <>
      <ResultCard
        label="¿Definen el mismo lenguaje?"
        value={result.equivalent ? "Sí, son equivalentes" : "No son equivalentes"}
        detail={result.equivalent ? "Sus AFD completos aceptan exactamente las mismas palabras." : `La palabra más corta que los distingue es «${result.counterexample === "" ? "ε" : result.counterexample}»: la acepta ${result.acceptedBy === "first" ? "la primera" : "la segunda"} y la otra no.`}
      />
      {counts && (
        <DataTable
          caption="Cuántas palabras de cada longitud acepta cada expresión"
          columns={["Longitud", "Primera", "Segunda"]}
          rows={counts[0].map((count, length) => ({ key: `${length}`, cells: [String(length), String(count), String(counts[1][length])], highlighted: count !== counts[1][length] }))}
        />
      )}
      {words && (
        <Callout>
          {`Palabras de la primera hasta longitud ${max}: ${words.words.map((w) => (w === "" ? "ε" : w)).join(", ") || "ninguna"}${words.truncated ? ", …" : ""}.`}
        </Callout>
      )}
      {first.ok && result.counterexample != null && <p className="text-sm text-muted-foreground">Comprobación: la primera {acceptsWord(first.value, result.counterexample) ? "acepta" : "no acepta"} esa palabra.</p>}
    </>
  )
}

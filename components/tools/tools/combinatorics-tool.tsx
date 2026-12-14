"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { count, groupDigits, KIND_LABELS, MAX_N, scientific, type CountKind } from "@/lib/tools/discrete/combinatorics"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const TYPES = [
  { value: "variaciones", label: "Variaciones (importa el orden, se eligen k)" },
  { value: "permutaciones", label: "Permutaciones (importa el orden, se usan todos)" },
  { value: "combinaciones", label: "Combinaciones (no importa el orden)" },
] as const
const REPETITION = [
  { value: "sin", label: "Sin repetición" },
  { value: "con", label: "Con repetición" },
] as const

const DEFAULTS = { tipo: "variaciones", rep: "sin", n: "10", k: "3", grupos: "4 4 2 1" }

function kindOf(type: string, repetition: boolean): CountKind {
  if (type === "permutaciones") return repetition ? "permutations-rep" : "permutations"
  if (type === "combinaciones") return repetition ? "combinations-rep" : "combinations"
  return repetition ? "variations-rep" : "variations"
}

// Un número grande en la tarjeta: entero si cabe, y si no, su orden de magnitud.
const short = (value: bigint) => (value.toString().length > 18 ? scientific(value) : groupDigits(value))

export function CombinatoricsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const type = values.tipo === "permutaciones" || values.tipo === "combinaciones" ? values.tipo : "variaciones"
  const repetition = values.rep === "con"
  const kind = kindOf(type, repetition)
  const groupsMode = kind === "permutations-rep"
  const needsK = type !== "permutaciones"

  const n = parseIntegerIn(values.n, "n", 0, MAX_N)
  const k = parseIntegerIn(values.k, "k", 0, MAX_N)
  const groupsText = values.grupos.trim()
  const groupNumbers = groupsText === "" ? [] : groupsText.split(/[\s,;]+/).map(Number)
  const groupsError =
    groupsMode && (groupNumbers.length === 0 || groupNumbers.some((g) => !Number.isInteger(g) || g < 1))
      ? "Escribe enteros de al menos 1 separados por espacios."
      : null

  const result = useMemo(() => {
    if (groupsMode) return groupsError ? null : count(kind, 0, 0, groupNumbers)
    if (!n.ok || (needsK && !k.ok)) return null
    return count(kind, n.value, needsK && k.ok ? k.value : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, groupsMode, groupsError, values.grupos, n, k, needsK])

  const kError = needsK && !groupsMode && k.ok === false ? k.error : null
  const nError = !groupsMode && n.ok === false ? n.error : null
  const semantic = result && !result.ok ? result.error : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué se cuenta" value={type} onChange={(v) => setValue("tipo", v)} options={TYPES} />
          <SelectField label="Repetición" value={repetition ? "con" : "sin"} onChange={(v) => setValue("rep", v)} options={REPETITION} />
          {groupsMode ? (
            <TextField
              label="Veces que se repite cada elemento"
              value={values.grupos}
              onChange={(v) => setValue("grupos", v)}
              error={groupsError ?? semantic}
              hint="Por ejemplo 4 4 2 1 para MISSISSIPPI (4 íes, 4 eses, 2 pes y 1 eme)."
            />
          ) : (
            <>
              <NumberField label="n (elementos disponibles)" value={values.n} onChange={(v) => setValue("n", v)} error={nError} />
              {needsK && <NumberField label="k (elementos que se eligen)" value={values.k} onChange={(v) => setValue("k", v)} error={kError ?? semantic} />}
            </>
          )}
          {!groupsMode && !needsK && semantic && <p className="text-xs text-destructive">{semantic}</p>}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result?.ok ? (
        <Results counting={result.value} n={n.ok ? n.value : 0} k={k.ok ? k.value : 0} showTable={!groupsMode} needsK={needsK} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({
  counting,
  n,
  k,
  showTable,
  needsK,
}: {
  counting: NonNullable<ReturnType<typeof count> extends infer R ? (R extends { ok: true; value: infer V } ? V : never) : never>
  n: number
  k: number
  showTable: boolean
  needsK: boolean
}) {
  const digits = counting.value.toString().length
  const full = counting.value.toString()
  // Todos los tipos con los mismos n y k, para comparar.
  const comparison = showTable
    ? (["variations", "variations-rep", "permutations", "combinations", "combinations-rep"] as CountKind[]).flatMap((kind) => {
        const entry = count(kind, n, kind === "permutations" ? 0 : k)
        return entry.ok ? [{ kind, entry: entry.value }] : []
      })
    : []

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={counting.symbol} />}
        label={KIND_LABELS[counting.kind]}
        value={<span className="text-2xl break-all sm:text-3xl">{digits > 40 ? `${scientific(counting.value)}` : groupDigits(counting.value)}</span>}
        detail={`${counting.ordered ? "Importa el orden" : "No importa el orden"} y ${counting.repetition ? "los elementos se pueden repetir" : "no se repiten"}.`}
      />
      <StatGrid>
        <Stat label="Cifras" value={digits} />
        <Stat label="Orden de magnitud" value={digits > 15 ? scientific(counting.value) : "menor que 10¹⁵"} />
        <Stat label="Orden" value={counting.ordered ? "importa" : "no importa"} />
        <Stat label="Repetición" value={counting.repetition ? "con" : "sin"} />
      </StatGrid>
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Fórmula y desarrollo</h2>
        <MathBlock tex={counting.formula} />
        <MathBlock tex={`${counting.symbol.split("=")[0]}=${counting.substitution}=${counting.expansion}${digits <= 30 ? `=${full}` : ""}`} />
        {digits > 30 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">Ver las {digits} cifras</summary>
            <p className="mt-2 font-mono text-xs break-all">{full}</p>
          </details>
        )}
      </div>
      {comparison.length > 0 && (
        <DataTable
          caption={`Con n = ${n}${needsK ? ` y k = ${k}` : ""}, lo que sale con cada fórmula`}
          columns={["Tipo", "Símbolo", "Valor"]}
          rows={comparison.map(({ kind, entry }) => ({
            key: kind,
            highlighted: kind === counting.kind,
            cells: [KIND_LABELS[kind], <MathBlock key="s" tex={entry.symbol.split("=")[0]} display={false} />, short(entry.value)],
          }))}
        />
      )}
      <Steps title="Cómo elegir la fórmula">
        <p>Dos preguntas deciden el tipo de recuento:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>¿Importa el orden?</strong> Si «ab» y «ba» son resultados distintos, son variaciones (o permutaciones, si se usan todos los elementos). Si
            son el mismo, combinaciones.
          </li>
          <li>
            <strong>¿Puede repetirse un elemento?</strong> Si se puede sacar el mismo más de una vez (con reemplazo), es con repetición.
          </li>
        </ul>
        <p>
          Las permutaciones con repetición cuentan las ordenaciones de n elementos entre los que hay grupos de iguales: se divide n! entre el factorial del
          tamaño de cada grupo.
        </p>
      </Steps>
    </>
  )
}

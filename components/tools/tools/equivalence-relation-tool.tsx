"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  classesOf,
  equivalenceClosure,
  matrixText,
  pairsOf,
  parseElements,
  parseMatrix,
  parsePairs,
  properties,
  MAX_ELEMENTS,
  type Matrix,
  type Pair,
} from "@/lib/tools/algebra/relations"

const FORMATS = [
  { value: "pares", label: "Lista de pares" },
  { value: "matriz", label: "Matriz de 0 y 1" },
] as const

const DEFAULT_SET = "1 2 3 4 5 6"
const DEFAULT_PAIRS = "(1,2) (2,3) (4,5)"

const defaultMatrix = (() => {
  const elements = parseElements(DEFAULT_SET)
  const pairs = elements.ok ? parsePairs(DEFAULT_PAIRS, elements.value) : null
  return pairs?.ok ? matrixText(pairs.value) : ""
})()

const DEFAULTS = { formato: "pares", conjunto: DEFAULT_SET, pares: DEFAULT_PAIRS, matriz: defaultMatrix }

const MAX_LISTED = 24

export function EquivalenceRelationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const format = values.formato === "matriz" ? "matriz" : "pares"
  const elements = useMemo(() => parseElements(values.conjunto), [values.conjunto])
  const relation = useMemo(() => {
    if (!elements.ok) return null
    return format === "pares" ? parsePairs(values.pares, elements.value) : parseMatrix(values.matriz, elements.value.length)
  }, [elements, format, values.pares, values.matriz])

  return (
    <ToolLayout
      inputs={
        <>
          <TextField
            label="Conjunto A"
            value={values.conjunto}
            onChange={(v) => setValue("conjunto", v)}
            error={elements.ok ? null : elements.error}
            hint={`Hasta ${MAX_ELEMENTS} elementos, separados por espacios o comas.`}
          />
          <SelectField label="La relación R se da como" value={format} onChange={(v) => setValue("formato", v)} options={FORMATS} />
          {format === "pares" ? (
            <TextAreaField
              label="Pares (a, b) con a R b"
              value={values.pares}
              onChange={(v) => setValue("pares", v)}
              rows={4}
              error={relation && !relation.ok ? relation.error : null}
              hint="Como (1,2) (2,3) o 1~2, 2~3. No hace falta escribir los pares que salen por reflexividad, simetría o transitividad: la clausura los añade."
            />
          ) : (
            <TextAreaField
              label="Matriz (fila i, columna j: 1 si i R j)"
              value={values.matriz}
              onChange={(v) => setValue("matriz", v)}
              rows={Math.min(8, (elements.ok ? elements.value.length : 4) + 1)}
              error={relation && !relation.ok ? relation.error : null}
              hint="Una fila por elemento, en el orden del conjunto."
            />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {elements.ok && relation?.ok ? <Results elements={elements.value} matrix={relation.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ elements, matrix }: { elements: string[]; matrix: Matrix }) {
  const props = useMemo(() => properties(matrix), [matrix])
  const closure = useMemo(() => equivalenceClosure(matrix), [matrix])
  const equivalence = props.isEquivalence
  const classes = useMemo(() => classesOf(equivalence ? matrix : closure.matrix), [equivalence, matrix, closure])
  const pair = ([i, j]: Pair) => `(${elements[i]}, ${elements[j]})`
  const pairTex = ([i, j]: Pair) => `(${elements[i]},${elements[j]})`
  const list = (pairs: Pair[]) => (pairs.length === 0 ? "ninguno" : pairs.length > MAX_LISTED ? `${pairs.slice(0, MAX_LISTED).map(pair).join(" ")} … (${pairs.length} en total)` : pairs.map(pair).join(" "))
  const given = pairsOf(matrix)
  const failing = [!props.reflexive.holds && "reflexiva", !props.symmetric.holds && "simétrica", !props.transitive.holds && "transitiva"].filter(Boolean)
  const quotientTex = `A/{\\sim}=\\left\\{${classes.map((c) => `\\{${c.map((i) => elements[i]).join(",")}\\}`).join(",\\,")}\\right\\}`

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`A=\\{${elements.join(",")}\\},\\quad R=\\{${given.slice(0, 12).map(pairTex).join(",")}${given.length > 12 ? ",\\dots" : ""}\\}`} />}
        label="¿Es una relación de equivalencia?"
        value={equivalence ? "Sí" : "No"}
        detail={
          equivalence
            ? `Es reflexiva, simétrica y transitiva. Tiene ${classes.length} ${classes.length === 1 ? "clase" : "clases"} de equivalencia.`
            : `Falla: no es ${failing.join(" ni ")}. La clausura de equivalencia la completa y da ${classes.length} ${classes.length === 1 ? "clase" : "clases"}.`
        }
      />
      <DataTable
        caption="Las tres propiedades de una equivalencia (y la antisimetría, que la distingue de un orden)"
        columns={["Propiedad", "¿Se cumple?", "Contraejemplo o lo que falta"]}
        rows={[
          {
            key: "r",
            cells: ["Reflexiva: a R a para todo a", props.reflexive.holds ? "sí" : "no", props.reflexive.holds ? "—" : `faltan ${list(props.reflexive.missing)}`],
          },
          {
            key: "s",
            cells: ["Simétrica: a R b ⇒ b R a", props.symmetric.holds ? "sí" : "no", props.symmetric.holds ? "—" : `faltan ${list(props.symmetric.missing)}`],
          },
          {
            key: "t",
            cells: [
              "Transitiva: a R b y b R c ⇒ a R c",
              props.transitive.holds ? "sí" : "no",
              props.transitive.holds
                ? "—"
                : props.transitive.missing
                    .slice(0, 6)
                    .map(({ pair: [i, k], via }) => `${pair([i, via!])} y ${pair([via!, k])} pero falta ${pair([i, k])}`)
                    .join("; ") + (props.transitive.missing.length > 6 ? `… (${props.transitive.missing.length} en total)` : ""),
            ],
          },
          {
            key: "a",
            cells: [
              "Antisimétrica: a R b y b R a ⇒ a = b",
              props.antisymmetric.holds ? "sí" : "no",
              props.antisymmetric.holds ? "—" : props.antisymmetric.violations.slice(0, 6).map(([i, j]) => `${elements[i]} R ${elements[j]} y ${elements[j]} R ${elements[i]}`).join("; "),
            ],
          },
        ]}
      />
      <MatrixTable elements={elements} matrix={matrix} caption="Matriz de R (1 si i R j)" />
      {!equivalence && (
        <>
          <DataTable
            caption="Clausura de equivalencia: la menor equivalencia que contiene a R. Se completa en este orden, y la transitiva no rompe la simetría"
            columns={["Paso", "Pares que se añaden"]}
            rows={closure.steps.map((step) => ({
              key: step.name,
              cells: [`Clausura ${step.name}`, <span key={step.name} className="block text-left break-words">{list(step.added)}</span>],
            }))}
          />
          <MatrixTable elements={elements} matrix={closure.matrix} caption="Matriz de la clausura de equivalencia" />
        </>
      )}
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{equivalence ? "Conjunto cociente" : "Conjunto cociente de la clausura"}</h2>
        <MathBlock tex={quotientTex} />
        <p className="text-sm text-muted-foreground">
          La partición inducida tiene {classes.length} {classes.length === 1 ? "bloque" : "bloques"}: son disjuntos y su unión es A.
        </p>
      </div>
      <StatGrid>
        <Stat label="Elementos" value={elements.length} />
        <Stat label="Pares de R" value={given.length} />
        <Stat label="Pares de la clausura" value={pairsOf(closure.matrix).length} />
        <Stat label="Clases" value={classes.length} />
      </StatGrid>
      <DataTable
        caption="Clases de equivalencia [a] = {b : a ~ b}"
        columns={["Clase", "Elementos", "Tamaño"]}
        rows={classes.map((members) => ({
          key: members[0],
          cells: [`[${elements[members[0]]}]`, <span key="m" className="block text-left break-words">{`{${members.map((i) => elements[i]).join(", ")}}`}</span>, members.length],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          Una relación es de equivalencia si es reflexiva, simétrica y transitiva. Para comprobar la transitividad se buscan los pares a R b y b R c y se mira si a R c está: un solo
          fallo basta para que no lo sea.
        </p>
        <p>
          La clase [a] reúne los elementos relacionados con a. Dos clases son iguales o disjuntas, y su unión es A: forman una <strong>partición</strong>, y el conjunto cociente A/~ es
          el conjunto de las clases. Al revés, toda partición define una equivalencia (a ~ b si están en el mismo bloque): hay tantas equivalencias sobre n elementos como particiones,
          los números de Bell (1, 2, 5, 15, 52…).
        </p>
        <p>
          Si R no es una equivalencia, la menor que la contiene se obtiene añadiendo los (a, a), los simétricos y la clausura transitiva (con el algoritmo de Warshall); sus clases son las
          componentes conexas del grafo de R sin mirar el sentido de las flechas.
        </p>
      </Steps>
    </>
  )
}

function MatrixTable({ elements, matrix, caption }: { elements: string[]; matrix: Matrix; caption: string }) {
  return (
    <DataTable
      caption={caption}
      columns={["i R j", ...elements]}
      rows={matrix.map((row, i) => ({ key: i, cells: [elements[i], ...row.map((cell) => (cell ? "1" : "·"))] }))}
    />
  )
}

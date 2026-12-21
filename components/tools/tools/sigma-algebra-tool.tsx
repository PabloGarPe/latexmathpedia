"use client"

import { useMemo } from "react"
import { errorOf, listText, Why } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons, SetList } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { isZero, neg, sign, type Fraction } from "@/lib/tools/algebra/fraction"
import {
  algebraFromAtoms,
  atomsOf,
  canonical,
  checkAlgebra,
  completeAtoms,
  extendedTex,
  extendedText,
  incompleteWitness,
  innerSet,
  integral,
  isMeasurable,
  measurability,
  measureOf,
  outerSet,
  parseValues,
  restrict,
  times,
  type Extended,
} from "@/lib/tools/analysis/finite-measure"
import { full, parseFamily, parsePoints, parseSubset, setText } from "@/lib/tools/topology/finite"

const MODES = [
  { value: "algebra", label: "¿Es una σ-álgebra?" },
  { value: "medida", label: "Medida de un conjunto" },
  { value: "funcion", label: "Función medible e integral" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "algebra", x: "a b c d", familia: "∅, X, {a}, {b, c}", pesos: "a=1, b=1/2, c=0, d=0", a: "{a, d}", f: "a=2, b=-1, c=-1, d=-1" }

const EXAMPLES = [
  { label: "Falta un complementario", values: { familia: "∅, X, {a}, {b, c}" } },
  { label: "Sí es σ-álgebra", values: { familia: "∅, X, {a}, {b, c, d}" } },
  { label: "Falta una unión", values: { familia: "∅, X, {a}, {b}, {b, c, d}, {a, c, d}" } },
]

export function SigmaAlgebraTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "algebra"
  const points = useMemo(() => parsePoints(values.x), [values.x])
  const family = useMemo(() => (points.ok ? parseFamily(values.familia, points.value) : null), [points, values.familia])
  const weights = useMemo(() => (points.ok && mode !== "algebra" ? parseValues(values.pesos, points.value, { infinite: true }) : null), [points, values.pesos, mode])
  const subset = useMemo(() => (points.ok && mode === "medida" ? parseSubset(values.a, points.value) : null), [points, values.a, mode])
  const f = useMemo(() => (points.ok && mode === "funcion" ? parseValues(values.f, points.value, { negative: true }) : null), [points, values.f, mode])
  const ready = points.ok && family?.ok

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextField label="Conjunto X" value={values.x} onChange={(v) => setValue("x", v)} error={errorOf(points)} hint="Hasta 7 puntos, separados por espacios." />
          <TextAreaField label={mode === "algebra" ? "Familia de subconjuntos" : "σ-álgebra Σ (o una familia que la genere)"} value={values.familia} onChange={(v) => setValue("familia", v)} error={errorOf(family)} rows={3} hint="Como ∅, X, {a}, {b, c}." />
          {mode !== "algebra" && <TextField label="Peso de cada punto" value={values.pesos} onChange={(v) => setValue("pesos", v)} error={errorOf(weights)} hint="Como a=1, b=1/2, c=inf. Los que falten pesan 0." />}
          {mode === "medida" && <TextField label="Conjunto A" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(subset)} hint="Como {a, d}." />}
          {mode === "funcion" && <TextField label="Valores de f" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(f)} hint="Como a=2, b=-1, c=1/3." />}
          {mode === "algebra" && <ExampleButtons examples={EXAMPLES} onPick={(v) => setValue("familia", v.familia)} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? (
        <InvalidNotice />
      ) : mode === "algebra" ? (
        <Algebra family={family.value} points={points.value} />
      ) : (
        <>
          <Generated family={family.value} points={points.value} />
          {mode === "medida" && (weights?.ok && subset?.ok ? <Measure atoms={atomsOf(family.value, points.value.length)} points={points.value} weights={weights.value} set={subset.value} /> : <InvalidNotice />)}
          {mode === "funcion" && (weights?.ok && f?.ok ? <FunctionResults atoms={atomsOf(family.value, points.value.length)} points={points.value} weights={weights.value} values={f.value as Fraction[]} /> : <InvalidNotice />)}
        </>
      )}
    </ToolLayout>
  )
}

function Generated({ family, points }: { family: number[]; points: string[] }) {
  if (checkAlgebra(family, points.length).holds) return null
  const atoms = atomsOf(family, points.length)
  return (
    <Callout tone="warning">
      La familia no es una σ-álgebra. Se usa la que genera, σ(F), con {2 ** atoms.length} conjuntos: las uniones de {listText(atoms.map((atom) => setText(atom, points)))}.
    </Callout>
  )
}

function Algebra({ family, points }: { family: number[]; points: string[] }) {
  const n = points.length
  const text = (set: number) => setText(set, points)
  const check = checkAlgebra(family, n)
  const atoms = atomsOf(family, n)
  const generated = algebraFromAtoms(atoms)
  const added = generated.filter((set) => !family.includes(set))
  return (
    <>
      <ResultCard
        label="La familia F"
        value={check.holds ? "es una σ-álgebra" : "no es una σ-álgebra"}
        detail={check.holds ? `Tiene ${generated.length} = 2^${atoms.length} conjuntos, uno por cada elección de átomos.` : `La menor σ-álgebra que la contiene, σ(F), tiene ${generated.length} conjuntos.`}
      />
      <DataTable
        caption="Axiomas. En un conjunto finito, unión numerable es lo mismo que unión de dos en dos"
        columns={["Axioma", "¿Se cumple?", "Por qué"]}
        rows={[
          { key: "e", cells: ["∅ ∈ F", check.empty ? "Sí" : "No", <Why key="w">{check.empty ? "Está en la lista." : "Falta el vacío."}</Why>] },
          { key: "c", cells: [<span key="a" className="whitespace-nowrap">A ∈ F ⟹ X ∖ A ∈ F</span>, check.complement ? "No" : "Sí", <Why key="w">{check.complement ? `${text(check.complement.set)} está, pero su complementario ${text(check.complement.result)} no.` : "Cada conjunto tiene su complementario."}</Why>] },
          { key: "u", cells: [<span key="a" className="whitespace-nowrap">A, B ∈ F ⟹ A ∪ B ∈ F</span>, check.union ? "No" : "Sí", <Why key="w">{check.union ? `${text(check.union.a)} ∪ ${text(check.union.b)} = ${text(check.union.result)} no está.` : "Todas las uniones están en la lista."}</Why>] },
        ]}
      />
      <SetList title="Átomos de σ(F)" sets={atoms} points={points} note="Son los conjuntos no vacíos más pequeños de σ(F). Dos puntos están en el mismo átomo si ningún conjunto de F los separa." />
      <SetList title={check.holds ? "Conjuntos de F" : "σ-álgebra generada, σ(F)"} sets={generated} points={points} note={check.holds ? undefined : added.length <= 6 ? `Hay que añadir ${listText(added.map(text))}.` : `Hay que añadir ${added.length} conjuntos, entre ellos ${listText(added.slice(0, 4).map(text))}.`} />
      <Steps title="Cómo se construye σ(F)">
        <p>Para cada punto x se mira en qué conjuntos de F está. Los puntos con la misma respuesta forman un átomo: con complementarios y uniones no hay manera de separarlos.</p>
        <p>
          Aquí salen {atoms.length} {atoms.length === 1 ? "átomo" : "átomos"}, y σ(F) son todas sus uniones, incluida la vacía: 2^{atoms.length} = {generated.length} conjuntos.
        </p>
        <p>Por eso el número de conjuntos de una σ-álgebra finita es siempre una potencia de 2, y una σ-álgebra finita equivale a una partición de X.</p>
      </Steps>
    </>
  )
}

function Measure({ atoms, points, weights, set }: { atoms: number[]; points: string[]; weights: Extended[]; set: number }) {
  const text = (value: number) => setText(value, points)
  const measurable = isMeasurable(atoms, set)
  const mu = (value: number) => extendedText(measureOf(weights, value))
  const [inside, outside] = [innerSet(atoms, set), outerSet(atoms, set)]
  const total = measureOf(weights, full(points.length))
  const witness = incompleteWitness(atoms, weights)
  const completed = completeAtoms(atoms, weights)
  const complete = isMeasurable(completed, set)
  return (
    <>
      <ResultCard
        label={measurable ? `μ(${text(set)})` : `A = ${text(set)}`}
        value={measurable ? mu(set) : "no es medible"}
        detail={
          measurable
            ? "A está en Σ, así que su medida es la suma de los pesos de sus puntos."
            : complete
              ? `A no está en Σ, pero sí en su compleción: difiere de un medible en un conjunto nulo, y allí mide ${mu(inside)}.`
              : `A corta a algún átomo sin contenerlo. El mayor medible dentro es ${text(inside)}, con μ = ${mu(inside)}, y el menor que lo contiene es ${text(outside)}, con μ = ${mu(outside)}.`
        }
      />
      <StatGrid>
        <Stat label="μ(X)" value={extendedText(total)} />
        <Stat label="¿Finita?" value={total === "∞" ? "No" : "Sí"} />
        <Stat label="¿Probabilidad?" value={extendedText(total) === "1" ? "Sí" : "No"} />
        <Stat label="¿Completa?" value={witness ? "No" : "Sí"} />
      </StatGrid>
      <DataTable
        caption="Átomos de Σ: la medida de cualquier medible es la suma de las de sus átomos"
        columns={["Átomo", "μ", "Respecto a A"]}
        rows={atoms.map((atom) => ({ key: atom, highlighted: (atom & set) !== 0, cells: [text(atom), mu(atom), (atom & set) === 0 ? "fuera" : (atom & set) === atom ? "dentro" : "lo corta"] }))}
      />
      <SetList
        title="Compleción de Σ: átomos"
        sets={completed}
        points={points}
        note={witness ? `(X, Σ, μ) no es completo: μ(${text(witness.nullSet)}) = 0 pero su subconjunto ${text(witness.subset)} no está en Σ. Al completar, los átomos nulos se parten en puntos.` : "El espacio ya es completo: todo subconjunto de un conjunto nulo es medible."}
      />
      {set !== 0 && <SetList title="Restricción Σ(A) = {B ∩ A : B ∈ Σ}" sets={algebraFromAtoms(restrict(atoms, set))} points={points} total="A" note={measurable ? "Como A es medible, la restricción de μ a Σ(A) es una medida en A." : "Es una σ-álgebra en A aunque A no sea medible, pero sus conjuntos pueden no estar en Σ y μ no se restringe sin más."} />}
      <Steps title="Propiedades que se ven aquí">
        <p>Monotonía: si A ⊂ B son medibles, μ(A) ≤ μ(B). Aditividad: la medida de una unión disjunta es la suma.</p>
        <p>Con pesos infinitos, μ(B ∖ A) = μ(B) − μ(A) solo tiene sentido si μ(A) es finita.</p>
      </Steps>
    </>
  )
}

function FunctionResults({ atoms, points, weights, values }: { atoms: number[]; points: string[]; weights: Extended[]; values: Fraction[] }) {
  const text = (set: number) => setText(set, points)
  const { holds, levels } = measurability(atoms, values)
  const terms = canonical(values)
  const result = integral(values, weights)
  const failed = levels.find((level) => !level.measurable)
  const chi = (set: number) => `\\chi_{${text(set).replaceAll("{", "\\{").replaceAll("}", "\\}")}}`
  const nonzero = terms.filter(({ value }) => !isZero(value))
  const signed = (value: Fraction, i: number) => `${sign(value) < 0 ? "-" : i > 0 ? "+" : ""}${extendedTex(sign(value) < 0 ? neg(value) : value)}`
  const total = result.total === null ? null : result.total === "−∞" ? "−∞" : extendedText(result.total)
  return (
    <>
      <ResultCard
        label="f es"
        value={!holds ? "no medible" : total === null ? "medible, pero no integrable" : `medible, con ∫ f dμ = ${total}`}
        detail={
          !holds
            ? `{f < ${extendedText(failed!.alpha)}} = ${text(failed!.set)} no está en Σ.`
            : total === null
              ? "∫ f⁺ y ∫ f⁻ son las dos ∞."
              : result.plus !== "∞" && result.minus !== "∞"
                ? "∫ |f| es finita: f ∈ L₁(μ)."
                : "La integral existe pero es infinita: f no es sumable."
        }
        statement={<MathBlock tex={`f=${nonzero.length === 0 ? "0" : nonzero.map(({ value, set }, i) => `${signed(value, i)}\\,${chi(set)}`).join("")}`} />}
      />
      {levels.length > 0 && (
        <DataTable
          caption="Conjuntos de nivel: basta con mirar α en los valores que toma f"
          columns={["α", "{f < α}", "¿Está en Σ?"]}
          rows={levels.map(({ alpha, set, measurable }) => ({ key: extendedText(alpha), highlighted: !measurable, cells: [extendedText(alpha), text(set), measurable ? "Sí" : "No"] }))}
        />
      )}
      {holds ? (
        <>
          <DataTable
            caption="Expresión canónica: f = Σ λᵢ χ_Aᵢ, con los λᵢ distintos"
            columns={["λᵢ", "Aᵢ = f⁻¹(λᵢ)", "μ(Aᵢ)", "λᵢ · μ(Aᵢ)"]}
            rows={terms.map(({ value, set }) => {
              const mu = measureOf(weights, set)
              const product = times(value, mu)
              return { key: extendedText(value), cells: [extendedText(value), text(set), extendedText(mu), product === "−∞" ? product : extendedText(product)] }
            })}
          />
          <StatGrid>
            <Stat label="∫ f⁺ dμ" value={extendedText(result.plus)} />
            <Stat label="∫ f⁻ dμ" value={extendedText(result.minus)} />
            <Stat label="∫ f dμ" value={total ?? "no existe"} />
          </StatGrid>
        </>
      ) : (
        <Callout tone="warning">
          Sin medibilidad no hay integral: μ no está definida en los conjuntos de nivel. Una función es medible aquí justo cuando es constante en cada átomo de Σ ({listText(atoms.map(text))}).
        </Callout>
      )}
      <Steps title="Cómo se calcula">
        <p>f es medible si {"{f < α}"} ∈ Σ para todo α real. Como f toma pocos valores, ese conjunto solo cambia al pasar por uno de ellos.</p>
        <p>La integral de una función simple no negativa es Σ λᵢ·μ(Aᵢ), con el convenio 0·∞ = 0. Con signo se separa f = f⁺ − f⁻ y se restan las dos integrales, si no son las dos infinitas.</p>
      </Steps>
    </>
  )
}

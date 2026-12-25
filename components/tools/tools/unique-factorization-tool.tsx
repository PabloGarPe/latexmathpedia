"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { combinationTex, euclideanGcd, quad, quadTex, ringText, ringTex } from "@/lib/tools/algebra/quadratic"
import {
  divides,
  elem,
  factorCount,
  factorizations,
  gcdByDefinition,
  isUfd,
  kindOf,
  MAX_FACTORIZATIONS,
  MAX_NORM,
  MIN_N,
  mul,
  norm,
  normSplits,
  primality,
  type Elem,
  type Factorization,
} from "@/lib/tools/algebra/unique-factorization"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "elemento", label: "Un elemento: ¿irreducible?, ¿primo?" },
  { value: "mcd", label: "Dos elementos: ¿tienen mcd?" },
] as const

const DEFAULTS = { modo: "elemento", n: "-5", r: "2", s: "1", r2: "3", s2: "0" }
const MAX_COORDINATE = 10000
// Elementos que se escriben en una celda antes de abreviar.
const SHOWN = 4

const coordinate = (text: string, name: string) => parseIntegerIn(text, name, -MAX_COORDINATE, MAX_COORDINATE)
const count = (value: number) => value.toLocaleString("es-ES")

export function UniqueFactorizationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const pair = values.modo === "mcd"
  const n = parseIntegerIn(values.n, "n", MIN_N, -1)
  const [r, s, r2, s2] = [coordinate(values.r, "r"), coordinate(values.s, "s"), coordinate(values.r2, "r'"), coordinate(values.s2, "s'")]
  const root = n.ok && n.value === -1 ? "i" : "√n"
  const x = r.ok && s.ok ? elem(r.value, s.value) : null
  const y = r2.ok && s2.ok ? elem(r2.value, s2.value) : null
  const tooBig = n.ok && [x, pair ? y : null].some((a) => a && norm(a, n.value) > MAX_NORM)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={pair ? "mcd" : "elemento"} onChange={(v) => setValue("modo", v)} options={MODES} />
          <NumberField label="n (el anillo es ℤ[√n])" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint="Negativo. n = −1 da los enteros gaussianos ℤ[i]." />
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField label={`α = r + s${root}: r`} value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
            <NumberField label="s" value={values.s} onChange={(v) => setValue("s", v)} error={s.ok ? null : s.error} />
            {pair && (
              <>
                <NumberField label={`β = r' + s'${root}: r'`} value={values.r2} onChange={(v) => setValue("r2", v)} error={r2.ok ? null : r2.error} />
                <NumberField label="s'" value={values.s2} onChange={(v) => setValue("s2", v)} error={s2.ok ? null : s2.error} />
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{pair ? "Prueba también 6 y 2 + 2√−5: no tienen mcd." : "Prueba también 9 y 6 con n = −5, u 8 con n = −7."}</p>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && x && (!pair || y) && !tooBig ? (
        pair ? (
          <GcdResults n={n.value} a={x} b={y!} />
        ) : (
          <ElementResults n={n.value} x={x} />
        )
      ) : (
        <InvalidNotice>{tooBig ? `La norma r² + |n|s² no puede pasar de ${count(MAX_NORM)}: prueba con coeficientes más pequeños.` : undefined}</InvalidNotice>
      )}
    </ToolLayout>
  )
}

const toQuad = (a: Elem) => quad(a.r, a.s)
const tex = (a: Elem, n: number) => quadTex(toQuad(a), n)
const wrapped = (a: Elem, n: number) => (a.s !== 0 && a.r !== 0 ? `\\left(${tex(a, n)}\\right)` : tex(a, n))
const M = ({ children }: { children: string }) => <MathBlock display={false} tex={children} />

// La unidad que sobra se mete en un factor de exponente 1, si lo hay: 5 = (2 − i)(2 + i) y no −i(1 + 2i)(2 + i).
function factorizationTex({ unit, factors }: Factorization, n: number): string {
  const plain = unit.r === 1
  const host = plain ? -1 : factors.findIndex(({ exponent }) => exponent === 1)
  const parts = factors.map(({ element, exponent }, i) => {
    const base = i === host ? mul(element, unit, n) : element
    const plainNumber = base.s === 0 && base.r > 0
    const single = base.r === 0 || base.s === 0
    const negative = base.r < 0 || (base.r === 0 && base.s < 0)
    const text = plainNumber || (single && exponent === 1 && !(i > 0 && negative)) ? tex(base, n) : `\\left(${tex(base, n)}\\right)`
    return exponent === 1 ? text : `${text}^{${exponent}}`
  })
  if (!plain && host < 0) parts.unshift(unit.r === -1 ? "(-1)" : tex(unit, n))
  return parts.join(" \\cdot ")
}

function elementList(list: Elem[], n: number) {
  if (list.length === 0) return "ninguno"
  return (
    <>
      <M>{list.slice(0, SHOWN).map((a) => tex(a, n)).join(",\\; ")}</M>
      {list.length > SHOWN && ` y ${list.length - SHOWN} más`}
    </>
  )
}

function ElementResults({ n, x }: { n: number; x: Elem }) {
  const kind = kindOf(x, n)
  const total = norm(x, n)
  const data = useMemo(() => ({ splits: normSplits(x, n), prime: primality(x, n), ...factorizations(x, n) }), [x.r, x.s, n]) // eslint-disable-line react-hooks/exhaustive-deps
  const statement = <MathBlock tex={`\\text{En }${ringTex(n)}:\\quad \\alpha=${tex(x, n)},\\quad N(\\alpha)=${total}`} />
  if (kind === "zero" || kind === "unit") {
    return (
      <>
        <ResultCard statement={statement} label="α es" value={kind === "zero" ? "El cero" : "Una unidad"} detail="Ser irreducible o primo solo se define para elementos que no son ni cero ni unidades." />
        <RingNote n={n} />
      </>
    )
  }
  const { splits, prime, list, complete } = data
  const isPrimeElement = prime?.prime === true
  const lengths = new Set(list.map(factorCount))
  return (
    <>
      <ResultCard
        statement={statement}
        label="α es"
        value={kind === "reducible" ? "Reducible" : isPrimeElement ? "Irreducible y primo" : "Irreducible, pero no primo"}
        detail={
          kind === "reducible"
            ? "Es producto de dos elementos que no son unidades, así que tampoco es primo."
            : isPrimeElement
              ? "No se puede descomponer y, si divide a un producto, divide a uno de los factores."
              : "No se puede descomponer, pero divide a un producto sin dividir a ninguno de los factores."
        }
      />
      <StatGrid>
        <Stat label="N(α)" value={count(total)} />
        <Stat label="¿Irreducible?" value={kind === "irreducible" ? "Sí" : "No"} />
        <Stat label="¿Primo?" value={isPrimeElement ? "Sí" : "No"} />
        <Stat label="Factorizaciones distintas" value={complete ? list.length : `Más de ${MAX_FACTORIZATIONS}`} />
      </StatGrid>

      {splits.length > 0 ? (
        <>
          <DataTable
            caption="¿Es irreducible? Si α = βγ, entonces N(β)·N(γ) = N(α). Estos son los repartos sin unidades (norma 1)."
            columns={["N(β) · N(γ)", "Elementos de norma N(β)", "¿Cuáles dividen a α?"]}
            rows={splits.map((split) => ({
              key: split.m,
              highlighted: split.dividing.length > 0,
              cells: [`${count(split.m)} · ${count(split.other)}`, elementList(split.elements, n), split.elements.length ? elementList(split.dividing, n) : "—"],
            }))}
          />
          <p className="text-sm text-muted-foreground">
            {kind === "irreducible" ? "Ningún reparto da un divisor: en toda descomposición de α uno de los factores es una unidad." : "Basta un reparto con algún divisor para que α sea reducible."} Los elementos se escriben salvo asociados ({n === -1 ? "multiplicar por ±1 o ±i" : "cambiar de signo"}).
          </p>
        </>
      ) : (
        <Callout>N(α) = {count(total)} es un número primo y no se puede repartir entre dos factores que no sean unidades: α es irreducible.</Callout>
      )}

      {prime && (
        <div className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">¿Es primo?</h2>
          {prime.prime ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {prime.reason === "norm" ? (
                <>
                  Sí. El cociente <M>{`${ringTex(n)}/(\\alpha)`}</M> tiene N(α) = {count(prime.p)} elementos y, como es un número primo, es el cuerpo <M>{`\\mathbb{Z}/${prime.p}\\mathbb{Z}`}</M>. Así, (α) es maximal y α es primo.
                </>
              ) : (
                <>
                  Sí. α es asociado al número primo {prime.p}, y <M>{`X^2+${-n}`}</M> no tiene raíces módulo {prime.p}. El cociente <M>{`${ringTex(n)}/(${prime.p})`}</M> es entonces un cuerpo de {count(prime.p ** 2)} elementos.
                </>
              )}
            </p>
          ) : (
            <>
              <MathBlock tex={`\\alpha \\mid ${wrapped(prime.a, n)}\\cdot ${wrapped(prime.b, n)} = ${tex(mul(prime.a, prime.b, n), n)}\\quad\\text{pero}\\quad \\alpha\\nmid ${tex(prime.a, n)}${prime.a.r === prime.b.r && prime.a.s === prime.b.s ? "" : `\\;\\text{ y }\\;\\alpha\\nmid ${tex(prime.b, n)}`}`} />
              <p className="text-sm text-muted-foreground">
                No. Divide al producto sin dividir a {prime.a.r === prime.b.r && prime.a.s === prime.b.s ? "su factor" : "ninguno de los dos factores"}, así que el ideal (α) no es primo.
              </p>
            </>
          )}
        </div>
      )}

      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Factorizaciones en irreducibles</h2>
        {kind === "reducible" && list.map((f, i) => (
          <MathBlock key={i} tex={`${i === 0 ? "\\alpha" : "\\phantom{\\alpha}"}=${factorizationTex(f, n)}`} />
        ))}
        <p className="text-sm text-muted-foreground">
          {kind === "irreducible"
            ? "α ya es irreducible: su factorización tiene un solo factor, él mismo o un asociado."
            : !complete
            ? `Hay más: se enseñan las ${MAX_FACTORIZATIONS} primeras.`
            : list.length === 1
              ? "Es la única, salvo el orden y cambiar factores por asociados."
              : `Son ${list.length} factorizaciones distintas: no se pasa de una a otra cambiando el orden ni multiplicando por unidades.${lengths.size > 1 ? " Ni siquiera tienen el mismo número de factores." : ""}`}
          {kind === "reducible" && complete && list.length === 1 && !isUfd(n) && " Que este elemento tenga una sola no hace al anillo un DFU."}
        </p>
      </div>
      <RingNote n={n} />
    </>
  )
}

function RingNote({ n }: { n: number }) {
  const ring = ringText(n)
  if (isUfd(n)) return <Callout>{ring} es un dominio euclídeo con la norma, y por tanto DIP y DFU: aquí irreducible y primo son lo mismo, y cada elemento tiene una sola factorización.</Callout>
  return (
    <Callout tone="warning">
      {ring} no es DFU, así que tampoco es DIP ni euclídeo. 2 es irreducible, porque ningún elemento tiene norma 2, y no es primo: divide a <M>{`\\left(${tex(elem(n, 1), n)}\\right)\\left(${tex(elem(n, -1), n)}\\right)=${n * n - n}`}</M> y no a los factores.
    </Callout>
  )
}

function GcdResults({ n, a, b }: { n: number; a: Elem; b: Elem }) {
  const result = useMemo(() => gcdByDefinition(a, b, n), [a.r, a.s, b.r, b.s, n]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!result) return <InvalidNotice>α y β tienen que ser distintos de cero: el mcd con 0 es el otro elemento.</InvalidNotice>
  const { common, gcd, maximal, index, bezout } = result
  const ring = ringTex(n)
  const euclid = isUfd(n) ? euclideanGcd(toQuad(a), toQuad(b), n) : null
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\text{En }${ring}:\\quad \\alpha=${tex(a, n)},\\quad \\beta=${tex(b, n)}`} />}
        label="mcd(α, β), salvo asociados"
        value={gcd ? <M>{tex(gcd, n)}</M> : "No existe"}
        detail={
          gcd
            ? "Divide a los dos y todo divisor común lo divide."
            : "Hay divisores comunes, pero ninguno es múltiplo de todos los demás."
        }
      />
      <StatGrid>
        <Stat label="N(α)" value={count(norm(a, n))} />
        <Stat label="N(β)" value={count(norm(b, n))} />
        <Stat label="Divisores comunes" value={common.length} />
        <Stat label="¿Identidad de Bézout?" value={bezout ? "Sí" : "No"} />
      </StatGrid>
      <DataTable
        caption="Divisores comunes, salvo asociados. El mcd es el que recibe un «sí» en la última columna."
        columns={["Divisor común d", "N(d)", "¿Lo dividen todos los demás?"]}
        rows={common.map((d, i) => {
          const missing = common.find((c) => !divides(c, d, n))
          return {
            key: i,
            highlighted: d === gcd,
            cells: [<M key="d">{tex(d, n)}</M>, count(norm(d, n)), missing ? <span key="no">No: <M>{`${tex(missing, n)}\\nmid ${tex(d, n)}`}</M></span> : "Sí"],
          }
        })}
      />
      {!gcd && (
        <p className="text-sm text-muted-foreground">
          Los divisores comunes que no se pueden agrandar son <M>{maximal.map((d) => tex(d, n)).join(",\\; ")}</M>, y ninguno divide a otro.
        </p>
      )}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">El ideal (α, β) y Bézout</h2>
        {euclid && gcd ? (
          <>
            <MathBlock tex={`${quadTex(euclid.gcd, n)}=${combinationTex([[euclid.x, "\\alpha"], [euclid.y, "\\beta"]], n)}`} />
            <p className="text-sm text-muted-foreground">
              Los coeficientes salen del algoritmo de Euclides. Por eso (α, β) = (<M>{tex(gcd, n)}</M>).
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            El cociente <M>{`${ring}/(\\alpha,\\beta)`}</M> tiene {count(index)} {index === 1 ? "elemento" : "elementos"}.{" "}
            {gcd === null
              ? "Si (α, β) fuera principal, su generador sería un mcd: como no hay, el ideal no es principal."
              : bezout
                ? "Coincide con la norma del mcd, así que (α, β) es el ideal que genera y el mcd se escribe como xα + yβ."
                : `Si el mcd se escribiera como xα + yβ, serían ${count(norm(gcd, n))}, que es su norma. No coinciden: hay mcd pero no Bézout, y (α, β) no es principal.`}
          </p>
        )}
      </div>
      {isUfd(n) && gcd && <Exponents n={n} a={a} b={b} />}
      <RingNote n={n} />
    </>
  )
}

// En un DFU el mcd sale de las factorizaciones: cada irreducible con el menor de sus dos exponentes.
function Exponents({ n, a, b }: { n: number; a: Elem; b: Elem }) {
  const [fa, fb] = [a, b].map((x) => factorizations(x, n).list[0]?.factors ?? [])
  const primes = [...fa, ...fb.filter(({ element }) => !fa.some((f) => f.element.r === element.r && f.element.s === element.s))].map(({ element }) => element)
  if (primes.length === 0) return null
  const exponent = (list: typeof fa, p: Elem) => list.find(({ element }) => element.r === p.r && element.s === p.s)?.exponent ?? 0
  return (
    <DataTable
      caption="Con las factorizaciones: cada irreducible entra en el mcd con el menor de sus dos exponentes."
      columns={["Irreducible p", "En α", "En β", "En el mcd"]}
      rows={primes.map((p, i) => {
        const [e, f] = [exponent(fa, p), exponent(fb, p)]
        return { key: i, highlighted: Math.min(e, f) > 0, cells: [<M key="p">{tex(p, n)}</M>, e, f, Math.min(e, f)] }
      })}
    />
  )
}

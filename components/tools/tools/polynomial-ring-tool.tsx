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
import { fractionTex, fractionText, type Fraction } from "@/lib/tools/algebra/fraction"
import {
  degP,
  divmodP,
  factorFp,
  gcdExtP,
  irreducibilityQ,
  MAX_P,
  modField,
  parsePolynomial,
  polyTex,
  polyText,
  quotientRing,
  rationals,
  rootsFp,
  trimP,
  type Field,
  type FpFactor,
  type Irreducibility,
  type Poly,
} from "@/lib/tools/algebra/poly-ring"
import { isPrime } from "@/lib/tools/algebra/zn"

const VIEWS = [
  { value: "division", label: "División con resto y mcd (Bézout)" },
  { value: "raices", label: "Raíces e irreducibilidad" },
  { value: "cociente", label: "Cuerpo 𝔽ₚ[X]/(f)" },
] as const

type View = (typeof VIEWS)[number]["value"]

const FIELDS = [
  { value: "q", label: "ℚ (fracciones exactas)" },
  { value: "p", label: "ℤ/pℤ (p primo)" },
] as const

const DEFAULTS = { vista: "division", cuerpo: "q", p: "5", f: "x^4 + x^3 - 2x - 2", g: "x^2 - 1" }

function parsePrime(text: string): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return { ok: false, error: "p tiene que ser un número primo." }
  const value = Number(clean)
  if (value > MAX_P) return { ok: false, error: `p no puede pasar de ${MAX_P}.` }
  if (!isPrime(value)) return { ok: false, error: `${value} no es primo.` }
  return { ok: true, value }
}

const ringTex = (isQ: boolean, p: number) => (isQ ? "\\mathbb{Q}[x]" : `(\\mathbb{Z}/${p}\\mathbb{Z})[x]`)

export function PolynomialRingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view: View = VIEWS.some((item) => item.value === values.vista) ? (values.vista as View) : "division"
  const isQ = view !== "cociente" && values.cuerpo !== "p"
  const p = parsePrime(values.p)
  const needsG = view === "division"
  const F = useMemo<Field<Fraction> | Field<number> | null>(() => (isQ ? rationals : p.ok ? modField(p.value) : null), [isQ, p.ok, p.ok ? p.value : 0])
  const f = useMemo(() => (F ? parsePolynomial(F as Field<never>, values.f, "f(x)") : null), [F, values.f])
  const g = useMemo(() => (F && needsG ? parsePolynomial(F as Field<never>, values.g, "g(x)") : null), [F, values.g, needsG])

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué hacer" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view !== "cociente" && <SelectField label="Cuerpo de coeficientes" value={values.cuerpo === "p" ? "p" : "q"} onChange={(v) => setValue("cuerpo", v)} options={FIELDS} />}
          {!isQ && <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint={`Primo de hasta ${MAX_P}.`} />}
          <TextField
            label="f(x)"
            value={values.f}
            onChange={(v) => setValue("f", v)}
            error={f && !f.ok ? f.error : null}
            hint="Por ejemplo x^4 + x^3 - 2x - 2. Admite fracciones (1/2x^2) y exponentes como x²."
          />
          {needsG && <TextField label="g(x)" value={values.g} onChange={(v) => setValue("g", v)} error={g && !g.ok ? g.error : null} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!F || !f || !f.ok || (needsG && (!g || !g.ok)) ? (
        <InvalidNotice />
      ) : view === "division" && g && g.ok ? (
        isQ ? (
          <DivisionResults F={rationals} ringTex={ringTex(true, 0)} f={f.value as Poly<Fraction>} g={g.value as Poly<Fraction>} />
        ) : (
          <DivisionResults F={F as Field<number>} ringTex={ringTex(false, p.ok ? p.value : 0)} f={f.value as Poly<number>} g={g.value as Poly<number>} />
        )
      ) : view === "raices" && isQ ? (
        <RationalResults f={f.value as Poly<Fraction>} />
      ) : view === "raices" && p.ok ? (
        <FiniteResults f={f.value as Poly<number>} p={p.value} />
      ) : view === "cociente" && p.ok ? (
        <QuotientResults f={f.value as Poly<number>} p={p.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function DivisionResults<T>({ F, f, g, ringTex: ring }: { F: Field<T>; f: Poly<T>; g: Poly<T>; ringTex: string }) {
  if (!g.length) return <InvalidNotice>g(x) no puede ser el polinomio cero.</InvalidNotice>
  const { quotient, remainder } = divmodP(F, f, g)
  const euclid = gcdExtP(F, f, g)
  const tex = (a: Poly<T>) => polyTex(F, a)
  const text = (a: Poly<T>) => polyText(F, a)
  const coprime = degP(F, euclid.gcd) === 0 && euclid.gcd.length === 1
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\text{En }${ring}:\\quad f=${tex(f) || "0"},\\quad g=${tex(g)}`} />}
        label="f = q·g + r"
        value={<MathBlock display={false} tex={`q=${tex(quotient)},\\ r=${tex(remainder)}`} />}
        detail={`El resto tiene grado ${remainder.length ? remainder.length - 1 : "−∞ (es 0)"}, menor que el de g (${g.length - 1}).`}
      />
      <MathBlock tex={`${tex(f) || "0"}=\\left(${tex(quotient)}\\right)\\left(${tex(g)}\\right)+\\left(${tex(remainder)}\\right)`} />
      <StatGrid>
        <Stat label="Grado de f" value={f.length ? f.length - 1 : "−∞"} />
        <Stat label="Grado de q" value={quotient.length ? quotient.length - 1 : "−∞"} />
        <Stat label="mcd(f, g) mónico" value={<MathBlock display={false} tex={tex(euclid.gcd)} />} />
      </StatGrid>
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Identidad de Bézout</h2>
        <MathBlock tex={`\\left(${tex(euclid.u)}\\right)\\left(${tex(f)}\\right)+\\left(${tex(euclid.v)}\\right)\\left(${tex(g)}\\right)=${tex(euclid.gcd)}`} />
        <p className="text-sm text-muted-foreground">
          {coprime ? "f y g son primos entre sí (mcd = 1): u es el inverso de f módulo g y v el de g módulo f." : "El mcd se toma mónico, como es costumbre: es único."}
        </p>
      </div>
      <DataTable
        caption="Algoritmo de Euclides: cada resto es el anterior menos q veces el siguiente, y cada fila cumple r = s·f + t·g"
        columns={["Paso", "Cociente q", "Resto r", "s", "t"]}
        rows={euclid.rows.map((row, index) => ({
          key: index,
          highlighted: index === euclid.rows.length - 2,
          cells: [index === 0 ? "f" : index === 1 ? "g" : String(index - 1), row.quotient ? text(row.quotient) : "—", text(row.remainder) || "0", text(row.s) || "0", text(row.t) || "0"],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          División larga: se divide el término de mayor grado de f entre el de g, se resta ese múltiplo de g y se repite hasta que el resto tenga grado menor que g. Sobre
          un cuerpo siempre se puede, y q y r son únicos.
        </p>
        <p>
          Euclides: mcd(f, g) = mcd(g, r). Se repite hasta un resto 0; el último resto no nulo, hecho mónico, es el mcd. Llevando s y t en cada fila se obtiene la identidad
          de Bézout u·f + v·g = mcd.
        </p>
      </Steps>
    </>
  )
}

function factorizationTex(F: Field<number>, lead: number, factors: FpFactor[]) {
  const parts = factors.map(({ poly, multiplicity }) => {
    const body = `\\left(${polyTex(F, poly)}\\right)`
    return multiplicity > 1 ? `${body}^{${multiplicity}}` : body
  })
  return `${lead !== 1 ? `${lead}\\cdot ` : ""}${parts.join("")}`
}

function FiniteResults({ f, p }: { f: Poly<number>; p: number }) {
  const F = modField(p)
  const poly = trimP(F, f)
  if (poly.length < 1) return <InvalidNotice>f(x) no puede ser el polinomio cero.</InvalidNotice>
  const degree = poly.length - 1
  const { roots, values } = rootsFp(poly, p)
  const factorization = factorFp(poly, p)
  const irreducible = degree >= 1 && factorization.ok && factorization.value.factors.length === 1 && factorization.value.factors[0].multiplicity === 1
  const rootList = roots.map((r) => (r.multiplicity > 1 ? `${r.root} (doble o más: ${r.multiplicity})` : String(r.root))).join(", ")
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`f=${polyTex(F, poly)}\\in(\\mathbb{Z}/${p}\\mathbb{Z})[x]`} />}
        label="Irreducibilidad"
        value={degree < 1 ? "Constante" : irreducible ? "Irreducible" : factorization.ok ? "Reducible" : "Sin determinar"}
        detail={
          degree < 1
            ? "Un polinomio constante no es irreducible ni reducible."
            : irreducible
              ? degree <= 3
                ? `Grado ${degree} ≤ 3 y sin raíces en ℤ/${p}ℤ: por eso es irreducible.`
                : `Ningún polinomio mónico de grado entre 1 y ${Math.floor(degree / 2)} lo divide.`
              : factorization.ok
                ? "Tiene factores de grado menor."
                : factorization.error
        }
      />
      <StatGrid>
        <Stat label="Grado" value={degree} />
        <Stat label="Raíces en ℤ/pℤ" value={roots.length} />
        <Stat label="Factores irreducibles" value={factorization.ok ? factorization.value.factors.reduce((total, item) => total + item.multiplicity, 0) : "—"} />
      </StatGrid>
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Raíces</h2>
        <p className="text-sm">{roots.length ? `x = ${rootList}` : `f no tiene raíces en ℤ/${p}ℤ.`}</p>
        {factorization.ok && degree >= 1 && (
          <>
            <h2 className="mt-3 text-sm font-semibold">Factorización en irreducibles</h2>
            <MathBlock tex={`f=${factorizationTex(F, factorization.value.lead, factorization.value.factors)}`} />
          </>
        )}
      </div>
      <DataTable
        caption={`Valores de f(x) para x = 0, …, ${p - 1} (resaltadas, las raíces)`}
        columns={["x", "f(x) mod p"]}
        rows={values.map((value, x) => ({ key: x, highlighted: value === 0, cells: [String(x), String(value)] }))}
        moreLabel={`Ver los ${p} valores`}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          Las raíces se buscan sustituyendo los p valores de ℤ/pℤ. Por el teorema del factor, a es raíz si y solo si (x − a) divide a f; la multiplicidad es cuántas veces cabe.
        </p>
        <p>
          Con grado 2 o 3, f es irreducible si y solo si no tiene raíces. Con grado mayor hay que descartar también los factores de grado hasta la mitad: aquí se prueban todos
          los mónicos de grado 1, 2, … ⌊n/2⌋ de menor a mayor, y el primero que divide es irreducible (por eso la factorización sale en irreducibles).
        </p>
      </Steps>
    </>
  )
}

const Q_VERDICTS: Record<Irreducibility["verdict"], string> = {
  irreducible: "Irreducible",
  reducible: "Reducible",
  unknown: "No concluyente",
  constant: "Constante",
}

function RationalResults({ f }: { f: Poly<Fraction> }) {
  const F = rationals
  const poly = trimP(F, f)
  if (poly.length < 1) return <InvalidNotice>f(x) no puede ser el polinomio cero.</InvalidNotice>
  const result = irreducibilityQ(poly)
  const degree = result.degree
  const shiftTex = (shift: number) => (shift === 0 ? "f(x)" : `f(x${shift > 0 ? "+" : "-"}${Math.abs(shift)})`)
  const cofactorDegree = result.cofactor.length - 1
  const detail =
    result.verdict === "irreducible"
      ? degree === 1
        ? "Un polinomio de grado 1 siempre es irreducible."
        : result.eisenstein
          ? `Criterio de Eisenstein con p = ${result.eisenstein.prime}${result.eisenstein.shift !== 0 ? ` en ${shiftTex(result.eisenstein.shift)}` : ""}.`
          : result.reduction
            ? `Módulo ${result.reduction} es irreducible del mismo grado (y ${result.reduction} no divide al coeficiente director).`
            : `Grado ${degree} y sin raíces racionales.`
      : result.verdict === "reducible"
        ? `Tiene ${result.roots.length === 1 ? "una raíz racional" : "raíces racionales"}: x = ${result.roots.map((r) => fractionText(r.root)).join(", ")}.`
        : result.verdict === "unknown"
          ? "Sin raíces racionales, ni Eisenstein, ni reducción irreducible: podría ser producto de dos factores de grado ≥ 2."
          : "Un polinomio constante no es irreducible ni reducible."
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`f=${polyTex(F, poly)}\\in\\mathbb{Q}[x]`} />}
        label="Irreducibilidad en ℚ[x]"
        value={Q_VERDICTS[result.verdict]}
        detail={detail}
      />
      <StatGrid>
        <Stat label="Grado" value={degree} />
        <Stat label="Raíces racionales" value={result.rootsError ? "—" : result.roots.length} />
        <Stat label="Candidatos probados" value={result.candidates} />
      </StatGrid>
      {result.verdict !== "constant" && degree >= 1 && (
        <div className="space-y-2 rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Parte entera primitiva</h2>
          <MathBlock tex={`${polyTex(F, result.primitive.map((c) => ({ n: c, d: BigInt(1) })))}`} />
          {result.roots.length > 0 && (
            <>
              <h2 className="text-sm font-semibold">Raíces racionales y multiplicidades</h2>
              <MathBlock tex={result.roots.map((r) => `x=${fractionTex(r.root)}${r.multiplicity > 1 ? `\\ (\\times${r.multiplicity})` : ""}`).join(",\\quad ")} />
              <p className="text-sm text-muted-foreground">
                {cofactorDegree < 1
                  ? "f se descompone del todo en factores lineales."
                  : cofactorDegree <= 1 || ((cofactorDegree === 2 || cofactorDegree === 3) && !result.rootsError)
                    ? `Lo que queda tras sacar los factores lineales, ${polyText(F, result.cofactor)}, es irreducible (grado ${cofactorDegree}${cofactorDegree > 1 ? " sin raíces racionales" : ""}).`
                    : `Queda un factor de grado ${cofactorDegree} sin raíces racionales: ${polyText(F, result.cofactor)}. Hay que estudiarlo aparte.`}
              </p>
            </>
          )}
        </div>
      )}
      {degree >= 2 && (
        <DataTable
          caption="Pruebas que se aplican, en este orden"
          columns={["Prueba", "Resultado"]}
          rows={[
            {
              key: "roots",
              cells: [
                "Raíces racionales ±a/b (a | c₀, b | cₙ)",
                result.rootsError ?? (result.roots.length ? `sí: ${result.roots.map((r) => fractionText(r.root)).join(", ")}` : `ninguna (${result.candidates} candidatos)`),
              ],
            },
            { key: "deg", cells: ["Grado 2 o 3 sin raíces ⇒ irreducible", degree <= 3 ? (result.roots.length ? "no aplica" : "sí") : "no aplica"] },
            {
              key: "eis",
              cells: ["Criterio de Eisenstein (también tras x → x + c)", result.eisenstein ? `sí: p = ${result.eisenstein.prime}${result.eisenstein.shift !== 0 ? ` en ${shiftTex(result.eisenstein.shift)}` : ""}` : result.verdict === "irreducible" && !result.reduction && degree <= 3 ? "no hizo falta" : "no se cumple"],
            },
            { key: "mod", cells: ["Irreducible módulo un primo p ∤ cₙ", result.reduction ? `sí: p = ${result.reduction}` : result.verdict === "irreducible" && result.eisenstein ? "no hizo falta" : "ningún primo hasta 37"] },
          ]}
        />
      )}
      <Steps title="Cómo se hace a mano">
        <p>
          Por el lema de Gauss, f es irreducible en ℚ[x] si y solo si su parte primitiva lo es en ℤ[x]. Si tiene una raíz racional a/b (en lo más simple), entonces a divide
          al término independiente y b al coeficiente director: son pocos candidatos y se prueban todos.
        </p>
        <p>
          Con grado 2 o 3, reducible equivale a tener una raíz. Con grado mayor sirve el <strong>criterio de Eisenstein</strong>: si un primo p divide a todos los coeficientes
          salvo el director, no divide al director y p² no divide al término independiente, f es irreducible (a veces solo se ve tras sustituir x por x + c). También sirve la{" "}
          <strong>reducción módulo p</strong>: si p no divide al coeficiente director y f mod p es irreducible del mismo grado, f lo es en ℚ.
        </p>
        <p>
          Ninguna prueba es completa: x⁴ + 4 = (x² + 2x + 2)(x² − 2x + 2) no tiene raíces racionales, y es reducible módulo todo primo; por eso el resultado puede ser «no
          concluyente».
        </p>
      </Steps>
    </>
  )
}

function QuotientResults({ f, p }: { f: Poly<number>; p: number }) {
  const F = modField(p)
  const result = useMemo(() => quotientRing(f, p), [f, p])
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { n, elements, units, isField, irreducible } = result.value
  const modulus = trimP(F, f)
  const text = (poly: Poly<number>) => polyText(F, poly)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\mathbb{F}_{${p}}[x]/\\left(${polyTex(F, modulus)}\\right)`} />}
        label="¿Es un cuerpo?"
        value={isField ? `Sí: cuerpo de ${p ** n} elementos` : "No"}
        detail={
          isField
            ? `f es irreducible, así que (f) es maximal y el cociente es un cuerpo con ${p}^${n} = ${p ** n} elementos.`
            : `f es reducible: el cociente no es dominio. Tiene ${units} unidades de ${p ** n} elementos y ${p ** n - units - 1} divisores de cero.`
        }
      />
      <StatGrid>
        <Stat label="Elementos pⁿ" value={p ** n} />
        <Stat label="Unidades" value={units} />
        <Stat label="Divisores de cero" value={p ** n - units - 1} />
        <Stat label="f irreducible" value={irreducible ? "sí" : "no"} />
      </StatGrid>
      <DataTable
        caption="Los restos de grado < n, con mcd(r, f) y el inverso r⁻¹ módulo f (— si no existe)"
        columns={["Elemento r(x)", "mcd(r, f)", "Inverso r⁻¹"]}
        rows={elements.map((element, index) => ({
          key: index,
          highlighted: element.inverse === null && element.poly.length > 0,
          cells: [text(element.poly) || "0", element.poly.length ? text(element.gcd) : text(modulus), element.inverse ? text(element.inverse) : "—"],
        }))}
        moreLabel={`Ver los ${elements.length} elementos`}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          Los elementos de 𝔽ₚ[x]/(f) son los restos de dividir entre f: polinomios de grado menor que n = {n} con coeficientes en ℤ/{p}ℤ, en total p ⁿ = {p ** n}. Se suman y
          multiplican como polinomios y se reducen módulo f.
        </p>
        <p>
          r tiene inverso si y solo si mcd(r, f) = 1; entonces Bézout, u·r + v·f = 1, da r⁻¹ = u (mod f). El anillo es un cuerpo exactamente cuando f es irreducible, y
          entonces todo resto no nulo tiene inverso. Las filas resaltadas son los divisores de cero (mcd distinto de 1).
        </p>
      </Steps>
    </>
  )
}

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
import { parseInteger } from "@/lib/tools/discrete/modular"
import {
  complementSet,
  fractionInLocalization,
  fractionsEqual,
  localizeZ,
  localizeZn,
  MAX_GENERATOR,
  MAX_N,
  multiplicativeSet,
  type Generators,
} from "@/lib/tools/algebra/localization"
import { isPrime } from "@/lib/tools/algebra/zn"

const RINGS = [
  { value: "zn", label: "ℤ/nℤ" },
  { value: "z", label: "ℤ" },
] as const

const KINDS = [
  { value: "generated", label: "S generado por unos elementos" },
  { value: "complement", label: "S = A ∖ (p), el complemento de un primo" },
] as const

const DEFAULTS = { anillo: "zn", n: "12", s: "2", tipo: "generated", p: "2", a1: "3", s1: "1", a2: "0", s2: "1", num: "5", den: "12" }

function parseSmall(text: string, name: string, min: number, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim().replace("−", "-")
  if (!/^[+-]?\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un entero.` }
  const value = Number(clean)
  if (value < min || value > max) return { ok: false, error: `${name} tiene que estar entre ${min} y ${max}.` }
  return { ok: true, value }
}

function parseList(text: string): { ok: true; value: number[] } | { ok: false; error: string } {
  const pieces = text.split(/[,;\s]+/).filter((piece) => piece !== "")
  if (!pieces.length) return { ok: false, error: "Escribe al menos un elemento." }
  if (pieces.length > 8) return { ok: false, error: "Como mucho 8 generadores." }
  const value: number[] = []
  for (const piece of pieces) {
    const parsed = parseSmall(piece, `«${piece}»`, -MAX_GENERATOR, MAX_GENERATOR)
    if (!parsed.ok) return parsed
    value.push(parsed.value)
  }
  return { ok: true, value }
}

export function LocalizationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const ring = RINGS.some((r) => r.value === values.anillo) ? values.anillo : "zn"
  const kind = KINDS.some((k) => k.value === values.tipo) ? (values.tipo as "generated" | "complement") : "generated"
  const n = parseSmall(values.n, "n", 2, MAX_N)
  const elements = parseList(values.s)
  const p = parseSmall(values.p, "p", 2, MAX_GENERATOR)
  const pError = p.ok ? (!isPrime(p.value) ? `${p.value} no es primo.` : ring === "zn" && n.ok && n.value % p.value !== 0 ? `p tiene que dividir a n: (p) ha de ser un ideal de ℤ/${n.value}ℤ.` : null) : p.error
  const generators: Generators | null = kind === "generated" ? (elements.ok ? { kind, elements: elements.value } : null) : p.ok && !pError ? { kind, p: p.value } : null
  const generatorError = kind === "generated" ? (elements.ok ? zeroError(ring, elements.value) : elements.error) : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Anillo A" value={ring as "zn"} onChange={(v) => setValue("anillo", v)} options={RINGS} />
          {ring === "zn" && <NumberField label="n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint={`Entero de 2 a ${MAX_N}.`} />}
          <SelectField label="Sistema multiplicativo S" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          {kind === "generated" ? (
            <TextField label="Generadores de S" value={values.s} onChange={(v) => setValue("s", v)} error={generatorError} hint="Separados por comas. S son todos sus productos (y el 1): 2, 3 da {1, 2, 3, 4, 6, 8, 9…}." />
          ) : (
            <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={pError} hint="Se invierte todo lo que no está en (p): sale la localización en el ideal primo (p)." />
          )}
          {ring === "zn" ? (
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="a (de a/s)" value={values.a1} onChange={(v) => setValue("a1", v)} />
              <NumberField label="s ∈ S" value={values.s1} onChange={(v) => setValue("s1", v)} />
              <NumberField label="a′ (de a′/s′)" value={values.a2} onChange={(v) => setValue("a2", v)} />
              <NumberField label="s′ ∈ S" value={values.s2} onChange={(v) => setValue("s2", v)} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="¿a/b ∈ ℤS⁻¹? a" value={values.num} onChange={(v) => setValue("num", v)} />
              <NumberField label="b" value={values.den} onChange={(v) => setValue("den", v)} />
            </div>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {generators && !generatorError && (ring === "z" || n.ok) ? (
        ring === "zn" && n.ok ? (
          <ZnResults n={n.value} generators={generators} fractions={[values.a1, values.s1, values.a2, values.s2]} />
        ) : (
          <ZResults generators={generators} num={values.num} den={values.den} />
        )
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function zeroError(ring: string, elements: number[]): string | null {
  if (ring === "z" && elements.some((s) => s === 0)) return "0 ∈ S haría que ℤS⁻¹ fuese el anillo nulo: quita el 0."
  return null
}

const Zn = (n: number) => `\\mathbb{Z}/${n}\\mathbb{Z}`
const listS = (generators: Generators) => (generators.kind === "generated" ? `\\{${generators.elements.join(",")}\\}` : `\\mathbb{Z}\\setminus(${generators.p})`)

function ZnResults({ n, generators, fractions }: { n: number; generators: Generators; fractions: string[] }) {
  const info = useMemo(() => localizeZn(n, generators), [n, generators])
  const set = useMemo(() => (generators.kind === "generated" ? multiplicativeSet(n, generators.elements) : complementSet(n, generators.p)), [n, generators])
  const [a1, s1, a2, s2] = fractions.map((x) => parseSmall(x, "El dato", -1e9, 1e9))
  const sInSet = (s: number) => set.includes(((s % n) + n) % n)
  const fractionsOk = a1.ok && s1.ok && a2.ok && s2.ok
  const equality = fractionsOk && sInSet(s1.value) && sInSet(s2.value) ? fractionsEqual(n, set, a1.value, s1.value, a2.value, s2.value) : null
  const isZeroRing = info.d === 1
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`A=${Zn(n)},\\quad S=${generators.kind === "generated" ? `\\langle ${generators.elements.join(",")}\\rangle` : listS(generators)}`} />}
        label="Anillo de fracciones AS⁻¹"
        value={<MathBlock display={false} tex={isZeroRing ? "0" : `AS^{-1}\\cong ${Zn(info.d)}`} />}
        detail={
          isZeroRing
            ? "Todos los primos de n dividen a algún elemento de S: al invertirlos, 1 = 0 y el anillo es el nulo."
            : `Sobreviven ${info.surviving.map(({ p, e }) => (e === 1 ? p : `${p}^${e}`)).join(" · ")} (los primos que no dividen a ningún elemento de S): AS⁻¹ ≅ ${info.surviving.length > 1 ? `${info.surviving.map(({ p, e }) => `ℤ/${p ** e}ℤ`).join(" × ")} ≅ ` : ""}ℤ/${info.d}ℤ.`
        }
      />
      <StatGrid>
        <Stat label="|AS⁻¹| = d" value={info.d} />
        <Stat label="ker(A → AS⁻¹) = (d)" value={`(${info.kernelGenerator}), ${info.kernelSize} elementos`} />
        <Stat label="Elementos de S en ℤ/nℤ" value={info.setSize} />
        <Stat label="¿0 ∈ S?" value={info.zeroInS ? "Sí: AS⁻¹ = 0" : "No"} />
      </StatGrid>
      <DataTable
        caption="Primos de n: qué les pasa al localizar (los ideales primos de AS⁻¹ son los (p) con (p) ∩ S = ∅)"
        columns={["Primo p", "Componente ℤ/pᵉℤ", "¿Sobrevive?", "Motivo"]}
        rows={info.factors.map(({ p, e }) => {
          const dies = info.dying.find((x) => x.prime.p === p)
          return {
            key: p,
            highlighted: !dies,
            cells: [
              p,
              `ℤ/${p ** e}ℤ`,
              dies ? "No" : "Sí",
              dies ? (dies.killedBy === -1 ? `p ≠ ${(generators as { p: number }).p}: los elementos que (p) no contiene incluyen múltiplos de ${p}` : `${dies.killedBy} es múltiplo de ${p}: nilpotente en esa componente, al invertirlo se anula`) : "ningún elemento de S es múltiplo de p: todos son unidades ahí",
            ],
          }
        })}
      />
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">¿Es a/s = a′/s′ en AS⁻¹?</h2>
        {equality ? (
          <>
            <MathBlock tex={`\\frac{${a1.ok ? a1.value : ""}}{${s1.ok ? s1.value : ""}}\\ ${equality.equal ? "=" : "\\neq"}\\ \\frac{${a2.ok ? a2.value : ""}}{${s2.ok ? s2.value : ""}}`} />
            <p className="text-sm text-muted-foreground">
              Hay que buscar t ∈ S con t·(a·s′ − a′·s) = 0. Aquí a·s′ − a′·s ≡ {equality.cross} (mod {n}).{" "}
              {equality.equal ? (
                <>
                  Vale <span className="font-medium">t = {equality.witness}</span> ∈ S: t · {equality.cross} ≡ 0, así que son iguales.
                </>
              ) : (
                "Ningún t ∈ S lo anula: son fracciones distintas."
              )}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Los denominadores tienen que ser elementos de S (mod {n}); con los datos de la izquierda no lo son o hay un dato mal escrito.</p>
        )}
      </div>
      <Steps title="Ver S y la definición">
        <p className="text-sm text-muted-foreground">
          a/s = a′/s′ ⇔ ∃ t ∈ S : t(as′ − a′s) = 0. Por eso a/1 = 0 si y solo si algún t ∈ S cumple t·a = 0: el núcleo es {"{"}a : ∃ s ∈ S, sa = 0{"}"} = (d).
        </p>
        <p className="text-sm break-words text-muted-foreground">
          S en ℤ/{n}ℤ = {"{"}
          {set.length > 60 ? `${set.slice(0, 60).join(", ")}, … (${set.length} elementos)` : set.join(", ")}
          {"}"}.
        </p>
      </Steps>
    </>
  )
}

function ZResults({ generators, num, den }: { generators: Generators; num: string; den: string }) {
  const info = useMemo(() => localizeZ(generators), [generators])
  const a = parseInteger(num, "a")
  const b = parseInteger(den, "b")
  const zeroDen = b.ok && b.value === BigInt(0)
  const test = a.ok && b.ok && !zeroDen ? fractionInLocalization(a.value, b.value, generators) : null
  const radicalTex = info.radical ?? 1
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`A=\\mathbb{Z},\\quad S=${generators.kind === "generated" ? `\\langle ${generators.elements.join(",")}\\rangle` : listS(generators)}`} />}
        label="Anillo de fracciones ℤS⁻¹ ⊆ ℚ"
        value={<MathBlock display={false} tex={generators.kind === "generated" ? `\\mathbb{Z}\\left[\\tfrac{1}{${radicalTex}}\\right]` : `\\mathbb{Z}_{(${generators.p})}`} />}
        detail={
          generators.kind === "generated"
            ? `Son las fracciones a/b cuyo denominador solo tiene los primos ${info.denominatorPrimes.join(", ")} (los que dividen a algún elemento de S).`
            : `Son las fracciones a/b con p = ${generators.p} ∤ b: un anillo local con un único ideal maximal, pℤ₍ₚ₎.`
        }
      />
      <StatGrid>
        <Stat label="Primos que se pueden invertir" value={generators.kind === "generated" ? info.denominatorPrimes.join(", ") : `todos menos ${generators.p}`} />
        <Stat label="Ideales primos de ℤS⁻¹" value={`(0)${info.survivingPrimes.length ? " y " + info.survivingPrimes.slice(0, 8).map((p) => `(${p})`).join(", ") + (info.survivingPrimes.length > 8 ? "…" : "") : ""}`} />
      </StatGrid>
      <DataTable
        caption={`Primos hasta ${info.limit} y su destino: (p) sigue siendo primo en ℤS⁻¹ si y solo si (p) ∩ S = ∅`}
        columns={["Primo p", "¿Aparece en los denominadores?", "(p)ℤS⁻¹"]}
        rows={primesTable(info).map((p) => ({ key: p.p, cells: [p.p, p.inDenominator ? "Sí" : "No", p.inDenominator ? "= ℤS⁻¹ (p es una unidad)" : "ideal primo de ℤS⁻¹"] }))}
        moreLabel="Ver todos los primos"
      />
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">¿Está a/b en ℤS⁻¹?</h2>
        {test ? (
          <>
            <MathBlock tex={`\\frac{${String(a.ok ? a.value : "")}}{${String(b.ok ? b.value : "")}}=\\frac{${String(test.reduced.n)}}{${String(test.reduced.d)}}\\ ${test.inside ? "\\in" : "\\notin"}\\ \\mathbb{Z}S^{-1}`} />
            <p className="text-sm text-muted-foreground">
              {test.inside ? "Reducida, el denominador solo lleva primos permitidos." : test.offending.length ? `En el denominador queda ${test.offending.join(", ")}, que no se puede invertir con este S.` : "El denominador es demasiado grande para factorizarlo aquí."}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Escribe un numerador y un denominador (distinto de 0) para comprobarlo.</p>
        )}
      </div>
    </>
  )
}

function primesTable(info: ReturnType<typeof localizeZ>) {
  const primes = [...new Set([...info.dyingPrimes, ...info.survivingPrimes, ...info.denominatorPrimes])].sort((x, y) => x - y).filter((p) => p <= info.limit)
  return primes.map((p) => ({ p, inDenominator: info.denominatorPrimes.includes(p) }))
}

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
import {
  classify,
  generatorOf,
  idealOperations,
  integerDomain,
  MAX_GENERATORS,
  MAX_P,
  membership,
  modularDomain,
  parseGenerators,
  rationalDomain,
  type Domain,
} from "@/lib/tools/algebra/ideals"
import { isPrime } from "@/lib/tools/algebra/zn"

const RINGS = [
  { value: "z", label: "ℤ (enteros)" },
  { value: "q", label: "ℚ[X]" },
  { value: "p", label: "𝔽ₚ[X] (p primo)" },
] as const

type RingKind = (typeof RINGS)[number]["value"]

const DEFAULTS_BY_RING: Record<RingKind, { i: string; j: string; x: string }> = {
  z: { i: "12, 18", j: "20", x: "42" },
  q: { i: "x^2 - 1", j: "x^2 + 2x + 1", x: "x^3 - x" },
  p: { i: "x^2 + 1", j: "x^3 + x", x: "x^4 + 1" },
}

const DEFAULTS = { anillo: "z", p: "2", i: DEFAULTS_BY_RING.z.i, j: DEFAULTS_BY_RING.z.j, x: DEFAULTS_BY_RING.z.x }

export function IdealsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const ringKind: RingKind = RINGS.some((r) => r.value === values.anillo) ? (values.anillo as RingKind) : "z"
  const p = (() => {
    const clean = values.p.trim()
    if (!/^\d+$/.test(clean)) return { ok: false as const, error: "p tiene que ser un número primo." }
    const value = Number(clean)
    if (value > MAX_P) return { ok: false as const, error: `p no puede pasar de ${MAX_P}.` }
    if (!isPrime(value)) return { ok: false as const, error: `${value} no es primo.` }
    return { ok: true as const, value }
  })()
  const D = useMemo<Domain<unknown> | null>(
    () => (ringKind === "z" ? (integerDomain as Domain<unknown>) : ringKind === "q" ? (rationalDomain as Domain<unknown>) : p.ok ? (modularDomain(p.value) as Domain<unknown>) : null),
    [ringKind, p.ok, p.ok ? p.value : 0],
  )
  const gensI = D ? parseGenerators(D, values.i, "I") : null
  const gensJ = D ? parseGenerators(D, values.j, "J") : null
  const xParsed = D && values.x.trim() !== "" ? D.parse(values.x, "x") : null
  const separatorHint = ringKind === "z" ? "Separa los generadores con comas: 12, 18." : "Separa los generadores con punto y coma: x^2 - 1; x^3 - x."
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField
            label="Anillo A"
            value={ringKind}
            onChange={(v) => {
              setValue("anillo", v)
              setValue("i", DEFAULTS_BY_RING[v].i)
              setValue("j", DEFAULTS_BY_RING[v].j)
              setValue("x", DEFAULTS_BY_RING[v].x)
            }}
            options={RINGS}
          />
          {ringKind === "p" && <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint={`Primo de hasta ${MAX_P}.`} />}
          <TextField label="Ideal I = (generadores)" value={values.i} onChange={(v) => setValue("i", v)} error={gensI && !gensI.ok ? gensI.error : null} hint={`${separatorHint} Hasta ${MAX_GENERATORS}.`} />
          <TextField label="Ideal J = (generadores)" value={values.j} onChange={(v) => setValue("j", v)} error={gensJ && !gensJ.ok ? gensJ.error : null} />
          <TextField label="Un elemento x (opcional)" value={values.x} onChange={(v) => setValue("x", v)} error={xParsed && !xParsed.ok ? xParsed.error : null} hint="Dice si x ∈ I, x ∈ J y por qué factor se escribe." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {D && gensI?.ok && gensJ?.ok && (!xParsed || xParsed.ok) ? <Results D={D} gensI={gensI.value} gensJ={gensJ.value} x={xParsed?.ok ? xParsed.value : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ D, gensI, gensJ, x }: { D: Domain<unknown>; gensI: unknown[]; gensJ: unknown[]; x: unknown | null }) {
  const gi = generatorOf(D, gensI)
  const gj = generatorOf(D, gensJ)
  const a = gi.generator
  const b = gj.generator
  const ops = idealOperations(D, a, b)
  const t = (v: unknown) => D.tex_(v)
  const principal = (v: unknown) => `(${t(v)})`
  const radicalCell = (r: { value: unknown } | { error: string }) => ("value" in r ? <MathBlock display={false} tex={principal(r.value)} /> : <span className="text-muted-foreground">{r.error}</span>)
  const rows: { key: string; label: string; generator: unknown | null; cell?: React.ReactNode }[] = [
    { key: "I", label: "I", generator: a },
    { key: "J", label: "J", generator: b },
    { key: "sum", label: "I + J = (mcd)", generator: ops.sum.gcd },
    { key: "int", label: "I ∩ J = (mcm)", generator: ops.intersection },
    { key: "prod", label: "I · J = (ab)", generator: ops.product },
    { key: "ij", label: "(I : J) = (a / mcd)", generator: ops.colonIJ },
    { key: "ji", label: "(J : I)", generator: ops.colonJI },
  ]
  const inclusionText =
    ops.inclusion === "equal" ? "I = J (generan lo mismo)." : ops.inclusion === "i-in-j" ? "I ⊆ J: el generador de J divide al de I." : ops.inclusion === "j-in-i" ? "J ⊆ I: el generador de I divide al de J." : "Ninguno contiene al otro."
  const quotient = (v: unknown) => D.quotient(v)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\text{En }${D.tex}:\\quad I=${principal(a)},\\quad J=${principal(b)}`} />}
        label="I + J"
        value={<MathBlock display={false} tex={principal(ops.sum.gcd)} />}
        detail={
          ops.comaximal ? (
            <>
              <span className="font-medium">I y J son comaximales</span> (I + J = A): el mcd es una unidad y hay una identidad de Bézout con 1.
            </>
          ) : (
            "El mcd no es una unidad, así que I + J ≠ A: I y J no son comaximales."
          )
        }
      />
      <StatGrid>
        <Stat label="Inclusión" value={inclusionText} />
        <Stat label="Comaximales (I + J = A)" value={ops.comaximal ? "Sí" : "No"} />
        <Stat label="¿I ∩ J = I·J?" value={D.equals(ops.intersection, ops.product) ? "Sí (mcd unidad)" : "No"} />
      </StatGrid>
      <DataTable
        caption="Ideales obtenidos: generador y tipo"
        columns={["Ideal", "Generador", "Tipo y cociente A/(g)"]}
        rows={[
          ...rows.map(({ key, label, generator }) => {
            const info = classify(D, generator)
            const q = quotient(generator)
            return {
              key,
              highlighted: key === "sum",
              cells: [
                label,
                <MathBlock key={`${key}-g`} display={false} tex={principal(generator)} />,
                <span key={`${key}-t`} className="block text-left">
                  {info.label}. {q.description}; {q.size === "infinitos" ? "infinitos elementos" : `${q.size} elementos`}.
                </span>,
              ],
            }
          }),
          { key: "rI", cells: ["√I (radical)", radicalCell(ops.radicalI), "Intersección de los primos que contienen a I."] },
          { key: "rJ", cells: ["√J (radical)", radicalCell(ops.radicalJ), "Intersección de los primos que contienen a J."] },
        ]}
      />
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Identidad de Bézout de I + J</h2>
        <MathBlock tex={`\\left(${t(ops.sum.u)}\\right)\\left(${t(a)}\\right)+\\left(${t(ops.sum.v)}\\right)\\left(${t(b)}\\right)=${t(ops.sum.gcd)}`} />
        <p className="text-sm text-muted-foreground">
          {ops.comaximal ? "Como el mcd es una unidad, 1 ∈ I + J, que es la definición de ideales comaximales (y lo que pide el teorema chino de los restos)." : "Todo elemento de I + J es de la forma ua + vb, y es un múltiplo del mcd."}
        </p>
      </div>
      {x !== null && <MembershipCard D={D} a={a} b={b} x={x} />}
      <Steps title="Ver cómo se obtiene el generador de cada ideal">
        {[
          { name: "I", generators: gensI, result: gi },
          { name: "J", generators: gensJ, result: gj },
        ].map(({ name, generators, result }) => (
          <div key={name} className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {name} = ({generators.map((g) => D.text(g)).join(", ")}). Un ideal de ℤ o de K[X] es principal y su generador es el mcd de los generadores:
            </p>
            <MathBlock
              tex={`\\begin{aligned}${result.steps.map((step, i) => `\\gcd\\left(${i === 0 ? "0" : t(step.from)},\\ ${t(step.with)}\\right)&=${t(step.result)}`).join("\\\\")}\\end{aligned}`}
            />
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          Para los ideales principales (a) y (b): (a) + (b) = (mcd(a, b)), (a) ∩ (b) = (mcm(a, b)) y (a)(b) = (ab). El cociente (I : J) = {"{"}x : xJ ⊆ I{"}"} = (a / mcd(a, b)), y √(a) es el producto de los irreducibles de a, sin repetir.
        </p>
      </Steps>
    </>
  )
}

function MembershipCard({ D, a, b, x }: { D: Domain<unknown>; a: unknown; b: unknown; x: unknown }) {
  const inI = membership(D, a, x)
  const inJ = membership(D, b, x)
  const t = (v: unknown) => D.tex_(v)
  const line = (name: string, g: unknown, m: { member: boolean; cofactor: unknown | null }) =>
    m.member ? (
      <li key={name}>
        <span className="font-medium">x ∈ {name}</span>: <MathBlock display={false} tex={`${t(x)}=\\left(${t(g)}\\right)\\left(${t(m.cofactor)}\\right)`} />.
      </li>
    ) : (
      <li key={name}>
        <span className="font-medium">x ∉ {name}</span>: el generador <MathBlock display={false} tex={t(g)} /> no divide a x.
      </li>
    )
  return (
    <div className="rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">
        Pertenencia de <MathBlock display={false} tex={`x=${t(x)}`} />
      </h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {line("I", a, inI)}
        {line("J", b, inJ)}
      </ul>
    </div>
  )
}

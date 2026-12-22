"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { addP, divmodP, factorFp, gcdExtP, modField, parsePolynomial, polyTex, polyText, subP, type Poly } from "@/lib/tools/algebra/poly-ring"
import { factorize, isPrime, primePowerTex } from "@/lib/tools/algebra/zn"
import { irreducibles, isIrreducible, mulMod, orderOfX, powMod, primitiveChecks } from "@/lib/tools/crypto/gf"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "cuerpo", label: "Construir el cuerpo con f(x)" },
  { value: "lista", label: "Polinomios primitivos de grado n" },
] as const

const DEFAULTS = { vista: "cuerpo", p: "2", f: "x^4 + x + 1", a: "x^3 + x", b: "x^2 + 1", n: "4" }
const MAX_ELEMENTS = 1024

export function FiniteFieldTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = values.vista === "lista" ? "lista" : "cuerpo"
  const parsedP = parseIntegerIn(values.p, "p", 2, 31)
  const p = parsedP.ok && !isPrime(parsedP.value) ? ({ ok: false, error: `${parsedP.value} no es primo.` } as const) : parsedP
  const n = parseIntegerIn(values.n, "El grado", 1, 10)
  const F = p.ok ? modField(p.value) : null
  const f = F ? parsePolynomial(F, values.f, "f(x)") : null
  const a = F ? parsePolynomial(F, values.a, "a(x)") : null
  const b = F ? parsePolynomial(F, values.b, "b(x)") : null
  const tooBig = p.ok && n.ok && p.value ** n.value > MAX_ELEMENTS ? `pⁿ no puede pasar de ${MAX_ELEMENTS}: baja el grado o el primo.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué hacer" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} />
          {view === "lista" ? (
            <NumberField label="Grado n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? tooBig : n.error} />
          ) : (
            <>
              <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={f && !f.ok ? f.error : null} hint="El polinomio con el que se reduce. El del AES es x^8 + x^4 + x^3 + x + 1." />
              <TextField label="a(x)" value={values.a} onChange={(v) => setValue("a", v)} error={a && !a.ok ? a.error : null} />
              <TextField label="b(x)" value={values.b} onChange={(v) => setValue("b", v)} error={b && !b.ok ? b.error : null} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "lista" && p.ok && n.ok && !tooBig ? (
        <ListResults p={p.value} n={n.value} />
      ) : view === "cuerpo" && p.ok && f?.ok && a?.ok && b?.ok ? (
        <FieldResults p={p.value} f={f.value} a={a.value} b={b.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function FieldResults({ p, f: raw, a, b }: { p: number; f: Poly<number>; a: Poly<number>; b: Poly<number> }) {
  const F = modField(p)
  const n = raw.length - 1
  const size = p ** Math.max(n, 0)
  const result = useMemo(() => {
    const K = modField(p)
    if (n < 1 || size > MAX_ELEMENTS) return null
    const f = raw.map((c) => K.div(c, raw[n]))
    const irreducible = isIrreducible(f, p)
    const order = irreducible && f[0] !== 0 ? orderOfX(f, p) : null
    const powers: Poly<number>[] = []
    let element: Poly<number> = divmodP(K, [1], f).remainder
    for (let k = 0; order !== null && k < order; k++) {
      powers.push(element)
      element = mulMod(element, [0, 1], f, p)
    }
    const factors = irreducible ? null : factorFp(f, p)
    return { f, irreducible, order, powers, checks: order === null ? [] : primitiveChecks(f, p), factors }
  }, [p, raw, n, size])
  if (n < 1) return <InvalidNotice>f(x) tiene que tener grado al menos 1.</InvalidNotice>
  if (!result) return <InvalidNotice>El cuerpo tendría {p}^{n} elementos: el máximo es {MAX_ELEMENTS}.</InvalidNotice>
  const { f, irreducible, order, powers, checks, factors } = result
  const tex = (q: Poly<number>) => polyTex(F, q)
  const total = size - 1
  const primitive = order === total
  if (!irreducible) {
    return (
      <>
        <ResultCard statement={<MathBlock tex={`f=${tex(f)}\\in(\\mathbb{Z}/${p}\\mathbb{Z})[x]`} />} label="¿Da un cuerpo finito?" value="No: f es reducible" detail="Los restos módulo f forman un anillo con divisores de cero, así que hay elementos no nulos sin inverso." />
        {factors?.ok && (
          <Panel title="Factorización">
            <MathBlock tex={`f=${factors.value.factors.map((x) => `\\left(${tex(x.poly)}\\right)${x.multiplicity > 1 ? `^{${x.multiplicity}}` : ""}`).join("")}`} />
          </Panel>
        )}
      </>
    )
  }
  const ra = divmodP(F, a, f).remainder
  const rb = divmodP(F, b, f).remainder
  const inverse = rb.length ? divmodP(F, gcdExtP(F, rb, f).u, f).remainder : null
  const log = (q: Poly<number>) => powers.findIndex((x) => x.length === q.length && x.every((c, i) => c === q[i]))
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\mathbb{F}_{${size}}=(\\mathbb{Z}/${p}\\mathbb{Z})[x]\\,/\\,(${tex(f)})`} />}
        label={`f es irreducible y x tiene orden ${order ?? "—"}`}
        value={order === null ? "Irreducible" : primitive ? "Primitivo" : "Irreducible no primitivo"}
        detail={order === null ? "Con f = x la clase de x es 0 y no tiene orden." : primitive ? `x genera los ${total} elementos no nulos.` : `Las potencias de x solo recorren ${order} de los ${total} elementos no nulos.`}
      />
      <StatGrid>
        <Stat label="Elementos" value={size} />
        <Stat label="Orden de x" value={order ?? "—"} />
        <Stat label="pⁿ − 1" value={total > 1 ? <MathBlock display={false} tex={`${total}=${primePowerTex(factorize(total))}`} /> : total} />
      </StatGrid>
      <Panel title="Operaciones en el cuerpo">
        <MathBlock tex={`a=${tex(ra)},\\qquad b=${tex(rb)}`} />
        <MathBlock tex={`a+b=${tex(addP(F, ra, rb))},\\qquad a-b=${tex(subP(F, ra, rb))}`} />
        <MathBlock tex={`a\\cdot b=${tex(mulMod(ra, rb, f, p))}`} />
        {inverse ? <MathBlock tex={`b^{-1}=${tex(inverse)},\\qquad a\\cdot b^{-1}=${tex(mulMod(ra, inverse, f, p))}`} /> : <p className="text-sm text-muted-foreground">b es 0: no tiene inverso.</p>}
        {primitive && ra.length > 0 && rb.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Con logaritmos: a = x^{log(ra)} y b = x^{log(rb)}, así que a·b = x^{(log(ra) + log(rb)) % total}.
          </p>
        )}
      </Panel>
      {checks.length > 0 && (
        <DataTable
          caption={`Criterio de primitividad: x^((pⁿ−1)/q) ≠ 1 para cada primo q que divide a ${total}`}
          columns={["Primo q", "Exponente", "x^exponente mod f", "¿Es 1?"]}
          rows={checks.map((c) => {
            const one = c.value.length === 1 && c.value[0] === 1
            return { key: c.prime, highlighted: one, cells: [String(c.prime), String(c.exponent), <Mono key="v">{polyText(F, c.value)}</Mono>, one ? "Sí: no es primitivo" : "No"] }
          })}
        />
      )}
      {powers.length > 0 && (
        <DataTable
          caption="Potencias de x módulo f, hasta volver a 1"
          columns={["k", "xᵏ", "Coeficientes (de mayor a menor)"]}
          rows={powers.map((q, k) => ({ key: k, cells: [String(k), <Mono key="p">{polyText(F, q)}</Mono>, <Mono key="c">{Array.from({ length: n }, (_, i) => q[n - 1 - i] ?? 0).join(p > 10 ? " " : "")}</Mono>] }))}
          moreLabel={`Ver las ${powers.length} potencias`}
        />
      )}
      <Steps title="Cómo se hace a mano">
        <p>Se opera con polinomios de grado menor que n y, cuando un producto se pasa de grado, se divide entre f y se toma el resto. Como f = 0 en el cuerpo, basta sustituir xⁿ por el resto de los términos cambiados de signo.</p>
        <p>El inverso sale de la identidad de Bézout: si u·b + v·f = 1, entonces u es el inverso de b.</p>
        <p>
          Para la primitividad no hace falta calcular todas las potencias. El orden de x divide a pⁿ − 1 = {total}, así que basta comprobar los exponentes {total}/q
          {n > 1 && checks[0] ? `: por ejemplo, x^${checks[0].exponent} = ${polyText(F, powMod([0, 1], checks[0].exponent, f, p))}.` : "."}
        </p>
      </Steps>
    </>
  )
}

function ListResults({ p, n }: { p: number; n: number }) {
  const list = useMemo(() => irreducibles(p, n), [p, n])
  const F = modField(p)
  const primitive = list.filter((f) => f.primitive).length
  return (
    <>
      <ResultCard label={`Polinomios primitivos mónicos de grado ${n} sobre ℤ/${p}ℤ`} value={primitive} detail={`Son φ(${p}^${n} − 1)/${n}. Hay ${list.length} irreducibles en total.`} />
      <DataTable
        caption="Todos los irreducibles mónicos (resaltados, los primitivos)"
        columns={["f(x)", "Orden de x", "Primitivo"]}
        rows={list.map((f) => ({ key: f.poly.join(), highlighted: f.primitive && list.length <= 12, cells: [<Mono key="f">{polyText(F, f.poly)}</Mono>, f.order || "—", f.primitive ? "Sí" : "No"] }))}
        moreLabel={`Ver los ${list.length} polinomios`}
      />
      <Steps title="De dónde sale el número">
        <p>
          El grupo de los elementos no nulos es cíclico de orden pⁿ − 1 = {p ** n - 1}, así que tiene φ({p ** n - 1}) generadores. Cada polinomio primitivo tiene n raíces, todas generadoras, y por eso se divide entre n.
        </p>
      </Steps>
    </>
  )
}

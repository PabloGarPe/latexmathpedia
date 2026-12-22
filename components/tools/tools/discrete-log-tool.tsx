"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { babyGiant, bruteForce, dlogProblem, MAX_BRUTE, MAX_DLOG_MODULUS, pohligHellman, rhoLog, type Problem } from "@/lib/tools/crypto/dlog"
import { isProbablePrime, parseBig } from "@/lib/tools/crypto/primes"

const METHODS = [
  { value: "enano", label: "Paso enano-paso gigante" },
  { value: "bruta", label: "Fuerza bruta" },
  { value: "rho", label: "ρ de Pollard" },
  { value: "pohlig", label: "Pohlig-Hellman" },
] as const
type Method = (typeof METHODS)[number]["value"]
const DEFAULTS = { metodo: "enano", p: "97", g: "5", h: "37" }
const ONE = BigInt(1)

export function DiscreteLogTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method = METHODS.find((m) => m.value === values.metodo)?.value ?? "enano"
  const p = parseBig(values.p, "p", BigInt(3), MAX_DLOG_MODULUS)
  const prime = p.ok && isProbablePrime(p.value)
  const top = p.ok ? p.value - ONE : ONE
  const g = parseBig(values.g, "g", BigInt(2), top)
  const h = parseBig(values.h, "r", ONE, top)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Método" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={!p.ok ? p.error : prime ? null : "p no es primo."} hint="Hasta 10 000 000 000." />
          <NumberField label="Base g" value={values.g} onChange={(v) => setValue("g", v)} error={g.ok ? null : g.error} />
          <NumberField label="Número r" value={values.h} onChange={(v) => setValue("h", v)} error={h.ok ? null : h.error} hint="Se busca x con gˣ = r módulo p." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {p.ok && prime && g.ok && h.ok ? <Results method={method} p={p.value} g={g.value} h={h.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function solve(method: Method, problem: Problem) {
  if (method === "bruta") return { method, run: bruteForce(problem) }
  if (method === "rho") return { method, run: rhoLog(problem) }
  if (method === "pohlig") return { method, run: pohligHellman(problem) }
  return { method: "enano" as const, run: babyGiant(problem) }
}

function Results({ method, p, g, h }: { method: Method; p: bigint; g: bigint; h: bigint }) {
  const { prepared, solved } = useMemo(() => {
    const prepared = dlogProblem(p, g, h)
    return { prepared, solved: prepared?.solvable ? solve(method, prepared.problem) : null }
  }, [method, p, g, h])
  if (!prepared) return <InvalidNotice>No se ha podido factorizar p − 1.</InvalidNotice>
  const { order, factors } = prepared.problem
  const statement = <MathBlock tex={`${g}^x\\equiv ${h}\\pmod{${p}}`} />
  if (!solved) return <ResultCard statement={statement} label="Logaritmo discreto" value="No existe" detail={`${h} no es una potencia de ${g}: g tiene orden ${order} y r elevado a ${order} no da 1.`} />
  const x = solved.run?.x ?? null
  const steps = solved.run?.steps ?? 0
  return (
    <>
      <ResultCard
        statement={statement}
        label={`x = Dlog${"\u2009"}(${h}) en base ${g}`}
        value={x === null ? "No encontrado" : String(x)}
        detail={x === null ? (method === "bruta" ? `No aparece en las primeras ${MAX_BRUTE.toLocaleString("es-ES")} potencias: usa otro método.` : "El paseo aleatorio no ha dado una relación útil: usa otro método.") : `Único módulo ${order}, el orden de g. ${order === p - ONE ? "g es raíz primitiva." : "g no es raíz primitiva."}`}
      />
      <StatGrid>
        <Stat label="Orden de g" value={<MathBlock display={false} tex={`${order}${factors.length ? `=${factors.map((f) => `${f.p}${f.e > 1 ? `^{${f.e}}` : ""}`).join("\\cdot ")}` : ""}`} />} />
        <Stat label="Operaciones de este método" value={steps.toLocaleString("es-ES")} />
        <Stat label="√orden" value={Math.ceil(Math.sqrt(Number(order))).toLocaleString("es-ES")} />
      </StatGrid>
      {solved.method === "bruta" && (
        <>
          <DataTable caption="Potencias de g hasta dar con r" columns={["i", "gⁱ mod p"]} rows={solved.run.powers.map((v, i) => ({ key: i, highlighted: v === h, cells: [i, String(v)] }))} moreLabel={`Ver ${solved.run.powers.length} potencias`} />
          <Steps title="Coste"><p>Hay que probar del orden de n potencias, con n el orden de g: O(2ᵇ) si p tiene b bits. Solo vale para números pequeños.</p></Steps>
        </>
      )}
      {solved.method === "enano" && (
        <>
          <DataTable caption={`Paso enano: gʲ para j < m = ${solved.run.m}`} columns={["j", "gʲ mod p"]} rows={solved.run.baby.map((b) => ({ key: b.j, highlighted: b.j === solved.run.match?.j, cells: [b.j, String(b.value)] }))} moreLabel={`Ver ${solved.run.baby.length} pasos`} />
          <DataTable caption={`Paso gigante: r·(g⁻ᵐ)ⁱ, con g⁻ᵐ = ${solved.run.factor}, hasta dar con un número de la tabla anterior`} columns={["i", "r·g⁻ᵐⁱ mod p"]} rows={solved.run.giant.map((b) => ({ key: b.i, highlighted: b.i === solved.run.match?.i, cells: [b.i, String(b.value)] }))} moreLabel={`Ver ${solved.run.giant.length} pasos`} />
          <Steps title="Por qué funciona">
            <p>Se escribe x = i·m + j con m = ⌈√n⌉ y 0 ≤ j &lt; m. De gˣ = r sale r·(g⁻ᵐ)ⁱ = gʲ: se guardan los gʲ y se recorren los i hasta que coincidan.</p>
            {solved.run.match && <p>Aquí i = {solved.run.match.i} y j = {solved.run.match.j}: x = {solved.run.match.i}·{solved.run.m} + {solved.run.match.j} = {String(x)}.</p>}
            <p>Cuesta O(√n) operaciones, pero también guardar √n números: con primos de 2048 bits no cabe en ninguna memoria.</p>
          </Steps>
        </>
      )}
      {solved.method === "rho" && (
        <>
          <DataTable
            caption="Paseo de la tortuga (xᵢ = gᵃrᵇ) y la liebre, que va al doble de velocidad"
            columns={["Paso", "Tortuga", "a, b", "Liebre", "A, B"]}
            rows={solved.run.rows.map((r) => ({ key: r.i, highlighted: r.x === r.X, cells: [r.i, String(r.x), <Mono key="a">{`${r.a}, ${r.b}`}</Mono>, String(r.X), <Mono key="b">{`${r.A}, ${r.B}`}</Mono>] }))}
            moreLabel={`Ver ${solved.run.rows.length} pasos`}
          />
          <Steps title="Del choque a la solución">
            <p>Cuando coinciden, gᵃrᵇ = gᴬrᴮ, y como r = gˣ, (b − B)·x ≡ A − a módulo el orden de g.</p>
            {solved.run.congruence && <MathBlock tex={`${solved.run.congruence.left}\\,x\\equiv ${solved.run.congruence.right}\\pmod{${order}},\\qquad \\operatorname{mcd}=${solved.run.congruence.d}`} />}
            <p>Si el mcd no es 1 hay varias soluciones y se prueban todas. Cuesta O(√n), como el anterior, pero sin guardar nada.</p>
          </Steps>
        </>
      )}
      {solved.method === "pohlig" && solved.run && (
        <>
          <DataTable
            caption="x módulo cada potencia de primo del orden, cifra a cifra en base q"
            columns={["Módulo", "Generador de orden q", "Cifras (de menor a mayor)", "x módulo"]}
            rows={solved.run.rows.map((r) => ({ key: String(r.modulus), cells: [`${r.q}${r.e > 1 ? `^${r.e}` : ""} = ${r.modulus}`, String(r.gamma), <Mono key="d">{r.digits.join(", ")}</Mono>, String(r.residue)] }))}
          />
          <Steps title="Cuándo es peligroso">
            <p>El problema se parte en uno pequeño por cada primo que divide al orden de g, y las soluciones se juntan con el teorema chino del resto. El coste lo marca el mayor de esos primos, no el tamaño de p.</p>
            <p>Por eso se usan primos seguros, p = 2q + 1 con q primo: entonces el método no ayuda. Prueba con p = 6865663703 y g = 2, que lo es, y compáralo con p = 9999999967.</p>
          </Steps>
        </>
      )}
    </>
  )
}

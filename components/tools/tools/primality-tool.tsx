"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bitLength, fermatTest, findPrime, isProbablePrime, liars, MAX_SIEVE, millerRabin, parseBig, primeCounts, SURE_BELOW, trialDivision } from "@/lib/tools/crypto/primes"
import { short } from "@/lib/tools/crypto/rsa"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "miller", label: "Miller-Rabin" },
  { value: "fermat", label: "Test de Fermat" },
  { value: "division", label: "División por fuerza bruta" },
  { value: "densidad", label: "Cuántos primos hay hasta x" },
  { value: "buscar", label: "Buscar un primo de b bits" },
] as const
const KINDS = [
  { value: "no", label: "Cualquier primo" },
  { value: "si", label: "Primo seguro: (p − 1)/2 también primo" },
] as const
const DEFAULTS = { vista: "miller", n: "104729", bases: "23654; 785; 56149", x: "1000000", bits: "128", semilla: "1", seguro: "no" }
const MAX_LIARS = 5000

export function PrimalityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "miller"
  const test = view === "miller" || view === "fermat" || view === "division"
  const n = parseBig(values.n, "N", BigInt(3))
  const pieces = values.bases.split(/[;,\s]+/).filter(Boolean).slice(0, 20)
  const parsed = n.ok ? pieces.map((b) => parseBig(b, "Cada base", BigInt(1), n.value - BigInt(1))) : []
  const wrong = parsed.find((b) => !b.ok)
  const bases = parsed.flatMap((b) => (b.ok ? [b.value] : []))
  const x = parseIntegerIn(values.x, "x", 10, MAX_SIEVE)
  const safe = values.seguro === "si"
  const bits = parseIntegerIn(values.bits, "Los bits", 4, safe ? 128 : 1024)
  const seed = parseIntegerIn(values.semilla, "La semilla", 0, 1e9)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué hacer" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {test && <NumberField label="Número N" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint="De hasta 300 cifras." />}
          {(view === "miller" || view === "fermat") && <TextField label="Bases a" value={values.bases} onChange={(v) => setValue("bases", v)} error={wrong && !wrong.ok ? wrong.error : bases.length || !n.ok ? null : "Escribe alguna base."} hint="Separadas por «;»." />}
          {view === "densidad" && <NumberField label="Hasta x" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />}
          {view === "buscar" && (
            <>
              <NumberField label="Bits" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? null : bits.error} />
              <SelectField label="Tipo" value={safe ? "si" : "no"} onChange={(v) => setValue("seguro", v)} options={KINDS} />
              <NumberField label="Semilla" value={values.semilla} onChange={(v) => setValue("semilla", v)} error={seed.ok ? null : seed.error} hint="Cámbiala para obtener otro primo." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "densidad" ? (
        x.ok ? <Density x={x.value} /> : <InvalidNotice />
      ) : view === "buscar" ? (
        bits.ok && seed.ok ? <Search bits={bits.value} seed={seed.value} safe={safe} /> : <InvalidNotice />
      ) : !n.ok ? (
        <InvalidNotice />
      ) : view === "division" ? (
        <Division n={n.value} />
      ) : wrong || !bases.length ? (
        <InvalidNotice />
      ) : n.value % BigInt(2) === BigInt(0) ? (
        <InvalidNotice>N es par: solo el 2 es un primo par.</InvalidNotice>
      ) : (
        <Pseudoprime n={n.value} bases={bases} strong={view === "miller"} />
      )}
    </ToolLayout>
  )
}

function Pseudoprime({ n, bases, strong }: { n: bigint; bases: bigint[]; strong: boolean }) {
  const really = isProbablePrime(n)
  const small = n <= BigInt(MAX_LIARS) && !really ? Number(n) : null
  const fooled = useMemo(() => (small === null ? null : liars(small)), [small])
  const miller = strong ? bases.map((a) => millerRabin(n, a)) : []
  const fermat = strong ? [] : bases.map((a) => fermatTest(n, a))
  const passes = (strong ? miller : fermat).every((r) => r.passes)
  const factor = miller.find((r) => r.factor)?.factor
  const longest = Math.max(1, ...miller.map((r) => r.sequence.length))
  const cell = (v: bigint) => <Mono key={String(v)}>{v === n - BigInt(1) ? `${short(v)} ≡ −1` : short(v)}</Mono>
  return (
    <>
      <ResultCard
        statement={strong ? <MathBlock tex={`N-1=2^{${miller[0].s}}\\cdot ${short(miller[0].t)}`} /> : <MathBlock tex={"a^{N-1}\\equiv 1\\pmod N\\;?"} />}
        label={`Con ${bases.length} ${bases.length === 1 ? "base" : "bases"}, N se declara`}
        value={passes ? "Primo probable" : "Compuesto"}
        detail={passes ? (strong ? `Si las bases son al azar, la probabilidad de equivocarse es como mucho 1/4^${bases.length} = ${formatNumber(4 ** -bases.length, 3)}.` : "Un compuesto puede pasar: para los números de Carmichael fallan casi todas las comprobaciones.") : "Es seguro: ningún primo falla el test."}
      />
      {passes && !really && <Callout tone="warning">¡Pero N es compuesto! Es un pseudoprimo {strong ? "fuerte " : ""}para {bases.length === 1 ? `la base ${bases[0]}` : "todas esas bases"}: {bases.length === 1 ? "es un falso positivo" : "son falsos positivos"}.</Callout>}
      {passes && really && <Callout>{n < SURE_BELOW ? "Y es primo con seguridad: pasa también con los doce primeros primos como bases, que deciden todos los números menores que 3,3·10²⁴." : "Pasa también con los doce primeros primos como bases."}</Callout>}
      {strong ? (
        <DataTable
          caption="Potencias aᵗ, a²ᵗ, a⁴ᵗ… módulo N. Pasa si la primera es 1 o si alguna es −1"
          columns={["Base a", ...Array.from({ length: longest }, (_, i) => (i === 0 ? "aᵗ" : `a^(${2 ** i}t)`)), "¿Pasa?"]}
          rows={miller.map((r, i) => ({ key: i, highlighted: !r.passes, cells: [short(r.base), ...Array.from({ length: longest }, (_, k) => (r.sequence[k] === undefined ? "" : cell(r.sequence[k]))), r.passes ? "Sí" : "No"] }))}
        />
      ) : (
        <DataTable caption="aᴺ⁻¹ módulo N" columns={["Base a", "mcd(a, N)", "a^(N−1) mod N", "¿Pasa?"]} rows={fermat.map((r, i) => ({ key: i, highlighted: !r.passes, cells: [short(r.base), short(r.gcd), <Mono key="v">{short(r.value)}</Mono>, r.passes ? "Sí" : "No"] }))} />
      )}
      {factor && <Callout>De regalo, un factor: ha aparecido una raíz cuadrada de 1 distinta de 1 y −1, y su mcd con N da {short(factor)}.</Callout>}
      {fooled && (
        <StatGrid>
          <Stat label="Bases primas con N" value={fooled.coprime} />
          <Stat label="Engañan a Fermat" value={`${fooled.fermat} (${formatPercent(fooled.fermat / fooled.coprime, 3)})`} />
          <Stat label="Engañan a Miller-Rabin" value={`${fooled.strong} (${formatPercent(fooled.strong / fooled.coprime, 3)})`} />
        </StatGrid>
      )}
      {fooled && fooled.fermat === fooled.coprime && <Callout tone="warning">{String(n)} es un número de Carmichael: pasa el test de Fermat con todas las bases primas con él.</Callout>}
      <Steps title="La idea">
        {strong ? (
          <p>Si p es primo, aᵖ⁻¹ ≡ 1 y las únicas raíces cuadradas de 1 son 1 y −1. Escribiendo p − 1 = 2ˢ·t, al ir elevando aᵗ al cuadrado la primera vez que salga 1 tiene que venir de un −1 (o salir 1 desde el principio). Si N es compuesto, como mucho una de cada cuatro bases lo cumple.</p>
        ) : (
          <p>Si p es primo y no divide a a, aᵖ⁻¹ ≡ 1 (mod p), por el pequeño teorema de Fermat. Si no sale 1, N no puede ser primo. Al revés no vale: 91 = 7·13 pasa con a = 3, y hay compuestos, los de Carmichael, que pasan con todas las bases primas con ellos.</p>
        )}
      </Steps>
    </>
  )
}

function Division({ n }: { n: bigint }) {
  const run = useMemo(() => trialDivision(n), [n])
  return (
    <>
      <ResultCard label="Dividiendo por 2 y por los impares hasta √N" value={run.factor ? "Compuesto" : run.complete ? "Primo" : "Sin decidir"} detail={run.factor ? `Es divisible por ${run.factor}: N = ${run.factor} · ${short(n / run.factor)}.` : run.complete ? `Ningún número hasta ⌊√N⌋ = ${run.limit} lo divide.` : `Tras ${run.divisions.toLocaleString("es-ES")} divisiones no hay factor, y faltan casi todas: ⌊√N⌋ tiene ${String(run.limit).length} cifras.`} />
      <StatGrid>
        <Stat label="⌊√N⌋" value={short(run.limit)} />
        <Stat label="Divisiones hechas" value={run.divisions.toLocaleString("es-ES")} />
      </StatGrid>
      <DataTable caption="Los primeros primos probados" columns={["p", "Resto de N entre p"]} rows={run.tried.map((t) => ({ key: t.p, highlighted: t.remainder === 0, cells: [t.p, t.remainder] }))} />
      <Steps title="Coste">
        <p>Si N = a·b, uno de los dos es como mucho √N, y ahí se puede parar. Con un número de b bits son del orden de 2ᵇᐟ² divisiones: sirve para números pequeños, y es imposible con los de 1000 bits que se usan en criptografía.</p>
      </Steps>
    </>
  )
}

function Density({ x }: { x: number }) {
  const rows = useMemo(() => {
    const points = [x]
    for (let power = 10; power < x; power *= 10) points.push(power)
    return primeCounts(points)
  }, [x])
  const last = rows[rows.length - 1]
  const chance = 1 / Math.log(x)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"\\pi(x)\\sim\\frac{x}{\\ln x}"} />} label={`Primos hasta ${x.toLocaleString("es-ES")}`} value={last.count.toLocaleString("es-ES")} detail={`La aproximación x/ln x da ${Math.round(last.estimate).toLocaleString("es-ES")}.`} />
      <StatGrid>
        <Stat label="Cerca de x es primo" value={`1 de cada ${formatNumber(Math.log(x), 3)}`} />
        <Stat label="Si se eligen impares" value={`1 de cada ${formatNumber(Math.log(x) / 2, 3)}`} />
        <Stat label="Probabilidad" value={formatPercent(chance, 3)} />
      </StatGrid>
      <DataTable caption="El teorema de los números primos: el cociente tiende a 1, despacio" columns={["x", "π(x)", "x/ln x", "Cociente"]} rows={rows.map((r) => ({ key: r.x, cells: [r.x.toLocaleString("es-ES"), r.count.toLocaleString("es-ES"), Math.round(r.estimate).toLocaleString("es-ES"), formatNumber(r.count / r.estimate, 5)] }))} />
      <Steps title="Para qué sirve en criptografía">
        <p>Dice que hay primos de sobra y que se encuentran probando al azar. Para uno de 100 cifras, ln(10¹⁰⁰) ≈ 230: más o menos uno de cada 230 números, o uno de cada 115 impares. Para uno de 1024 bits, uno de cada 355 impares.</p>
      </Steps>
    </>
  )
}

function Search({ bits, seed, safe }: { bits: number; seed: number; safe: boolean }) {
  const run = useMemo(() => findPrime(bits, seed, safe), [bits, seed, safe])
  return (
    <>
      <ResultCard label={`Primo${safe ? " seguro" : ""} de ${bitLength(run.prime)} bits`} value={<MonoResult>{String(run.prime)}</MonoResult>} detail={`Encontrado tras probar ${run.tries} impares al azar${safe ? "" : `; se esperaban unos ${Math.round((bits * Math.LN2) / 2)}`}.`} />
      <StatGrid>
        <Stat label="Impares probados" value={run.tries} />
        <Stat label="Descartados por un primo pequeño" value={run.sieved} />
        <Stat label="Tests de Miller-Rabin" value={run.tries - run.sieved} />
      </StatGrid>
      <DataTable caption="Los candidatos" columns={["Número", "Resultado"]} rows={run.candidates.map((c, i) => ({ key: i, highlighted: c.reason === "Primo", cells: [<Mono key="n">{short(c.value)}</Mono>, c.reason] }))} moreLabel={`Ver ${run.candidates.length} candidatos`} />
      <Callout tone="warning">No uses estos primos para claves de verdad: salen de una semilla, así que cualquiera puede repetirlos. Un programa serio usa el generador seguro del sistema.</Callout>
    </>
  )
}

"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { diffieHellman, elGamal, manInTheMiddle, orderBig } from "@/lib/tools/crypto/dlog"
import { factorBig, isProbablePrime, parseBig } from "@/lib/tools/crypto/primes"

const VIEWS = [
  { value: "dh", label: "Intercambio de Diffie-Hellman" },
  { value: "medio", label: "Con un intermediario (MITM)" },
  { value: "elgamal", label: "Cifrado ElGamal" },
] as const
const DEFAULTS = { vista: "dh", p: "7919", g: "7", a: "1234", b: "5678", a2: "111", b2: "222", m: "2026" }
const ONE = BigInt(1)

const m = (x: bigint) => <Mono key={String(x)}>{String(x)}</Mono>

export function DiffieHellmanTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "dh"
  const p = parseBig(values.p, "p", BigInt(5))
  const prime = p.ok && isProbablePrime(p.value)
  const top = p.ok ? p.value - ONE : ONE
  const g = parseBig(values.g, "g", BigInt(2), top)
  const secret = (id: "a" | "b" | "a2" | "b2", name: string) => parseBig(values[id], name, ONE, top)
  const [a, b, a2, b2] = [secret("a", "a"), secret("b", "b"), secret("a2", "a′"), secret("b2", "b′")]
  const message = parseBig(values.m, "M", ONE, top)
  const field = (id: "a" | "b" | "a2" | "b2" | "m" | "g" | "p", label: string, parsed: { ok: boolean; error?: string }, hint?: string) => (
    <NumberField label={label} value={values[id]} onChange={(v) => setValue(id, v)} error={parsed.ok ? null : (parsed.error ?? null)} hint={hint} />
  )
  const ready = p.ok && prime && g.ok && a.ok && b.ok
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Protocolo" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {field("p", "Primo p (público)", p.ok && !prime ? { ok: false, error: "p no es primo." } : p, "De hasta 300 cifras.")}
          {field("g", "Base g (pública)", g, "Mejor si es raíz primitiva módulo p.")}
          {field("a", view === "elgamal" ? "a: elegido al cifrar" : "Secreto de Alicia a", a)}
          {field("b", view === "elgamal" ? "b: clave privada de Bernardo" : "Secreto de Bernardo b", b)}
          {view === "medio" && (
            <>
              {field("a2", "Secreto a′ de Eva", a2, "Con el que se hace pasar por Alicia.")}
              {field("b2", "Secreto b′ de Eva", b2, "Con el que se hace pasar por Bernardo.")}
            </>
          )}
          {view === "elgamal" && field("m", "Mensaje M", message, "Un número entre 1 y p − 1.")}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready || (view === "medio" && !(a2.ok && b2.ok)) || (view === "elgamal" && !message.ok) ? (
        <InvalidNotice />
      ) : (
        <>
          {view === "dh" && <Exchange p={p.value} g={g.value} a={a.value} b={b.value} />}
          {view === "medio" && a2.ok && b2.ok && <Middle p={p.value} g={g.value} a={a.value} b={b.value} a2={a2.value} b2={b2.value} />}
          {view === "elgamal" && message.ok && <Encryption p={p.value} g={g.value} a={a.value} b={b.value} message={message.value} />}
        </>
      )}
    </ToolLayout>
  )
}

function GeneratorNote({ p, g }: { p: bigint; g: bigint }) {
  const order = useMemo(() => {
    if (p > BigInt(10) ** BigInt(12)) return null
    const factors = factorBig(p - ONE)
    return factors && orderBig(g, p, factors)
  }, [p, g])
  if (order === null) return <Callout>p es demasiado grande para comprobar aquí si g es raíz primitiva: haría falta factorizar p − 1. En la práctica se elige p = 2q + 1 con q primo (un primo seguro) y así se conoce la factorización.</Callout>
  if (order === p - ONE) return <Callout>g es raíz primitiva módulo p: la clave puede ser cualquiera de los {String(p - ONE)} restos no nulos.</Callout>
  return <Callout tone="warning">g no es raíz primitiva: tiene orden {String(order)}, así que solo hay {String(order)} claves posibles en vez de {String(p - ONE)}.</Callout>
}

function Exchange({ p, g, a, b }: { p: bigint; g: bigint; a: bigint; b: bigint }) {
  const run = diffieHellman(p, g, a, b)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"g^{ab}=(g^b)^a=(g^a)^b\\pmod p"} />} label="Clave compartida" value={<MonoResult>{String(run.keyA)}</MonoResult>} detail="La calculan los dos sin haberla enviado." />
      <DataTable
        caption="Quién sabe qué"
        columns={["Valor", "Alicia", "Bernardo", "Quien escucha"]}
        rows={[
          { key: "pg", cells: ["p, g", "Sí", "Sí", "Sí"] },
          { key: "a", cells: ["a", m(a), "No", "No"] },
          { key: "A", cells: ["gᵃ mod p", m(run.A), m(run.A), m(run.A)] },
          { key: "b", cells: ["b", "No", m(b), "No"] },
          { key: "B", cells: ["gᵇ mod p", m(run.B), m(run.B), m(run.B)] },
          { key: "K", highlighted: true, cells: ["gᵃᵇ mod p", m(run.keyA), m(run.keyB), "No"] },
        ]}
      />
      <GeneratorNote p={p} g={g} />
      <Steps title="En qué se apoya">
        <p>Alicia calcula (gᵇ)ᵃ y Bernardo, (gᵃ)ᵇ. Quien escucha tiene p, g, gᵃ y gᵇ, y tendría que sacar de ahí gᵃᵇ: es el problema computacional de Diffie-Hellman. La única forma general conocida es hallar a o b, que es un logaritmo discreto. Con primos como los de este ejemplo se hace al instante; con 2048 bits, no se sabe hacer.</p>
      </Steps>
    </>
  )
}

function Middle({ p, g, a, b, a2, b2 }: { p: bigint; g: bigint; a: bigint; b: bigint; a2: bigint; b2: bigint }) {
  const honest = diffieHellman(p, g, a, b)
  const run = manInTheMiddle(p, g, a, b, a2, b2)
  return (
    <>
      <ResultCard label="Eva comparte una clave con cada uno" value={<MonoResult>{String(run.alice)} y {String(run.bob)}</MonoResult>} detail={`Sin ella, los dos habrían obtenido ${honest.keyA}. Ninguno puede notarlo mirando los números.`} />
      <DataTable
        caption="Lo que se envía y lo que llega"
        columns={["Mensaje", "Se envía", "Eva lo cambia por"]}
        rows={[
          { key: 1, cells: ["Alicia → Bernardo", m(honest.A), <Mono key="x">gᵃ′ = {String(run.toBob)}</Mono>] },
          { key: 2, cells: ["Bernardo → Alicia", m(honest.B), <Mono key="x">gᵇ′ = {String(run.toAlice)}</Mono>] },
        ]}
      />
      <DataTable
        caption="Las dos claves"
        columns={["Conversación", "La calcula la víctima", "La calcula Eva"]}
        rows={[
          { key: 1, cells: ["Alicia ↔ Eva", <Mono key="x">(gᵇ′)ᵃ = {String(run.alice)}</Mono>, <Mono key="y">(gᵃ)ᵇ′ = {String(run.withAlice)}</Mono>] },
          { key: 2, cells: ["Eva ↔ Bernardo", <Mono key="x">(gᵃ′)ᵇ = {String(run.bob)}</Mono>, <Mono key="y">(gᵇ)ᵃ′ = {String(run.withBob)}</Mono>] },
        ]}
      />
      <Callout tone="warning">Eva descifra lo que le manda Alicia, lo lee (o lo cambia) y lo vuelve a cifrar para Bernardo.</Callout>
      <GeneratorNote p={p} g={g} />
      <Steps title="Cómo se evita">
        <p>Diffie-Hellman protege de quien solo escucha, no de quien puede cambiar los mensajes. Hay que autenticarlos: en TLS el servidor firma su gᵇ con una clave cuya parte pública está en un certificado.</p>
      </Steps>
    </>
  )
}

function Encryption({ p, g, a, b, message }: { p: bigint; g: bigint; a: bigint; b: bigint; message: bigint }) {
  const run = elGamal(p, g, b, a, message)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"E(M)=\\left(g^a,\\;M\\cdot(g^b)^a\\right)\\bmod p"} />} label="Mensaje cifrado (C₁, C₂)" value={<MonoResult>({String(run.c1)}, {String(run.c2)})</MonoResult>} detail={`Clave pública: p, g y gᵇ = ${run.h}.`} />
      <DataTable
        caption="Paso a paso"
        columns={["Quién", "Calcula", "Valor"]}
        rows={[
          { key: 1, cells: ["Alicia", "C₁ = gᵃ", m(run.c1)] },
          { key: 2, cells: ["Alicia", "Máscara (gᵇ)ᵃ", m(run.mask)] },
          { key: 3, cells: ["Alicia", "C₂ = M · máscara", m(run.c2)] },
          { key: 4, cells: ["Bernardo", "Máscara C₁ᵇ, invertida", m(run.maskInverse)] },
          { key: 5, highlighted: true, cells: ["Bernardo", "M = C₂ · inversa", m(run.decrypted)] },
        ]}
      />
      <Callout tone="warning">Hay que elegir un a nuevo en cada mensaje. Si se repite, C₂/C₂′ = M/M′ y conocer un mensaje da el otro. Además es maleable: multiplicar C₂ por 2 multiplica el mensaje por 2.</Callout>
      <GeneratorNote p={p} g={g} />
      <Steps title="Es un Diffie-Hellman">
        <p>La clave pública es la mitad del intercambio que Bernardo deja hecha de antemano; quien cifra pone la otra mitad y usa la clave compartida para tapar el mensaje. Como a es aleatorio, cifrar dos veces lo mismo da resultados distintos, al revés que el RSA de libro de texto.</p>
      </Steps>
    </>
  )
}

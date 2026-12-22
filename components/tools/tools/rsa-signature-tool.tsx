"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, Mono, MonoResult, Panel, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { toHex, utf8 } from "@/lib/tools/crypto/bytes"
import { digest } from "@/lib/tools/crypto/hashes"
import { bitLength, parseBig, powMod } from "@/lib/tools/crypto/primes"
import { bigToBytes, bytesToBig, hashToNumber, MIN_PKCS_BYTES, modulusBytes, pkcs1Encode, rsaKeys, short, type RsaKeys } from "@/lib/tools/crypto/rsa"

const VIEWS = [
  { value: "resumen", label: "Resumir y luego firmar" },
  { value: "libro", label: "Firmar el número tal cual (inseguro)" },
  { value: "pkcs", label: "Con relleno PKCS #1 v1.5" },
] as const

// Dos primos de 384 bits fijos, para que la vista de PKCS #1 tenga sitio (con SHA-256 hacen falta 62 bytes).
const DEFAULTS = {
  vista: "resumen", p: "1000003", q: "1000033", e: "65537",
  gp: "34707773114816694743636455161090917856621719606880447331146783784873588384567001910798151892431612539999584500826371",
  gq: "37318315536314014120227007259520584262954259203257660770674828993495419654605065107665075610882813002589181798177943",
  mensaje: "Debo 10 euros a Alicia", recibido: "Debo 10 euros a Alicia", m1: "12", m2: "35", s: "2026",
}
const ZERO = BigInt(0)

export function RsaSignatureTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "resumen"
  const [pid, qid] = view === "pkcs" ? (["gp", "gq"] as const) : (["p", "q"] as const)
  const p = parseBig(values[pid], "p", BigInt(2))
  const q = parseBig(values[qid], "q", BigInt(2))
  const e = parseBig(values.e, "e", BigInt(3))
  const [pText, qText] = [values[pid], values[qid]]
  const keys = useMemo(() => {
    const [p, q, e] = [parseBig(pText, "p", BigInt(2)), parseBig(qText, "q", BigInt(2)), parseBig(values.e, "e", BigInt(3))]
    return p.ok && q.ok && e.ok ? rsaKeys(p.value, q.value, e.value) : null
  }, [pText, qText, values.e])
  const top = keys?.ok ? keys.value.N - BigInt(1) : undefined
  const [m1, m2, s] = [parseBig(values.m1, "M₁", ZERO, top), parseBig(values.m2, "M₂", ZERO, top), parseBig(values.s, "La firma", ZERO, top)]
  const Field = view === "pkcs" ? TextAreaField : TextField
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Esquema" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          <Field label="Primo p" rows={3} value={values[pid]} onChange={(v) => setValue(pid, v)} error={p.ok ? null : p.error} />
          <Field label="Primo q" rows={3} value={values[qid]} onChange={(v) => setValue(qid, v)} error={q.ok ? null : q.error} />
          <NumberField label="Exponente público e" value={values.e} onChange={(v) => setValue("e", v)} error={e.ok ? null : e.error} />
          {view === "libro" ? (
            <>
              <NumberField label="Mensaje M₁" value={values.m1} onChange={(v) => setValue("m1", v)} error={m1.ok ? null : m1.error} />
              <NumberField label="Mensaje M₂" value={values.m2} onChange={(v) => setValue("m2", v)} error={m2.ok ? null : m2.error} />
              <NumberField label="Firma inventada T" value={values.s} onChange={(v) => setValue("s", v)} error={s.ok ? null : s.error} />
            </>
          ) : (
            <>
              <TextAreaField label="Mensaje que se firma" rows={2} value={values.mensaje} onChange={(v) => setValue("mensaje", v)} />
              <TextAreaField label="Mensaje que llega" rows={2} value={values.recibido} onChange={(v) => setValue("recibido", v)} hint="Cámbialo para ver cómo falla la verificación." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!keys ? (
        <InvalidNotice />
      ) : !keys.ok ? (
        <InvalidNotice>{keys.error}</InvalidNotice>
      ) : view === "libro" ? (
        m1.ok && m2.ok && s.ok ? <Textbook keys={keys.value} m1={m1.value} m2={m2.value} forged={s.value} /> : <InvalidNotice />
      ) : view === "pkcs" ? (
        <Padded keys={keys.value} message={values.mensaje} received={values.recibido} />
      ) : (
        <Hashed keys={keys.value} message={values.mensaje} received={values.recibido} />
      )}
    </ToolLayout>
  )
}

function Verdict({ valid }: { valid: boolean }) {
  return <Callout tone={valid ? "info" : "warning"}>{valid ? "La verificación acepta: el mensaje es el que se firmó." : "La verificación rechaza: el mensaje que ha llegado no es el que se firmó."}</Callout>
}

function Hashed({ keys, message, received }: { keys: RsaKeys; message: string; received: string }) {
  const h = hashToNumber(utf8(message), keys.N)
  const signature = powMod(h, keys.d, keys.N)
  const opened = powMod(signature, keys.e, keys.N)
  const expected = hashToNumber(utf8(received), keys.N)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"T=H(M)^d\\bmod N"} />} label="Firma" value={<MonoResult>{String(signature)}</MonoResult>} detail="Solo la puede calcular quien tiene d; cualquiera la puede comprobar con (N, e)." />
      <Verdict valid={opened === expected} />
      <Panel title="Firmar (con la clave privada)">
        <TraceRow label="SHA-256(M)"><Mono>{toHex(digest("sha256", utf8(message)))}</Mono></TraceRow>
        <TraceRow label="Como número módulo N"><Mono>{String(h)}</Mono></TraceRow>
        <TraceRow label="d"><Mono>{String(keys.d)}</Mono></TraceRow>
      </Panel>
      <Panel title="Verificar (con la clave pública)">
        <TraceRow label="Tᵉ mod N"><Mono>{String(opened)}</Mono></TraceRow>
        <TraceRow label="Resumen de lo recibido"><Mono>{String(expected)}</Mono></TraceRow>
      </Panel>
      {bitLength(keys.N) < 256 && <Callout>El módulo es tan pequeño que el resumen se reduce módulo N. Con una clave de verdad cabe entero.</Callout>}
      <Steps title="Por qué se firma el resumen">
        <p>Es más corto que el mensaje, así que basta una operación de RSA, y rompe la estructura multiplicativa: para falsificar habría que encontrar un mensaje cuyo resumen sea un número dado (preimagen). Si se encuentran dos mensajes con el mismo resumen, la firma de uno vale para el otro: por eso H tiene que resistir colisiones.</p>
        <p>A diferencia de un MAC, la firma la puede comprobar cualquiera y el firmante no puede negarla.</p>
      </Steps>
    </>
  )
}

function Textbook({ keys, m1, m2, forged }: { keys: RsaKeys; m1: bigint; m2: bigint; forged: bigint }) {
  const sign = (m: bigint) => powMod(m, keys.d, keys.N)
  const [t1, t2] = [sign(m1), sign(m2)]
  const product = (m1 * m2) % keys.N
  const joined = (t1 * t2) % keys.N
  return (
    <>
      <ResultCard statement={<MathBlock tex={"T=M^d\\bmod N"} />} label={`Firma falsificada de ${short(product)}, sin la clave`} value={<MonoResult>{String(joined)}</MonoResult>} detail={`Es el producto de las firmas de ${short(m1)} y ${short(m2)}. Al elevarla a e sale ${short(powMod(joined, keys.e, keys.N))}.`} />
      <DataTable
        caption="Ataque 1: multiplicar firmas"
        columns={["Mensaje", "Firma", "¿Quién la hace?"]}
        rows={[
          { key: 1, cells: [<Mono key="m">{short(m1)}</Mono>, <Mono key="t">{short(t1)}</Mono>, "El firmante"] },
          { key: 2, cells: [<Mono key="m">{short(m2)}</Mono>, <Mono key="t">{short(t2)}</Mono>, "El firmante"] },
          { key: 3, highlighted: true, cells: [<Mono key="m">{short(product)}</Mono>, <Mono key="t">{short(joined)}</Mono>, "El atacante"] },
        ]}
      />
      <Panel title="Ataque 2: empezar por la firma">
        <TraceRow label="Se inventa T"><Mono>{short(forged)}</Mono></TraceRow>
        <TraceRow label="M = Tᵉ mod N"><Mono>{short(powMod(forged, keys.e, keys.N))}</Mono></TraceRow>
        <p className="text-sm text-muted-foreground">La pareja (M, T) pasa la verificación. El mensaje no se elige, pero ya es una firma válida que nadie ha hecho.</p>
      </Panel>
      <Callout tone="warning">El RSA «de libro de texto» no es una firma segura. Se arregla firmando H(M) en lugar de M.</Callout>
    </>
  )
}

function Padded({ keys, message, received }: { keys: RsaKeys; message: string; received: string }) {
  const length = modulusBytes(keys.N)
  const encoded = pkcs1Encode(utf8(message), length)
  if (!encoded) return <InvalidNotice>El módulo mide {length} bytes y con SHA-256 hacen falta al menos {MIN_PKCS_BYTES}: usa primos más grandes.</InvalidNotice>
  const signature = powMod(bytesToBig(encoded.encoded), keys.d, keys.N)
  const opened = bigToBytes(powMod(signature, keys.e, keys.N), length)
  const expected = pkcs1Encode(utf8(received), length)!.encoded
  return (
    <>
      <ResultCard label={`Firma (${length} bytes)`} value={<Mono className="block text-sm font-semibold">{toHex(bigToBytes(signature, length))}</Mono>} detail="Es la misma que da OpenSSL con esta clave y SHA-256." />
      <Verdict valid={opened.every((b, i) => b === expected[i])} />
      <Panel title="Lo que se eleva a d">
        <TraceRow label="Principio"><Mono>00 01</Mono></TraceRow>
        <TraceRow label="Relleno"><Mono>ff</Mono> repetido {encoded.filler} veces, y <Mono>00</Mono></TraceRow>
        <TraceRow label="Identificador de SHA-256"><Bytes bytes={encoded.prefix} /></TraceRow>
        <TraceRow label="SHA-256(M)"><Bytes bytes={encoded.hash} /></TraceRow>
      </Panel>
      <Panel title="Al verificar: Tᵉ mod N">
        <Mono>{toHex(opened)}</Mono>
      </Panel>
      <Steps title="Para qué sirve el relleno">
        <p>Hace que el número que se firma ocupe todo el módulo y tenga una forma muy concreta, que casi ningún producto de firmas ni ninguna firma inventada va a tener. Quien verifica debe reconstruir el bloque entero y compararlo, no buscar el resumen dentro: hacerlo a medias permitió falsificar firmas con e = 3 (Bleichenbacher, 2006).</p>
        <p>Los certificados de las webs llevan firmas así. El esquema moderno es RSA-PSS, que añade azar.</p>
      </Steps>
    </>
  )
}

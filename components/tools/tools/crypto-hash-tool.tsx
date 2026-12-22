"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, FORMATS, Mono, MonoResult, Panel, readMessage, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bitDistance, hexGroups, toHex, utf8 } from "@/lib/tools/crypto/bytes"
import { digest, hashInfo, HASHES, hmac, merkleDamgard, type HashId } from "@/lib/tools/crypto/hashes"
import { flipBit } from "@/lib/tools/crypto/modes"
import { formatPercent } from "@/lib/tools/format"

const VIEWS = [
  { value: "resumen", label: "Resumen de un mensaje" },
  { value: "cadena", label: "Merkle-Damgård paso a paso (SHA-256)" },
  { value: "hmac", label: "HMAC" },
  { value: "sal", label: "Contraseñas con sal" },
] as const
const HASH_OPTIONS = HASHES.map((h) => ({ value: h.value, label: h.label }))
const DEFAULTS = { vista: "resumen", funcion: "sha256", formato: "texto", mensaje: "Un resumen no es un cifrado", clave: "clave secreta", contrasena: "123456", sal1: "a8f3", sal2: "91cc" }

export function CryptoHashTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "resumen"
  const id = hashInfo(values.funcion).value
  const message = readMessage(values.formato, values.mensaje, "El mensaje", 4096)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué ver" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view !== "cadena" && <SelectField label="Función resumen" value={id} onChange={(v) => setValue("funcion", v)} options={HASH_OPTIONS} />}
          {view === "sal" ? (
            <>
              <TextField label="Contraseña" value={values.contrasena} onChange={(v) => setValue("contrasena", v)} hint="No escribas una que uses de verdad: va en el enlace si lo copias." />
              <TextField label="Sal de Alicia" value={values.sal1} onChange={(v) => setValue("sal1", v)} />
              <TextField label="Sal de Bernardo" value={values.sal2} onChange={(v) => setValue("sal2", v)} />
            </>
          ) : (
            <>
              <SelectField label="El mensaje va en" value={values.formato === "hex" ? "hex" : "texto"} onChange={(v) => setValue("formato", v)} options={FORMATS} />
              <TextAreaField label="Mensaje" rows={4} value={values.mensaje} onChange={(v) => setValue("mensaje", v)} error={message.ok ? null : message.error} />
              {view === "hmac" && <TextField label="Clave" value={values.clave} onChange={(v) => setValue("clave", v)} />}
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "sal" ? (
        <SaltResults id={id} password={values.contrasena} salts={[values.sal1, values.sal2]} />
      ) : !message.ok ? (
        <InvalidNotice />
      ) : view === "cadena" ? (
        <ChainResults message={message.value} />
      ) : view === "hmac" ? (
        <HmacResults id={id} secret={utf8(values.clave)} message={message.value} />
      ) : (
        <DigestResults id={id} message={message.value} />
      )}
    </ToolLayout>
  )
}

function DigestResults({ id, message }: { id: HashId; message: number[] }) {
  const info = hashInfo(id)
  const own = digest(id, message)
  const changed = message.length ? digest(id, flipBit(message, 8 * message.length - 1)) : null
  const distance = changed && bitDistance(own, changed)
  return (
    <>
      <ResultCard label={`${info.label} (${info.bits} bits)`} value={<MonoResult>{toHex(own)}</MonoResult>} detail={info.status} />
      {changed && distance !== null && (
        <>
          <StatGrid>
            <Stat label="Bits del mensaje cambiados" value={1} />
            <Stat label="Bits del resumen que cambian" value={`${distance} de ${info.bits}`} />
            <Stat label="Proporción" value={formatPercent(distance / info.bits, 3)} />
          </StatGrid>
          <Panel title="Efecto avalancha: el resumen con el último bit cambiado">
            <Mono>{toHex(changed)}</Mono>
          </Panel>
        </>
      )}
      <DataTable
        caption="El mismo mensaje con las demás funciones"
        columns={["Función", "Bits", "Resumen", "Estado"]}
        rows={HASHES.map((h) => ({ key: h.value, highlighted: h.value === id, cells: [h.label, h.bits, <Mono key="d" className="text-xs">{toHex(digest(h.value, message))}</Mono>, h.status] }))}
      />
      <Steps title="Qué se le pide">
        <p>Resistencia a la preimagen (dado T, no encontrar M con H(M) = T), a la segunda preimagen (dado M, no encontrar otro con el mismo resumen) y a colisiones (no encontrar dos mensajes cualesquiera con el mismo resumen). La última es la más fácil de atacar: con un resumen de n bits bastan unas 2ⁿᐟ² pruebas.</p>
      </Steps>
    </>
  )
}

function ChainResults({ message }: { message: number[] }) {
  const chain = merkleDamgard(message)
  const last = chain.blocks[chain.blocks.length - 1]
  return (
    <>
      <ResultCard statement={<MathBlock tex={"h_0=IV,\\quad h_i=f(h_{i-1},M_i),\\quad H(M)=h_t"} />} label="SHA-256" value={<MonoResult>{toHex(last.state)}</MonoResult>} detail={`${message.length} bytes de mensaje, rellenos hasta ${chain.blocks.length} ${chain.blocks.length === 1 ? "bloque" : "bloques"} de 64.`} />
      <DataTable
        caption="La cadena: cada bloque se mezcla con el valor anterior"
        columns={["i", "Bloque Mᵢ (512 bits)", "hᵢ (256 bits)"]}
        rows={[
          { key: 0, cells: [0, "Valor inicial fijo", <Mono key="h" className="text-xs">{hexGroups(chain.iv)}</Mono>] },
          ...chain.blocks.map((b, i) => ({ key: i + 1, highlighted: i === chain.blocks.length - 1, cells: [i + 1, <Mono key="b" className="text-xs">{hexGroups(b.block)}</Mono>, <Mono key="h" className="text-xs">{hexGroups(b.state)}</Mono>] })),
        ]}
      />
      <Steps title="El relleno y para qué sirve">
        <p>Se añade un bit 1, ceros y, en los últimos 64 bits, la longitud del mensaje. Con eso se demuestra que si la función de compresión f resiste colisiones, H también: una colisión de H obliga a que en algún eslabón haya una de f.</p>
        <p>Como el resumen es el último hᵢ, quien conoce H(M) puede seguir la cadena y calcular el resumen de M ‖ relleno ‖ lo que quiera. Por eso H(k ‖ M) no vale como MAC y existe HMAC. SHA-3 no usa esta construcción.</p>
      </Steps>
    </>
  )
}

function HmacResults({ id, secret, message }: { id: HashId; secret: number[]; message: number[] }) {
  const info = hashInfo(id)
  const result = hmac(id, secret, message)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"T=H\\big((k\\oplus\\mathrm{opad})\\,\\|\\,H((k\\oplus\\mathrm{ipad})\\,\\|\\,M)\\big)"} />} label={`HMAC-${info.label}`} value={<MonoResult>{toHex(result.tag)}</MonoResult>} detail={result.hashedKey ? `La clave no cabe en un bloque de ${info.block} bytes: primero se resume.` : `La clave se completa con ceros hasta ${info.block} bytes.`} />
      <Panel title="Paso a paso">
        <TraceRow label="k completada"><Bytes bytes={result.key} /></TraceRow>
        <TraceRow label="k ⊕ ipad (36…)"><Bytes bytes={result.inner} /></TraceRow>
        <TraceRow label="Resumen interior"><Bytes bytes={result.innerDigest} /></TraceRow>
        <TraceRow label="k ⊕ opad (5c…)"><Bytes bytes={result.outer} /></TraceRow>
        <TraceRow label="Marca T"><Bytes bytes={result.tag} /></TraceRow>
      </Panel>
      <Steps title="Por qué dos resúmenes">
        <p>El de fuera esconde el valor de la cadena interior, así que conocer T no permite seguirla. Es la idea de NMAC con las dos claves sacadas de una sola. Para comprobar la marca hay que compararla entera en tiempo constante: parar en el primer byte distinto deja medir cuántos se han acertado.</p>
      </Steps>
    </>
  )
}

function SaltResults({ id, password, salts }: { id: HashId; password: string; salts: [string, string] }) {
  const info = hashInfo(id)
  const bare = toHex(digest(id, utf8(password)))
  const salted = salts.map((s) => toHex(digest(id, utf8(s + password))))
  return (
    <>
      <ResultCard label="Alicia y Bernardo usan la misma contraseña" value={salted[0] === salted[1] ? "Se nota: el mismo resumen" : "Con sal no se nota"} detail={salted[0] === salted[1] ? "Las dos sales son iguales." : "El servidor guarda la sal junto al resumen: no es secreta."} />
      <DataTable
        caption={`Lo que guarda el servidor con ${info.label}`}
        columns={["Usuario", "Sal", "H(sal ‖ contraseña)", "Sin sal: H(contraseña)"]}
        rows={["Alicia", "Bernardo"].map((name, i) => ({ key: name, cells: [name, <Mono key="s">{salts[i]}</Mono>, <Mono key="h" className="text-xs">{salted[i]}</Mono>, <Mono key="b" className="text-xs">{bare}</Mono>] }))}
      />
      <Callout tone="warning">La sal impide usar tablas ya calculadas y obliga a atacar a cada usuario por separado, pero SHA-256 es demasiado rápido: se prueban miles de millones por segundo. Para contraseñas se usan funciones lentas a propósito, como Argon2, scrypt o bcrypt.</Callout>
      <Steps title="El ataque de diccionario">
        <p>Quien roba la tabla resume una lista de contraseñas habituales y compara. Sin sal, un solo cálculo sirve para todos los usuarios y se puede traer hecho. Con una sal distinta para cada uno hay que repetir la lista entera por usuario.</p>
      </Steps>
    </>
  )
}

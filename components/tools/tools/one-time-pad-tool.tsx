"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, FORMATS, Panel, readMessage, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseHex, readable, xorBytes } from "@/lib/tools/crypto/bytes"
import { parseDistribution, secrecy } from "@/lib/tools/crypto/otp"
import { formatNumber } from "@/lib/tools/format"

const VIEWS = [
  { value: "cifrar", label: "Cifrar con XOR" },
  { value: "reuso", label: "Usar la clave dos veces" },
  { value: "malear", label: "Alterar el cifrado" },
  { value: "perfecto", label: "¿Hay secreto perfecto?" },
] as const

const DEFAULTS = {
  vista: "perfecto", formato: "texto", mensaje: "ATACAD AL ALBA", segundo: "NO ATAQUEIS YA", otro: "ATACAD A LAS 9",
  clave: "3f a1 5c 07 e2 99 b4 10 6d c8 2a 51 f0 8e", pm: "0,1; 0,9", pk: "0,5; 0,5",
}

export function OneTimePadTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "perfecto"
  const message = readMessage(values.formato, values.mensaje, "El mensaje", 128)
  const second = readMessage(values.formato, view === "reuso" ? values.segundo : values.otro, "El segundo mensaje", 128)
  const key = parseHex(values.clave, "La clave", undefined, 256)
  const pm = parseDistribution(values.pm, "P(M)")
  const pk = parseDistribution(values.pk, "P(K)")
  const short = message.ok && key.ok && key.value.length < message.value.length ? `La clave (${key.value.length} bytes) es más corta que el mensaje (${message.value.length}).` : null
  const uneven = message.ok && second.ok && second.value.length !== message.value.length ? `Tiene que medir lo mismo que el primero: ${message.value.length} bytes (ahora ${second.value.length}).` : null
  const sizes = pm.ok && pk.ok && pm.value.length !== pk.value.length ? `Tiene que haber tantas claves como mensajes: ${pm.value.length}.` : null
  const needsSecond = view === "reuso" || view === "malear"

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué ver" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view === "perfecto" ? (
            <>
              <TextField label="Probabilidades de cada mensaje" value={values.pm} onChange={(v) => setValue("pm", v)} error={pm.ok ? null : pm.error} hint="M = 0, 1, 2… separadas por «;»." />
              <TextField label="Probabilidades de cada clave" value={values.pk} onChange={(v) => setValue("pk", v)} error={pk.ok ? sizes : pk.error} hint="Uniforme: todas iguales." />
            </>
          ) : (
            <>
              <SelectField label="Los mensajes van en" value={values.formato === "hex" ? "hex" : "texto"} onChange={(v) => setValue("formato", v)} options={FORMATS} />
              <TextAreaField label="Mensaje" rows={2} value={values.mensaje} onChange={(v) => setValue("mensaje", v)} error={message.ok ? null : message.error} />
              {needsSecond && (
                <TextAreaField label={view === "reuso" ? "Segundo mensaje" : "Mensaje que quiere el atacante"} rows={2} value={view === "reuso" ? values.segundo : values.otro} onChange={(v) => setValue(view === "reuso" ? "segundo" : "otro", v)} error={second.ok ? uneven : second.error} />
              )}
              <TextAreaField label="Clave (hexadecimal)" rows={2} value={values.clave} onChange={(v) => setValue("clave", v)} error={key.ok ? short : key.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "perfecto" ? (
        pm.ok && pk.ok && !sizes ? <SecrecyResults pm={pm.value} pk={pk.value} /> : <InvalidNotice />
      ) : message.ok && key.ok && !short && (!needsSecond || (second.ok && !uneven)) ? (
        <XorResults view={view} message={message.value} second={second.ok ? second.value : []} keyBytes={key.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function SecrecyResults({ pm, pk }: { pm: number[]; pk: number[] }) {
  const table = secrecy(pm, pk)
  const n = table.n
  return (
    <>
      <ResultCard
        label="¿Tiene secreto perfecto para esta distribución?"
        value={table.perfect ? "Sí" : "No"}
        detail={table.perfect ? "Ver el cifrado no cambia nada: P(M | C) = P(M) en todas las casillas." : `Ver el cifrado cambia la probabilidad de algún mensaje hasta en ${formatNumber(table.leak, 4)}.`}
      />
      <DataTable
        caption={`P(M, C) con C = M ⊕ K${n > 2 ? ` (suma módulo ${n})` : ""}`}
        columns={["M", ...Array.from({ length: n }, (_, c) => `C = ${c}`), "P(M)"]}
        rows={[
          ...table.joint.map((row, m) => ({ key: m, cells: [`M = ${m}`, ...row.map((p) => formatNumber(p, 4)), formatNumber(pm[m], 4)] })),
          { key: "c", highlighted: true, cells: ["P(C)", ...table.cipher.map((p) => formatNumber(p, 4)), "1"] },
        ]}
      />
      <DataTable
        caption="P(M | C): lo que sabe quien ve el cifrado"
        columns={["M", ...Array.from({ length: n }, (_, c) => `C = ${c}`), "Sin ver C"]}
        rows={table.posterior.map((row, m) => ({ key: m, highlighted: row.some((p) => p !== null && Math.abs(p - pm[m]) > 1e-9), cells: [`M = ${m}`, ...row.map((p) => (p === null ? "—" : formatNumber(p, 4))), formatNumber(pm[m], 4)] }))}
      />
      <Steps title="Por qué funciona">
        <p>P(M = m, C = c) = P(M = m)·P(K = c ⊕ m), porque la clave se elige sin mirar el mensaje. Si la clave es uniforme, ese segundo factor vale 1/{n} siempre, así que M y C son independientes.</p>
        <p>Shannon demostró que el secreto perfecto exige al menos tantas claves como mensajes. Por eso la clave tiene que ser tan larga como el mensaje, y no se puede reutilizar.</p>
      </Steps>
    </>
  )
}

function XorResults({ view, message, second, keyBytes }: { view: "cifrar" | "reuso" | "malear"; message: number[]; second: number[]; keyBytes: number[] }) {
  const key = keyBytes.slice(0, message.length)
  const cipher = xorBytes(message, key)
  if (view === "cifrar") {
    return (
      <>
        <ResultCard label="C = M ⊕ K" value={<Bytes bytes={cipher} />} detail="Descifrar es la misma operación: C ⊕ K = M." />
        <Panel title="Byte a byte">
          <TraceRow label="Mensaje M"><Bytes bytes={message} text /></TraceRow>
          <TraceRow label="Clave K"><Bytes bytes={key} /></TraceRow>
          <TraceRow label="Cifrado C"><Bytes bytes={cipher} /></TraceRow>
        </Panel>
        <StatGrid>
          <Stat label="Bits de clave gastados" value={8 * message.length} />
        </StatGrid>
        <Steps title="Qué se pide a la clave">
          <p>Que sea aleatoria de verdad, tan larga como el mensaje y de un solo uso. Los cifrados en flujo cambian la clave aleatoria por la salida de un generador, y con eso dejan de tener secreto perfecto: su seguridad pasa a ser computacional.</p>
        </Steps>
      </>
    )
  }
  if (view === "reuso") {
    const other = xorBytes(second, key)
    const leaked = xorBytes(cipher, other)
    return (
      <>
        <ResultCard label="C₁ ⊕ C₂ = M₁ ⊕ M₂" value={<Bytes bytes={leaked} />} detail="La clave ha desaparecido: el atacante tiene la diferencia de los dos mensajes sin saber nada de K." />
        <Panel title="De dónde sale">
          <TraceRow label="C₁ = M₁ ⊕ K"><Bytes bytes={cipher} /></TraceRow>
          <TraceRow label="C₂ = M₂ ⊕ K"><Bytes bytes={other} /></TraceRow>
          <TraceRow label="M₁ ⊕ M₂"><Bytes bytes={xorBytes(message, second)} /></TraceRow>
        </Panel>
        <DataTable
          caption="Si además adivina un trozo de M₁, sale el de M₂ en esa posición"
          columns={["Posición", "C₁ ⊕ C₂", "Supone en M₁", "Obtiene de M₂"]}
          rows={leaked.map((x, i) => ({ key: i, highlighted: x === 0, cells: [i + 1, x.toString(16).padStart(2, "0"), readable([message[i]]), readable([x ^ message[i]])] }))}
        />
        <Callout tone="warning">Donde C₁ ⊕ C₂ vale 00 (filas resaltadas), los dos mensajes tienen la misma letra. Un espacio frente a una letra cambia mayúsculas por minúsculas: con eso y palabras probables se recuperan los dos textos.</Callout>
      </>
    )
  }
  const difference = xorBytes(message, second)
  const altered = xorBytes(cipher, difference)
  return (
    <>
      <ResultCard label="Lo que descifra quien lo recibe" value={`«${readable(xorBytes(altered, key))}»`} detail="El atacante no conoce la clave: solo el mensaje original y el sitio donde está lo que quiere cambiar." />
      <Panel title="El ataque">
        <TraceRow label="Cifrado interceptado C"><Bytes bytes={cipher} /></TraceRow>
        <TraceRow label="Δ = M ⊕ M′"><Bytes bytes={difference} /></TraceRow>
        <TraceRow label="Cifrado enviado C ⊕ Δ"><Bytes bytes={altered} /></TraceRow>
      </Panel>
      <Callout tone="warning">El secreto perfecto no protege la integridad: el OTP y todos los cifrados en flujo son maleables. Para detectar el cambio hace falta un MAC.</Callout>
    </>
  )
}

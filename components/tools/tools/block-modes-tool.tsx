"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, FORMATS, Mono, Panel, readMessage, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bitDistance, hexGroups, parseHex, readable } from "@/lib/tools/crypto/bytes"
import { BLOCK, decryptMode, encryptMode, encryptPicture, flipBit, MODES, needsPadding, pad, PICTURE, splitBlocks, unpad, type ModeId } from "@/lib/tools/crypto/modes"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = {
  modo: "cbc", formato: "texto", mensaje: "Transferir 100 €. Transferir 100 €. Adiós.", clave: "2b7e151628aed2a6abf7158809cf4f3c", iv: "000102030405060708090a0b0c0d0e0f", bit: "20",
}

const FORMULAS: Record<ModeId, { encrypt: string; decrypt: string; error: string }> = {
  ecb: { encrypt: "C_i=E(k,M_i)", decrypt: "M_i=D(k,C_i)", error: "El bloque del error sale destrozado y los demás, bien." },
  cbc: { encrypt: "C_i=E(k,M_i\\oplus C_{i-1}),\\quad C_0=IV", decrypt: "M_i=D(k,C_i)\\oplus C_{i-1}", error: "El bloque del error sale destrozado y en el siguiente cambia solo ese bit." },
  ctr: { encrypt: "C_i=M_i\\oplus E(k,IV+i)", decrypt: "M_i=C_i\\oplus E(k,IV+i)", error: "Solo cambia ese bit: es un cifrado en flujo." },
  ofb: { encrypt: "O_i=E(k,O_{i-1}),\\ O_0=IV,\\quad C_i=M_i\\oplus O_i", decrypt: "M_i=C_i\\oplus O_i", error: "Solo cambia ese bit: es un cifrado en flujo." },
}

export function BlockModesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = MODES.find((m) => m.value === values.modo)?.value ?? "cbc"
  const message = readMessage(values.formato, values.mensaje, "El mensaje", 320)
  const key = parseHex(values.clave, "La clave", [16, 24, 32])
  const iv = parseHex(values.iv, "El IV", [16])
  const size = message.ok ? 8 * (needsPadding(mode) ? pad(message.value).length : message.value.length) : 0
  const bit = parseIntegerIn(values.bit, "El bit", 1, Math.max(size, 1))
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Modo" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <SelectField label="El mensaje va en" value={values.formato === "hex" ? "hex" : "texto"} onChange={(v) => setValue("formato", v)} options={FORMATS} />
          <TextAreaField label="Mensaje" rows={3} value={values.mensaje} onChange={(v) => setValue("mensaje", v)} error={message.ok ? (message.value.length ? null : "Escribe algo.") : message.error} />
          <TextField label="Clave AES (hexadecimal)" value={values.clave} onChange={(v) => setValue("clave", v)} error={key.ok ? null : key.error} />
          {mode !== "ecb" && <TextField label="Vector inicial IV" value={values.iv} onChange={(v) => setValue("iv", v)} error={iv.ok ? null : iv.error} />}
          <NumberField label="Bit del cifrado que se estropea" value={values.bit} onChange={(v) => setValue("bit", v)} error={bit.ok ? null : bit.error} hint={`Del 1 al ${size}.`} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {message.ok && message.value.length && key.ok && iv.ok && bit.ok ? <Results mode={mode} message={message.value} secret={key.value} iv={iv.value} bit={bit.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ mode, message, secret, iv, bit }: { mode: ModeId; message: number[]; secret: number[]; iv: number[]; bit: number }) {
  const { rows, cipher } = encryptMode(mode, message, secret, iv)
  const padded = needsPadding(mode)
  const damaged = decryptMode(mode, flipBit(cipher, bit - 1), secret, iv)
  const original = padded ? pad(message) : message
  const wrong = splitBlocks(original).map((block, i) => bitDistance(block, damaged.slice(BLOCK * i, BLOCK * (i + 1))))
  const repeated = new Set(rows.map((r) => r.cipher.join())).size < rows.length
  const formula = FORMULAS[mode]
  return (
    <>
      <ResultCard statement={<MathBlock tex={formula.encrypt} />} label={`Cifrado (${cipher.length} bytes)`} value={<Mono className="block text-base font-semibold">{hexGroups(cipher)}</Mono>} detail={padded ? cipher.length - message.length === 1 ? "Se añade 1 byte de relleno, de valor 1." : `Se añaden ${cipher.length - message.length} bytes de relleno, todos con ese valor.` : "No hace falta relleno: mide lo mismo que el mensaje."} />
      <DataTable
        caption="Bloque a bloque"
        columns={["i", "Mᵢ", "Entra en AES", "Cᵢ"]}
        rows={rows.map((r, i) => ({ key: i, cells: [i + 1, <Bytes key="m" bytes={r.plain} text />, <Mono key="i">{hexGroups(r.cipherInput)}</Mono>, <Mono key="c">{hexGroups(r.cipher)}</Mono>] }))}
      />
      {mode === "ecb" && repeated && <Callout tone="warning">Hay bloques cifrados iguales porque los bloques en claro lo son: ECB enseña la estructura del mensaje.</Callout>}
      <PicturePanel mode={mode} secret={secret} iv={iv} />
      <Panel title={`Si se estropea el bit ${bit} del cifrado`}>
        <MathBlock tex={formula.decrypt} />
        <p className="text-sm">{formula.error}</p>
        <TraceRow label="Lo que se descifra"><Bytes bytes={damaged} /></TraceRow>
        <TraceRow label="Como texto"><Mono>{splitBlocks(damaged).map((b) => readable(b)).join(" | ")}</Mono></TraceRow>
        {padded && !unpad(damaged) && <p className="text-sm text-muted-foreground">Además, el relleno ya no es válido.</p>}
      </Panel>
      <DataTable caption="Bits equivocados en cada bloque descifrado" columns={["Bloque", "Bits distintos de 128"]} rows={wrong.map((d, i) => ({ key: i, highlighted: d > 0, cells: [i + 1, d] }))} />
      <Steps title="Qué se le pide al IV">
        <p>En CBC tiene que ser impredecible y distinto en cada mensaje. En CTR y OFB basta con que no se repita con la misma clave, pero ahí es imprescindible: repetirlo es usar dos veces la misma clave en flujo. El IV no es secreto y viaja con el cifrado.</p>
        <p>ECB y CBC necesitan bloques completos. Con el relleno de los apuntes, si al mensaje le faltan s bytes se añaden s bytes de valor s, y si está completo se añade un bloque entero, para poder quitarlo sin dudas. CTR y OFB solo usan AES para cifrar, y CTR se puede hacer en paralelo.</p>
      </Steps>
    </>
  )
}

function PicturePanel({ mode, secret, iv }: { mode: ModeId; secret: number[]; iv: number[] }) {
  const id = [mode, ...secret, ...iv].join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cells = useMemo(() => encryptPicture(mode, secret, iv), [id])
  const plain = PICTURE.flatMap((row) => [...row].map((c) => (c === "#" ? 0x33 : 0xee)))
  const picture = (values: number[], label: string) => (
    <figure className="space-y-1">
      <svg viewBox="0 0 16 16" className="size-36 rounded border" role="img" aria-label={label} shapeRendering="crispEdges">
        {values.map((v, i) => (
          <rect key={i} x={i % 16} y={Math.floor(i / 16)} width={1} height={1} fill={`rgb(${v} ${v} ${v})`} />
        ))}
      </svg>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  )
  return (
    <Panel title="Un dibujo cifrado con esta clave (cada casilla es un bloque)">
      <div className="flex flex-wrap gap-6">
        {picture(plain, "Original")}
        {picture(cells, `Cifrado en ${mode.toUpperCase()}`)}
      </div>
      <p className="text-sm text-muted-foreground">{mode === "ecb" ? "Los bloques iguales se cifran igual, así que la silueta se sigue viendo." : "Cada bloque depende de su posición o de los anteriores: no queda rastro del dibujo."}</p>
    </Panel>
  )
}

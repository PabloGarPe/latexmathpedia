"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, FORMATS, Mono, MonoResult, Panel, readMessage, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { hexGroups, parseHex, readable } from "@/lib/tools/crypto/bytes"
import { COMPOSITIONS, flipBit, forge, macBlocks, MACS, open, padOneZeros, seal, splitBlocks, type CompositionId, type MacId, type Sealed } from "@/lib/tools/crypto/modes"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "mac", label: "MAC con un cifrado en bloque" },
  { value: "autenticado", label: "Cifrado autenticado" },
] as const
const TARGETS = [
  { value: "iv", label: "El vector inicial" },
  { value: "cuerpo", label: "El texto cifrado" },
  { value: "marca", label: "La marca" },
] as const

const DEFAULTS = {
  vista: "mac", mac: "cbc", formato: "texto", mensaje: "Pagar 10 euros", k1: "2b7e151628aed2a6abf7158809cf4f3c", k2: "603deb1015ca71be2b73aef0857d7781", extension: "20792031303030206575726f73206d61",
  esquema: "sin", orden: "Pagar 100 euros a Alicia", iv: "000102030405060708090a0b0c0d0e0f", donde: "iv", bit: "53",
}

export function MessageAuthenticationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = values.vista === "autenticado" ? "autenticado" : "mac"
  const macId = MACS.find((m) => m.value === values.mac)?.value ?? "cbc"
  const scheme = COMPOSITIONS.find((c) => c.value === values.esquema)?.value ?? "sin"
  const target = TARGETS.find((t) => t.value === values.donde)?.value ?? "iv"
  const message = readMessage(values.formato, view === "mac" ? values.mensaje : values.orden, "El mensaje", 256)
  const k1 = parseHex(values.k1, "La clave", [16])
  const k2 = parseHex(values.k2, "La segunda clave", [16])
  const extension = parseHex(values.extension, "El bloque", [16])
  const iv = parseHex(values.iv, "El IV", [16])
  const bit = parseIntegerIn(values.bit, "El bit", 1, 128)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué ver" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view === "mac" ? <SelectField label="Construcción" value={macId} onChange={(v) => setValue("mac", v)} options={MACS} /> : <SelectField label="Esquema" value={scheme} onChange={(v) => setValue("esquema", v)} options={COMPOSITIONS} />}
          <SelectField label="El mensaje va en" value={values.formato === "hex" ? "hex" : "texto"} onChange={(v) => setValue("formato", v)} options={FORMATS} />
          <TextAreaField label="Mensaje" rows={2} value={view === "mac" ? values.mensaje : values.orden} onChange={(v) => setValue(view === "mac" ? "mensaje" : "orden", v)} error={message.ok ? null : message.error} />
          <TextField label={view === "mac" ? "Clave k (16 bytes)" : "Clave de cifrado"} value={values.k1} onChange={(v) => setValue("k1", v)} error={k1.ok ? null : k1.error} />
          <TextField label={view === "mac" ? "Segunda clave k₁" : "Clave del MAC"} value={values.k2} onChange={(v) => setValue("k2", v)} error={k2.ok ? null : k2.error} />
          {view === "mac" ? (
            <>{(macId === "cascada" || macId === "nmac") && <TextField label="Bloque W que añade el atacante" value={values.extension} onChange={(v) => setValue("extension", v)} error={extension.ok ? null : extension.error} />}</>
          ) : (
            <>
              <TextField label="Vector inicial" value={values.iv} onChange={(v) => setValue("iv", v)} error={iv.ok ? null : iv.error} />
              <SelectField label="Qué altera el atacante" value={target} onChange={(v) => setValue("donde", v)} options={TARGETS} />
              <NumberField label="Bit que cambia" value={values.bit} onChange={(v) => setValue("bit", v)} error={bit.ok ? null : bit.error} hint="Del 1 al 128. En el IV, el 53 cambia el 1 de «100» por un 9." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!message.ok || !k1.ok || !k2.ok ? (
        <InvalidNotice />
      ) : view === "mac" ? (
        extension.ok ? <MacResults id={macId} message={message.value} k1={k1.value} k2={k2.value} extension={extension.value} /> : <InvalidNotice />
      ) : iv.ok && bit.ok ? (
        <SealedResults id={scheme} message={message.value} ke={k1.value} km={k2.value} iv={iv.value} target={target} bit={bit.value - 1} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function MacResults({ id, message, k1, k2, extension }: { id: MacId; message: number[]; k1: number[]; k2: number[]; extension: number[] }) {
  const blocks = splitBlocks(padOneZeros(message))
  const { chain, tag } = macBlocks(id, blocks, k1, k2)
  const forgery = forge(id, blocks, tag, extension, k1, k2)
  const second = id === "ecbc" || id === "nmac"
  return (
    <>
      <ResultCard label={`Marca T con ${MACS.find((m) => m.value === id)!.label}`} value={<MonoResult>{hexGroups(tag)}</MonoResult>} detail="Con AES-128 como cifrado en bloque." />
      <DataTable
        caption="La cadena (el mensaje se rellena con un bit 1 y ceros)"
        columns={["i", "Bloque", id === "cbc" || id === "ecbc" ? "E(k, anterior ⊕ bloque)" : "E(anterior, bloque)"]}
        rows={[
          ...blocks.map((b, i) => ({ key: i, cells: [i + 1, <Mono key="b">{hexGroups(b)}</Mono>, <Mono key="c">{hexGroups(chain[i])}</Mono>] })),
          ...(second ? [{ key: "f", highlighted: true, cells: ["Final", "Se cifra con la segunda clave", <Mono key="t">{hexGroups(tag)}</Mono>] }] : []),
        ]}
      />
      <Panel title="Intento de falsificación: el atacante solo conoce el mensaje y su marca">
        <TraceRow label="Mensaje nuevo"><Mono>{forgery.blocks.map((b) => hexGroups(b)).join(" | ")}</Mono></TraceRow>
        <TraceRow label="Marca que propone"><Bytes bytes={forgery.claimed} /></TraceRow>
        <TraceRow label="Marca de verdad"><Bytes bytes={forgery.real} /></TraceRow>
        <p className="text-sm text-muted-foreground">Cómo la calcula: {forgery.how}.</p>
      </Panel>
      <Callout tone={forgery.valid ? "warning" : "info"}>{forgery.valid ? "Coinciden: ha firmado un mensaje nuevo sin conocer la clave. Esta construcción no es un MAC seguro para mensajes de longitud variable." : "No coinciden: el último cifrado con la segunda clave esconde el valor de la cadena y la extensión no funciona."}</Callout>
      <Steps title="Por qué funciona la extensión">
        <p>En CBC «a secas», tras procesar M la cadena vale T. Si el bloque siguiente es M₁ ⊕ T, entra en el cifrado T ⊕ M₁ ⊕ T = M₁, que es lo mismo que entró al principio, y desde ahí todo se repite hasta volver a dar T.</p>
        <p>En la cascada, T es justo la clave con la que se cifraría el bloque siguiente, así que cualquiera puede seguir. ECBC-MAC y NMAC cierran con otra clave. Los mensajes extendidos llevan el relleno del primero en medio, pero siguen siendo mensajes válidos.</p>
      </Steps>
    </>
  )
}

function SealedResults({ id, message, ke, km, iv, target, bit }: { id: CompositionId; message: number[]; ke: number[]; km: number[]; iv: number[]; target: string; bit: number }) {
  const sealed = seal(id, message, ke, km, iv)
  const noTag = target === "marca" && !sealed.tag.length
  const altered: Sealed = noTag
    ? id === "mte" ? { ...sealed, body: flipBit(sealed.body, 8 * (sealed.body.length - 16) + bit) } : sealed
    : { iv: target === "iv" ? flipBit(iv, bit) : iv, body: target === "cuerpo" ? flipBit(sealed.body, bit) : sealed.body, tag: target === "marca" ? flipBit(sealed.tag, bit) : sealed.tag }
  const result = open(id, altered, ke, km)
  const intact = noTag && id !== "mte"
  return (
    <>
      <ResultCard label="Lo que hace quien recibe el mensaje alterado" value={intact ? "No hay marca que alterar" : result.message ? "Lo acepta" : "Lo rechaza"} detail={intact ? "En este esquema solo viajan el IV y el cifrado." : result.reason} />
      {result.message && !intact && (
        <Callout tone="warning">
          Lee «{readable(result.message)}» y se envió «{readable(message)}». En CBC, cambiar un bit del IV cambia justo ese bit del primer bloque.
        </Callout>
      )}
      <Panel title="Lo que viaja">
        <TraceRow label="IV"><Bytes bytes={sealed.iv} /></TraceRow>
        <TraceRow label={id === "mte" ? "E(M ‖ marca)" : "E(M)"}><Bytes bytes={sealed.body} /></TraceRow>
        {sealed.tag.length > 0 && <TraceRow label={id === "etm" ? "MAC(IV ‖ E(M))" : "MAC(M)"}><Bytes bytes={sealed.tag} /></TraceRow>}
      </Panel>
      <DataTable
        caption="Las formas de combinar cifrado y MAC"
        columns={["Esquema", "Qué se manda", "Valoración"]}
        rows={[
          { key: "etm", highlighted: id === "etm", cells: ["Cifrar y luego MAC", "E(M) ‖ MAC(E(M))", "Siempre segura (IPsec)"] },
          { key: "mte", highlighted: id === "mte", cells: ["MAC y luego cifrar", "E(M ‖ MAC(M))", "Segura con CTR o CBC aleatorio, pero descifra antes de comprobar (TLS clásico)"] },
          { key: "eam", highlighted: id === "eam", cells: ["Cifrar y MAC", "E(M) ‖ MAC(M)", "La marca del mensaje puede delatar algo de él (SSH)"] },
        ]}
      />
      <Steps title="Regla práctica">
        <p>Cifrar no autentica: un cifrado seguro frente a quien solo escucha deja de serlo si el atacante puede modificar lo que viaja. Se cifra y se calcula el MAC del cifrado, con claves independientes; quien recibe comprueba la marca y solo entonces descifra. En la práctica se usa un modo que ya lo hace todo, como AES-GCM o ChaCha20-Poly1305.</p>
      </Steps>
    </>
  )
}

"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { buildHeader, fragment, PROTOCOLS } from "@/lib/tools/digital/datagram"
import { hex16 } from "@/lib/tools/digital/errors"
import { parseAddress, toAddress } from "@/lib/tools/digital/ipv4"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const PROTOCOL_OPTIONS = Object.entries(PROTOCOLS).filter(([n]) => [1, 6, 17].includes(Number(n))).map(([n, name]) => ({ value: n, label: `${name} (${n})` }))
const DF = [
  { value: "0", label: "DF = 0 (se puede fragmentar)" },
  { value: "1", label: "DF = 1 (no fragmentar)" },
] as const

const DEFAULTS = { origen: "192.168.0.1", destino: "192.168.0.199", proto: "17", ttl: "64", id: "4660", total: "4000", mtu: "1500", df: "0", tos: "0" }

const hex2 = (value: number) => value.toString(16).toUpperCase().padStart(2, "0")
const bin8 = (value: number) => value.toString(2).padStart(8, "0")

export function DatagramTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const source = parseAddress(values.origen)
  const destination = parseAddress(values.destino)
  const ttl = parseIntegerIn(values.ttl, "El TTL", 0, 255)
  const id = parseIntegerIn(values.id, "La identificación", 0, 65535)
  const total = parseIntegerIn(values.total, "La longitud total", 21, 65535)
  const mtu = parseIntegerIn(values.mtu, "La MTU", 28, 65535)
  const tos = parseIntegerIn(values.tos, "El tipo de servicio", 0, 255)
  const ready = source != null && destination != null && ttl.ok && id.ok && total.ok && mtu.ok && tos.ok
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Dirección origen" value={values.origen} onChange={(v) => setValue("origen", v)} error={source == null ? "Cuatro números de 0 a 255 separados por puntos." : null} />
          <TextField label="Dirección destino" value={values.destino} onChange={(v) => setValue("destino", v)} error={destination == null ? "Cuatro números de 0 a 255 separados por puntos." : null} />
          <SelectField label="Protocolo" value={values.proto} onChange={(v) => setValue("proto", v)} options={PROTOCOL_OPTIONS} />
          <NumberField label="TTL" value={values.ttl} onChange={(v) => setValue("ttl", v)} error={ttl.ok ? null : ttl.error} />
          <NumberField label="Identificación" value={values.id} onChange={(v) => setValue("id", v)} error={id.ok ? null : id.error} />
          <NumberField label="Longitud total (bytes, cabecera incluida)" value={values.total} onChange={(v) => setValue("total", v)} error={total.ok ? null : total.error} />
          <NumberField label="MTU del enlace (bytes)" value={values.mtu} onChange={(v) => setValue("mtu", v)} error={mtu.ok ? null : mtu.error} />
          <SelectField label="Bit DF" value={values.df === "1" ? "1" : "0"} onChange={(v) => setValue("df", v)} options={DF} />
          <NumberField label="Tipo de servicio (TOS)" value={values.tos} onChange={(v) => setValue("tos", v)} error={tos.ok ? null : tos.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? (
        <InvalidNotice />
      ) : (
        <Result
          fields={{ tos: tos.value, totalLength: total.value, id: id.value, df: values.df === "1", mf: false, offset: 0, ttl: ttl.value, protocol: Number(values.proto), source, destination }}
          mtu={mtu.value}
        />
      )}
    </ToolLayout>
  )
}

function Result({ fields, mtu }: { fields: Parameters<typeof buildHeader>[0]; mtu: number }) {
  const header = buildHeader(fields)
  const frag = fragment(fields.totalLength, 5, mtu, { df: fields.df })
  const words = [0, 1, 2, 3, 4].map((row) => header.bytes.slice(row * 4, row * 4 + 4))
  const names = ["Versión · IHL · TOS · longitud total", "Identificación · banderas · desplazamiento", "TTL · protocolo · suma de comprobación", "Dirección origen", "Dirección destino"]
  return (
    <>
      <ResultCard
        label="Suma de comprobación de la cabecera"
        value={<span className="font-mono">{hex16(header.checksum)}h</span>}
        detail={`Cabecera de 20 bytes (IHL = 5). Se calcula con el campo a 0 y se guarda el complemento a 1 de la suma de sus 10 palabras de 16 bits.`}
      />
      <DataTable
        caption="La cabecera, palabra de 32 bits a palabra"
        columns={["Palabra", "Contenido", "Hexadecimal", "Binario"]}
        rows={words.map((word, i) => ({
          key: i,
          cells: [i + 1, names[i], <span key="h" className="font-mono">{word.map(hex2).join(" ")}</span>, <span key="b" className="font-mono text-xs">{word.map(bin8).join(" ")}</span>],
        }))}
      />
      <StatGrid>
        <Stat label="Origen" value={toAddress(fields.source)} />
        <Stat label="Destino" value={toAddress(fields.destination)} />
        <Stat label="Protocolo" value={PROTOCOLS[fields.protocol] ?? fields.protocol} />
        <Stat label="Datos (carga útil)" value={`${fields.totalLength - 20} bytes`} />
      </StatGrid>
      {!frag.ok ? (
        <InvalidNotice>{frag.error}</InvalidNotice>
      ) : !frag.needed ? (
        <Stat label="Fragmentación" value={`No hace falta: ${fields.totalLength} bytes caben en una MTU de ${mtu}.`} />
      ) : (
        <>
          <DataTable
            caption={`Fragmentación para una MTU de ${mtu}: cada fragmento (salvo el último) lleva un múltiplo de 8 bytes de datos, ${frag.perFragment} como máximo; el desplazamiento se mide en unidades de 8 bytes`}
            columns={["Fragmento", "Datos", "Longitud total", "MF", "Desplazamiento", "Bytes de datos"]}
            rows={frag.fragments.map((f) => ({ key: f.index, cells: [f.index, f.dataLength, f.totalLength, f.mf ? 1 : 0, f.offsetUnits, `${f.from} – ${f.to}`] }))}
          />
          <Steps title="Cómo se reensambla">
            <p>El destino junta los fragmentos con la misma identificación, los coloca por desplazamiento × 8 y sabe que ha terminado cuando recibe el que tiene MF = 0 y no faltan huecos. Cada fragmento lleva su propia cabecera con su suma de comprobación.</p>
          </Steps>
        </>
      )}
    </>
  )
}

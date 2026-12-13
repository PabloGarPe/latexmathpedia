"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { addressKind, parseAddress, parsePrefix, split, subnet, toAddress, toBinary, vlsm } from "@/lib/tools/digital/ipv4"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "red", label: "Datos de la red" },
  { value: "partes", label: "Dividir en subredes iguales" },
  { value: "vlsm", label: "VLSM (equipos por subred)" },
] as const

const DEFAULTS = { ip: "192.168.10.77", p: "24", modo: "red", num: "4", hosts: "100 50 25 2" }
const MAX_REQUESTS = 64

export function SubnetTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "partes" || values.modo === "vlsm" ? values.modo : "red"
  const address = parseAddress(values.ip)
  const prefix = parsePrefix(values.p)
  const count = parseIntegerIn(values.num, "El número de subredes", 1, 65536)
  const tokens = values.hosts.split(/[\s,;]+/).filter(Boolean)
  const hosts = tokens.map(Number)
  const hostsError =
    tokens.length === 0 || tokens.some((token) => !/^\d{1,8}$/.test(token) || Number(token) < 1)
      ? "Escribe cuántos equipos necesita cada subred, separados por espacios."
      : tokens.length > MAX_REQUESTS
        ? `Como mucho ${MAX_REQUESTS} subredes.`
        : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Dirección IPv4" value={values.ip} onChange={(v) => setValue("ip", v)} error={address == null ? "Cuatro números de 0 a 255 separados por puntos." : null} />
          <TextField label="Prefijo o máscara" value={values.p} onChange={(v) => setValue("p", v)} error={prefix == null ? "Un prefijo de 0 a 32 (/24) o una máscara (255.255.255.0)." : null} />
          <SelectField label="Calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "partes" && <NumberField label="Número de subredes" value={values.num} onChange={(v) => setValue("num", v)} error={count.ok ? null : count.error} />}
          {mode === "vlsm" && <TextField label="Equipos de cada subred" value={values.hosts} onChange={(v) => setValue("hosts", v)} error={hostsError} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {address == null || prefix == null ? (
        <InvalidNotice />
      ) : mode === "partes" ? (
        count.ok ? <Split address={address} prefix={prefix} count={count.value} /> : <InvalidNotice />
      ) : mode === "vlsm" ? (
        hostsError ? <InvalidNotice /> : <Vlsm address={address} prefix={prefix} hosts={hosts} />
      ) : (
        <Network address={address} prefix={prefix} />
      )}
    </ToolLayout>
  )
}

const range = (net: ReturnType<typeof subnet>) => `${toAddress(net.first)} – ${toAddress(net.last)}`

function Network({ address, prefix }: { address: number; prefix: number }) {
  const net = subnet(address, prefix)
  const kind = addressKind(address)
  return (
    <>
      <ResultCard label="Dirección de red" value={`${toAddress(net.network)}/${prefix}`} detail={`Máscara ${toAddress(net.mask)}`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Broadcast" value={prefix >= 31 ? "no hay" : toAddress(net.broadcast)} />
        <Stat label="Equipos utilizables" value={formatNumber(net.hosts, 10)} />
        <Stat label="Rango de equipos" value={range(net)} />
        <Stat label="Máscara inversa (wildcard)" value={toAddress(~net.mask >>> 0)} />
        <Stat label="Clase" value={kind.class} />
        <Stat label="Ámbito" value={kind.scope} />
      </div>
      <DataTable
        caption="En binario: la red es la dirección AND la máscara"
        columns={["", "Binario"]}
        rows={[
          ["Dirección", address],
          ["Máscara", net.mask],
          ["Red", net.network],
          ["Broadcast", net.broadcast],
        ].map(([label, value]) => ({ key: String(label), cells: [label, <code key="v" className="font-mono text-xs">{toBinary(value as number)}</code>] }))}
      />
    </>
  )
}

function Split({ address, prefix, count }: { address: number; prefix: number; count: number }) {
  const result = split(address, prefix, count)
  if (!result) return <ResultCard label="Subredes" value="No caben" detail={`No se puede dividir una /${prefix} en ${count} subredes.`} />
  return (
    <>
      <ResultCard label="Prefijo de cada subred" value={`/${result.prefix}`} detail={`Salen ${result.total} subredes de ${formatNumber(result.subnets[0].hosts, 10)} equipos.`} />
      <DataTable
        caption={result.subnets.length < count ? `Las primeras ${result.subnets.length} subredes` : "Subredes"}
        columns={["#", "Red", "Primer equipo", "Último equipo", "Broadcast"]}
        rows={result.subnets.map((net, i) => ({ key: i, cells: [i + 1, `${toAddress(net.network)}/${net.prefix}`, toAddress(net.first), toAddress(net.last), toAddress(net.broadcast)] }))}
      />
    </>
  )
}

function Vlsm({ address, prefix, hosts }: { address: number; prefix: number; hosts: number[] }) {
  const result = vlsm(address, prefix, hosts)
  return (
    <>
      <ResultCard
        label="Reparto VLSM"
        value={result.fits ? "Caben todas" : "No caben"}
        detail={`Se necesitan ${formatNumber(result.used, 10)} direcciones de las ${formatNumber(result.available, 10)} del bloque.`}
      />
      <DataTable
        caption="De mayor a menor, cada subred ocupa la potencia de 2 que admite sus equipos, la red y el broadcast"
        columns={["Equipos pedidos", "Red", "Rango de equipos", "Broadcast", "Libres"]}
        rows={result.assigned.map((item) => ({
          key: item.index,
          cells: item.subnet
            ? [item.needed, `${toAddress(item.subnet.network)}/${item.subnet.prefix}`, range(item.subnet), toAddress(item.subnet.broadcast), item.subnet.hosts - item.needed]
            : [item.needed, "no cabe", "—", "—", "—"],
        }))}
      />
    </>
  )
}

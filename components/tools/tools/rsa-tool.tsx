"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult, Panel, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bitLength, parseBig, powMod } from "@/lib/tools/crypto/primes"
import { decryptCrt, fixedCount, fixedMessages, pairedKeys, rsaKeys, short, type RsaKeys } from "@/lib/tools/crypto/rsa"

const VIEWS = [
  { value: "cifrar", label: "Cifrar un mensaje" },
  { value: "descifrar", label: "Descifrar un cifrado" },
  { value: "patologias", label: "Mensajes fijos y claves parejas" },
] as const
const DEFAULTS = { vista: "cifrar", p: "5", q: "11", e: "3", m: "4", c: "12" }
const ZERO = BigInt(0)

export function RsaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "cifrar"
  const p = parseBig(values.p, "p", BigInt(2))
  const q = parseBig(values.q, "q", BigInt(2))
  const e = parseBig(values.e, "e", BigInt(1))
  const keys = useMemo(() => {
    const [p, q, e] = [parseBig(values.p, "p", BigInt(2)), parseBig(values.q, "q", BigInt(2)), parseBig(values.e, "e", BigInt(1))]
    return p.ok && q.ok && e.ok ? rsaKeys(p.value, q.value, e.value) : null
  }, [values.p, values.q, values.e])
  const top = keys?.ok ? keys.value.N - BigInt(1) : undefined
  const m = parseBig(values.m, "M", ZERO, top)
  const c = parseBig(values.c, "C", ZERO, top)
  const input = view === "descifrar" ? c : m
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué hacer" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          <NumberField label="Primo p" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Secreto. De hasta 300 cifras." />
          <NumberField label="Primo q" value={values.q} onChange={(v) => setValue("q", v)} error={q.ok ? null : q.error} />
          <NumberField label="Exponente público e" value={values.e} onChange={(v) => setValue("e", v)} error={e.ok ? null : e.error} hint="Primo con φ(N). Lo habitual es 65537." />
          {view === "cifrar" && <NumberField label="Mensaje M" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} hint="Un número menor que N." />}
          {view === "descifrar" && <NumberField label="Cifrado C" value={values.c} onChange={(v) => setValue("c", v)} error={c.ok ? null : c.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!keys ? <InvalidNotice /> : !keys.ok ? <InvalidNotice>{keys.error}</InvalidNotice> : view === "patologias" ? <Pathologies keys={keys.value} /> : input.ok ? <Operation keys={keys.value} value={input.value} decrypt={view === "descifrar"} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function KeyPanel({ keys }: { keys: RsaKeys }) {
  return (
    <Panel title="Las claves">
      <TraceRow label="N = p·q"><Mono>{String(keys.N)}</Mono> ({bitLength(keys.N)} bits)</TraceRow>
      <TraceRow label="φ(N) = (p−1)(q−1)"><Mono>{String(keys.phi)}</Mono></TraceRow>
      <TraceRow label="Pública (N, e)"><Mono>({short(keys.N)}, {String(keys.e)})</Mono></TraceRow>
      <TraceRow label="Privada d = e⁻¹ mod φ(N)"><Mono>{String(keys.d)}</Mono></TraceRow>
    </Panel>
  )
}

function Operation({ keys, value, decrypt }: { keys: RsaKeys; value: bigint; decrypt: boolean }) {
  const cipher = decrypt ? value : powMod(value, keys.e, keys.N)
  const crt = decryptCrt(cipher, keys)
  const { p, q } = keys
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={decrypt ? "M=C^d\\bmod N" : "C=M^e\\bmod N"} />}
        label={decrypt ? "Mensaje en claro" : "Mensaje cifrado"}
        value={<MonoResult>{String(decrypt ? crt.m : cipher)}</MonoResult>}
        detail={!decrypt && cipher === value ? "¡El cifrado es igual que el mensaje! Es uno de los mensajes fijos." : decrypt ? `Comprobación: ese número elevado a e = ${keys.e} da ${short(powMod(crt.m, keys.e, keys.N))}.` : `Al descifrarlo vuelve a salir ${short(crt.m)}.`}
      />
      <KeyPanel keys={keys} />
      <DataTable
        caption="Descifrado con el teorema chino del resto: dos potencias con números de la mitad de tamaño"
        columns={["Paso", "Módulo p", "Módulo q"]}
        rows={[
          { key: 1, cells: ["Módulo", <Mono key="p">{short(p)}</Mono>, <Mono key="q">{short(q)}</Mono>] },
          { key: 2, cells: ["C reducido", <Mono key="p">{short(crt.cp)}</Mono>, <Mono key="q">{short(crt.cq)}</Mono>] },
          { key: 3, cells: ["Exponente d mod (primo − 1)", <Mono key="p">{short(keys.dp)}</Mono>, <Mono key="q">{short(keys.dq)}</Mono>] },
          { key: 4, highlighted: true, cells: ["Potencia", <Mono key="p">M_p = {short(crt.mp)}</Mono>, <Mono key="q">M_q = {short(crt.mq)}</Mono>] },
          { key: 5, cells: ["Inverso del otro primo", <Mono key="p">q⁻¹ = {short(keys.qInverse)}</Mono>, <Mono key="q">p⁻¹ = {short(crt.pInverse)}</Mono>] },
        ]}
      />
      <Panel title="Y se juntan">
        <MathBlock tex={"M=M_p\\cdot q\\cdot q^{-1}_{(p)}+M_q\\cdot p\\cdot p^{-1}_{(q)}\\bmod N"} />
        <Mono className="block">{short(crt.mp)}·{short(q)}·{short(keys.qInverse)} + {short(crt.mq)}·{short(p)}·{short(crt.pInverse)} ≡ {short(crt.m)}</Mono>
      </Panel>
      {bitLength(keys.N) < 1024 && <Callout tone="warning">Un módulo de {bitLength(keys.N)} bits se factoriza: hoy se piden 2048 como mínimo.</Callout>}
      <Steps title="Por qué el RSA de libro de texto no se usa tal cual">
        <p>Es determinista: el mismo mensaje da siempre el mismo cifrado, y como la clave de cifrar es pública cualquiera puede cifrar «SÍ» y «NO» y comparar. También es multiplicativo: el producto de dos cifrados es el cifrado del producto.</p>
        <p>En la práctica se cifra con RSA una clave aleatoria, con un relleno aleatorio (OAEP o PKCS #1), y el mensaje va con esa clave en un cifrado simétrico autenticado.</p>
      </Steps>
    </>
  )
}

function Pathologies({ keys }: { keys: RsaKeys }) {
  const list = useMemo(() => fixedMessages(keys), [keys])
  const count = fixedCount(keys)
  const paired = pairedKeys(keys)
  return (
    <>
      <ResultCard statement={<MathBlock tex={"\\big(1+\\operatorname{mcd}(e-1,p-1)\\big)\\big(1+\\operatorname{mcd}(e-1,q-1)\\big)"} />} label="Mensajes que se cifran en sí mismos" value={short(count)} detail={count === BigInt(9) ? "Es el mínimo posible con p y q impares." : "Siempre hay al menos 9."} />
      <KeyPanel keys={keys} />
      <Panel title="Mensajes fijos: Mᵉ ≡ M (mod N)">
        {list ? <Mono>{list.slice(0, 200).join(", ")}{list.length > 200 ? "…" : ""}</Mono> : <p className="text-sm text-muted-foreground">N es demasiado grande para listarlos. Siempre están 0, 1 y N − 1.</p>}
      </Panel>
      <StatGrid>
        <Stat label="γ = mcm(p−1, q−1)" value={<Mono>{short(keys.gamma)}</Mono>} />
        <Stat label="d_γ = e⁻¹ mod γ" value={<Mono>{short(keys.dGamma)}</Mono>} />
        <Stat label="Exponentes que descifran" value={<Mono>{short(paired.total)}</Mono>} />
      </StatGrid>
      <DataTable caption="Claves privadas parejas: d_γ, d_γ + γ, d_γ + 2γ… menores que N" columns={["k", "d_γ + k·γ", "¿Es d?"]} rows={paired.first.map((d, i) => ({ key: i, highlighted: d === keys.d, cells: [i, <Mono key="d">{short(d)}</Mono>, d === keys.d ? "Sí" : "No, pero descifra igual"] }))} moreLabel={`Ver ${paired.first.length} exponentes`} />
      <Steps title="De dónde salen">
        <p>Mᵉ ≡ M módulo un primo p tiene la solución 0 y las de Mᵉ⁻¹ ≡ 1, que son mcd(e − 1, p − 1). Cada pareja de soluciones, una módulo p y otra módulo q, da un mensaje fijo por el teorema chino.</p>
        <p>Para descifrar basta que e·d ≡ 1 módulo p − 1 y módulo q − 1, es decir, módulo su mínimo común múltiplo γ, que es más pequeño que φ(N). Con primos seguros, p = 2r + 1 y q = 2s + 1, mcd(p − 1, q − 1) = 2 y hay las menos claves parejas posibles.</p>
      </Steps>
    </>
  )
}

"use client"

import { useState } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, Mono, MonoResult, Panel, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bitDistance, hexGroups, parseHex, toBits, toHex } from "@/lib/tools/crypto/bytes"
import { badParity, bytesOf, des, hexOf, tripleDes } from "@/lib/tools/crypto/des"
import { flipBit } from "@/lib/tools/crypto/modes"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const ALGORITHMS = [
  { value: "des", label: "DES (clave de 8 bytes)" },
  { value: "3des2", label: "3DES con dos claves (16 bytes)" },
  { value: "3des3", label: "3DES con tres claves (24 bytes)" },
] as const
const DIRECTIONS = [
  { value: "cifrar", label: "Cifrar" },
  { value: "descifrar", label: "Descifrar" },
] as const
const SIZES = { des: 8, "3des2": 16, "3des3": 24 }
const DEFAULTS = { alg: "des", sentido: "cifrar", bloque: "0123456789ABCDEF", clave: "133457799BBCDFF1", clave16: "133457799BBCDFF10E329232EA6D0D73", clave24: "133457799BBCDFF10E329232EA6D0D73FEDCBA9876543210", bit: "1" }

const group = (bits: number[], size: number) => bits.join("").match(new RegExp(`.{1,${size}}`, "g"))!.join(" ")

export function DesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const alg = ALGORITHMS.find((a) => a.value === values.alg)?.value ?? "des"
  const decrypt = values.sentido === "descifrar"
  const keyName = alg === "des" ? "clave" : alg === "3des2" ? "clave16" : "clave24"
  const block = parseHex(values.bloque, "El bloque", [8])
  const key = parseHex(values[keyName], "La clave", [SIZES[alg]])
  const bit = parseIntegerIn(values.bit, "El bit", 1, 64)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={alg} onChange={(v) => setValue("alg", v)} options={ALGORITHMS} />
          <SelectField label="Sentido" value={decrypt ? "descifrar" : "cifrar"} onChange={(v) => setValue("sentido", v)} options={DIRECTIONS} />
          <TextField label="Bloque (16 cifras hexadecimales)" value={values.bloque} onChange={(v) => setValue("bloque", v)} error={block.ok ? null : block.error} />
          <TextField label="Clave (hexadecimal)" value={values[keyName]} onChange={(v) => setValue(keyName, v)} error={key.ok ? null : key.error} />
          {alg === "des" && <NumberField label="Bit que se cambia en la avalancha" value={values.bit} onChange={(v) => setValue("bit", v)} error={bit.ok ? null : bit.error} hint="Del 1 al 64 del bloque de entrada." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!block.ok || !key.ok ? <InvalidNotice /> : alg !== "des" ? <TripleResults block={block.value} secret={key.value} decrypt={decrypt} /> : bit.ok ? <DesResults block={block.value} secret={key.value} decrypt={decrypt} bit={bit.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function DesResults({ block, secret, decrypt, bit }: { block: number[]; secret: number[]; decrypt: boolean; bit: number }) {
  const [round, setRound] = useState(0)
  const trace = des(block, secret, decrypt)
  const other = des(flipBit(block, bit - 1), secret, decrypt)
  const r = trace.rounds[round]
  const parity = badParity(secret)
  const distances = trace.rounds.map((x, i) => bitDistance(bytesOf([...x.nextLeft, ...x.nextRight]), bytesOf([...other.rounds[i].nextLeft, ...other.rounds[i].nextRight])))
  return (
    <>
      <ResultCard label={decrypt ? "Bloque en claro" : "Bloque cifrado"} value={<MonoResult>{hexGroups(trace.output)}</MonoResult>} detail={decrypt ? "El mismo circuito con las claves de ronda al revés." : "16 rondas de Feistel entre la permutación inicial y su inversa."} />
      {parity.length > 0 && <Callout>En una clave DES cada byte lleva un bit de paridad (impar). No se cumple en {parity.length === 1 ? `el byte ${parity[0] + 1}` : `los bytes ${parity.map((i) => i + 1).join(", ")}`}; no afecta al resultado, porque ese bit no se usa.</Callout>}
      <Panel title={`Ronda ${round + 1} de 16`}>
        <Stepper count={16} index={round} onChange={setRound} label="Ronda" firstNumber={1} />
        <TraceRow label="Izquierda y derecha"><Mono>{hexOf(r.left)} · {hexOf(r.right)}</Mono></TraceRow>
        <TraceRow label="Clave de ronda (48)"><Mono>{group(r.key, 6)}</Mono></TraceRow>
        <TraceRow label="Expansión de R"><Mono>{group(r.expanded, 6)}</Mono></TraceRow>
        <TraceRow label="XOR con la clave"><Mono>{group(r.mixed, 6)}</Mono></TraceRow>
        <TraceRow label="Permutación P: F(k, R)"><Mono>{hexOf(r.f)}</Mono></TraceRow>
        <TraceRow label="Nueva derecha: L ⊕ F"><Mono>{hexOf(r.nextRight)}</Mono></TraceRow>
        <TraceRow label="Nueva izquierda: R"><Mono>{hexOf(r.nextLeft)}</Mono></TraceRow>
      </Panel>
      <DataTable
        caption={`Las ocho S-cajas en la ronda ${round + 1}: los bits de los extremos dan la fila y los cuatro de en medio, la columna`}
        columns={["Caja", "Entrada", "Fila", "Columna", "Sale"]}
        rows={r.boxes.map((b, i) => ({ key: i, cells: [`S${i + 1}`, <Mono key="i">{b.input.join("")}</Mono>, b.row, b.column, <Mono key="o">{`${b.value} = ${toBits(b.value, 4)}`}</Mono>] }))}
      />
      <DataTable
        caption={`Avalancha: bits distintos tras cada ronda si se cambia el bit ${bit} de la entrada`}
        columns={["Ronda", "Bits distintos de 64"]}
        rows={distances.map((d, i) => ({ key: i, highlighted: i === round, cells: [i + 1, d] }))}
        moreLabel="Ver las 16 rondas"
      />
      <Steps title="Por qué se puede descifrar aunque F no tenga inversa">
        <p>Una ronda de Feistel hace (L, R) → (R, L ⊕ F(k, R)). Para deshacerla basta conocer R, que ha quedado a la izquierda, y volver a sumar F(k, R). Así que se descifra con el mismo circuito y las claves en orden inverso.</p>
        <p>El DES tiene 2⁵⁶ claves: se rompió por fuerza bruta en 1997 y hoy se hace en horas. Por eso no se usa solo.</p>
      </Steps>
    </>
  )
}

function TripleResults({ block, secret, decrypt }: { block: number[]; secret: number[]; decrypt: boolean }) {
  const stages = tripleDes(block, secret, decrypt)
  const two = secret.length === 16
  const parts = [0, 8, 16].map((i) => toHex(secret.slice(i, i + 8)))
  const same = parts[0] === parts[1] || (!two && parts[1] === parts[2])
  return (
    <>
      <ResultCard label={decrypt ? "Bloque en claro" : "Bloque cifrado"} value={<MonoResult>{hexGroups(stages[2].output)}</MonoResult>} detail={decrypt ? "D(K₁, E(K₂, D(K₃, C)))" : "E(K₃, D(K₂, E(K₁, M)))"} />
      <DataTable caption="Las tres pasadas" columns={["Paso", "Clave", "Resultado"]} rows={stages.map((s, i) => ({ key: i, cells: [s.label, <Mono key="k">{hexGroups(s.key)}</Mono>, <Bytes key="o" bytes={s.output} />] }))} />
      <StatGrid>
        <Stat label="Bits de clave" value={two ? 112 : 168} />
        <Stat label="Coste del mejor ataque conocido" value={two ? "2¹¹² o menos" : "2¹¹²"} />
      </StatGrid>
      {same && <Callout tone="warning">Dos claves seguidas son iguales: se anulan y esto es un DES simple.</Callout>}
      <Steps title="Por qué tres y no dos">
        <p>Con dos pasadas, E(K₂, E(K₁, M)), hay 2¹¹² claves, pero un ataque de encuentro a medio camino las parte: se cifra M con todas las K₁, se descifra C con todas las K₂ y se busca una coincidencia. Cuesta unas 2⁵⁷ operaciones, casi como un DES.</p>
        <p>La pasada central descifra para que, con las tres claves iguales, 3DES sea compatible con el DES de siempre.</p>
      </Steps>
    </>
  )
}

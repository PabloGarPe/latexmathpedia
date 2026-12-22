"use client"

import { useState } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult, Panel, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { aesTrace, bytePolynomial, expandKey, sboxSteps } from "@/lib/tools/crypto/aes"
import { bitDistance, hexGroups, parseHex, toBits } from "@/lib/tools/crypto/bytes"
import { flipBit } from "@/lib/tools/crypto/modes"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DIRECTIONS = [
  { value: "cifrar", label: "Cifrar" },
  { value: "descifrar", label: "Descifrar" },
] as const
const DEFAULTS = { sentido: "cifrar", bloque: "3243f6a8885a308d313198a2e0370734", clave: "2b7e151628aed2a6abf7158809cf4f3c", byte: "53", bit: "1" }

const hex = (x: number) => x.toString(16).padStart(2, "0")

const EXPLANATION: Record<string, string> = {
  "Texto en claro": "Los 16 bytes se colocan por columnas.",
  "Texto cifrado": "Los 16 bytes se colocan por columnas.",
  AddRoundKey: "Se suma (XOR) la clave de la ronda, byte a byte.",
  SubBytes: "Cada byte se cambia por el de la S-caja: es lo único no lineal.",
  ShiftRows: "La fila r gira r posiciones a la izquierda.",
  MixColumns: "Cada columna se multiplica por una matriz fija en 𝔽₂₅₆.",
  InvSubBytes: "La S-caja inversa.",
  InvShiftRows: "La fila r gira r posiciones a la derecha.",
  InvMixColumns: "Cada columna se multiplica por la matriz inversa.",
}

export function AesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const decrypt = values.sentido === "descifrar"
  const block = parseHex(values.bloque, "El bloque", [16])
  const key = parseHex(values.clave, "La clave", [16, 24, 32])
  const byte = parseHex(values.byte, "El byte", [1])
  const bit = parseIntegerIn(values.bit, "El bit", 1, 128)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Sentido" value={decrypt ? "descifrar" : "cifrar"} onChange={(v) => setValue("sentido", v)} options={DIRECTIONS} />
          <TextField label="Bloque (32 cifras hexadecimales)" value={values.bloque} onChange={(v) => setValue("bloque", v)} error={block.ok ? null : block.error} />
          <TextField label="Clave (hexadecimal)" value={values.clave} onChange={(v) => setValue("clave", v)} error={key.ok ? null : key.error} hint="16, 24 o 32 bytes: AES-128, 192 o 256." />
          <TextField label="Byte para la S-caja" value={values.byte} onChange={(v) => setValue("byte", v)} error={byte.ok ? null : byte.error} />
          <NumberField label="Bit que se cambia en la avalancha" value={values.bit} onChange={(v) => setValue("bit", v)} error={bit.ok ? null : bit.error} hint="Del 1 al 128 del bloque de entrada." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {block.ok && key.ok && byte.ok && bit.ok ? <Results block={block.value} secret={key.value} decrypt={decrypt} byte={byte.value[0]} bit={bit.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function StateGrid({ state, before, label }: { state: number[]; before?: number[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid w-fit grid-cols-4 gap-1">
      {[0, 1, 2, 3].flatMap((r) =>
        [0, 1, 2, 3].map((c) => {
          const i = r + 4 * c
          return (
            <span key={i} className={cn("flex size-10 items-center justify-center rounded border font-mono text-sm", before && before[i] !== state[i] ? "border-lime-600 bg-lime-500/15" : "bg-card")}>
              {hex(state[i])}
            </span>
          )
        }),
      )}
    </div>
  )
}

function Results({ block, secret, decrypt, byte, bit }: { block: number[]; secret: number[]; decrypt: boolean; byte: number; bit: number }) {
  const [index, setIndex] = useState(1)
  const { steps, output, rounds } = aesTrace(block, secret, decrypt)
  const at = Math.min(index, steps.length - 1)
  const step = steps[at]
  const { words } = expandKey(secret)
  const { inverse, affine } = sboxSteps(byte)
  const other = aesTrace(flipBit(block, bit - 1), secret, decrypt)
  const ends = steps.flatMap((s, i) => (i === steps.length - 1 || steps[i + 1].round !== s.round ? [{ round: s.round, distance: bitDistance(s.state, other.steps[i].state) }] : []))
  return (
    <>
      <ResultCard label={decrypt ? "Bloque en claro" : "Bloque cifrado"} value={<MonoResult>{hexGroups(output)}</MonoResult>} detail={`AES-${secret.length * 8}: ${rounds} rondas.`} />
      <Panel title={step.round === 0 && at === 0 ? step.name : `Ronda ${step.round}: ${step.name}`}>
        <Stepper count={steps.length} index={at} onChange={setIndex} />
        <p className="text-sm text-muted-foreground">{EXPLANATION[step.name]}</p>
        <div className="flex flex-wrap gap-6">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Estado (resaltado, lo que cambia)</p>
            <StateGrid state={step.state} before={steps[at - 1]?.state} label="Estado" />
          </div>
          {step.key && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Clave de la ronda</p>
              <StateGrid state={step.key} label="Clave de la ronda" />
            </div>
          )}
        </div>
      </Panel>
      <Panel title={`La S-caja del byte ${hex(byte)}, calculada`}>
        <TraceRow label="Como polinomio"><MathBlock display={false} tex={`${hex(byte)}\\to ${bytePolynomial(byte)}`} /></TraceRow>
        <TraceRow label="Inverso en 𝔽₂₅₆"><MathBlock display={false} tex={byte ? `${hex(inverse)}\\to ${bytePolynomial(inverse)}` : "\\text{el 0 se deja en 0}"} /></TraceRow>
        <TraceRow label="Aplicación afín"><Mono>{toBits(inverse, 8)} → {toBits(affine, 8)}</Mono></TraceRow>
        <TraceRow label="S(byte)"><Mono className="font-semibold">{hex(affine)}</Mono></TraceRow>
        <p className="text-sm text-muted-foreground">𝔽₂₅₆ se construye con x⁸ + x⁴ + x³ + x + 1. La aplicación afín es b ⊕ (b ≪ 1) ⊕ (b ≪ 2) ⊕ (b ≪ 3) ⊕ (b ≪ 4) ⊕ 63, con giros de 8 bits.</p>
      </Panel>
      <DataTable
        caption="Expansión de la clave en palabras de 4 bytes"
        columns={["Palabra", "Anterior", "Transformada", "Rcon", "wᵢ"]}
        rows={words.map((w) => ({ key: w.index, cells: [`w${w.index}`, <Mono key="p">{w.previous.map(hex).join("") || "clave"}</Mono>, <Mono key="t">{w.transformed?.map(hex).join("") ?? "—"}</Mono>, w.rcon === null ? "—" : hex(w.rcon), <Mono key="w">{w.word.map(hex).join("")}</Mono>] }))}
        moreLabel={`Ver las ${words.length} palabras`}
      />
      <DataTable
        caption={`Avalancha: bits distintos tras cada ronda si se cambia el bit ${bit} de la entrada`}
        columns={["Ronda", "Bits distintos de 128"]}
        rows={ends.map((e) => ({ key: e.round, cells: [e.round, e.distance] }))}
        moreLabel={`Ver las ${ends.length} rondas`}
      />
      <Steps title="Cómo se reparte el trabajo">
        <p>AES es una red de sustitución y permutación: la S-caja da la confusión, y ShiftRows con MixColumns, la difusión. En dos rondas cada byte de salida depende de los 16 de entrada. La última ronda no lleva MixColumns.</p>
        <p>La tabla de arriba enseña cada palabra como wᵢ = wᵢ₋ₙ ⊕ (anterior, o anterior transformada cuando toca: girar un byte, S-caja y sumar la constante).</p>
      </Steps>
    </>
  )
}

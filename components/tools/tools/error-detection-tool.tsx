"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  checksumVerifies, countOnes, crc32, CRC_PRESETS, crcDivision, crcRemainder, fcsBytes, flipBit, hammingDecode, hammingEncode, hex16, internetChecksum, MAX_CRC_DATA, MAX_HAMMING_DATA,
  parityBit, parityHolds, parseBitString, parseGenerator, parseHexBytes, polynomialText, type ParityKind,
} from "@/lib/tools/digital/errors"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "paridad", label: "Bit de paridad" },
  { value: "checksum", label: "Suma de comprobación de Internet" },
  { value: "crc", label: "CRC (división módulo 2)" },
  { value: "hamming", label: "Código de Hamming" },
] as const

const PARITIES = [
  { value: "par", label: "Paridad par" },
  { value: "impar", label: "Paridad impar" },
] as const

const CRC_OPTIONS = [...CRC_PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: "otro", label: "Otro generador" }]

const DEFAULTS = {
  m: "crc",
  datos: "1101011011",
  par: "par",
  hex: "45 00 00 73 00 00 40 00 40 11 00 00 c0 a8 00 01 c0 a8 00 c7",
  gen: "crc4",
  otro: "x^4+x+1",
  err: "0",
  hdatos: "1011",
}

export function ErrorDetectionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method = METHODS.some((m) => m.value === values.m) ? (values.m as (typeof METHODS)[number]["value"]) : "crc"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Método" value={method} onChange={(v) => setValue("m", v)} options={METHODS} />
          {method === "paridad" && <Parity values={values} setValue={setValue} />}
          {method === "checksum" && <Checksum values={values} setValue={setValue} />}
          {method === "crc" && <Crc values={values} setValue={setValue} />}
          {method === "hamming" && <Hamming values={values} setValue={setValue} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {method === "paridad" && <ParityResult values={values} />}
      {method === "checksum" && <ChecksumResult values={values} />}
      {method === "crc" && <CrcResult values={values} />}
      {method === "hamming" && <HammingResult values={values} />}
    </ToolLayout>
  )
}

type Values = typeof DEFAULTS
type Setter = (key: keyof Values, value: string) => void
type Panel = { values: Values; setValue: Setter }

const mono = (text: string) => <span className="font-mono break-all">{text}</span>

// ── Paridad ────────────────────────────────────────────────────────────────

function Parity({ values, setValue }: Panel) {
  const bits = parseBitString(values.datos)
  return (
    <>
      <TextField label="Bits de datos (o la palabra recibida)" value={values.datos} onChange={(v) => setValue("datos", v)} error={bits.ok ? null : bits.error} />
      <SelectField label="Tipo" value={values.par === "impar" ? "impar" : "par"} onChange={(v) => setValue("par", v)} options={PARITIES} />
    </>
  )
}

function ParityResult({ values }: { values: Values }) {
  const bits = parseBitString(values.datos)
  if (!bits.ok) return <InvalidNotice />
  const kind: ParityKind = values.par === "impar" ? "impar" : "par"
  const parity = parityBit(bits.bits, kind)
  const ones = countOnes(bits.bits)
  const holds = parityHolds(bits.bits, kind)
  return (
    <>
      <ResultCard label={`Bit de paridad ${kind} que se añade`} value={parity} detail={<>Palabra enviada: {mono(bits.bits + parity)}</>} />
      <StatGrid>
        <Stat label="Unos en los datos" value={ones} />
        <Stat label="Unos con el bit de paridad" value={ones + parity} />
        <Stat label={`Si la entrada ya fuese una palabra recibida`} value={holds ? "paridad correcta (no se detecta error)" : "paridad incorrecta: hay un número impar de errores"} />
      </StatGrid>
      <Steps title="Qué detecta y qué no">
        <p>Un solo bit de paridad detecta cualquier número <strong>impar</strong> de bits erróneos, pero no los pares (dos bits cambiados dejan la misma paridad) y nunca dice cuál falló.</p>
      </Steps>
    </>
  )
}

// ── Suma de comprobación ───────────────────────────────────────────────────

function Checksum({ values, setValue }: Panel) {
  const bytes = parseHexBytes(values.hex)
  return <TextField label="Bytes en hexadecimal" value={values.hex} onChange={(v) => setValue("hex", v)} error={bytes.ok ? null : bytes.error} hint="Con el campo de suma a 00 00 se calcula; con la suma puesta se comprueba." />
}

function ChecksumResult({ values }: { values: Values }) {
  const bytes = parseHexBytes(values.hex)
  if (!bytes.ok) return <InvalidNotice />
  const result = internetChecksum(bytes.bytes)
  const ok = checksumVerifies(bytes.bytes)
  return (
    <>
      <ResultCard
        label="Suma de comprobación (complemento a 1 de la suma)"
        value={<span className="font-mono">{hex16(result.checksum)}h</span>}
        detail={ok ? "Si el campo de suma ya está relleno, la suma de todas las palabras da FFFFh: no se detecta error." : "Si es el campo de suma ya relleno, no da FFFFh: se detecta un error."}
      />
      <StatGrid>
        <Stat label="Suma de las palabras (con acarreos)" value={<span className="font-mono">{hex16(result.sum)}h</span>} />
        <Stat label="Palabras de 16 bits" value={result.words.length} />
      </StatGrid>
      <DataTable
        caption={result.padded ? "Cantidad impar de bytes: se completa con un cero a la derecha" : "Suma de palabras de 16 bits con el acarreo sumado de vuelta"}
        columns={["Palabra", "Suma parcial", "Acarreo"]}
        rows={result.steps.map((step, i) => ({ key: i, cells: [`${hex16(step.word)}h`, `${hex16(step.folded)}h`, step.carry ? "sí, se suma" : "no"] }))}
      />
    </>
  )
}

// ── CRC ────────────────────────────────────────────────────────────────────

function generatorOf(values: Values) {
  const preset = CRC_PRESETS.find((p) => p.id === values.gen)
  return preset ? ({ ok: true, bits: preset.generator } as const) : parseGenerator(values.otro)
}

function Crc({ values, setValue }: Panel) {
  const data = parseBitString(values.datos, MAX_CRC_DATA)
  const generator = generatorOf(values)
  const position = parseIntegerIn(values.err, "La posición", 0, 10_000)
  return (
    <>
      <TextField label="Bits de datos" value={values.datos} onChange={(v) => setValue("datos", v)} error={data.ok ? null : data.error} />
      <SelectField label="Generador" value={CRC_PRESETS.some((p) => p.id === values.gen) ? values.gen : "otro"} onChange={(v) => setValue("gen", v)} options={CRC_OPTIONS} />
      {!CRC_PRESETS.some((p) => p.id === values.gen) && (
        <TextField label="Generador (bits o polinomio)" value={values.otro} onChange={(v) => setValue("otro", v)} error={generator.ok ? null : generator.error} hint="1011 o x^3+x+1" />
      )}
      <TextField label="Invertir el bit nº (0 = ninguno)" value={values.err} onChange={(v) => setValue("err", v)} error={position.ok ? null : position.error} hint="Cuenta desde 1 por la izquierda en la palabra transmitida." />
    </>
  )
}

function CrcResult({ values }: { values: Values }) {
  const data = parseBitString(values.datos, MAX_CRC_DATA)
  const generator = generatorOf(values)
  const position = parseIntegerIn(values.err, "La posición", 0, 10_000)
  if (!data.ok || !generator.ok || !position.ok) return <InvalidNotice />
  const result = crcDivision(data.bits, generator.bits)
  const received = position.value >= 1 && position.value <= result.codeword.length ? flipBit(result.codeword, position.value) : result.codeword
  const check = crcRemainder(received, generator.bits)
  const detected = /1/.test(check)
  const bytes = data.bits.length % 8 === 0 ? Array.from({ length: data.bits.length / 8 }, (_, i) => parseInt(data.bits.slice(i * 8, i * 8 + 8), 2)) : null
  return (
    <>
      <ResultCard
        statement={<span>Generador G(x) = {polynomialText(generator.bits)} ({mono(generator.bits)})</span>}
        label="Resto (CRC) y palabra transmitida"
        value={<span className="font-mono">{result.remainder}</span>}
        detail={<>Se transmite {mono(result.codeword)}</>}
      />
      <StatGrid>
        <Stat label="Palabra recibida" value={mono(received)} />
        <Stat label="Resto al dividir lo recibido" value={mono(check)} />
        <Stat label="Resultado" value={detected ? "error detectado" : position.value >= 1 ? "error NO detectado" : "sin errores"} />
      </StatGrid>
      <DataTable
        caption="División módulo 2: en cada paso, si el primer bit es 1 se hace XOR con el generador; si no, con ceros"
        columns={["Paso", "Ventana", "XOR con", "Resultado"]}
        rows={result.steps.map((step) => ({ key: step.index, cells: [step.index + 1, mono(step.window), step.xor ? mono(generator.bits) : mono("0".repeat(generator.bits.length)), mono(step.result)] }))}
      />
      {bytes && (
        <Steps title="CRC-32 real de Ethernet (FCS) para estos mismos bytes">
          <p>
            Ethernet no usa la división de los libros tal cual: parte de FFFFFFFFh, procesa cada byte con el bit menos significativo primero y complementa el resultado. Para {bytes.length} byte{bytes.length === 1 ? "" : "s"}:{" "}
            <code>{crc32(bytes).toString(16).toUpperCase().padStart(8, "0")}h</code>, que se transmite en este orden: <code>{fcsBytes(crc32(bytes)).map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ")}</code>.
          </p>
        </Steps>
      )}
    </>
  )
}

// ── Hamming ────────────────────────────────────────────────────────────────

function Hamming({ values, setValue }: Panel) {
  const data = parseBitString(values.hdatos, MAX_HAMMING_DATA)
  const position = parseIntegerIn(values.err, "La posición", 0, 10_000)
  return (
    <>
      <TextField label="Bits de datos" value={values.hdatos} onChange={(v) => setValue("hdatos", v)} error={data.ok ? null : data.error} />
      <TextField label="Invertir el bit nº (0 = ninguno)" value={values.err} onChange={(v) => setValue("err", v)} error={position.ok ? null : position.error} hint="Posición en la palabra de Hamming, desde 1 por la izquierda." />
    </>
  )
}

function HammingResult({ values }: { values: Values }) {
  const data = parseBitString(values.hdatos, MAX_HAMMING_DATA)
  const position = parseIntegerIn(values.err, "La posición", 0, 10_000)
  if (!data.ok || !position.ok) return <InvalidNotice />
  const encoded = hammingEncode(data.bits)
  const received = position.value >= 1 && position.value <= encoded.n ? flipBit(encoded.codeword, position.value) : encoded.codeword
  const decoded = hammingDecode(received)
  return (
    <>
      <ResultCard
        label={`Hamming (${encoded.n}, ${data.bits.length}) con paridad par`}
        value={<span className="font-mono break-all">{encoded.codeword}</span>}
        detail={`${encoded.r} bits de paridad, en las posiciones ${encoded.checks.map((c) => c.parity).join(", ")}.`}
      />
      <DataTable
        caption="Cada bit de paridad vigila las posiciones cuyo número en binario tiene ese bit a 1"
        columns={["Paridad", "Vigila", "Unos", "Valor"]}
        rows={encoded.checks.map((c) => ({ key: c.parity, cells: [`p${c.parity}`, c.covers.join(", "), c.ones, c.ones % 2] }))}
      />
      <StatGrid>
        <Stat label="Palabra recibida" value={mono(received)} />
        <Stat label="Síndrome (posición del error)" value={decoded.syndrome} />
        <Stat label="Palabra corregida" value={mono(decoded.corrected)} />
        <Stat label="Datos recuperados" value={mono(decoded.data)} />
      </StatGrid>
      <DataTable
        caption="Comprobación en el receptor: el síndrome es la suma de los bits de paridad que fallan"
        columns={["Comprobación", "Unos", "Estado"]}
        rows={decoded.checks.map((c) => ({ key: c.parity, cells: [`c${c.parity}`, c.ones, c.ok ? "correcta" : "falla"] }))}
      />
      {decoded.impossible && <InvalidNotice>El síndrome apunta fuera de la palabra: hay más de un error y no se puede corregir.</InvalidNotice>}
    </>
  )
}

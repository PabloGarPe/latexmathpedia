"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { sub, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { decode, encode, exactDecimal, FORMATS, parseBits, toHex, type Format } from "@/lib/tools/digital/ieee754"
import { formatNumber } from "@/lib/tools/format"

const MODES = [
  { value: "codificar", label: "Codificar un número" },
  { value: "decodificar", label: "Decodificar bits o hexadecimal" },
] as const
const PRECISIONS = [
  { value: "simple", label: "Simple (32 bits)" },
  { value: "doble", label: "Doble (64 bits)" },
] as const

const DEFAULTS = { modo: "codificar", formato: "simple", x: "0,1", bits: "0xC0C80000" }

export function Ieee754Tool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "decodificar" ? "decodificar" : "codificar"
  const format: Format = values.formato === "doble" ? "doble" : "simple"
  const encoded = mode === "codificar" ? encode(values.x, format) : null
  const parsed = encoded ?? parseBits(values.bits, format)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Operación" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <SelectField label="Precisión" value={format} onChange={(v) => setValue("formato", v)} options={PRECISIONS} />
          {mode === "codificar" ? (
            <TextField label="Número" value={values.x} onChange={(v) => setValue("x", v)} error={parsed.ok ? null : parsed.error} hint="Decimal, fracción, 1e-3, inf o nan." />
          ) : (
            <TextField label="Bits o hexadecimal" value={values.bits} onChange={(v) => setValue("bits", v)} error={parsed.ok ? null : parsed.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results bits={parsed.bits} format={format} requested={encoded?.ok ? encoded.exact : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const SPECIAL = { infinito: "infinito", NaN: "NaN (no es un número)" } as const

function Results({ bits, format, requested }: { bits: string; format: Format; requested: Fraction | null }) {
  const value = decode(bits, format)
  const stored = value.exact ? exactDecimal(value.exact) : value.kind === "infinito" ? `${value.sign ? "−" : "+"}∞` : "NaN"
  const signedZero = value.kind === "cero" && value.sign ? "-0" : stored
  const error = requested && value.exact ? sub(value.exact, requested) : null
  const groups = [
    { name: "Signo", bits: bits[0], className: "border-rose-500 bg-rose-500/10" },
    { name: "Exponente", bits: value.exponentBits, className: "border-emerald-500 bg-emerald-500/10" },
    { name: "Mantisa", bits: value.mantissaBits, className: "border-sky-500 bg-sky-500/10" },
  ]
  const { bias } = FORMATS[format]

  return (
    <>
      <ResultCard label="Hexadecimal" value={`0x${toHex(bits)}`} detail={value.kind === "infinito" || value.kind === "NaN" ? SPECIAL[value.kind] : `Número ${value.kind}`} />
      <div className="space-y-2 rounded-xl border p-3">
        {groups.map((group) => (
          <div key={group.name}>
            <p className="text-xs text-muted-foreground">
              {group.name} ({group.bits.length} {group.bits.length === 1 ? "bit" : "bits"})
            </p>
            <code className={`block rounded-md border px-2 py-1 font-mono text-sm break-all ${group.className}`}>{group.bits}</code>
          </div>
        ))}
      </div>
      <div className="rounded-xl border p-3">
        <p className="text-xs text-muted-foreground">Valor exacto que se guarda</p>
        <p className="font-mono text-sm break-all">{signedZero}</p>
      </div>
      {error && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Error de redondeo (guardado − pedido)" value={error.n === BigInt(0) ? "0: es exacto" : formatNumber(toNumber(error), 6)} />
          <Stat label="Representación" value={error.n === BigInt(0) ? "Exacta" : "Redondeada al par más próximo"} />
        </div>
      )}
      <Steps>
        <MathBlock tex={`s=${value.sign},\\qquad E=(${value.exponentBits})_2=${value.stored},\\qquad \\text{sesgo}=${bias}`} />
        {value.kind === "normal" && <MathBlock tex={`x=(-1)^{${value.sign}}\\times(1{,}M)_2\\times 2^{${value.stored}-${bias}}=(-1)^{${value.sign}}\\times(1{,}M)_2\\times 2^{${value.exponent}}`} />}
        {value.kind === "subnormal" && <MathBlock tex={`E=0,\\ M\\ne0:\\quad x=(-1)^{${value.sign}}\\times(0{,}M)_2\\times 2^{${value.exponent}}`} />}
        {value.kind === "cero" && <p>Exponente y mantisa a cero: es el cero (con signo).</p>}
        {value.kind === "infinito" && <p>Exponente a unos y mantisa a cero: infinito.</p>}
        {value.kind === "NaN" && <p>Exponente a unos y mantisa distinta de cero: NaN.</p>}
      </Steps>
    </>
  )
}

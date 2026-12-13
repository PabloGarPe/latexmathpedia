"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { BASES, convertTo, expansionTex, parseInBase, type Base, type Positional } from "@/lib/tools/digital/bases"

const OPTIONS = [
  { value: "2", label: "Binario (base 2)" },
  { value: "8", label: "Octal (base 8)" },
  { value: "10", label: "Decimal (base 10)" },
  { value: "16", label: "Hexadecimal (base 16)" },
]
const NAMES: Record<Base, string> = { 2: "Binario", 8: "Octal", 10: "Decimal", 16: "Hexadecimal" }

const DEFAULTS = { x: "156,375", de: "10", a: "2" }

const toBase = (value: string, fallback: Base): Base => BASES.find((base) => String(base) === value) ?? fallback

export function BaseConverterTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const from = toBase(values.de, 10)
  const to = toBase(values.a, 2)
  const parsed = parseInBase(values.x, from)

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Número" value={values.x} onChange={(v) => setValue("x", v)} error={parsed.ok ? null : parsed.error} hint="Admite signo y parte fraccionaria (coma o punto)." />
          <SelectField label="Está escrito en" value={String(from)} onChange={(v) => setValue("de", v)} options={OPTIONS} />
          <SelectField label="Pasar a (con los pasos)" value={String(to)} onChange={(v) => setValue("a", v)} options={OPTIONS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results value={parsed.value} from={from} to={to} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ value, from, to }: { value: Positional; from: Base; to: Base }) {
  const result = convertTo(value, to)
  const decimal = convertTo(value, 10).text
  return (
    <>
      <ResultCard
        label={`${NAMES[from]} → ${NAMES[to].toLowerCase()}`}
        value={result.text}
        detail={result.periodStart != null ? "Entre paréntesis, las cifras que se repiten indefinidamente." : result.truncated ? "La parte fraccionaria sigue: se ha cortado." : undefined}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {BASES.map((base) => (
          <Stat key={base} label={NAMES[base]} value={convertTo(value, base).text} />
        ))}
      </div>
      {from !== 10 && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">De base {from} a decimal: suma posicional</h2>
          <MathBlock tex={`${value.negative ? "-(" : ""}${expansionTex(value, from)}${value.negative ? ")" : ""}=${decimal.replace(",", "{,}").replace("…", "\\ldots")}`} />
        </div>
      )}
      {to !== 10 && (
        <>
          <DataTable
            caption={`Parte entera: divisiones sucesivas entre ${to}; el resultado son los restos leídos de abajo arriba`}
            columns={["Dividendo", "Cociente", "Resto"]}
            rows={result.divisions.map((step, i) => ({ key: i, cells: [step.dividend, step.quotient, step.remainder] }))}
          />
          {result.multiplications.length > 0 && (
            <DataTable
              caption={`Parte fraccionaria: multiplicaciones sucesivas por ${to}; cada parte entera es una cifra, de arriba abajo`}
              columns={["Fracción", `× ${to}: cifra`, "Queda"]}
              rows={result.multiplications.map((step, i) => ({
                key: i,
                highlighted: result.periodStart != null && i >= result.periodStart,
                cells: [`${step.numerator}/${value.denominator}`, step.digit, `${step.rest}/${value.denominator}`],
              }))}
            />
          )}
        </>
      )}
    </>
  )
}

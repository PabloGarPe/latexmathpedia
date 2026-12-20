"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Steps } from "@/components/tools/steps"
import { ALU_OPERATIONS, compute, flagsNibble, MAX_ALU_BITS, overflowDetector, parseWord, toBinary, toHex, toSigned, type AluOperation } from "@/lib/tools/digital/alu"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const OPERATIONS = (Object.keys(ALU_OPERATIONS) as AluOperation[]).map((key) => ({ value: key, label: `${ALU_OPERATIONS[key].label} (A ${ALU_OPERATIONS[key].symbol} B)` }))
const BASES = [
  { value: "16", label: "Hexadecimal" },
  { value: "2", label: "Binario" },
  { value: "10", label: "Decimal (negativos en C2)" },
] as const

const DEFAULTS = { bits: "16", base: "16", a: "AB65", b: "72CC", op: "sub" }

export function AluTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const bits = parseIntegerIn(values.bits, "El ancho", 2, MAX_ALU_BITS)
  const base = values.base === "2" ? 2 : values.base === "10" ? 10 : 16
  const operation = (values.op in ALU_OPERATIONS ? values.op : "add") as AluOperation
  const width = bits.ok ? bits.value : 16
  const a = parseWord(values.a, base, width)
  const b = parseWord(values.b, base, width)

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Ancho de palabra (bits)" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? null : bits.error} />
          <SelectField label="Base de A y B" value={values.base} onChange={(v) => setValue("base", v)} options={BASES} />
          <TextField label="Operando A" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
          <TextField label="Operando B" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
          <SelectField label="Operación" value={operation} onChange={(v) => setValue("op", v)} options={OPERATIONS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!bits.ok || !a.ok || !b.ok ? <InvalidNotice /> : <Result bits={width} a={a.value} b={b.value} operation={operation} />}
    </ToolLayout>
  )
}

function Result({ bits, a, b, operation }: { bits: number; a: number; b: number; operation: AluOperation }) {
  const r = compute(a, b, bits, operation)
  const control = ALU_OPERATIONS[operation]
  const arithmetic = operation === "add" || operation === "sub"
  const last = r.stages[r.stages.length - 1]
  const msb = (value: number) => (value >= 2 ** (bits - 1) ? 1 : 0)
  return (
    <>
      <ResultCard
        label={`${control.label}: A ${control.symbol} B`}
        value={<span className="font-mono">{toHex(r.result, bits)}h</span>}
        detail={
          <>
            <span className="font-mono">{toBinary(r.result, bits)}</span> · {r.result} sin signo · {toSigned(r.result, bits)} en C2
          </>
        }
      />
      <StatGrid>
        <Stat label="ZF (cero)" value={r.flags.z} />
        <Stat label="CF (acarreo / préstamo)" value={r.flags.c} />
        <Stat label="OF (desbordamiento)" value={r.flags.o} />
        <Stat label="SF (signo)" value={r.flags.s} />
        <Stat label="ZCOS" value={<span className="font-mono">{flagsNibble(r.flags).toString(2).padStart(4, "0")}</span>} />
      </StatGrid>
      <DataTable
        caption="Señales de control de la ALU"
        columns={["OP1", "OP0", "Cin", "Comp-1"]}
        rows={[{ key: "c", cells: [control.op1, control.op0, control.cin, control.comp1] }]}
      />
      {arithmetic && (
        <>
          <DataTable
            caption={
              operation === "sub"
                ? `La resta suma A y el complemento a 1 de B (B̄ = ${toBinary(r.effectiveB, bits)}) con acarreo de entrada 1; CF es el acarreo negado: indica que el sustraendo era mayor`
                : "Sumador en cascada: cada etapa recibe el acarreo de la anterior"
            }
            columns={["Bit", "A", "B", "Cin", "Suma", "Cout"]}
            rows={[...r.stages].reverse().map((stage) => ({ key: stage.bit, cells: [stage.bit, stage.a, stage.b, stage.carryIn, stage.sum, stage.carryOut] }))}
          />
          <Steps title="Cómo se detecta el desbordamiento">
            <p>
              Hay desbordamiento (OF) cuando el acarreo que entra en la última etapa es distinto del que sale. Con los bits de signo <code>a</code>, <code>b</code> y <code>s</code>, el detector es
              <code> a·b·s̄ + ā·b̄·s</code>: dos positivos que dan negativo o dos negativos que dan positivo.
            </p>
            <p>
              Aquí: acarreo de entrada {last.carryIn}, acarreo de salida {last.carryOut}, OF = {last.carryIn} ⊕ {last.carryOut} = {r.flags.o}. Con el detector: OF ={" "}
              {overflowDetector(msb(a), msb(r.effectiveB), msb(r.result))}.
            </p>
          </Steps>
        </>
      )}
    </>
  )
}

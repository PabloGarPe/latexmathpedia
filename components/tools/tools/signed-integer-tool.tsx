"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { addTwosComplement, decode, encode, MAX_BITS, range, type Representation } from "@/lib/tools/digital/signed"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const REPRESENTATIONS: { value: Representation; label: string }[] = [
  { value: "magnitud", label: "Signo y magnitud" },
  { value: "c1", label: "Complemento a 1" },
  { value: "c2", label: "Complemento a 2" },
  { value: "exceso", label: "Exceso a K" },
]

const DEFAULTS = { x: "-5", y: "100", n: "8", k: "", bits: "11111011" }

const parseInteger = (text: string) => {
  const clean = text.trim().replace(/−/g, "-")
  return /^[+-]?\d{1,30}$/.test(clean) ? BigInt(clean) : null
}

export function SignedIntegerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const bits = parseIntegerIn(values.n, "n", 2, MAX_BITS)
  const n = bits.ok ? bits.value : 8
  const x = parseInteger(values.x)
  const y = values.y.trim() === "" ? null : parseInteger(values.y)
  // Vacío = el exceso habitual, 2ⁿ⁻¹.
  const typedExcess = values.k.trim() === "" ? BigInt(2) ** BigInt(n - 1) : parseInteger(values.k)
  const excess = typedExcess ?? BigInt(0)
  const word = values.bits.replace(/\s/g, "")
  const wordError = word !== "" && !/^[01]{2,64}$/.test(word) ? "Escribe entre 2 y 64 bits (0 y 1)." : null

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Número entero (x)" value={values.x} onChange={(v) => setValue("x", v)} error={x == null ? "Escribe un entero." : null} />
          <NumberField label="Bits de la palabra (n)" value={values.n} onChange={(v) => setValue("n", v)} error={bits.ok ? null : bits.error} />
          <NumberField label="Exceso (K)" value={values.k} onChange={(v) => setValue("k", v)} error={typedExcess == null ? "Escribe un entero." : null} hint="Vacío: 2ⁿ⁻¹." />
          <NumberField label="Sumar en complemento a 2: x + (opcional)" value={values.y} onChange={(v) => setValue("y", v)} error={values.y.trim() !== "" && y == null ? "Escribe un entero." : null} />
          <TextField label="Bits que interpretar (opcional)" value={values.bits} onChange={(v) => setValue("bits", v)} error={wordError} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {x != null && bits.ok && typedExcess != null ? <Results x={x} y={y} n={n} excess={excess} /> : <InvalidNotice />}
      {word !== "" && !wordError && (
        <DataTable
          caption={`Qué entero representa ${word} según el convenio`}
          columns={["Representación", "Valor"]}
          rows={REPRESENTATIONS.map((item) => ({
            key: item.value,
            cells: [item.label, String(decode(word, item.value, values.k.trim() === "" ? BigInt(2) ** BigInt(word.length - 1) : excess))],
          }))}
        />
      )}
    </ToolLayout>
  )
}

function Results({ x, y, n, excess }: { x: bigint; y: bigint | null; n: number; excess: bigint }) {
  const c2 = encode(x, "c2", n, excess)
  const other = y == null ? null : encode(y, "c2", n, excess)
  const sum = c2 && other ? addTwosComplement(c2, other) : null
  return (
    <>
      <ResultCard label={`${x} en complemento a 2 con ${n} bits`} value={c2 ?? "No cabe"} detail={c2 ? undefined : `Desbordamiento: con ${n} bits solo caben de ${range("c2", n, excess)[0]} a ${range("c2", n, excess)[1]}.`} />
      <DataTable
        caption="El mismo número en cada convenio, con su rango"
        columns={["Representación", "Bits", "Mínimo", "Máximo"]}
        rows={REPRESENTATIONS.map((item) => {
          const [min, max] = range(item.value, n, excess)
          return {
            key: item.value,
            cells: [item.value === "exceso" ? `Exceso a ${excess}` : item.label, <code key="b" className="font-mono">{encode(x, item.value, n, excess) ?? "no cabe"}</code>, String(min), String(max)],
          }
        })}
      />
      {y != null && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">
            Suma en complemento a 2: {String(x)} + {String(y)}
          </h2>
          {sum && c2 && other ? (
            <>
              <pre className="mt-2 overflow-x-auto font-mono text-sm leading-6">{`acarreos  ${sum.carries}\n          ${c2}\n        + ${other}\n          ${"-".repeat(n)}\n          ${sum.sum}`}</pre>
              <p className={sum.overflow ? "mt-2 text-sm font-medium text-destructive" : "mt-2 text-sm"}>
                {sum.overflow
                  ? `Desbordamiento: el acarreo que entra en el bit de signo (${sum.carryIn}) no coincide con el que sale (${sum.carryOut}). El resultado ${sum.value} es incorrecto.`
                  : `Sin desbordamiento: el resultado es ${sum.value}${sum.carryOut ? " (el acarreo final se descarta)" : ""}.`}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-destructive">Alguno de los dos sumandos no cabe en {n} bits.</p>
          )}
        </div>
      )}
    </>
  )
}

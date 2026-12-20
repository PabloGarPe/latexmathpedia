"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { canonicalName, functionTable, MAX_STEPS, parseProgram, runProgram, type Program } from "@/lib/tools/computability/while"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DEFAULTS = {
  prog: "# Y := X1 + X2\nY := X1\nwhile X2 ≠ 0 do\n  Y := Y + 1\n  X2 := X2 - 1\nod",
  ent: "X1, X2",
  val: "3, 4",
  sal: "Y",
  max: "1000",
  paso: "",
}

const NAME = /^[A-Za-z][A-Za-z0-9_₀-₉]*$/

function parseNames(text: string): { ok: true; value: string[] } | { ok: false; error: string } {
  const parts = text.split(/[\s,;]+/).filter(Boolean)
  const names: string[] = []
  for (const part of parts) {
    if (!NAME.test(part)) return { ok: false, error: `«${part}» no es un nombre de variable.` }
    const name = canonicalName(part)
    if (names.includes(name)) return { ok: false, error: `${name} está repetida.` }
    names.push(name)
  }
  return { ok: true, value: names }
}

function parseValues(text: string, count: number): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text.split(/[\s,;]+/).filter(Boolean)
  if (parts.length > count) return { ok: false, error: `Sobran valores: hay ${count} variable${count === 1 ? "" : "s"} de entrada.` }
  const values: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part) || !Number.isSafeInteger(Number(part))) return { ok: false, error: `«${part}» no es un natural.` }
    values.push(Number(part))
  }
  while (values.length < count) values.push(0)
  return { ok: true, value: values }
}

export function WhileTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const program = useMemo(() => parseProgram(values.prog), [values.prog])
  const names = useMemo(() => parseNames(values.ent), [values.ent])
  const output = values.sal.trim() && NAME.test(values.sal.trim()) ? canonicalName(values.sal) : null
  const input = useMemo(() => (names.ok ? parseValues(values.val, names.value.length) : null), [names, values.val])
  const limit = parseIntegerIn(values.max, "El máximo de pasos", 1, MAX_STEPS)

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Programa While"
            value={values.prog}
            onChange={(v) => setValue("prog", v)}
            rows={12}
            error={program.ok ? null : program.error}
            hint="Comandos: X := 0, X := X + 1, X := X − 1 y while X ≠ 0 do … od. También X := Y, X := Y + Z, if … then … fi y más (ver «Sintaxis»)."
          />
          <TextField label="Variables de entrada" value={values.ent} onChange={(v) => setValue("ent", v)} error={names.ok ? null : names.error} hint="En orden, separadas por comas." />
          <TextField
            label="Valores de entrada"
            value={values.val}
            onChange={(v) => setValue("val", v)}
            error={input && !input.ok ? input.error : null}
            hint="Naturales. Si faltan, valen 0; las demás variables empiezan en 0."
          />
          <TextField label="Variable de salida" value={values.sal} onChange={(v) => setValue("sal", v)} error={output ? null : "Escribe el nombre de una variable."} />
          <TextField label="Máximo de pasos" value={values.max} onChange={(v) => setValue("max", v)} error={limit.ok ? null : limit.error} hint="Una asignación o una condición evaluada es un paso." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {program.ok && names.ok && input?.ok && output && limit.ok ? (
        <Results
          program={program.value}
          source={values.prog}
          inputNames={names.value}
          inputValues={input.value}
          output={output}
          maxSteps={limit.value}
          step={values.paso}
          onStep={(index) => setValue("paso", String(index))}
        />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const rangeOf = (inputs: number) => (inputs <= 1 ? 11 : inputs === 2 ? 5 : 3)

function Results({
  program,
  source,
  inputNames,
  inputValues,
  output,
  maxSteps,
  step,
  onStep,
}: {
  program: Program
  source: string
  inputNames: string[]
  inputValues: number[]
  output: string
  maxSteps: number
  step: string
  onStep: (index: number) => void
}) {
  const run = useMemo(() => {
    const inputs: Record<string, number> = {}
    inputNames.forEach((name, i) => (inputs[name] = inputValues[i]))
    return runProgram(program, inputs, maxSteps, { trace: true })
  }, [program, inputNames, inputValues, maxSteps])
  const initial = useMemo(() => run.variables.map((name) => (inputNames.includes(name) ? inputValues[inputNames.indexOf(name)] : 0)), [run.variables, inputNames, inputValues])
  const table = useMemo(() => functionTable(program, inputNames, output, rangeOf(inputNames.length), Math.min(maxSteps, 20000)), [program, inputNames, output, maxSteps])

  const frames = run.trace.length + 1
  const parsedStep = Number.parseInt(step, 10)
  const index = Number.isFinite(parsedStep) ? Math.min(Math.max(parsedStep, 0), frames - 1) : frames - 1
  const current = index === 0 ? null : run.trace[index - 1]
  const state = current ? current.values : initial
  const outputAt = run.variables.indexOf(output)
  const result = outputAt >= 0 ? run.final[outputAt] : 0
  const lines = source.replace(/\r\n?/g, "\n").split("\n")

  return (
    <>
      <ResultCard
        label={`Valor de ${output} al terminar`}
        statement={<span className="font-mono text-sm">{`f(${inputValues.join(", ")})`}</span>}
        value={run.status === "halted" ? result : run.status === "limit" ? "No ha parado" : "Error"}
        detail={
          run.status === "halted"
            ? `El programa para tras ${run.steps} paso${run.steps === 1 ? "" : "s"}.`
            : run.status === "limit"
              ? `Sigue en marcha tras ${maxSteps} pasos: puede que no pare nunca (no hay forma general de decidirlo). Sube el máximo si crees que sí.`
              : run.error
        }
      />
      {run.status !== "error" && (
        <>
          <Stepper count={frames} index={index} onChange={onStep} intervalMs={600} label="Paso" />
          <div className="rounded-xl border bg-card">
            <pre className="overflow-x-auto py-2 font-mono text-sm leading-6" aria-label="Programa con el comando actual resaltado">
              {lines.map((text, i) => (
                <code key={i} className={cn("block px-3", current && current.line === i + 1 && "bg-primary/15 font-semibold")}>
                  <span className="mr-3 inline-block w-5 text-right text-xs text-muted-foreground select-none">{i + 1}</span>
                  {text || " "}
                </code>
              ))}
            </pre>
          </div>
          <StatGrid>
            {run.variables.map((name, i) => (
              <Stat key={name} label={`${name}${inputNames.includes(name) ? " (entrada)" : name === output ? " (salida)" : ""}`} value={state[i]} />
            ))}
          </StatGrid>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {current
              ? `Paso ${index}: ${current.text}${current.kind === "test" ? (current.holds ? " → se cumple" : " → no se cumple") : ""}`
              : "Estado inicial: las entradas cargadas y el resto de variables a 0."}
          </p>
        </>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">La función que computa</h3>
        <DataTable
          caption={`Para cada entrada de ${inputNames.length ? inputNames.map((n) => `${n} = 0…${rangeOf(inputNames.length)}`).join(", ") : "ninguna"}: «no para» marca las que agotan el máximo de pasos.`}
          columns={[...inputNames, inputNames.includes(output) ? `${output} final` : output, "Pasos"]}
          rows={table.map((row, i) => ({
            key: i,
            cells: [...row.inputs, row.status === "halted" ? row.output : row.status === "limit" ? "no para" : "error", row.steps],
          }))}
        />
        {table.some((row) => row.status === "limit") && <Callout tone="warning">Alguna entrada agota el máximo de pasos: la función puede no estar definida ahí (o necesitar más pasos).</Callout>}
      </div>
      <Steps title="Ver todos los pasos">
        {run.traceCut && <p className="text-muted-foreground">Se muestran los primeros {run.trace.length} pasos.</p>}
        <DataTable
          caption="Estado de las variables tras cada paso"
          columns={["Paso", "Comando", ...run.variables]}
          rows={run.trace.map((s) => ({
            key: s.n,
            highlighted: s.n === index,
            cells: [
              s.n,
              <span key="t" className="font-mono">
                {s.text}
                {s.kind === "test" ? (s.holds ? " ✓" : " ✗") : ""}
              </span>,
              ...s.values,
            ],
          }))}
        />
      </Steps>
    </>
  )
}

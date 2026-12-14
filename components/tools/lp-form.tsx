"use client"

import { useMemo } from "react"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { useToolState } from "@/components/tools/use-tool-state"
import { MAX_CONSTRAINTS, MAX_VARIABLES, parseProgram, type Sense } from "@/lib/tools/optimization/lp"
import type { PivotRule, SimplexMethod } from "@/lib/tools/optimization/simplex"

// Datos comunes de las herramientas de programación lineal (símplex, dual y método gráfico): el sentido,
// la función objetivo y las restricciones, que viajan en la URL con los mismos nombres en las tres.
export type LpDefaults = { modo: string; fo: string; r: string; metodo: string; regla: string }

const SENSES = [
  { value: "max", label: "Maximizar" },
  { value: "min", label: "Minimizar" },
] as const

const METHODS = [
  { value: "dos-fases", label: "Dos fases" },
  { value: "gran-m", label: "Penalización (Big M)" },
] as const

const RULES = [
  { value: "dantzig", label: "Mayor coste reducido (Dantzig)" },
  { value: "bland", label: "Regla de Bland (evita el ciclado)" },
] as const

export function useLinearProgram(defaults: LpDefaults, initial: Record<string, string | undefined>) {
  const state = useToolState(defaults, initial)
  const { values } = state
  const sense: Sense = values.modo === "min" ? "min" : "max"
  const method: SimplexMethod = values.metodo === "gran-m" ? "big-m" : "two-phase"
  const rule: PivotRule = values.regla === "bland" ? "bland" : "dantzig"
  const program = useMemo(() => parseProgram(sense, values.fo, values.r), [sense, values.fo, values.r])
  return { ...state, sense, method, rule, program }
}

export function LpFields({
  state,
  withMethod,
  maxVariables = MAX_VARIABLES,
}: {
  state: ReturnType<typeof useLinearProgram>
  // El símplex deja elegir el método de solución inicial y la regla de entrada.
  withMethod?: boolean
  maxVariables?: number
}) {
  const { values, setValue, program } = state
  const tooMany = program.ok && program.value.c.length > maxVariables ? `Este método solo admite ${maxVariables} variables.` : null
  const objectiveError = !program.ok && program.error.startsWith("Función objetivo") ? program.error.replace("Función objetivo: ", "") : null
  const constraintsError = !program.ok && !objectiveError ? program.error : null
  return (
    <>
      <SelectField label="Objetivo" value={state.sense} onChange={(v) => setValue("modo", v)} options={SENSES} />
      <TextField label="Función objetivo z =" value={values.fo} onChange={(v) => setValue("fo", v)} error={objectiveError} placeholder="3x1 + 5x2" hint="Variables x1, x2… (hasta x8; también vale x, y, z), siempre ≥ 0. Coeficientes enteros, decimales o fracciones." />
      <TextAreaField
        label="Restricciones"
        value={values.r}
        onChange={(v) => setValue("r", v)}
        rows={5}
        error={constraintsError ?? tooMany}
        hint={`Una por línea, con <=, >= o = (o ≤, ≥). Hasta ${MAX_CONSTRAINTS}. Puedes poner variables a los dos lados.`}
      />
      {withMethod && (
        <>
          <SelectField label="Solución inicial (≥ e =)" value={values.metodo === "gran-m" ? "gran-m" : "dos-fases"} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <SelectField label="Variable que entra" value={state.rule} onChange={(v) => setValue("regla", v)} options={RULES} />
        </>
      )}
    </>
  )
}

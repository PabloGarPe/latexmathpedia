"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { Info, Play } from "lucide-react"
import { z } from "zod"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { StartSimulationDto } from "@/lib/api/simulations"
import {
  SIMULATION_DEFAULT_QUESTIONS,
  SIMULATION_MAX_MINUTES,
  SIMULATION_MAX_QUESTIONS,
  SIMULATION_MIN_MINUTES,
  SIMULATION_MIN_QUESTIONS,
  SIMULATION_NOT_COUNTED,
  SIMULATION_QUESTION_PRESETS,
  SIMULATION_TIME_PRESETS,
  type SimulationPreset,
  buildStartBody,
  durationLabel,
  suggestedMinutes,
} from "@/lib/simulation"
import { cn } from "@/lib/utils"

const schema = z
  .object({
    unitIds: z.array(z.number()),
    // Cuántos temas tiene la asignatura (no se edita): sin temas no hay nada que elegir.
    unitCount: z.number(),
    questionCount: z
      .number({ error: "Escribe un número de preguntas" })
      .int("Tiene que ser un número entero")
      .min(SIMULATION_MIN_QUESTIONS, `Mínimo ${SIMULATION_MIN_QUESTIONS} preguntas`)
      .max(SIMULATION_MAX_QUESTIONS, `Máximo ${SIMULATION_MAX_QUESTIONS} preguntas`),
    limited: z.boolean(),
    // Vacío o ilegible = null; solo es un error si el tiempo límite está activado (ver `superRefine`).
    minutes: z.number().nullable().catch(null),
  })
  .superRefine((value, ctx) => {
    if (value.unitIds.length === 0 && value.unitCount > 0) {
      ctx.addIssue({ code: "custom", path: ["unitIds"], message: "Elige al menos un tema" })
    }
    if (!value.limited) return
    const minutes = value.minutes
    if (minutes == null || !Number.isInteger(minutes) || minutes < SIMULATION_MIN_MINUTES || minutes > SIMULATION_MAX_MINUTES) {
      ctx.addIssue({
        code: "custom",
        path: ["minutes"],
        message: `Entre ${SIMULATION_MIN_MINUTES} y ${SIMULATION_MAX_MINUTES} minutos`,
      })
    }
  })

type Values = z.infer<typeof schema>

// RHF también pasa por aquí el valor por defecto (ya numérico).
const toNumber = (raw: unknown) => (typeof raw === "number" ? raw : String(raw ?? "").trim() === "" ? Number.NaN : Number(raw))

// Configuración del simulacro: temas (todos por defecto), número de preguntas y tiempo límite opcional.
// Con todos los temas marcados no se manda filtro: así entran también los cuestionarios sin tema.
// Los temas tienen que estar cargados al montarlo (el formulario los toma como valor inicial).
export function SimulationSetup({
  subjectId,
  units,
  starting,
  error,
  onStart,
  preset,
}: {
  subjectId: number
  units: { id: number; name: string }[]
  starting: boolean
  error?: string | null
  onStart: (body: StartSimulationDto) => void
  // Preguntas y tiempo que trae el enlace de un paso de la ruta de estudio (#460); se pueden cambiar.
  preset?: SimulationPreset
}) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      unitIds: units.map((unit) => unit.id),
      unitCount: units.length,
      questionCount: preset?.questionCount ?? SIMULATION_DEFAULT_QUESTIONS,
      limited: preset ? preset.timeLimitMinutes != null : true,
      minutes: preset?.timeLimitMinutes ?? suggestedMinutes(preset?.questionCount ?? SIMULATION_DEFAULT_QUESTIONS),
    },
  })
  const limited = useWatch({ control, name: "limited" })
  const minutes = useWatch({ control, name: "minutes" })
  const questionCount = useWatch({ control, name: "questionCount" })
  const unitIds = useWatch({ control, name: "unitIds" })

  const submit = handleSubmit((values) => {
    onStart(
      buildStartBody({
        subjectId,
        unitIds: values.unitIds,
        allUnits: units.length,
        questionCount: values.questionCount,
        timeLimitMinutes: values.limited ? values.minutes : null,
      }),
    )
  })

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {units.length > 0 && (
        <fieldset className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <legend className="text-sm font-medium">Temas</legend>
            <div className="flex gap-3 text-xs">
              <button
                type="button"
                className="cursor-pointer text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                onClick={() => setValue("unitIds", units.map((unit) => unit.id), { shouldDirty: true })}
              >
                Todos
              </button>
              <button
                type="button"
                className="cursor-pointer text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                onClick={() => setValue("unitIds", [], { shouldDirty: true })}
              >
                Ninguno
              </button>
            </div>
          </div>
          <Controller
            control={control}
            name="unitIds"
            render={({ field }) => (
              <ul className="grid gap-2 sm:grid-cols-2">
                {units.map((unit) => {
                  const checked = field.value.includes(unit.id)
                  return (
                    <li key={unit.id}>
                      <Label
                        htmlFor={`sim-unit-${unit.id}`}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 font-normal transition-colors hover:bg-muted/60 has-checked:border-purple-500 has-checked:bg-purple-500/10"
                      >
                        <input
                          id={`sim-unit-${unit.id}`}
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-purple-600"
                          checked={checked}
                          onChange={() =>
                            field.onChange(checked ? field.value.filter((id) => id !== unit.id) : [...field.value, unit.id])
                          }
                        />
                        <span className="text-sm leading-snug">{unit.name}</span>
                      </Label>
                    </li>
                  )
                })}
              </ul>
            )}
          />
          <p className="text-xs text-muted-foreground">
            {unitIds.length === units.length
              ? "Salen preguntas de toda la asignatura."
              : `Solo preguntas de ${unitIds.length} ${unitIds.length === 1 ? "tema" : "temas"}.`}
          </p>
          {errors.unitIds && <p className="text-sm text-destructive">{errors.unitIds.message}</p>}
        </fieldset>
      )}

      <div className="space-y-2">
        <Label htmlFor="sim-count">Número de preguntas</Label>
        <div className="flex flex-wrap items-center gap-2">
          {SIMULATION_QUESTION_PRESETS.map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={questionCount === value ? "default" : "outline"}
              className="cursor-pointer tabular-nums"
              onClick={() => {
                setValue("questionCount", value, { shouldValidate: true })
                if (limited) setValue("minutes", suggestedMinutes(value))
              }}
            >
              {value}
            </Button>
          ))}
          <Input
            id="sim-count"
            type="number"
            inputMode="numeric"
            min={SIMULATION_MIN_QUESTIONS}
            max={SIMULATION_MAX_QUESTIONS}
            className="w-24 tabular-nums"
            aria-invalid={errors.questionCount ? true : undefined}
            {...register("questionCount", { setValueAs: toNumber })}
          />
        </div>
        {errors.questionCount && <p className="text-sm text-destructive">{errors.questionCount.message}</p>}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
          <div className="space-y-0.5">
            <Label htmlFor="sim-limited" className="cursor-pointer">
              Tiempo límite
            </Label>
            <p className="text-xs text-muted-foreground">
              {limited
                ? "Al llegar a cero se entrega solo, con lo que lleves."
                : "Sin reloj: tómate el tiempo que quieras."}
            </p>
          </div>
          <Controller
            control={control}
            name="limited"
            render={({ field }) => (
              <Switch id="sim-limited" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </div>

        {limited && (
          <div className="space-y-2">
            <Label htmlFor="sim-minutes">Minutos{minutes != null && Number.isFinite(minutes) ? ` (${durationLabel(minutes)})` : ""}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {SIMULATION_TIME_PRESETS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={minutes === value ? "default" : "outline"}
                  className="cursor-pointer tabular-nums"
                  onClick={() => setValue("minutes", value, { shouldValidate: true })}
                >
                  {durationLabel(value)}
                </Button>
              ))}
              <Input
                id="sim-minutes"
                type="number"
                inputMode="numeric"
                min={SIMULATION_MIN_MINUTES}
                max={SIMULATION_MAX_MINUTES}
                className={cn("w-24 tabular-nums")}
                aria-invalid={errors.minutes ? true : undefined}
                {...register("minutes", { setValueAs: toNumber })}
              />
            </div>
            {errors.minutes && <p className="text-sm text-destructive">{errors.minutes.message}</p>}
          </div>
        )}
      </div>

      {preset && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>Vienes de la ruta de estudio: el equipo de la asignatura recomienda estos ajustes, pero puedes cambiarlos.</AlertDescription>
        </Alert>
      )}

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>{SIMULATION_NOT_COUNTED}</AlertDescription>
      </Alert>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full cursor-pointer gap-2 sm:w-auto" disabled={starting}>
        <Play className="h-4 w-4" />
        {starting ? "Preparando..." : "Empezar simulacro"}
      </Button>
    </form>
  )
}

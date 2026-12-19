"use client"

import Link from "next/link"
import { ArrowRight, Check, ChevronRight, Flag, Lock, Route } from "lucide-react"
import { StepSheet } from "@/components/subjects/step-sheet"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import {
  minScoreOf,
  stepState,
  type ResolvedStep,
  type RouteSummary,
  type StepProgress,
  type StepState,
} from "@/lib/study-path"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

type Progress = ReadonlyMap<number, StepProgress> | undefined

const note = (score: number) => score.toFixed(1).replace(".", ",")

// Barra de progreso fina (las de la ficha: cabecera de la ruta y fila de cada tema).
export function PathBar({ done, total, subjectId, className, label }: { done: number; total: number; subjectId: number; className?: string; label: string }) {
  const percent = total > 0 ? Math.round((100 * done) / total) : 0
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      style={{ "--c": getSubjectTheme(subjectId).hex } as React.CSSProperties}
      className={cn("block h-1.5 overflow-hidden rounded-full bg-muted", className)}
    >
      <span className="block h-full rounded-full bg-(--c) transition-[width]" style={{ width: `${percent}%` }} />
    </span>
  )
}

// «Sigue tu ruta» en la tarjeta de una asignatura (Inicio y «Mis asignaturas»): barra, «2 de 6 pasos» y el
// enlace que abre el tema donde toca seguir. Terminada, solo un «Ruta completada».
// `linked` false cuando la línea ya va dentro de un enlace (la tarjeta de Inicio): entonces «Continuar» es solo texto.
export function RouteProgressLine({ route, className, linked = true }: { route: RouteSummary; className?: string; linked?: boolean }) {
  const theme = getSubjectTheme(route.subjectId)
  return (
    <span className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs", className)}>
      {route.complete ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="size-3.5" aria-hidden="true" />
          Ruta completada
        </span>
      ) : (
        <>
          <PathBar done={route.done} total={route.total} subjectId={route.subjectId} className="w-24 shrink-0" label="Progreso de la ruta de estudio" />
          <span className="text-muted-foreground">
            {route.done} de {route.total} {route.total === 1 ? "paso" : "pasos"}
          </span>
          {linked ? (
            <Link href={route.href} className={cn("font-semibold hover:underline", theme.text)}>
              Continuar →
            </Link>
          ) : (
            <span className={cn("font-semibold", theme.text)}>Continuar →</span>
          )}
        </>
      )}
    </span>
  )
}

// Los pasos con nota: el test y el simulacro (se dan por hechos al llegar a la mínima).
const scored = (item: ResolvedStep) => item.kind === "QUIZ" || item.kind === "SIMULATION"

// Estado de un paso, a la derecha de la fila: texto y color.
function statusOf(item: ResolvedStep, state: StepState, mine: StepProgress | undefined, authenticated: boolean) {
  const withScore = scored(item)
  const needed = note(minScoreOf(item.step)).replace(",0", "")
  if (state === "done") return { text: withScore ? (mine?.bestScore != null ? `Mejor nota ${note(mine.bestScore)}` : "Hecho") : item.kind === "CHEATSHEET" ? "Leída" : "Leído", tone: "ok" as const }
  if (state === "started") return { text: `Tu nota ${mine?.bestScore != null ? note(mine.bestScore) : "-"} · necesitas ${needed}`, tone: "accent" as const }
  if (state === "todo") return { text: withScore ? `Aprobar con ${needed}` : item.kind === "CHEATSHEET" ? "Abrir la chuleta" : "Abrir el PDF", tone: "muted" as const }
  if (item.kind === "TOOL") return { text: "Usar", tone: "muted" as const }
  if (!authenticated) {
    // El simulacro es privado; los apuntes y las chuletas que no son públicos enseñan su ficha.
    if (item.kind === "SIMULATION") return { text: "Con tu cuenta", tone: "muted" as const, lock: true }
    if (item.kind === "PDF" || (item.kind === "CHEATSHEET" && item.accessLevel !== "PUBLIC")) return { text: "Vista previa", tone: "muted" as const, lock: true }
  }
  return { text: item.kind === "QUIZ" ? "Hacer test" : item.kind === "SIMULATION" ? "Hacer un simulacro" : "Leer", tone: "muted" as const }
}

// El botón de la fila resaltada (el paso siguiente).
function ctaOf(item: ResolvedStep, state: StepState) {
  if (item.kind === "QUIZ") return state === "started" ? "Repetir test" : "Hacer test"
  if (item.kind === "SIMULATION") return state === "started" ? "Repetir simulacro" : "Hacer un simulacro"
  if (item.kind === "TOOL") return "Usar"
  return "Leer"
}

function kindLabel(item: ResolvedStep) {
  const base =
    item.kind === "QUIZ"
      ? `Test${item.difficulty ? ` · ${DIFFICULTY_LABEL[item.difficulty] ?? item.difficulty}` : ""}`
      : item.kind === "PDF"
        ? "Apuntes"
        : item.kind === "CHEATSHEET"
          ? "Chuleta"
          : item.kind === "SIMULATION"
            ? `Simulacro${item.detail ? ` · ${item.detail}` : ""}`
            : "Herramienta"
  return item.fromUnit ? `${base} · de «${item.fromUnit}»` : base
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="shrink-0 rounded bg-muted px-1.5 text-[10.5px] font-medium leading-4 text-muted-foreground">{children}</span>
}

// La ruta de un tema o el cierre: una lista ordenada con un raíl vertical. El paso siguiente (`nextStepId`, el
// que da el back) va resaltado, con su botón. Sin `progress` (sin sesión, o el back no responde) solo salen los
// números. Los pasos de tests y chuletas ocultos (solo los trae la ruta del admin) salen atenuados.
export function StudyPathSteps({
  steps,
  progress,
  subjectId,
  nextStepId,
  authenticated,
  stepActions,
}: {
  steps: ResolvedStep[]
  progress: Progress
  subjectId: number
  nextStepId?: number
  authenticated: boolean
  // Controles del admin (modo edición) de cada paso: el menú «⋯» de editar/eliminar, fuera del enlace.
  stepActions?: (item: ResolvedStep) => React.ReactNode
}) {
  const theme = getSubjectTheme(subjectId)
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0" style={{ "--c": theme.hex } as React.CSSProperties}>
      {steps.map((item, index) => {
        const { step } = item
        const state = stepState(step, progress)
        const mine = progress?.get(step.id)
        const isNext = step.id === nextStepId && state !== "done"
        const done = state === "done"
        const status = statusOf(item, state, mine, authenticated)
        const cta = isNext ? ctaOf(item, state) : null
        const last = index === steps.length - 1
        const actions = stepActions?.(item)
        return (
          <li key={step.id} aria-current={isNext ? "step" : undefined} className={cn("relative flex items-stretch gap-3.5", item.hidden && "opacity-65")}>
            {!last && <span aria-hidden="true" className={cn("absolute bottom-[-10px] left-[13px] top-[30px] w-0.5", done ? "bg-emerald-700 dark:bg-emerald-300" : "bg-border")} />}
            <span
              className={cn(
                "relative z-1 mt-3.5 grid size-7 shrink-0 place-items-center rounded-full border-2 bg-card text-[12.5px] font-semibold tabular-nums text-muted-foreground",
                step.optional && !done ? "border-dashed border-border" : "border-border",
                state === "started" && "border-(--c)",
                done && "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-300 dark:bg-emerald-300 dark:text-emerald-950",
                isNext && cn("border-transparent text-white shadow-[0_0_0_4px_color-mix(in_srgb,var(--c)_22%,var(--card))]", theme.solid),
              )}
            >
              {done ? (
                <>
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  <span className="sr-only">Hecho</span>
                </>
              ) : (
                index + 1
              )}
            </span>
            <Link
              href={item.href}
              className={cn(
                "flex min-h-14 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border bg-card px-3 py-2.5 text-card-foreground outline-none transition-colors hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring sm:flex-nowrap",
                isNext && cn(theme.tint, theme.hoverBorder),
              )}
            >
              <StepSheet kind={item.kind.toLowerCase() as "pdf" | "quiz" | "tool" | "cheatsheet" | "simulation"} subjectId={subjectId} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cn("flex items-center gap-1.5 text-[11.5px] font-medium", theme.text)}>
                  <span className="truncate">{kindLabel(item)}</span>
                  {step.optional && <Pill>Opcional</Pill>}
                  {item.hidden && <Pill>Oculto · no lo ven los alumnos</Pill>}
                </span>
                <span className="truncate text-sm font-semibold leading-snug">{item.title}</span>
                {step.note && <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground sm:truncate">{step.note}</span>}
                <span
                  className={cn(
                    "text-xs font-medium sm:hidden",
                    status.tone === "ok" ? "text-emerald-700 dark:text-emerald-300" : status.tone === "accent" ? theme.text : "text-muted-foreground",
                  )}
                >
                  {status.text}
                </span>
              </span>
              <span
                className={cn(
                  "hidden shrink-0 text-[12.5px] font-medium sm:block",
                  status.tone === "ok" ? "text-emerald-700 dark:text-emerald-300" : status.tone === "accent" ? theme.text : "text-muted-foreground",
                )}
              >
                {status.lock && <Lock className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />}
                {status.text}
              </span>
              {cta ? (
                <span className={cn("inline-flex h-8 shrink-0 basis-full items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-white sm:basis-auto", theme.solid)}>
                  {cta}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              ) : (
                <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
              )}
            </Link>
            {actions && <div className="flex shrink-0 items-center">{actions}</div>}
          </li>
        )
      })}
    </ol>
  )
}

// «Ruta del tema» con su subtítulo (cuántos van, o el aviso de que el orden es una recomendación).
export function UnitPathSection({
  id,
  steps,
  progress,
  subjectId,
  nextStepId,
  authenticated,
  done,
  total,
  stepActions,
}: {
  id: string
  steps: ResolvedStep[]
  progress: Progress
  subjectId: number
  nextStepId?: number
  authenticated: boolean
  done?: number
  total: number
  stepActions?: (item: ResolvedStep) => React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h4 id={id} className="text-[15px] font-semibold">
          Ruta del tema
        </h4>
        <span className="text-[13px] text-muted-foreground">
          {authenticated && done != null
            ? `${done} de ${total} hechos · los opcionales no cuentan`
            : `${total} ${total === 1 ? "paso" : "pasos"} · el orden lo recomienda el equipo de la asignatura`}
        </span>
      </div>
      <StudyPathSteps steps={steps} progress={progress} subjectId={subjectId} nextStepId={nextStepId} authenticated={authenticated} stepActions={stepActions} />
    </section>
  )
}

// A la derecha de la fila del tema: mini barra y «3/7 pasos», ✓ «Completado», o «Ruta · 7 pasos» sin sesión.
export function UnitRouteBadge({ subjectId, done, total, authenticated, stepCount }: { subjectId: number; done?: number; total: number; authenticated: boolean; stepCount: number }) {
  if (authenticated && done != null && total > 0) {
    const complete = done >= total
    return complete ? (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        Completado
      </span>
    ) : (
      <span className="inline-flex items-center gap-2.5 text-xs tabular-nums">
        <PathBar done={done} total={total} subjectId={subjectId} className="w-[72px]" label="Pasos de la ruta de este tema" />
        {done}/{total} pasos
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs tabular-nums">
      <Route className="size-3.5" aria-hidden="true" />
      Ruta · {stepCount} {stepCount === 1 ? "paso" : "pasos"}
    </span>
  )
}

// El recuadro de la cabecera de la ficha: «Tu ruta · 7 de 11 pasos», la barra, el paso siguiente y «Continuar».
// Sin sesión: cuántos pasos y temas hay, y empezar por el primero.
export function StudyPathHero({
  subjectId,
  authenticated,
  progress,
  totals,
  next,
  first,
}: {
  subjectId: number
  authenticated: boolean
  // Del back, solo con sesión y si respondió.
  progress?: { done: number; total: number }
  totals: { steps: number; units: number }
  // Paso siguiente: enlace y texto («Tema 3 · Abstract Factory»).
  next?: { href: string; label: string; kind: ResolvedStep["kind"]; started: boolean }
  // Primer paso de la ruta, para quien no tiene sesión.
  first?: { href: string; unitName: string }
}) {
  const theme = getSubjectTheme(subjectId)
  const complete = progress != null && progress.total > 0 && progress.done >= progress.total
  const title = progress
    ? complete
      ? "Has completado la ruta"
      : `Tu ruta · ${progress.done} de ${progress.total} pasos`
    : `Ruta de estudio · ${totals.steps} ${totals.steps === 1 ? "paso" : "pasos"} en ${totals.units} ${totals.units === 1 ? "tema" : "temas"}`
  const cta = progress ? (next && !complete ? { href: next.href, text: "Continuar" } : null) : first ? { href: first.href, text: `Empezar por ${first.unitName}` } : null

  return (
    <section
      aria-label="Ruta de estudio"
      style={{ "--c": theme.hex } as React.CSSProperties}
      className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-3 rounded-xl border border-[color-mix(in_srgb,var(--c)_45%,var(--border))] bg-card px-3.5 py-3"
    >
      <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_srgb,var(--c)_14%,var(--card))] dark:bg-[color-mix(in_srgb,var(--c)_22%,var(--card))]", theme.text)}>
        {complete ? <Flag className="size-[18px]" /> : <Route className="size-[18px]" />}
      </span>
      <span className="flex min-w-0 flex-1 basis-56 flex-col gap-1.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        {progress && !complete && <PathBar done={progress.done} total={progress.total} subjectId={subjectId} className="h-2 max-w-[420px]" label="Progreso de la ruta" />}
        <span className="text-[12.5px] text-muted-foreground">
          {progress
            ? complete
              ? "Has hecho todos los pasos que cuentan. Los opcionales siguen ahí."
              : next
                ? `Siguiente: ${next.label}`
                : ""
            : authenticated
              ? ""
              : "Inicia sesión para guardar por dónde vas."}
        </span>
      </span>
      {cta && (
        <Link
          href={cta.href}
          className={cn(
            "inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
            progress ? cn("text-white", theme.solid) : "border hover:bg-muted",
          )}
        >
          {cta.text}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}
    </section>
  )
}

// «Para terminar la asignatura»: los pasos del cierre, después del último tema (simulacro, exámenes resueltos).
export function StudyPathClosing({
  steps,
  progress,
  subjectId,
  nextStepId,
  authenticated,
  actions,
  stepActions,
}: {
  steps: ResolvedStep[]
  progress: Progress
  subjectId: number
  nextStepId?: number
  authenticated: boolean
  // Controles del admin (modo edición): «Editar cierre».
  actions?: React.ReactNode
  stepActions?: (item: ResolvedStep) => React.ReactNode
}) {
  const theme = getSubjectTheme(subjectId)
  if (steps.length === 0) return null
  return (
    <section id="cierre-ruta" aria-labelledby="study-path-closing" style={{ "--c": theme.hex } as React.CSSProperties} className="space-y-3 rounded-xl border border-dashed border-[color-mix(in_srgb,var(--c)_50%,var(--border))] bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_srgb,var(--c)_14%,var(--card))] dark:bg-[color-mix(in_srgb,var(--c)_22%,var(--card))]", theme.text)}>
          <Flag className="size-[18px]" />
        </span>
        <span className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
          <h3 id="study-path-closing" className="text-[15px] font-semibold">
            Para terminar la asignatura
          </h3>
          <span className="text-[13px] text-muted-foreground">Pasos de toda la asignatura, después del último tema.</span>
        </span>
        {actions}
      </div>
      <StudyPathSteps steps={steps} progress={progress} subjectId={subjectId} nextStepId={nextStepId} authenticated={authenticated} stepActions={stepActions} />
    </section>
  )
}

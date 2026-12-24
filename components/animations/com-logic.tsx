"use client"

import { useState, type ReactNode } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { clash, hint, modelOf, predicateSteps, REASONINGS, resolvent, showClause, sub, UNIFICATIONS, unifyFrames, usefulPairs, type Clausula, type Pair } from "@/lib/animations/resolution"
import type { Subst, Term } from "@/lib/tools/logic/predicate"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"

type Card = { clause: Clausula; from: Pair | null }
const start = (id: string): Card[] => REASONINGS.find((option) => option.id === id)!.clauses.map((clause) => ({ clause, from: null }))
const SLOTS = 12
type Said = "nada" | "elegida" | "nueva" | "no-encaja" | "repetida"

// Se eligen dos cláusulas, se anula lo que se contradice y se añade lo que queda.
export function ClauseGame() {
  const [id, setId] = useState("cena")
  const [cards, setCards] = useState(() => start("cena"))
  const [chosen, setChosen] = useState<number | null>(null)
  const [said, setSaid] = useState<Said>("nada")
  const reasoning = REASONINGS.find((option) => option.id === id)!
  const clauses = cards.map((card) => card.clause)
  const pairs = usefulPairs(clauses)
  const solved = clauses.some((clause) => clause.length === 0)
  const stuck = !solved && pairs.length === 0
  const model = stuck ? modelOf(clauses) : null
  const last = cards[cards.length - 1]
  const restart = (value: string) => {
    setId(value)
    setCards(start(value))
    setChosen(null)
    setSaid("nada")
  }
  const join = ([a, b]: Pair) => {
    setChosen(null)
    const made = resolvent(clauses[a], clauses[b])
    if (!made) return setSaid("no-encaja")
    if (!pairs.some(([i, j]) => i === Math.min(a, b) && j === Math.max(a, b))) return setSaid("repetida")
    setCards([...cards, { clause: made, from: [a, b] }])
    setSaid("nueva")
  }
  const press = (i: number) => {
    if (solved || stuck) return
    if (chosen === null) {
      setChosen(i)
      setSaid("elegida")
    } else if (chosen === i) {
      setChosen(null)
      setSaid("nada")
    } else join([chosen, i])
  }
  const next = hint(clauses)
  return (
    <AnimationFrame title="Llega a la cláusula vacía">
      <Choices label="Razonamiento" options={REASONINGS.map(({ id: value, text }) => ({ value, text }))} value={id} onChange={restart} />
      <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
        <div>{reasoning.premises.join(",  ")}  <span className="font-semibold">⊢</span>  {reasoning.conclusion}</div>
        <div className="text-xs text-muted-foreground">En naranja, lo contrario de la conclusión.</div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {Array.from({ length: SLOTS }, (_, i) => {
          const card = cards[i]
          if (!card) return <span key={i} className="h-14 rounded-lg border border-dashed opacity-60" />
          const empty = card.clause.length === 0
          const parent = said === "nueva" && last.from?.includes(i)
          const partner = chosen !== null && chosen !== i && clash(clauses[chosen], card.clause) !== null
          return (
            <button
              key={`${id}-${i}`}
              type="button"
              aria-pressed={chosen === i}
              onClick={() => press(i)}
              className={cn(
                "grid h-14 cursor-pointer content-center rounded-lg border-2 px-1 text-center transition-colors duration-200",
                card.from && "animate-in fade-in zoom-in-50 duration-300 motion-reduce:animate-none",
                empty ? "border-red-500 bg-red-500/20" : chosen === i ? "border-orange-500 bg-orange-500/30" : partner ? "border-emerald-500 bg-emerald-500/15" : parent ? "border-zinc-500 bg-background" : i >= reasoning.negated && !card.from ? "border-orange-300 dark:border-orange-800 bg-orange-500/10" : card.from ? "border-blue-300 dark:border-blue-800 bg-blue-500/10" : "border-border bg-background",
              )}
            >
              <span className="text-sm font-semibold">{showClause(card.clause)}</span>
              <span className="text-xs text-muted-foreground">{card.from ? `${i + 1}: de ${card.from[0] + 1} y ${card.from[1] + 1}` : i + 1}</span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={solved || stuck || !next} onClick={() => next && join(next)}>Dame un paso</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => restart(id)}>Reiniciar</Button>
      </div>
      <StepNotes
        index={solved ? 5 : stuck ? 6 : { nada: 0, elegida: 1, nueva: 2, "no-encaja": 3, repetida: 4 }[said]}
        steps={[
          { title: "Elige dos cláusulas", note: "Tienen que llevarse la contraria en algo: una con p y la otra con ¬p, por ejemplo." },
          { title: "Ahora, su pareja", note: "En verde, las que se contradicen con ella en un literal." },
          { title: last.from ? `De la ${last.from[0] + 1} y la ${last.from[1] + 1} sale ${showClause(last.clause)}` : "Sale una nueva", note: "Lo que se contradecía se anula y el resto se junta. Es una consecuencia de las dos." },
          { title: "✗ No se contradicen", note: "No hay un literal y su contrario, o hay dos a la vez y lo que sale es siempre verdadero." },
          { title: "Esa ya la tienes", note: "Lo que sale de juntarlas ya está en la mesa. Prueba con otras dos." },
          { title: "☐ No queda nada: contradicción", note: "Suponer lo contrario lleva a un imposible. Así que la conclusión se sigue de las premisas." },
          { title: "No hay más que juntar, y no ha salido ☐", note: `La conclusión no se sigue. De hecho, con ${Object.entries(model ?? { p: false }).map(([name, value]) => `${name} = ${value ? "V" : "F"}`).join(", ")} las premisas valen y ella falla.` },
        ]}
      />
    </AnimationFrame>
  )
}

const VALUES = [{ value: "V" as const, text: "p es verdadera" }, { value: "F" as const, text: "p es falsa" }]
// Por qué la regla es correcta: valga p lo que valga, algo de lo que queda tiene que ser verdad.
export function RuleWhy() {
  const [p, setP] = useState<"V" | "F">("V")
  const clause = (first: string, dead: boolean, second: string) => (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-lg border bg-background p-2 text-center text-sm font-semibold sm:text-base">
      <span className={cn("rounded py-1.5 transition-colors duration-300", dead ? "bg-red-500/15 text-muted-foreground line-through" : "bg-emerald-500/20")}>{first}</span>
      <span>∨</span>
      <span className={cn("rounded py-1.5 transition-colors duration-300", dead ? "bg-orange-500/30" : "bg-muted")}>{second}</span>
    </div>
  )
  return (
    <AnimationFrame title="Lo que queda no puede fallar">
      <Choices label="Valor de p" options={VALUES} value={p} onChange={setP} />
      <div className="grid grid-cols-2 gap-2">
        {clause("p", p === "F", "q")}
        {clause("¬p", p === "V", "r")}
      </div>
      <div className="mx-auto grid w-1/2 grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-lg border-2 border-blue-500 bg-blue-500/10 p-2 text-center text-sm font-semibold sm:text-base">
        <span className={cn("rounded py-1.5 transition-colors duration-300", p === "F" && "bg-orange-500/30")}>q</span>
        <span>∨</span>
        <span className={cn("rounded py-1.5 transition-colors duration-300", p === "V" && "bg-orange-500/30")}>r</span>
      </div>
      <StepNotes
        index={p === "V" ? 0 : 1}
        steps={[
          { title: "Si p es verdadera, r tiene que serlo", note: "La primera ya se cumple. En la segunda, ¬p falla, así que la sostiene r." },
          { title: "Si p es falsa, q tiene que serlo", note: "La segunda ya se cumple. En la primera, p falla, así que la sostiene q." },
        ]}
      />
    </AnimationFrame>
  )
}

const HOLE: Record<string, string> = { X: "border-sky-500", Y: "border-violet-500", Z: "border-amber-500", U: "border-emerald-500" }
// Un término como piezas encajadas: las variables son huecos, y guardan su borde cuando se rellenan.
function Piece({ term, mu, path, tone, top }: { term: Term; mu: Subst; path: number[] | null; tone: string; top?: boolean }): ReactNode {
  const here = path !== null && path.length === 0
  if (term.kind === "var") {
    const filling = mu.find(([name]) => name === term.name)?.[1]
    return (
      <span className={cn("relative inline-flex min-h-8 min-w-9 items-center justify-center rounded-lg border-2 border-dashed px-1 transition-colors duration-300", HOLE[term.name], here && !filling && tone)}>
        {filling ? <Piece term={filling} mu={[]} path={path} tone={tone} /> : <span className="italic">{term.name}</span>}
      </span>
    )
  }
  return (
    <span className={cn("inline-flex min-h-8 items-center gap-1 rounded-md border bg-card px-1.5 transition-colors duration-300", top && "min-h-14 gap-1.5 bg-muted/50 px-2", here && tone)}>
      <strong>{term.name}</strong>
      {term.args.map((arg, i) => <Piece key={i} term={arg} mu={mu} path={path && path[0] === i ? path.slice(1) : null} tone={tone} />)}
    </span>
  )
}

const TONES = { moving: "bg-orange-500/30", ok: "", bad: "bg-red-500/30 border-red-500" }
export function UnifyPieces() {
  const [id, setId] = useState("apuntes")
  const [index, setIndex] = useState(0)
  const { terms, frames } = unifyFrames(UNIFICATIONS.find((option) => option.value === id)!.terms)
  const frame = frames[index]
  return (
    <AnimationFrame title="Encajar dos piezas">
      <Choices label="Ejemplo" options={UNIFICATIONS.map(({ value, text }) => ({ value, text }))} value={id} onChange={(value) => { setId(value); setIndex(0) }} />
      <div className={cn("space-y-2 rounded-lg border-2 bg-background p-2 text-sm transition-colors duration-300", frame.tone === "ok" ? "border-emerald-500" : frame.tone === "bad" ? "border-red-500" : "border-border")}>
        {terms.map((term, i) => <div key={i} className="flex min-h-[4.25rem] items-center justify-center"><Piece term={term} mu={frame.mu} path={frame.path} tone={TONES[frame.tone]} top /></div>)}
      </div>
      <Stepper count={frames.length} index={index} onChange={setIndex} intervalMs={2400} firstNumber={1} />
      <StepNotes steps={frames} index={index} />
    </AnimationFrame>
  )
}

const TREE = predicateSteps()
// La refutación de los apuntes: en cada piso se encajan dos literales y se anulan.
export function PredicateTree() {
  const [index, setIndex] = useState(0)
  // Dos pasos por piso: encontrar la sustitución y quedarse con lo que sobra.
  const shown = (level: number, part: 0 | 1) => index >= 2 * level + 1 + part
  const card = (text: string, visible: boolean, tone: string) => <span className={cn("grid h-9 place-items-center rounded-lg border-2 px-1 text-center text-xs font-semibold transition-opacity duration-500 motion-reduce:transition-none sm:text-sm", tone, !visible && "opacity-0")}>{sub(text)}</span>
  const level = Math.floor((index - 1) / 2)
  const step = TREE[Math.max(level, 0)]
  return (
    <AnimationFrame title="De tres premisas a nada">
      <div className="space-y-1.5">
        {TREE.map(({ left, right, mu, result }, i) => {
          const ready = i === 0 || shown(i - 1, 1)
          return (
            <div key={left} className="space-y-1.5">
              <div className="grid grid-cols-2 gap-3">
                {card(left, ready, "border-border bg-background")}
                {card(right, ready, i === 0 ? "border-orange-500 bg-orange-500/15" : "border-blue-500 bg-blue-500/10")}
              </div>
              <div className={cn("mx-auto grid h-7 w-fit place-items-center rounded-full border border-dashed px-3 text-xs transition-opacity duration-500 motion-reduce:transition-none", !shown(i, 0) && "opacity-0")}>{sub(mu)}</div>
              {i === TREE.length - 1 && <div className="mx-auto w-16">{card(result, shown(i, 1), "border-red-500 bg-red-500/20")}</div>}
            </div>
          )
        })}
      </div>
      <Stepper count={2 * TREE.length + 1} index={index} onChange={setIndex} intervalMs={2200} firstNumber={1} />
      <StepNotes
        index={index === 0 ? 0 : index === 2 * TREE.length ? 3 : index % 2 ? 1 : 2}
        steps={[
          { title: "Se supone que nadie cumple r(f(X))", note: "En naranja, la conclusión negada. Se busca una premisa que hable de r." },
          { title: sub(`Encajan con ${step.mu}`), note: "Con esa sustitución, los dos literales dicen lo mismo y llevan signos contrarios." },
          { title: sub(`Se anulan y queda ${step.result}`), note: "Ahora hay que encontrar una premisa que hable de lo que ha quedado." },
          { title: "☐ Contradicción", note: "Suponer que nadie lo cumple era falso. Y la última sustitución dice quién lo cumple: X₁ = a." },
        ]}
      />
    </AnimationFrame>
  )
}

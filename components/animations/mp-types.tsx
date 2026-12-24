"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { castTo, layers, lookupFrames, methodsOf, type ItemClass } from "@/lib/animations/java"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"
import { Stats } from "./tec-diode"
import { Code, Label } from "./tpp-parts"

const CALLABLE = ["print", "getTitle", "getArtist", "toString"]
const name = (id: ItemClass) => id.toLowerCase()
// Quien compila sube desde el tipo de la variable; quien ejecuta, desde la clase del objeto.
export function MethodLookup() {
  const [variable, setVariable] = useState<ItemClass>("Item")
  const [object, setObject] = useState<ItemClass>("Cd")
  const [method, setMethod] = useState("print")
  const [step, setStep] = useState(0)
  const frames = lookupFrames(variable, object, method)
  const index = Math.min(step, frames.length - 1)
  const { phase, at, found, failed } = frames[index]
  const reset = <T,>(set: (value: T) => void) => (value: T) => { set(value); setStep(0) }
  const box = (id: ItemClass) => (
    <div key={id} className={cn("rounded-lg border-2 px-2 py-1.5 text-center transition-colors duration-300 motion-reduce:transition-none", id !== at || phase === "asignación" ? "border-border bg-background" : failed ? "border-red-500 bg-red-500/10" : found ? "border-emerald-500 bg-emerald-500/15" : "border-orange-500 bg-orange-500/15")}>
      <div className="text-sm font-semibold">{id}</div>
      {methodsOf(id).map((item) => (
        <div key={item} className={cn("font-mono text-[11px] sm:text-xs", item === method ? "font-semibold" : "text-muted-foreground")}>{item}()</div>
      ))}
    </div>
  )
  const verdict = phase === "asignación" ? 0 : phase === "compila" ? (failed ? 3 : found ? 2 : 1) : found ? (at === object ? 5 : 6) : 4
  return (
    <AnimationFrame title="¿Qué método se ejecuta?">
      <div className="space-y-2">
        <Label>Tipo de la variable</Label>
        <Choices label="Tipo de la variable" options={(["Item", "Cd", "Dvd"] as ItemClass[]).map((id) => ({ id, text: id }))} value={variable} onChange={reset(setVariable)} />
        <Label>Objeto que guarda</Label>
        <Choices label="Objeto que guarda" options={(["Item", "Cd", "Dvd"] as ItemClass[]).map((id) => ({ id, text: `new ${id}()` }))} value={object} onChange={reset(setObject)} />
        <Label>Método</Label>
        <Choices label="Método" options={CALLABLE.map((id) => ({ id, text: `${id}()` }))} value={method} onChange={reset(setMethod)} />
      </div>
      <Code lines={[`${variable} ${name(variable)} = new ${object}();`, `${name(variable)}.${method}();`]} active={[phase === "asignación" ? 0 : 1]} />
      <div className="mx-auto grid max-w-md grid-cols-2 gap-x-3">
        <div className="col-span-2 mx-auto w-40">{box("Object")}</div>
        <Up className="col-span-2" />
        <div className="col-span-2 mx-auto w-40">{box("Item")}</div>
        <Up /><Up />
        {box("Cd")}
        {box("Dvd")}
      </div>
      <Stepper count={frames.length} index={index} onChange={setStep} intervalMs={1500} firstNumber={1} />
      <Stats items={[{ label: "Quién busca", value: phase === "ejecuta" ? "La ejecución" : "El compilador" }, { label: "Empieza en", value: phase === "ejecuta" ? object : variable }, { label: "Mira", value: phase === "asignación" ? "—" : at }]} />
      <StepNotes
        index={verdict}
        steps={[
          { title: "✗ Ni siquiera se puede guardar", note: `Un ${object} no es un ${variable}. No compila, y no hay nada que ejecutar.` },
          { title: "El compilador no lo encuentra aquí y sube", note: "Lo que no está en una clase puede estar en su superclase, porque se hereda." },
          { title: "El compilador da el visto bueno", note: "Solo quería saber si el método existe para una variable de ese tipo. Qué versión se ejecuta no lo decide él." },
          { title: "✗ No compila", note: `Ha llegado arriba del todo y una variable ${variable} no tiene ${method}(). Da igual lo que haya dentro: el compilador no lo mira.` },
          { title: "La clase del objeto no lo tiene: arriba", note: "Ahora se empieza por el objeto de verdad, no por la variable." },
          { title: `✓ Se ejecuta el de ${object}`, note: object === variable ? "Variable y objeto son del mismo tipo, y no hay sorpresa." : "La variable no pinta nada en esta parte. Manda el objeto." },
          { title: "✓ Se ejecuta el heredado", note: `${object} no lo ha redefinido, así que vale el primero que aparece subiendo.` },
        ]}
      />
    </AnimationFrame>
  )
}
const Up = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={cn("mx-auto block h-5 w-5 fill-background stroke-muted-foreground", className)} aria-hidden="true">
    <path d="M10 10V20M10 2L4.5 10.5H15.5Z" strokeWidth={1.5} />
  </svg>
)

const PRIVATE_VIEW = { Object: "gafas de Object", Item: "gafas de Item", Cd: "gafas de Cd", Dvd: "gafas de Dvd" }
// El objeto no cambia: cambia lo que se le puede pedir, según el tipo de la variable con la que se mira.
export function CastGlasses() {
  const [object, setObject] = useState<ItemClass>("Cd")
  const [target, setTarget] = useState<ItemClass>("Item")
  const cast = castTo(object, target)
  const works = cast.runtimeOk === true
  const down = target === "Cd" || target === "Dvd"
  return (
    <AnimationFrame title="El mismo objeto con otras gafas">
      <Choices label="Objeto" options={(["Cd", "Dvd"] as ItemClass[]).map((id) => ({ id, text: `Dentro hay un ${id}` }))} value={object} onChange={setObject} />
      <Choices label="Tipo de la variable" options={(["Object", "Item", "Cd", "Dvd"] as ItemClass[]).map((id) => ({ id, text: id }))} value={target} onChange={setTarget} />
      <Code lines={[`Item item = new ${object}();`, `${target} otra = ${down ? `(${target}) ` : ""}item;`]} active={[1]} />
      <div className={cn("rounded-xl border-2 p-2 transition-colors duration-300 motion-reduce:transition-none", works ? "border-border" : "border-red-500")}>
        <div className="mb-2 flex justify-between text-xs font-medium"><span>un {object}</span><span className={works ? "text-muted-foreground" : "text-red-700 dark:text-red-400"}>{works ? PRIVATE_VIEW[target] : `no es un ${target}`}</span></div>
        <div className="space-y-1.5">
          {layers(object, target).map((layer) => {
            const seen = works && layer.seen
            return (
              <div key={layer.owner} className={cn("flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border-2 px-2 py-1 transition-[opacity,background-color,border-color] duration-500 motion-reduce:transition-none", seen ? "border-blue-500 bg-blue-500/10" : "border-dashed opacity-40")}>
                <span className="w-12 text-xs font-semibold">{layer.owner}</span>
                {layer.methods.map((item) => <span key={item} className="rounded bg-background px-1 font-mono text-[11px] sm:text-xs">{item}()</span>)}
              </div>
            )
          })}
        </div>
      </div>
      <Stats
        items={[
          { label: "Al compilar", value: "✓" },
          { label: "Al ejecutar", value: works ? "✓" : "✗", className: works ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" },
          { label: "instanceof", value: cast.instance ? "true" : "false" },
        ]}
      />
      <StepNotes
        index={!works ? 3 : target === "Object" ? 0 : target === "Item" ? 1 : 2}
        steps={[
          { title: "Con las gafas de Object casi no se ve nada", note: "Solo queda lo que tienen todos los objetos de Java. El resto sigue dentro, pero no lo puedes pedir." },
          { title: `Con las gafas de Item, solo lo que tiene cualquier Item`, note: `Subir (up-cast) siempre vale, y no hay que escribir nada. Si pides print(), se ejecuta igualmente el de ${object}.` },
          { title: "Con las suyas se ve entero", note: "Bajar (down-cast) hay que escribirlo. Es decirle al compilador: fíate, sé lo que hay dentro." },
          { title: "✗ Compila y falla al ejecutar", note: `Le has dicho que era un ${target} y te ha creído. Al mirar dentro hay un ${object}, y salta una ClassCastException.` },
        ]}
      />
    </AnimationFrame>
  )
}

"use client"

import { useState } from "react"
import "katex/dist/katex.min.css"
import { COPIES, draw, ORDERS, sameLook } from "@/lib/animations/guides"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"

function Sheet({ code, className }: { code: string; className?: string }) {
  const { html, error } = draw(code)
  return (
    <div className={cn("grid h-28 min-w-0 items-center overflow-auto rounded-md border bg-background px-3", className)} data-scroll>
      {html === null ? <span className="text-sm break-words text-red-700 dark:text-red-400">✗ {error.replace("KaTeX parse error: ", "")}</span> : <span className="text-xl" dangerouslySetInnerHTML={{ __html: html }} />}
    </div>
  )
}
const Code = ({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) => <textarea value={value} maxLength={300} aria-label={label} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(event) => onChange(event.target.value)} className="h-28 w-full min-w-0 resize-none rounded-md border bg-muted/40 p-3 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" />

// Diez órdenes: se escribe a la izquierda y se ve a la derecha.
export function TenOrders() {
  const [order, setOrder] = useState(0)
  const [code, setCode] = useState(ORDERS[0].code)
  return (
    <AnimationFrame title="Diez órdenes">
      <Choices label="Orden" options={ORDERS.map(({ name }, value) => ({ value, text: name }))} value={order} onChange={(next) => { setOrder(next); setCode(ORDERS[next].code) }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Code value={code} label="Código" onChange={setCode} />
        <Sheet code={code} />
      </div>
      <StepNotes index={order} steps={ORDERS.map(({ note }) => ({ title: "Cambia el código y mira qué pasa", note }))} />
    </AnimationFrame>
  )
}

// Copiar una fórmula: vale cualquier código que se vea igual.
export function CopyFormula() {
  const [which, setWhich] = useState(0)
  const [codes, setCodes] = useState(["", "", ""])
  const [shown, setShown] = useState(false)
  const code = codes[which]
  const done = sameLook(code, COPIES[which].code)
  return (
    <AnimationFrame title="Escribe esta fórmula">
      <Choices label="Fórmula" options={COPIES.map(({ name }, value) => ({ value, text: name }))} value={which} onChange={(next) => { setWhich(next); setShown(false) }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1"><div className="text-sm text-muted-foreground">La que hay que copiar</div><Sheet code={COPIES[which].code} /></div>
        <div className="min-w-0 space-y-1"><div className="text-sm text-muted-foreground">La tuya</div><Sheet code={code} className={done ? "border-emerald-600 bg-emerald-500/10" : undefined} /></div>
      </div>
      <Code value={code} label="Tu código" onChange={(value) => setCodes(codes.with(which, value))} />
      <div className="grid items-center gap-3 text-sm sm:grid-cols-[auto_1fr]">
        <button type="button" onClick={() => setShown(!shown)} className="w-36 cursor-pointer rounded-md border px-3 py-1.5 outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring">{shown ? "Tapar" : "Ver una solución"}</button>
        <div className="grid min-w-0">{COPIES.map(({ name, code: answer }, i) => <code key={name} aria-hidden={!shown || i !== which} className={cn("col-start-1 row-start-1 break-all", (!shown || i !== which) && "invisible")}>{answer}</code>)}</div>
      </div>
      <StepNotes index={done ? 1 : 0} steps={[{ title: "Escribe el código debajo", note: `${COPIES[which].hint} Los espacios dan igual.` }, { title: "✓ Se ve igual", note: "Puede haber más de una manera de escribirla. Si el resultado es el mismo, vale." }]} />
    </AnimationFrame>
  )
}

const ERRORS = [
  { name: "Sin dólares", bad: "La suma x^2 es positiva.", says: "! Missing $ inserted.", good: "La suma $x^2$ es positiva.", note: "Has usado algo de matemáticas fuera de las matemáticas. Suele ser un ^ o un _ suelto en el texto." },
  { name: "Orden mal escrita", bad: "$\\fraq{1}{2}$", says: "! Undefined control sequence.\nl.4 $\\fraq", good: "$\\frac{1}{2}$", note: "No conoce esa orden: está mal escrita o falta el paquete que la trae. La línea se corta justo donde se ha parado." },
  { name: "Falta una llave", bad: "$\\frac{1}{2$", says: "Runaway argument?\n! File ended while scanning use of \\frac .", good: "$\\frac{1}{2}$", note: "Ha seguido leyendo hasta el final del documento buscando la llave que cierra. El número de línea no ayuda: busca la última \\frac que hayas tocado." },
  { name: "Sin cerrar", bad: "\\begin{itemize}\n\\item Uno", says: "! LaTeX Error: \\begin{itemize} on input line 4\n  ended by \\end{document}.", good: "\\begin{itemize}\n\\item Uno\n\\end{itemize}", note: "Todo \\begin necesita su \\end con el mismo nombre. Este mensaje sí dice dónde empezó." },
  { name: "Falta un paquete", bad: "\\begin{align}\n  x &= 1\n\\end{align}", says: "! LaTeX Error: Environment align undefined.", good: "\\usepackage{amsmath}   % arriba del todo", note: "El código está bien, pero align viene en el paquete amsmath y hay que pedirlo antes de \\begin{document}." },
  { name: "Un & suelto", bad: "Pérez & Hijos", says: "! Misplaced alignment tab character &.", good: "Pérez \\& Hijos", note: "Hay signos reservados: & % $ # _ { }. Para que salgan escritos, con una \\ delante. El % es el más traidor, porque no da error: se come el resto de la línea." },
  { name: "Salen ??", bad: "Ver \\ref{eq:uno}.", says: "LaTeX Warning: Reference `eq:uno' on page 1\nundefined on input line 4.", good: "\\label{eq:uno}   % en la ecuación", note: "O no existe esa etiqueta, o solo hace falta compilar otra vez: en la primera pasada apunta los números y en la segunda los escribe." },
]
// Los errores típicos, con el mensaje de verdad y su arreglo.
export function ErrorDoctor() {
  const [which, setWhich] = useState(0)
  return (
    <AnimationFrame title="No compila. ¿Qué me está diciendo?">
      <Choices label="Error" options={ERRORS.map(({ name }, value) => ({ value, text: name }))} value={which} onChange={setWhich} />
      <div className="grid">
        {ERRORS.map(({ name, bad, says, good }, i) => (
          <div key={name} aria-hidden={i !== which} className={cn("col-start-1 row-start-1 grid min-w-0 content-start gap-2 text-sm", i !== which && "invisible")}>
            {[{ title: "Lo que has escrito", code: bad, tone: "border-border" }, { title: "Lo que contesta", code: says, tone: "border-red-500 bg-red-500/10" }, { title: "Lo que hay que poner", code: good, tone: "border-emerald-600 bg-emerald-500/10" }].map(({ title, code, tone }) => (
              <div key={title} className="min-w-0 space-y-1">
                <div className="text-muted-foreground">{title}</div>
                <div className={cn("rounded-md border px-3 py-2 font-mono break-words whitespace-pre-wrap", tone)}>{code}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <StepNotes index={which} steps={ERRORS.map(({ name, note }) => ({ title: name, note }))} />
    </AnimationFrame>
  )
}

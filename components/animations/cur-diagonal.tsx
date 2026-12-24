"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { DIGITS, HALTS, newNumber, newProgram, SIZE } from "@/lib/animations/same-idea"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"

function Table({ title, rows, head, made, step, prefix }: { title: string; rows: string[][]; head: (i: number) => string; made: string[]; step: number; prefix: string }) {
  const box = "grid aspect-square min-w-0 place-items-center rounded-sm text-sm tabular-nums"
  const columns = { gridTemplateColumns: `2.2rem repeat(${SIZE}, minmax(0, 1fr))` }
  return (
    <div className="min-w-0 space-y-1">
      <div className="text-sm font-medium">{title}</div>
      {rows.map((row, i) => (
        <div key={i} className="grid gap-0.5" style={columns}>
          <span className="self-center font-mono text-xs text-muted-foreground">{head(i)}</span>
          {row.map((cell, j) => <span key={j} className={cn(box, i === j && i < step ? "bg-blue-500/40 font-bold" : "bg-muted/60", i === step - 1 && i === j && "outline-2 outline-foreground")}>{cell}</span>)}
        </div>
      ))}
      <div className="grid gap-0.5 pt-2" style={columns}>
        <span className="self-center font-mono text-xs text-orange-700 dark:text-orange-400">{prefix}</span>
        {made.map((cell, j) => <span key={j} className={cn(box, "border border-orange-500 font-bold", j < step && "bg-orange-500/30")}>{j < step ? cell : ""}</span>)}
      </div>
    </div>
  )
}
const yes = (value: boolean) => (value ? "sí" : "no")
// Números y programas: dos tablas y el mismo truco a la vez.
export function SameTrick() {
  const [step, setStep] = useState(0)
  return (
    <AnimationFrame title="Dos listas que dicen estar completas">
      <div className="grid gap-5 sm:grid-cols-2">
        <Table title="Todos los decimales" rows={DIGITS.map((row) => row.map(String))} head={() => "0,"} made={newNumber.map(String)} step={step} prefix="0," />
        <Table title="¿Se para el programa?" rows={HALTS.map((row) => row.map(yes))} head={(i) => `P${i + 1}`} made={newProgram.map(yes)} step={step} prefix="D" />
      </div>
      <Stepper count={SIZE + 1} index={step} onChange={setStep} label="Fila" />
      <StepNotes
        index={step === 0 ? 0 : step < SIZE ? 1 : 2}
        steps={[
          { title: "A la izquierda, números; a la derecha, programas", note: "Cada fila es uno de la lista. En la de los programas, cada columna es una entrada: el programa 1, el 2, el 3…" },
          { title: `Fila ${step}: se mira la casilla de la diagonal y se pone otra cosa`, note: "Un 4 donde había un 5 y un 5 en los demás casos; un «no» donde había un «sí». La fila naranja ya no puede ser esa." },
          { title: "✓ La naranja no es ninguna de las filas", note: "Con cada una se diferencia, por lo menos, en la casilla de la diagonal. La lista decía tenerlas todas, y le falta esta." },
        ]}
      />
    </AnimationFrame>
  )
}

// El barbero del pueblo: la diagonal otra vez, ahora con personas.
export function Barber() {
  const [shaves, setShaves] = useState(1)
  const [self, setSelf] = useState([true, false, true, false])
  const names = ["Ana", "Blas", "Ciro", "Dora"]
  return (
    <AnimationFrame title="El barbero que afeita a quien no se afeita solo">
      <div className="@container"><div className="grid grid-cols-2 gap-2 text-sm @2xl:grid-cols-5">
        {names.map((name, i) => (
          <button key={name} type="button" onClick={() => setSelf(self.with(i, !self[i]))} className="cursor-pointer rounded-lg border p-2.5 text-center outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring">
            <span className="block font-semibold">{name}</span>
            <span className="block text-muted-foreground">{self[i] ? "se afeita" : "no se afeita"}</span>
            <span className={cn("mt-1 block rounded px-1", self[i] ? "bg-muted" : "bg-blue-500/30")}>{self[i] ? "el barbero, no" : "el barbero, sí"}</span>
          </button>
        ))}
        <div className="col-span-2 rounded-lg border-2 border-red-500 p-2.5 text-center @2xl:col-span-1">
          <span className="block font-semibold">El barbero</span>
          <span className="block text-muted-foreground">{shaves ? "se afeita" : "no se afeita"}</span>
          <span className="mt-1 block rounded bg-red-500/30 px-1">{shaves ? "el barbero, no" : "el barbero, sí"}</span>
        </div>
      </div></div>
      <Choices label="¿Se afeita el barbero a sí mismo?" options={[{ value: 1, text: "Pongamos que se afeita" }, { value: 0, text: "Pongamos que no" }]} value={shaves} onChange={setShaves} />
      <StepNotes
        index={shaves ? 0 : 1}
        steps={[
          { title: "✗ Si se afeita, entonces no se afeita", note: "Porque solo afeita a quienes no se afeitan solos, y él acaba de hacerlo. Con los demás no hay problema: pulsa y cambia lo que quieras." },
          { title: "✗ Si no se afeita, entonces se afeita", note: "Porque es de los que no se afeitan, y a esos los afeita el barbero, que es él. No hay salida: ese barbero no puede existir." },
        ]}
      />
    </AnimationFrame>
  )
}

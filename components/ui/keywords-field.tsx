"use client"

import { useId, useState } from "react"
import { X } from "lucide-react"
import { Label } from "@/components/ui/label"
import { addKeywords, addKeywordsProblem, MAX_KEYWORD_LENGTH, MAX_KEYWORDS } from "@/lib/keywords"
import { cn } from "@/lib/utils"

// Palabras clave para el buscador (#365): entrada de etiquetas, solo para el admin. Intro o coma
// (también punto y coma o un salto de línea) añaden lo escrito, × quita, y pegar «PyE, Estadística,
// Fulanito» crea tres. Salir del campo también añade lo que haya escrito, para no perderlo al guardar.
// Las reglas (sin duplicados ignorando mayúsculas y tildes, 20 de 60 caracteres) son las del back.
export function KeywordsField({
  value,
  onChange,
  label = "Palabras clave (opcional)",
  hint = "Abreviaturas, variantes del nombre, profesores… Ayudan al buscador.",
  className,
}: {
  value: string[]
  onChange: (keywords: string[]) => void
  label?: string
  hint?: string
  className?: string
}) {
  const id = useId()
  const [text, setText] = useState("")
  const [problem, setProblem] = useState<string | null>(null)

  function commit(input: string) {
    const result = addKeywords(value, input)
    if (result.keywords.length !== value.length) onChange(result.keywords)
    setProblem(addKeywordsProblem(result))
    // Lo que no ha entrado por largo se deja escrito para poder acortarlo.
    setText(result.tooLong.join(", "))
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <div
        className={cn(
          "flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-2 py-1.5 shadow-xs transition-[color,box-shadow] dark:bg-input/30",
          "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        )}
      >
        {value.map((keyword) => (
          <span
            key={keyword}
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-xs font-medium text-foreground"
          >
            <span className="truncate">{keyword}</span>
            <button
              type="button"
              aria-label={`Quitar «${keyword}»`}
              className="grid size-4 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive"
              onClick={() => onChange(value.filter((candidate) => candidate !== keyword))}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          onChange={(event) => {
            const next = event.target.value
            // Una coma (o pegar una lista) cierra la palabra clave.
            if (/[,;\n]/.test(next)) commit(next)
            else {
              setText(next)
              setProblem(null)
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              // Aquí Intro nunca guarda el formulario (tras escribir «PyE,» se pulsa por costumbre).
              event.preventDefault()
              if (text.trim()) commit(text)
            } else if (event.key === "Backspace" && !text && value.length > 0) {
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={() => text.trim() && commit(text)}
          aria-invalid={!!problem}
          aria-describedby={`${id}-hint`}
          placeholder={value.length === 0 ? "PyE, Cálculo 1, Fulanito…" : ""}
          className="min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {problem && <p className="text-sm text-destructive">{problem}</p>}
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint} No se muestran en la web, pero cualquiera puede verlas en la respuesta de la API: nada que no se
        pueda decir en público. Intro o coma añaden ({value.length}/{MAX_KEYWORDS}; hasta {MAX_KEYWORD_LENGTH}{" "}
        caracteres cada una).
      </p>
    </div>
  )
}

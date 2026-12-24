"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { FILES, PASSES, pieces, SIZES, treeOf, type FileId } from "@/lib/animations/words"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const TEXT = "tres tristes tigres tragaban trigo en un trigal; en un trigal tragaban trigo tres tristes tigres"
const BYTES_MAX = 160
// Lo repetido se cambia por «copia lo de hace tantas letras».
export function LookBack() {
  const [text, setText] = useState(TEXT)
  const [pick, setPick] = useState<number | null>(null)
  const list = pieces(text)
  const starts = list.map((_, i) => list.slice(0, i).reduce((sum, piece) => sum + piece.text.length, 0))
  const copies = list.filter((piece) => piece.back)
  const chosen = pick !== null && list[pick]?.back ? pick : null
  const source = chosen === null ? null : [starts[chosen] - list[chosen].back, starts[chosen] - list[chosen].back + list[chosen].text.length]
  return (
    <AnimationFrame title="Copiar lo que ya ha salido">
      <label className="grid gap-1 text-sm">
        <span>Escribe algo con repeticiones</span>
        <textarea rows={3} value={text} maxLength={BYTES_MAX} spellCheck={false} onChange={(event) => { setText(event.target.value.replace(/\n/g, " ")); setPick(null) }} className="w-full resize-none rounded-md border bg-background px-3 py-2 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm" />
      </label>
      <div className="h-40 overflow-y-auto rounded-md border p-2 font-mono text-sm leading-7 break-words">
        {list.map(({ text: piece, back }, i) => {
          const letters = [...piece].map((letter, k) => { const at = starts[i] + k; return <span key={k} className={cn(source && at >= source[0] && at < source[1] && "bg-emerald-500/40")}>{letter}</span> })
          return back ? <button key={i} type="button" onClick={() => setPick(i === pick ? null : i)} aria-label={`«${piece}», copiado de ${back} letras antes`} className={cn("inline cursor-pointer rounded border bg-orange-500/20 px-0.5 whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring", i === chosen ? "border-orange-500" : "border-transparent")}>{letters}</button> : <span key={i} className="whitespace-pre-wrap">{letters}</span>
        })}
      </div>
      <Stats items={[{ label: "Letras", value: text.length }, { label: "Piezas", value: list.length, className: "text-orange-700 dark:text-orange-400" }, { label: "Copias", value: copies.length }]} />
      <StepNotes
        index={chosen !== null ? 1 : 0}
        steps={[
          { title: "En naranja, lo que no hace falta volver a escribir", note: "Se guarda como «vuelve atrás tantas letras y copia tantas». Pulsa un trozo para ver de dónde sale." },
          { title: chosen === null ? "Copia" : `Vuelve ${list[chosen].back} letras atrás y copia ${list[chosen].text.length}`, note: "En verde, el original. Si los dos se pisan también vale: «jajaja» es «ja» y copiar lo que se va escribiendo." },
        ]}
      />
    </AnimationFrame>
  )
}

const WORDS = ["abracadabra", "banana", "murciélago"]
const TREE_DEPTH = 4
// El árbol de Huffman, juntando siempre los dos montones más pequeños.
export function HuffmanGrows() {
  const [word, setWord] = useState(WORDS[0])
  const [step, setStep] = useState(0)
  const { letters, codes, bits, nodes, leaves, unions } = treeOf(word)
  const index = Math.min(step, unions)
  const over = index === unions
  const visible = (id: number) => id < letters.length + index
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const newest = letters.length + index - 1
  return (
    <AnimationFrame title="Lo que sale mucho, corto">
      <Choices label="Palabra" options={WORDS.map((id) => ({ id, text: id }))} value={word} onChange={(next) => { setWord(next); setStep(0) }} />
      <Plot x={[-0.7, leaves - 0.3]} y={[-TREE_DEPTH - 0.75, 0.45]} ratio={0.55} axes={false} label={`Árbol de las letras de ${word}`}>
        {(scale) => (
          <>
            {nodes.map((node) => node.children && visible(node.id) && node.children.map((id, side) => {
              const child = byId.get(id)!
              const [x1, y1, x2, y2] = [scale.px(node.x), scale.py(-node.depth), scale.px(child.x), scale.py(-child.depth)]
              return (
                <g key={id}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2} className={node.id === newest ? "stroke-orange-500" : "stroke-foreground/40"} />
                  {over && <text x={(x1 + x2) / 2 + (side ? 8 : -8)} y={(y1 + y2) / 2} textAnchor="middle" fontSize={13} className="fill-blue-700 font-semibold dark:fill-blue-400">{1 - side}</text>}
                </g>
              )
            }))}
            {nodes.map((node) => visible(node.id) && (
              <g key={node.id}>
                <circle cx={scale.px(node.x)} cy={scale.py(-node.depth)} r={node.symbol ? 14 : 12} strokeWidth={2} className={node.symbol ? "fill-blue-100 stroke-blue-600 dark:fill-blue-950" : cn("fill-background", node.id === newest ? "stroke-orange-500" : "stroke-foreground/50")} />
                <text x={scale.px(node.x)} y={scale.py(-node.depth) + 5} textAnchor="middle" fontSize={node.symbol ? 15 : 13} className="fill-foreground font-semibold">{node.symbol ?? node.weight}</text>
                {node.symbol && <text x={scale.px(node.x)} y={scale.py(-node.depth) + 28} textAnchor="middle" fontSize={12} className="fill-muted-foreground">×{node.weight}</text>}
              </g>
            ))}
          </>
        )}
      </Plot>
      <Stepper count={unions + 1} index={index} onChange={setStep} label="Unión" />
      <div className="flex h-24 flex-wrap content-start gap-x-2 gap-y-1 font-mono text-sm" aria-label="La palabra con los códigos">
        {[...word].map((letter, i) => <span key={i} className="grid min-w-6 justify-items-center rounded border px-1"><span className="font-semibold">{letter}</span><span className="text-xs text-blue-700 dark:text-blue-400">{over ? codes.get(letter) : "?"}</span></span>)}
      </div>
      <Stats items={[{ label: "Con ocho ceros y unos por letra", value: 8 * word.length }, { label: "Con el árbol", value: over ? bits : "—", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={over ? 1 : 0}
        steps={[
          { title: "Se juntan siempre los dos montones más pequeños", note: "Al principio cada letra es un montón. Al juntar dos se suman. Lo que se junta pronto queda abajo, lejos." },
          { title: "✓ El camino hasta cada letra es su código", note: "Nada más se guarda. No hacen falta separadores, porque ningún código es el principio de otro: al llegar a una letra se vuelve arriba." },
        ]}
      />
    </AnimationFrame>
  )
}

const FILE_NAMES: Record<FileId, string> = { quijote: "El Quijote", risa: "jajajaja…", azar: "Letras al azar" }
// Comprimir lo ya comprimido no quita nada.
export function ZipAgain() {
  const [id, setId] = useState<FileId>("quijote")
  const [passes, setPasses] = useState(0)
  const sizes = SIZES[id]
  const most = Math.max(...sizes)
  return (
    <AnimationFrame title="Comprimir, y volver a comprimir">
      <Choices label="Fichero" options={(Object.keys(FILE_NAMES) as FileId[]).map((id) => ({ id, text: FILE_NAMES[id] }))} value={id} onChange={setId} />
      <div className="grid gap-1.5 text-sm tabular-nums">
        {sizes.map((size, i) => (
          <div key={i} className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-2">
            <span>{i === 0 ? "Original" : i === 1 ? "Un zip" : `Zip del zip${i > 2 ? ` ×${i - 1}` : ""}`}</span>
            <span className="h-5 rounded bg-muted">{i <= passes && <span className={cn("block h-full rounded", i ? "bg-orange-500/70" : "bg-blue-500/60")} style={{ width: `${(100 * size) / most}%` }} />}</span>
            <span className="text-right">{i <= passes ? `${size} bytes` : "—"}</span>
          </div>
        ))}
      </div>
      <Slider label={<>Veces comprimido: <strong>{passes}</strong></>} value={passes} range={[0, PASSES]} step={1} onChange={setPasses} />
      <StepNotes
        index={passes === 0 ? 0 : id === "azar" ? 3 : passes === 1 ? 1 : 2}
        steps={[
          { title: `${FILES[id].length} letras`, note: "El principio del Quijote, una risa muy larga o letras sacadas de un bombo. Las tres cosas ocupan casi lo mismo." },
          { title: id === "risa" ? "✓ De 900 a 12" : "✓ Se queda en algo más de la mitad", note: "Cuanto más se repite un texto, más se puede quitar. Y al descomprimir vuelve entero, letra por letra." },
          { title: "✗ A la segunda ya no baja", note: "Al revés, crece unos bytes. En el zip no queda nada repetido, y a la vista es como si fuera azar." },
          { title: "✗ Con el azar no hay nada que hacer", note: "No hay repeticiones ni letras favoritas. Ocupa un poco más, porque hay que avisar de que va sin comprimir." },
        ]}
      />
    </AnimationFrame>
  )
}

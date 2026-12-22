"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { coinChange } from "@/lib/tools/algorithms/dynamic"
import { fractionalKnapsack, greedyCoins, huffman, selectActivities } from "@/lib/tools/algorithms/greedy"
import { formatNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"

const MODES = [
  { value: "actividades", label: "Selección de actividades" },
  { value: "mochila", label: "Mochila fraccionaria" },
  { value: "huffman", label: "Códigos de Huffman" },
  { value: "monedas", label: "Cambio de monedas voraz" },
] as const

const DEFAULTS = {
  modo: "actividades",
  acts: "a 1 4\nb 3 5\nc 0 6\nd 5 7\ne 3 9\nf 5 9\ng 6 10\nh 8 11\ni 8 12\nj 2 14\nk 12 16",
  objs: "A 10 60\nB 20 100\nC 30 120",
  cap: "50",
  freq: "a 45\nb 13\nc 12\nd 16\ne 9\nf 5",
  monedas: "1 3 4",
  cantidad: "6",
}

type Mode = (typeof MODES)[number]["value"]

const rows = (text: string, cols: number) => text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\s+/))

export function GreedyTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "actividades") as Mode
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Problema" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "actividades" && <TextAreaField label="Actividades (nombre inicio fin)" value={values.acts} onChange={(v) => setValue("acts", v)} rows={9} hint="Una por línea. Hasta 40." />}
          {mode === "mochila" && (
            <>
              <TextAreaField label="Objetos (nombre peso valor)" value={values.objs} onChange={(v) => setValue("objs", v)} rows={6} />
              <NumberField label="Capacidad" value={values.cap} onChange={(v) => setValue("cap", v)} />
            </>
          )}
          {mode === "huffman" && <TextAreaField label="Símbolos (símbolo frecuencia)" value={values.freq} onChange={(v) => setValue("freq", v)} rows={7} hint="Un carácter y su frecuencia por línea. Hasta 26." />}
          {mode === "monedas" && (
            <>
              <TextField label="Monedas" value={values.monedas} onChange={(v) => setValue("monedas", v)} hint="Enteros positivos separados por espacios." />
              <NumberField label="Cantidad" value={values.cantidad} onChange={(v) => setValue("cantidad", v)} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <Results mode={mode} values={values} />
    </ToolLayout>
  )
}

const num = (s: string) => Number(s.replace(",", "."))

function Results({ mode, values }: { mode: Mode; values: Record<string, string> }) {
  if (mode === "actividades") {
    const acts = rows(values.acts, 3).map((r) => ({ name: r[0], start: num(r[1]), end: num(r[2]) }))
    if (acts.length === 0 || acts.length > 40 || acts.some((a) => !Number.isFinite(a.start) || !Number.isFinite(a.end) || a.end <= a.start)) return <InvalidNotice>Cada línea es «nombre inicio fin» con fin &gt; inicio (hasta 40).</InvalidNotice>
    return <Activities acts={acts} />
  }
  if (mode === "mochila") {
    const items = rows(values.objs, 3).map((r) => ({ name: r[0], weight: num(r[1]), value: num(r[2]) }))
    const cap = num(values.cap)
    if (items.length === 0 || items.some((i) => !(i.weight > 0) || !(i.value >= 0)) || !(cap > 0)) return <InvalidNotice>Cada línea es «nombre peso valor» con peso positivo, y la capacidad es positiva.</InvalidNotice>
    return <Fractional items={items} cap={cap} />
  }
  if (mode === "huffman") {
    const f = rows(values.freq, 2).map((r) => ({ symbol: r[0], weight: num(r[1]) }))
    if (f.length < 2 || f.length > 26 || f.some((x) => !(x.weight > 0)) || new Set(f.map((x) => x.symbol)).size !== f.length) return <InvalidNotice>Escribe de 2 a 26 símbolos distintos, cada uno con una frecuencia positiva.</InvalidNotice>
    return <Huffman f={f} />
  }
  const coins = parseNumberList(values.monedas)
  const amount = num(values.cantidad)
  if (coins.invalid || coins.values.length === 0 || coins.values.some((c) => !Number.isInteger(c) || c < 1) || !Number.isInteger(amount) || amount < 0 || amount > 500) return <InvalidNotice>Monedas enteras positivas y una cantidad entera de 0 a 500.</InvalidNotice>
  return <GreedyCoins coins={coins.values} amount={amount} />
}

function Activities({ acts }: { acts: { name: string; start: number; end: number }[] }) {
  const r = useMemo(() => selectActivities(acts), [acts])
  return (
    <>
      <ResultCard label="Selección de actividades" value={`${r.chosen.length} actividades`} detail={`Se eligen ${r.chosen.map((a) => a.name).join(", ")}. Criterio voraz: ordenar por hora de fin y tomar cada actividad compatible con la última elegida; es óptimo.`} />
      <DataTable caption="Decisiones, en orden de hora de fin" columns={["Actividad", "Inicio", "Fin", "Decisión", "Motivo"]} rows={r.steps.map((s, i) => ({ key: i, cells: [s.activity.name, String(s.activity.start), String(s.activity.end), s.taken ? "Se toma" : "Se descarta", s.reason], highlighted: s.taken }))} />
    </>
  )
}

function Fractional({ items, cap }: { items: { name: string; weight: number; value: number }[]; cap: number }) {
  const r = useMemo(() => fractionalKnapsack(items, cap), [items, cap])
  return (
    <>
      <ResultCard label="Mochila fraccionaria" value={`Valor máximo ${formatNumber(r.total, 8)}`} detail="Se ordenan los objetos por valor/peso decreciente y se llena la mochila; solo el último puede ir partido. Es óptimo (no lo sería en la mochila 0/1)." />
      <DataTable caption="Objetos por valor/peso" columns={["Objeto", "Peso", "Valor", "Valor/peso", "Fracción", "Valor aportado"]} rows={r.steps.map((s, i) => ({ key: i, cells: [s.item.name, String(s.item.weight), String(s.item.value), formatNumber(s.ratio, 6), formatNumber(s.fraction, 4), formatNumber(s.value, 6)], highlighted: s.fraction > 0 }))} />
    </>
  )
}

function Huffman({ f }: { f: { symbol: string; weight: number }[] }) {
  const r = useMemo(() => huffman(f), [f])
  const fixed = Math.ceil(Math.log2(f.length))
  return (
    <>
      <ResultCard label="Código de Huffman" value={`${formatNumber(r.cost / r.total, 6)} bits por símbolo de media`} detail={`Coste ponderado ${r.cost} sobre ${r.total} símbolos. Un código de longitud fija usaría ${fixed} bits por símbolo.`} />
      <DataTable caption="Código de cada símbolo" columns={["Símbolo", "Frecuencia", "Código", "Longitud"]} rows={f.map((x) => ({ key: x.symbol, cells: [x.symbol, String(x.weight), r.codes.get(x.symbol)!, String(r.codes.get(x.symbol)!.length)] }))} />
      <DataTable caption="Fusiones, siempre las dos de menor peso" columns={["Paso", "Se juntan", "Peso del nuevo nodo"]} rows={r.steps.map((s, i) => ({ key: i, cells: [String(i + 1), `${s.merged[0]} + ${s.merged[1]}`, String(s.weight)] }))} />
      <Callout>Los empates se resuelven por orden de aparición: con otros desempates salen otros códigos, pero siempre con el mismo coste mínimo.</Callout>
    </>
  )
}

function GreedyCoins({ coins, amount }: { coins: number[]; amount: number }) {
  const g = greedyCoins(coins, amount)
  const opt = useMemo(() => coinChange(coins, amount), [coins, amount])
  const solved = g.remainder === 0
  const optimal = solved && opt.count === g.used.length
  return (
    <>
      <ResultCard label={`Cambio de ${amount} con el criterio voraz`} value={solved ? `${g.used.length} monedas: ${g.used.join(" + ")}` : `Sin solución (sobran ${g.remainder})`} detail={optimal ? "Coincide con el óptimo de la programación dinámica." : opt.count === null ? "Tampoco existe solución." : `No es óptimo: con programación dinámica bastan ${opt.count} (${opt.used.join(" + ")}).`} />
      <Callout>El criterio voraz «la moneda más grande que cabe» es óptimo en sistemas como {"{1, 5, 10, 25}"} pero falla en otros, como {"{1, 3, 4}"} para 6: voraz da 4 + 1 + 1 y lo óptimo es 3 + 3.</Callout>
    </>
  )
}

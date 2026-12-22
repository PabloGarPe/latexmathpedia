"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { coinChange, editDistance, knapsack01, lcs, matrixChain, MAX_CAPACITY } from "@/lib/tools/algorithms/dynamic"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "mochila", label: "Mochila 0/1" },
  { value: "lcs", label: "Subsecuencia común más larga" },
  { value: "edicion", label: "Distancia de edición" },
  { value: "monedas", label: "Cambio de monedas (mínimo de monedas)" },
  { value: "matrices", label: "Producto encadenado de matrices" },
] as const

const DEFAULTS = { modo: "mochila", pesos: "1 3 4 5", valores: "1 4 5 7", cap: "7", a: "ABCBDAB", b: "BDCABA", monedas: "1 3 4", cantidad: "6", dims: "10 30 5 60" }

type Mode = (typeof MODES)[number]["value"]

export function DynamicProgrammingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "mochila") as Mode
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Problema" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "mochila" && (
            <>
              <TextField label="Pesos" value={values.pesos} onChange={(v) => setValue("pesos", v)} hint="Enteros positivos separados por espacios." />
              <TextField label="Valores" value={values.valores} onChange={(v) => setValue("valores", v)} hint="Uno por cada peso." />
              <NumberField label="Capacidad" value={values.cap} onChange={(v) => setValue("cap", v)} />
            </>
          )}
          {(mode === "lcs" || mode === "edicion") && (
            <>
              <TextField label="Primera cadena" value={values.a} onChange={(v) => setValue("a", v)} hint="Hasta 40 caracteres." />
              <TextField label="Segunda cadena" value={values.b} onChange={(v) => setValue("b", v)} />
            </>
          )}
          {mode === "monedas" && (
            <>
              <TextField label="Valores de las monedas" value={values.monedas} onChange={(v) => setValue("monedas", v)} hint="Enteros positivos separados por espacios." />
              <NumberField label="Cantidad a devolver" value={values.cantidad} onChange={(v) => setValue("cantidad", v)} />
            </>
          )}
          {mode === "matrices" && <TextField label="Dimensiones" value={values.dims} onChange={(v) => setValue("dims", v)} hint="n + 1 números para n matrices: «10 30 5 60» son A₁ de 10×30, A₂ de 30×5 y A₃ de 5×60." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <Results mode={mode} values={values} />
    </ToolLayout>
  )
}

const ints = (text: string, min = 1): number[] | null => {
  const r = parseNumberList(text)
  return r.invalid || r.values.length === 0 || r.values.some((v) => !Number.isInteger(v) || v < min) ? null : r.values
}

function Results({ mode, values }: { mode: Mode; values: Record<string, string> }) {
  if (mode === "mochila") {
    const w = ints(values.pesos)
    const v = ints(values.valores, 0)
    const cap = parseIntegerIn(values.cap, "La capacidad", 1, MAX_CAPACITY)
    if (!w || !v || w.length !== v.length || w.length > 20 || !cap.ok) return <InvalidNotice>{!cap.ok ? cap.error : "Escribe los mismos pesos y valores enteros (hasta 20 objetos)."}</InvalidNotice>
    return <Knapsack w={w} v={v} cap={cap.value} />
  }
  if (mode === "lcs" || mode === "edicion") {
    if (values.a.length > 40 || values.b.length > 40) return <InvalidNotice>Como mucho 40 caracteres por cadena.</InvalidNotice>
    return mode === "lcs" ? <Lcs a={values.a} b={values.b} /> : <Edit a={values.a} b={values.b} />
  }
  if (mode === "monedas") {
    const coins = ints(values.monedas)
    const amount = parseIntegerIn(values.cantidad, "La cantidad", 0, 500)
    if (!coins || !amount.ok) return <InvalidNotice>{!amount.ok ? amount.error : "Escribe monedas enteras positivas."}</InvalidNotice>
    return <Coins coins={coins} amount={amount.value} />
  }
  const dims = ints(values.dims)
  if (!dims || dims.length < 3 || dims.length > 13) return <InvalidNotice>Escribe entre 3 y 13 dimensiones enteras positivas (2 a 12 matrices).</InvalidNotice>
  return <Chain dims={dims} />
}

const ST = (n: number) => (Number.isFinite(n) ? String(n) : "∞")

function Knapsack({ w, v, cap }: { w: number[]; v: number[]; cap: number }) {
  const r = useMemo(() => knapsack01(w, v, cap), [w, v, cap])
  const cols = Math.min(cap, 25)
  return (
    <>
      <ResultCard label="Mochila 0/1" value={`Valor máximo ${r.best}`} detail={`Se llevan los objetos ${r.chosen.map((i) => i + 1).join(", ") || "ninguno"} (peso ${r.weight} de ${cap}). Se recuperan recorriendo la tabla desde (n, W) hacia atrás: el objeto i está si T[i][w] ≠ T[i−1][w].`} />
      <DataTable caption={`T[i][w] = mejor valor con los i primeros objetos y capacidad w${cap > 25 ? " (se muestran las capacidades 0 a 25)" : ""}`} columns={["i", ...Array.from({ length: cols + 1 }, (_, c) => `w=${c}`)]} rows={r.table.map((row, i) => ({ key: i, cells: [i === 0 ? "0 (nada)" : `${i} (p=${w[i - 1]}, v=${v[i - 1]})`, ...row.slice(0, cols + 1).map(String)], highlighted: i > 0 && r.chosen.includes(i - 1) }))} />
      <Callout>T[i][w] = máx(T[i−1][w], T[i−1][w−pᵢ] + vᵢ). Cuesta O(n·W): pseudopolinómico, no polinómico en el tamaño de la entrada.</Callout>
    </>
  )
}

function Lcs({ a, b }: { a: string; b: string }) {
  const r = useMemo(() => lcs(a, b), [a, b])
  const onPath = new Set(r.path.map(([i, j]) => `${i},${j}`))
  return (
    <>
      <ResultCard label="Subsecuencia común más larga" value={r.sequence === "" ? "Vacía" : r.sequence} detail={`Longitud ${r.length}. Si los últimos caracteres coinciden se suma 1 a la diagonal; si no, se toma el máximo de arriba e izquierda.`} />
      <DataTable caption="Tabla L[i][j]" columns={["", "ε", ...b.split("")]} rows={r.table.map((row, i) => ({ key: i, cells: [i === 0 ? "ε" : a[i - 1], ...row.map((x, j) => (onPath.has(`${i},${j}`) ? `[${x}]` : String(x)))] }))} />
    </>
  )
}

function Edit({ a, b }: { a: string; b: string }) {
  const r = useMemo(() => editDistance(a, b), [a, b])
  return (
    <>
      <ResultCard label="Distancia de edición (Levenshtein)" value={String(r.distance)} detail={`Operaciones mínimas (insertar, borrar, sustituir) para pasar de «${a}» a «${b}».`} />
      <DataTable caption="Tabla D[i][j]" columns={["", "ε", ...b.split("")]} rows={r.table.map((row, i) => ({ key: i, cells: [i === 0 ? "ε" : a[i - 1], ...row.map(String)] }))} />
      <DataTable caption="Una secuencia óptima de operaciones" columns={["Paso", "Operación", "Detalle"]} rows={r.operations.map((o, i) => ({ key: i, cells: [String(i + 1), o.op, o.op === "igual" ? o.from : o.op === "sustituir" ? `${o.from} → ${o.to}` : o.op === "borrar" ? `quitar ${o.from}` : `poner ${o.to}`], highlighted: o.op !== "igual" }))} />
    </>
  )
}

function Coins({ coins, amount }: { coins: number[]; amount: number }) {
  const r = useMemo(() => coinChange(coins, amount), [coins, amount])
  const shown = r.table.slice(0, 41)
  return (
    <>
      <ResultCard label={`Cambio de ${amount}`} value={r.count === null ? "Imposible" : `${r.count} moneda${r.count === 1 ? "" : "s"}`} detail={r.count === null ? "Ninguna combinación de esas monedas suma la cantidad." : `Monedas: ${r.used.join(" + ")}.`} />
      <DataTable caption={`C[a] = mínimo de monedas para a${amount > 40 ? " (de 0 a 40)" : ""}`} columns={["a", "C[a]"]} rows={shown.map((c, a) => ({ key: a, cells: [String(a), ST(c)] }))} />
    </>
  )
}

function Chain({ dims }: { dims: number[] }) {
  const r = useMemo(() => matrixChain(dims), [dims])
  const n = dims.length - 1
  return (
    <>
      <ResultCard label="Mejor paréntesis" value={r.parenthesization} detail={`${r.best.toLocaleString("es-ES")} multiplicaciones escalares. Aᵢ es ${dims.slice(0, -1).map((d, i) => `A${i + 1}: ${d}×${dims[i + 1]}`).join(", ")}.`} />
      <DataTable caption="Coste mínimo m[i][j]" columns={["", ...Array.from({ length: n }, (_, j) => `j=${j + 1}`)]} rows={Array.from({ length: n }, (_, i) => ({ key: i, cells: [`i=${i + 1}`, ...Array.from({ length: n }, (_, j) => (j >= i ? String(r.cost[i + 1][j + 1]) : ""))] }))} />
      <DataTable caption="Punto de corte óptimo s[i][j]" columns={["", ...Array.from({ length: n }, (_, j) => `j=${j + 1}`)]} rows={Array.from({ length: n }, (_, i) => ({ key: i, cells: [`i=${i + 1}`, ...Array.from({ length: n }, (_, j) => (j > i ? String(r.split[i + 1][j + 1]) : ""))] }))} />
    </>
  )
}

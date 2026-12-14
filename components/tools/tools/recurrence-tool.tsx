"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { GrowthChart } from "@/components/tools/growth-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { RecursionTreeFigure } from "@/components/tools/recursion-tree"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { criticalExponent, masterTheorem, recursionTree, solveT, type Recurrence } from "@/lib/tools/algorithms/recurrence"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "2", b: "2", k: "1", p: "0", n: "16", hasta: "30" }

const EXAMPLES: { label: string; values: Partial<typeof DEFAULTS> }[] = [
  { label: "Búsqueda binaria", values: { a: "1", b: "2", k: "0", p: "0" } },
  { label: "Mergesort", values: { a: "2", b: "2", k: "1", p: "0" } },
  { label: "Karatsuba", values: { a: "3", b: "2", k: "1", p: "0" } },
  { label: "Strassen", values: { a: "7", b: "2", k: "2", p: "0" } },
  { label: "T(n) = 2T(n/2) + n²", values: { a: "2", b: "2", k: "2", p: "0" } },
]

const CASE_TEXT = {
  1: "Caso 1: f(n) crece más despacio que n^(log_b a), así que mandan las hojas del árbol.",
  2: "Caso 2: f(n) y n^(log_b a) crecen igual, así que todos los niveles aportan lo mismo (salvo el logaritmo) y se suma un factor log n.",
  3: "Caso 3: f(n) crece más deprisa que n^(log_b a), así que manda la raíz del árbol.",
} as const

export function RecurrenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const a = parseIntegerIn(values.a, "a", 1, 50)
  const b = parseReal(values.b, "b")
  const bError = b.ok ? (b.value <= 1 || b.value > 50 ? "b tiene que estar entre 1 y 50 (sin incluir el 1)." : null) : b.error
  const k = parseReal(values.k, "k")
  const kError = k.ok ? (k.value < 0 || k.value > 8 ? "k va de 0 a 8." : null) : k.error
  const p = parseIntegerIn(values.p, "p", 0, 4)
  const n = parseReal(values.n, "n")
  const nError = n.ok ? (n.value < 2 || n.value > 1e6 ? "n va de 2 a 1 000 000." : null) : n.error
  const upTo = parseIntegerIn(values.hasta, "El máximo", 5, 200)
  const ready = a.ok && b.ok && !bError && k.ok && !kError && p.ok && n.ok && !nError && upTo.ok

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="a (subproblemas)" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="b (reducción)" value={values.b} onChange={(v) => setValue("b", v)} error={bError} />
            <NumberField label="k (de nᵏ)" value={values.k} onChange={(v) => setValue("k", v)} error={kError} />
            <NumberField label="p (de logᵖ n)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} />
          </div>
          <p className="text-xs text-muted-foreground">T(n) = a·T(n/b) + f(n), con f(n) = nᵏ·(log₂ n)ᵖ y T(1) = 1.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ejemplos">
            {EXAMPLES.map((example) => (
              <Button key={example.label} type="button" variant="outline" size="sm" className="cursor-pointer" onClick={() => Object.entries(example.values).forEach(([key, value]) => setValue(key as keyof typeof DEFAULTS, value))}>
                {example.label}
              </Button>
            ))}
          </div>
          <NumberField label="Tamaño n del árbol" value={values.n} onChange={(v) => setValue("n", v)} error={nError} hint="Mejor una potencia de b (con b = 2: 8, 16, 32…)." />
          <NumberField label="Comparar crecimientos hasta n =" value={values.hasta} onChange={(v) => setValue("hasta", v)} error={upTo.ok ? null : upTo.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? <Results r={{ a: a.value, b: b.value, k: k.value, p: p.value }} n={n.value} upTo={upTo.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ r, n, upTo }: { r: Recurrence; n: number; upTo: number }) {
  const master = useMemo(() => masterTheorem(r), [r])
  const tree = useMemo(() => recursionTree(r, n), [r, n])
  const critical = criticalExponent(r)
  const fTex = `${r.k === 0 ? "" : r.k === 1 ? "n" : `n^{${texNumber(r.k)}}`}${r.p === 0 ? "" : `${r.k === 0 ? "" : "\\,"}${r.p === 1 ? "\\log n" : `\\log^{${r.p}} n`}`}` || "1"
  const bTex = texNumber(r.b)
  const statement = `T(n)=${r.a === 1 ? "" : r.a}\\,T\\!\\left(\\tfrac{n}{${bTex}}\\right)+${fTex === "" ? "1" : fTex}`
  const exactText = master.exact ? `${master.exact.num}${master.exact.den === 1 ? "" : `/${master.exact.den}`}` : null
  const recurrenceLabel = "T(n) de tu recurrencia"
  const maxLevel = tree.levels.reduce((best, level) => (level.levelCost > best.levelCost ? level : best), tree.levels[0])

  return (
    <>
      <ResultCard
        label="Por el teorema maestro"
        value={<MathBlock tex={master.tex} display={false} />}
        detail={CASE_TEXT[master.case]}
        statement={<MathBlock tex={statement} />}
      />
      <StatGrid>
        <Stat label="log_b a" value={`${exactText ? `${exactText} = ` : ""}${formatNumber(critical, 5)}`} />
        <Stat label="k comparado con log_b a" value={Math.abs(r.k - critical) < 1e-9 ? "k = log_b a" : r.k < critical ? "k < log_b a" : "k > log_b a"} />
        <Stat label="Coste de un nivel al bajar" value={master.levelRatio > 1 + 1e-9 ? "crece" : master.levelRatio < 1 - 1e-9 ? "decrece" : "constante"} />
        <Stat label="Domina" value={master.dominates} />
      </StatGrid>
      <RecursionTreeFigure tree={tree} a={r.a} label={`Árbol de recursión con ${tree.depth} niveles de trabajo y ${formatNumber(tree.leaves.nodes, 4)} hojas`} />
      <DataTable
        caption={`Coste por niveles para n = ${formatNumber(n, 6)}${Number.isInteger(Math.log(n) / Math.log(r.b) + 1e-12) || Math.abs(Math.log(n) / Math.log(r.b) - Math.round(Math.log(n) / Math.log(r.b))) < 1e-9 ? "" : " (n no es potencia de b: los tamaños son aproximados)"}`}
        columns={["Nivel", "Subproblemas", "Tamaño", "Coste por nodo", "Coste del nivel"]}
        rows={[
          ...tree.levels.map((level) => ({
            key: level.level,
            highlighted: level === maxLevel,
            cells: [String(level.level), formatNumber(level.nodes, 6), formatNumber(level.size, 5), formatNumber(level.nodeCost, 5), formatNumber(level.levelCost, 6)],
          })),
          { key: "hojas", cells: [`${tree.depth} (hojas)`, formatNumber(tree.leaves.nodes, 6), "1", "1", formatNumber(tree.leaves.cost, 6)] },
          { key: "total", cells: ["Total T(n)", "", "", "", formatNumber(tree.total, 6)] },
        ]}
      />
      <GrowthChart maxN={upTo} recurrence={(x) => solveT(r, x)} recurrenceLabel={recurrenceLabel} />
      <Steps>
        <p>
          Exponente crítico: <MathBlock display={false} tex={`\\log_{${bTex}} ${r.a}=${texNumber(critical)}`} />. Se compara con <MathBlock display={false} tex={`k=${texNumber(r.k)}`} />.
        </p>
        <p>
          Nivel <MathBlock display={false} tex="i" />: <MathBlock display={false} tex={`${r.a}^{i}`} /> subproblemas de tamaño <MathBlock display={false} tex={`n/${bTex}^{i}`} />, que cuestan <MathBlock display={false} tex={`${r.a}^{i}\\,f\\!\\left(n/${bTex}^{i}\\right)`} /> en total. Al pasar de un nivel al siguiente, el coste se multiplica por{" "}
          <MathBlock display={false} tex={`a/b^{k}=${texNumber(master.levelRatio)}`} /> (salvo el factor logarítmico).
        </p>
        <p>
          Hay {tree.depth} niveles de trabajo (hasta que el tamaño llega a 1) y {formatNumber(tree.leaves.nodes, 6)} hojas, de coste 1 cada una: <MathBlock display={false} tex={`a^{\\log_b n}=n^{\\log_b a}`} />.
        </p>
      </Steps>
    </>
  )
}

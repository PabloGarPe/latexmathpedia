"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseBits } from "@/lib/tools/crypto/bytes"
import { isIrreducible } from "@/lib/tools/crypto/gf"
import { connectionTex, cycleLengths, golomb, linearFeedback, parseConnection, parseSeed, runRegister, smallestPeriod, type Bit, type Feedback, type Golomb } from "@/lib/tools/crypto/lfsr"
import { compileExpression, evaluateExpression } from "@/lib/tools/digital/boolean"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "lineal", label: "LFSR con polinomio conector" },
  { value: "nolineal", label: "NLFSR con una función booleana" },
  { value: "golomb", label: "Postulados de Golomb de una secuencia" },
] as const

const DEFAULTS = { vista: "lineal", f: "x^4 + x + 1", semilla: "0001", celdas: "4", g: "(s1 & s2 | !s3) ^ s4", inicial: "0111", secuencia: "0111010" }

export function LfsrTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "lineal"
  const f = parseConnection(values.f)
  const stages = parseIntegerIn(values.celdas, "El número de celdas", 2, 6)
  const compiled = compileExpression(values.g)
  const unknown = compiled.ok && stages.ok ? compiled.variables.find((v) => !new RegExp(`^s[1-${stages.value}]$`, "i").test(v)) : undefined
  const seed = view === "lineal" ? (f.ok ? parseSeed(values.semilla, f.value.length) : null) : stages.ok ? parseSeed(values.inicial, stages.value) : null
  const sequence = parseBits(values.secuencia, "La secuencia", 512)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué analizar" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view === "lineal" && (
            <>
              <TextField label="Polinomio conector f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? null : f.error} hint="xⁿ es la última celda: x^4 + x + 1 realimenta S₁ y S₄." />
              <TextField label="Semilla S₁…Sₙ" value={values.semilla} onChange={(v) => setValue("semilla", v)} error={seed && !seed.ok ? seed.error : null} hint="Sale primero el bit de Sₙ (el último que escribes)." />
            </>
          )}
          {view === "nolineal" && (
            <>
              <NumberField label="Celdas n" value={values.celdas} onChange={(v) => setValue("celdas", v)} error={stages.ok ? null : stages.error} />
              <TextField label="Realimentación" value={values.g} onChange={(v) => setValue("g", v)} error={compiled.ok ? (unknown ? `«${unknown}» no es una celda: usa s1…s${stages.ok ? stages.value : 6}.` : null) : compiled.error} hint="Con & (AND), | (OR), ^ (XOR), ! (NOT) y las celdas s1, s2…" />
              <TextField label="Semilla S₁…Sₙ" value={values.inicial} onChange={(v) => setValue("inicial", v)} error={seed && !seed.ok ? seed.error : null} />
            </>
          )}
          {view === "golomb" && <TextAreaField label="Un período de la secuencia" rows={4} value={values.secuencia} onChange={(v) => setValue("secuencia", v)} error={sequence.ok ? null : sequence.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "golomb" ? (
        sequence.ok ? <GolombOnly bits={sequence.value as Bit[]} /> : <InvalidNotice />
      ) : view === "lineal" ? (
        f.ok && seed?.ok ? <RegisterResults seed={seed.value} feedback={linearFeedback(f.value)} connection={f.value} id={values.f} /> : <InvalidNotice />
      ) : compiled.ok && !unknown && seed?.ok ? (
        <RegisterResults seed={seed.value} feedback={(state) => (evaluateExpression(compiled.node, Object.fromEntries(compiled.variables.map((v) => [v, state[Number(v.slice(1)) - 1] === 1]))) ? 1 : 0)} id={values.g} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function RegisterResults({ seed, feedback, connection, id }: { seed: Bit[]; feedback: Feedback; connection?: Bit[]; id: string }) {
  const n = seed.length
  const seedText = seed.join("")
  const { run, cycles, test, irreducible } = useMemo(() => {
    const run = runRegister(seed, feedback)
    const poly = connection ? [1, ...connection] : null
    return { run, cycles: cycleLengths(n, feedback), test: run.period > 1 && run.period <= 4096 ? golomb(run.sequence) : null, irreducible: poly ? isIrreducible(poly, 2) : null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedText, id])
  const full = 2 ** n - 1
  const maximal = connection !== undefined && cycles.some((c) => c.period === full)
  const kind = !connection ? null : maximal ? "Primitivo" : irreducible ? "Irreducible, no primitivo" : "Reducible"
  return (
    <>
      <ResultCard
        statement={connection && <MathBlock tex={`f(x)=${connectionTex(connection)}`} />}
        label="Período de la salida con esta semilla"
        value={run.period}
        detail={run.preperiod ? `Antes de entrar en el ciclo salen ${run.preperiod} bits que no se repiten.` : maximal ? `Es el máximo, 2ⁿ − 1 = ${full}: la salida es una m-secuencia.` : connection ? `El máximo con ${n} celdas sería ${full}.` : `Con ${n} celdas hay ${2 ** n} estados: el máximo es ese.`}
      />
      <StatGrid>
        {kind && <Stat label="El conector es" value={kind} />}
        <Stat label="Celdas" value={n} />
        <Stat label="Ciclos posibles" value={cycles.map((c) => c.period).join(", ") || "—"} />
      </StatGrid>
      <Panel title="Salida (un período)">
        <Mono>{run.sequence.slice(0, 1024).join("")}{run.sequence.length > 1024 ? "…" : ""}</Mono>
      </Panel>
      <DataTable
        caption="El registro instante a instante"
        columns={["t", ...Array.from({ length: n }, (_, i) => `S${i + 1}`), "Sale", "Entra en S₁"]}
        rows={run.steps.map((s, t) => ({ key: t, cells: [t, ...s.state, <strong key="o">{s.output}</strong>, s.feedback] }))}
        moreLabel={`Ver ${run.steps.length} instantes`}
      />
      <DataTable
        caption="Períodos según la semilla"
        columns={["Período", "Semillas que lo dan", "Ciclos distintos"]}
        rows={cycles.map((c) => ({ key: c.period, highlighted: c.period === run.period, cells: [c.period, c.seeds, c.seeds / c.period] }))}
      />
      {test && <GolombResults bits={run.sequence} test={test} />}
      <Steps title="Qué dice el polinomio conector">
        {connection ? (
          <>
            <p>La realimentación da la recurrencia que se lee en f: cada bit nuevo es la suma módulo 2 de los de las celdas que aparecen. Si f es reducible, el período depende de la semilla; si es irreducible, todas las semillas no nulas dan el mismo período, que es el orden de x módulo f y divide a 2ⁿ − 1; si es primitivo, ese orden es 2ⁿ − 1.</p>
            <p>La semilla nula siempre da ceros. Un período largo no basta para cifrar: con 2n bits seguidos se despeja el conector (algoritmo de Berlekamp-Massey).</p>
          </>
        ) : (
          <p>Con una realimentación no lineal cualquiera, el registro puede tener una cola que no se repite antes del ciclo. Los que recorren los 2ⁿ estados dan secuencias de De Bruijn. No hay una teoría que diga el período mirando la función, como la hay en los lineales.</p>
        )}
      </Steps>
    </>
  )
}

function GolombOnly({ bits }: { bits: Bit[] }) {
  const T = smallestPeriod(bits)
  const period = bits.slice(0, T)
  const test = golomb(period)
  if (T < 2) return <InvalidNotice>Una secuencia constante no tiene nada que analizar.</InvalidNotice>
  const all = test.g1 && test.g2 && test.g3
  return (
    <>
      <ResultCard label="¿Cumple los tres postulados de Golomb?" value={all ? "Sí: es una PN-secuencia" : "No"} detail={T < bits.length ? `Lo que has escrito se repite: el período mínimo es ${T}.` : `Período ${T}.`} />
      <GolombResults bits={period} test={test} />
      <Steps title="Qué piden los postulados">
        <p>G1: en un período, los unos y los ceros se diferencian como mucho en 1. G2: al menos la mitad de las rachas miden 1, un cuarto miden 2, un octavo miden 3… y en cada longitud hay tantas de unos como de ceros (±1). G3: la autocorrelación fuera de fase es siempre la misma.</p>
        <p>Son una descripción de «parece azar», no una garantía de seguridad: las m-secuencias los cumplen todas y se rompen con 2n bits.</p>
      </Steps>
    </>
  )
}

function GolombResults({ bits, test }: { bits: Bit[]; test: Golomb }) {
  const T = bits.length
  const distinct = [...new Set(test.correlation)]
  return (
    <>
      <DataTable
        caption="Postulados de Golomb"
        columns={["Postulado", "En esta secuencia", "¿Se cumple?"]}
        rows={[
          { key: 1, cells: ["G1: equilibrio", `${test.ones} unos y ${test.zeros} ceros`, test.g1 ? "Sí" : "No"] },
          { key: 2, cells: ["G2: rachas", `${test.runCount} rachas`, test.g2 ? "Sí" : "No"] },
          { key: 3, cells: ["G3: autocorrelación", test.g3 ? `Constante: ${distinct[0]}/${T}` : `${distinct.length} valores distintos (de ${formatNumber(Math.min(...test.correlation) / T, 3)} a ${formatNumber(Math.max(...test.correlation) / T, 3)})`, test.g3 ? "Sí" : "No"] },
        ]}
      />
      {test.runs.length > 0 && (
        <DataTable caption="Rachas del período" columns={["Longitud", "Rachas", "De unos", "De ceros", "Mínimo de G2"]} rows={test.runs.map((r) => ({ key: r.length, cells: [r.length, r.total, r.blocks, r.gaps, formatNumber(test.runCount / 2 ** r.length, 3)] }))} />
      )}
    </>
  )
}

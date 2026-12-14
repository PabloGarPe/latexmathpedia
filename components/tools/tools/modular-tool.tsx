"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { abs, extendedGcd, mod, modInverse, modPow, parseInteger, solveLinear, type ExtendedGcd } from "@/lib/tools/discrete/modular"

const MODES = [
  { value: "mcd", label: "mcd extendido (identidad de Bézout)" },
  { value: "inverso", label: "Inverso modular" },
  { value: "potencia", label: "Potencia modular" },
  { value: "lineal", label: "Congruencia lineal ax ≡ b" },
] as const

type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "mcd", a: "1071", b: "462", m: "3120", e: "100" }

const big = (text: string, name: string) => parseInteger(text, name)

export function ModularTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.some((item) => item.value === values.modo) ? (values.modo as Mode) : "mcd"
  const a = big(values.a, "a")
  const b = big(values.b, "b")
  const m = big(values.m, "m")
  const e = big(values.e, "El exponente")

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Operación" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextField
            label={mode === "potencia" ? "Base a" : "a"}
            value={values.a}
            onChange={(v) => setValue("a", v)}
            error={a.ok ? null : a.error}
            hint="Números enteros de hasta 300 cifras."
          />
          {mode === "mcd" && <TextField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />}
          {mode === "lineal" && (
            <TextField label="b (el término independiente)" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
          )}
          {mode === "potencia" && <TextField label="Exponente e" value={values.e} onChange={(v) => setValue("e", v)} error={e.ok ? null : e.error} />}
          {mode !== "mcd" && <TextField label="Módulo m" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "mcd" && a.ok && b.ok ? (
        <GcdResults a={a.value} b={b.value} />
      ) : mode === "inverso" && a.ok && m.ok ? (
        <InverseResults a={a.value} m={m.value} />
      ) : mode === "potencia" && a.ok && e.ok && m.ok ? (
        <PowerResults a={a.value} e={e.value} m={m.value} />
      ) : mode === "lineal" && a.ok && b.ok && m.ok ? (
        <LinearResults a={a.value} b={b.value} m={m.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function EuclidTable({ euclid, caption }: { euclid: ExtendedGcd; caption: string }) {
  return (
    <DataTable
      caption={caption}
      columns={["Paso", "Cociente q", "Resto r", "s", "t"]}
      rows={euclid.rows.map((row, index) => ({
        key: index,
        highlighted: row.remainder === euclid.gcd && index === euclid.rows.length - 2,
        cells: [
          index === 0 ? "a" : index === 1 ? "b" : String(index - 1),
          row.quotient == null ? "—" : row.quotient.toString(),
          row.remainder.toString(),
          row.s.toString(),
          row.t.toString(),
        ],
      }))}
    />
  )
}

const EUCLID_HELP =
  "Cada fila cumple r = a·s + b·t. Se pasa de una fila a la siguiente restando q veces la anterior; la última fila con resto distinto de 0 da el mcd y los coeficientes de Bézout."

function GcdResults({ a, b }: { a: bigint; b: bigint }) {
  if (a === BigInt(0) && b === BigInt(0)) return <InvalidNotice>El mcd(0, 0) no está definido.</InvalidNotice>
  const euclid = extendedGcd(a, b)
  const lcm = (abs(a) / euclid.gcd) * abs(b)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\gcd(${a},\\,${b})`} />}
        label="Máximo común divisor"
        value={<span className="break-all">{euclid.gcd.toString()}</span>}
        detail={euclid.gcd === BigInt(1) ? "Son primos entre sí (coprimos)." : undefined}
      />
      <StatGrid>
        <Stat label="x" value={<span className="break-all">{euclid.x.toString()}</span>} />
        <Stat label="y" value={<span className="break-all">{euclid.y.toString()}</span>} />
        <Stat label="mcm(a, b)" value={<span className="break-all">{lcm.toString()}</span>} />
      </StatGrid>
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Identidad de Bézout</h2>
        <MathBlock tex={`${a}\\cdot(${euclid.x})+${b}\\cdot(${euclid.y})=${euclid.gcd}`} />
      </div>
      <EuclidTable euclid={euclid} caption="Algoritmo de Euclides extendido (tabla de Euclides)" />
      <Steps title="Cómo se hace a mano">
        <p>{EUCLID_HELP}</p>
        <p>
          El mcd es el último resto no nulo. Si el mcd es 1, entonces x es el inverso de a módulo b (y y el de b módulo a), porque a·x ≡ 1 (mod b). El mínimo
          común múltiplo sale de mcm(a, b) = |a·b| / mcd.
        </p>
      </Steps>
    </>
  )
}

function InverseResults({ a, m }: { a: bigint; m: bigint }) {
  const result = modInverse(a, m)
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { inverse, euclid } = result.value
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${a}^{-1}\\bmod ${m}`} />}
        label="Inverso de a módulo m"
        value={<span className="break-all">{inverse == null ? "No existe" : inverse.toString()}</span>}
        detail={
          inverse == null
            ? `a y m no son coprimos: mcd(${mod(a, m)}, ${m}) = ${euclid.gcd}, distinto de 1.`
            : `Comprobación: ${a}·${inverse} = ${a * inverse} ≡ ${mod(a * inverse, m)} (mod ${m}).`
        }
      />
      <StatGrid>
        <Stat label="mcd(a, m)" value={<span className="break-all">{euclid.gcd.toString()}</span>} />
        <Stat label="a mod m" value={<span className="break-all">{mod(a, m).toString()}</span>} />
      </StatGrid>
      <EuclidTable euclid={euclid} caption={`Euclides extendido para (a mod m, m) = (${mod(a, m)}, ${m})`} />
      <Steps title="Cómo se hace a mano">
        <p>
          a tiene inverso módulo m si y solo si mcd(a, m) = 1. Entonces la identidad de Bézout a·x + m·y = 1 da a·x ≡ 1 (mod m), y el inverso es x reducido a
          [0, m).
        </p>
        <p>{EUCLID_HELP}</p>
      </Steps>
    </>
  )
}

function PowerResults({ a, e, m }: { a: bigint; e: bigint; m: bigint }) {
  const result = modPow(a, e, m)
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { value, bits, steps } = result.value
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${a}^{${e}}\\bmod ${m}`} />}
        label="Potencia modular"
        value={<span className="break-all">{value.toString()}</span>}
        detail={`El exponente en binario es ${bits}.`}
      />
      <StatGrid>
        <Stat label="Bits del exponente" value={bits.length} />
        <Stat label="Multiplicaciones" value={steps.filter((step) => step.bit === 1).length + steps.length - 1} />
      </StatGrid>
      <DataTable
        caption="Exponenciación rápida: de menor a mayor bit del exponente, a^(2^i) mod m y el producto acumulado de los que valen 1"
        columns={["i", "Bit", "a^(2^i) mod m", "Acumulado"]}
        rows={steps.map((step, index) => ({
          key: index,
          highlighted: index === steps.length - 1,
          cells: [String(index), String(step.bit), step.square.toString(), step.result.toString()],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          No se calcula a^e entero: se escribe e en binario y se multiplican solo las potencias a^(2^i) que corresponden a un bit 1, reduciendo módulo m en cada
          producto. Cada a^(2^(i+1)) es el cuadrado del anterior.
        </p>
        <p>Así bastan unas log₂(e) multiplicaciones, aunque e tenga cientos de cifras (es lo que usa el cifrado RSA).</p>
      </Steps>
    </>
  )
}

function LinearResults({ a, b, m }: { a: bigint; b: bigint; m: bigint }) {
  const result = solveLinear(a, b, m)
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { gcd, solvable, first, step, solutions } = result.value
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${a}x\\equiv ${b}\\pmod{${m}}`} />}
        label="Soluciones"
        value={<span className="text-2xl break-all">{solvable ? `x ≡ ${first} (mod ${step})` : "Sin solución"}</span>}
        detail={
          solvable
            ? `Hay ${gcd} ${gcd === BigInt(1) ? "solución" : "soluciones"} módulo ${m}${solutions.length > 0 && gcd <= BigInt(12) ? `: ${solutions.join(", ")}.` : "."}`
            : `mcd(${mod(a, m)}, ${m}) = ${gcd} no divide a ${mod(b, m)}.`
        }
      />
      <StatGrid>
        <Stat label="mcd(a, m)" value={<span className="break-all">{gcd.toString()}</span>} />
        <Stat label="Soluciones módulo m" value={solvable ? gcd.toString() : "0"} />
      </StatGrid>
      <Steps title="Cómo se hace a mano">
        <p>
          Sea g = mcd(a, m). La congruencia ax ≡ b (mod m) tiene solución si y solo si g divide a b. Entonces se divide todo entre g: (a/g)x ≡ b/g (mod m/g),
          donde a/g sí tiene inverso módulo m/g, y x ≡ (b/g)·(a/g)⁻¹ (mod m/g).
        </p>
        <p>Esa solución módulo m/g se reparte en g soluciones distintas módulo m: x₀, x₀ + m/g, x₀ + 2m/g…</p>
      </Steps>
    </>
  )
}

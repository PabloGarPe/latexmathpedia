"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  divisorCount,
  divisors,
  divisorSum,
  factorize,
  gcdLcm,
  MAX_NUMBERS,
  parseIntegers,
  radical,
  totient,
  valueOf,
  type Factor,
} from "@/lib/tools/discrete/integers"

const DEFAULTS = { numeros: "360 84 126" }
const SHOWN_DIVISORS = 120

// 1234567 → «1.234.567», fijo y sin depender de la configuración regional (servidor y navegador deben pintar lo mismo).
const group = (value: number | bigint) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
const factorsTex = (factors: Factor[]) =>
  factors.length === 0 ? "1" : factors.map(({ prime, exponent }) => (exponent === 1 ? String(prime) : `${prime}^{${exponent}}`)).join("\\cdot ")

export function IntegersTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseIntegers(values.numeros)
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Números"
            value={values.numeros}
            onChange={(v) => setValue("numeros", v)}
            rows={3}
            error={parsed.ok ? null : parsed.error}
            hint={`Enteros positivos de hasta 10¹⁵, separados por espacios o «;». Como mucho ${MAX_NUMBERS}.`}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results numbers={parsed.values} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ numbers }: { numbers: number[] }) {
  const factored = numbers.map((n) => ({ n, factors: factorize(n) }))
  const first = factored[0]
  const many = factored.length > 1
  const combined = many ? gcdLcm(factored.map((f) => f.factors)) : null
  const list = divisors(first.factors)
  const count = divisorCount(first.factors)
  const isPrimeNumber = first.n > 1 && first.factors.length === 1 && first.factors[0].exponent === 1
  return (
    <>
      <ResultCard
        label={`Descomposición de ${group(first.n)}`}
        value={<MathBlock display={false} tex={`${first.n}=${factorsTex(first.factors)}`} />}
        detail={first.n === 1 ? "El 1 no tiene factores primos." : isPrimeNumber ? `${group(first.n)} es primo.` : `Tiene ${first.factors.length} ${first.factors.length === 1 ? "factor primo distinto" : "factores primos distintos"}.`}
      />
      <StatGrid>
        <Stat label="Divisores τ(n)" value={group(count)} />
        <Stat label="Suma de divisores σ(n)" value={group(divisorSum(first.factors))} />
        <Stat label="Coprimos φ(n)" value={group(totient(first.factors))} />
        <Stat label="Radical rad(n)" value={group(radical(first.factors))} />
      </StatGrid>
      {combined && (
        <ResultCard
          peek={false}
          label="mcd y mcm"
          value={
            <MathBlock
              display={false}
              tex={`\\operatorname{mcd}=${factorsTex(combined.gcd)}=${group(valueOf(combined.gcd))},\\quad \\operatorname{mcm}=${factorsTex(combined.lcm)}=${group(valueOf(combined.lcm))}`}
            />
          }
          detail="El mcd toma de cada primo el menor exponente y el mcm, el mayor."
        />
      )}
      {many && combined && (
        <DataTable
          caption="Exponente de cada primo en cada número"
          columns={["Número", ...combined.primes.map(String)]}
          rows={[
            ...factored.map((f, row) => ({ key: `n-${row}`, cells: [group(f.n), ...combined.exponents[row].map(String)] })),
            { key: "mcd", cells: ["mcd (mínimo)", ...combined.primes.map((p) => String(combined.gcd.find((f) => f.prime === p)?.exponent ?? 0))], highlighted: true },
            { key: "mcm", cells: ["mcm (máximo)", ...combined.primes.map((p) => String(combined.lcm.find((f) => f.prime === p)?.exponent ?? 0))], highlighted: true },
          ]}
        />
      )}
      <DataTable
        caption="Cada número"
        columns={["Número", "Factorización", "τ", "φ"]}
        rows={factored.map((f, row) => ({
          key: row,
          cells: [group(f.n), <MathBlock key={row} display={false} tex={factorsTex(f.factors)} />, group(divisorCount(f.factors)), group(totient(f.factors))],
        }))}
      />
      <div className="rounded-xl border bg-card p-4 text-sm">
        <h2 className="mb-2 text-sm font-semibold">Divisores de {group(first.n)}</h2>
        <p className="break-words font-mono text-[13px] text-muted-foreground">
          {list.slice(0, SHOWN_DIVISORS).map(group).join(", ")}
          {count > SHOWN_DIVISORS ? ` … (${group(count - SHOWN_DIVISORS)} más)` : ""}
        </p>
      </div>
      <Steps title="Cómo se calcula">
        <p>
          Se divide entre 2, entre 3 y después entre los números de la forma 6k ± 1 mientras el cuadrado del candidato no pase del resto; lo que sobra, si es mayor que 1, es
          el último primo. Con n = p₁^e₁ · … · p_k^e_k: τ(n) = Π(eᵢ + 1), σ(n) = Π(p^(e+1) − 1)/(p − 1) y φ(n) = Π p^(e−1)(p − 1).
        </p>
      </Steps>
    </>
  )
}

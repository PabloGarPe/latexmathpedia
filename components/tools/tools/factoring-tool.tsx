"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { factorFromPhi, fermatFactor, isProbablePrime, MAX_STEPS, parseBig, pMinusOne, rhoFactor, trialDivision } from "@/lib/tools/crypto/primes"
import { short } from "@/lib/tools/crypto/rsa"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "rho", label: "ρ de Pollard" },
  { value: "fermat", label: "Método de Fermat" },
  { value: "bruta", label: "Fuerza bruta (divisiones)" },
  { value: "p1", label: "p − 1 de Pollard" },
  { value: "phi", label: "Conociendo φ(N)" },
] as const
const DEFAULTS = { metodo: "rho", n: "10147", fermat: "200819", bruta: "1247", p1: "65537196611", n5: "55", semilla: "5", base: "2", cota: "100", phi: "40" }
const FIELD = { rho: "n", fermat: "fermat", bruta: "bruta", p1: "p1", phi: "n5" } as const

export function FactoringTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method = METHODS.find((m) => m.value === values.metodo)?.value ?? "rho"
  const field = FIELD[method]
  const n = parseBig(values[field], "N", BigInt(4))
  const seed = parseBig(values.semilla, "La semilla", BigInt(0))
  const base = parseBig(values.base, "La base", BigInt(2))
  const bound = parseIntegerIn(values.cota, "La cota", 2, 20000)
  const phi = parseBig(values.phi, "φ(N)", BigInt(1))
  const even = method === "fermat" && n.ok && n.value % BigInt(2) === BigInt(0)
  const ready = n.ok && !even && (method !== "rho" || seed.ok) && (method !== "p1" || (base.ok && bound.ok)) && (method !== "phi" || phi.ok)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Método" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <NumberField label="Número N" value={values[field]} onChange={(v) => setValue(field, v)} error={!n.ok ? n.error : even ? "N es par: divide antes entre 2." : null} />
          {method === "rho" && <NumberField label="Semilla a₁" value={values.semilla} onChange={(v) => setValue("semilla", v)} error={seed.ok ? null : seed.error} />}
          {method === "p1" && (
            <>
              <NumberField label="Base a" value={values.base} onChange={(v) => setValue("base", v)} error={base.ok ? null : base.error} />
              <NumberField label="Cota B" value={values.cota} onChange={(v) => setValue("cota", v)} error={bound.ok ? null : bound.error} hint="Se calcula aᴮꜝ." />
            </>
          )}
          {method === "phi" && <NumberField label="φ(N)" value={values.phi} onChange={(v) => setValue("phi", v)} error={phi.ok ? null : phi.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && n.ok ? <Results method={method} n={n.value} seed={seed.ok ? seed.value : BigInt(2)} base={base.ok ? base.value : BigInt(2)} bound={bound.ok ? bound.value : 100} phi={phi.ok ? phi.value : BigInt(1)} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const m = (x: bigint) => <Mono key={String(x)}>{short(x)}</Mono>

function Results({ method, n, seed, base, bound, phi }: { method: (typeof METHODS)[number]["value"]; n: bigint; seed: bigint; base: bigint; bound: number; phi: bigint }) {
  const result = useMemo(() => {
    if (method === "fermat") return { method, run: fermatFactor(n) }
    if (method === "bruta") return { method, run: trialDivision(n) }
    if (method === "p1") return { method, run: pMinusOne(n, base, bound) }
    if (method === "phi") return { method, run: factorFromPhi(n, phi) }
    return { method: "rho" as const, run: rhoFactor(n, seed) }
  }, [method, n, seed, base, bound, phi])
  const prime = isProbablePrime(n)
  if (result.method === "phi") {
    const run = result.run
    return (
      <>
        <ResultCard statement={<MathBlock tex={"X^2-(N+1-\\varphi(N))\\,X+N=0"} />} label="Factores" value={run ? <MonoResult>{String(run.p)} · {String(run.q)}</MonoResult> : "Ninguno"} detail={run ? "Son las dos raíces de la ecuación." : "Ese φ(N) no corresponde a un producto de dos primos distintos."} />
        {run && <DataTable caption="La cuenta" columns={["Qué", "Valor"]} rows={[{ key: 1, cells: ["p + q = N + 1 − φ(N)", m(run.sum)] }, { key: 2, cells: ["Discriminante (p + q)² − 4N", m(run.discriminant)] }, { key: 3, cells: ["Su raíz, q − p", m(run.root)] }]} />}
        <Steps title="Qué significa"><p>φ(N) = (p − 1)(q − 1) = N + 1 − (p + q), así que saber φ(N) es saber la suma de los factores, además de su producto. Por eso calcular φ(N) es tan difícil como factorizar N, y la clave pública del RSA no lo desvela.</p></Steps>
      </>
    )
  }
  const { factor } = result.run
  const steps = result.method === "bruta" ? result.run.divisions : result.run.steps
  const exhausted = result.method === "bruta" ? !result.run.complete : result.run.exhausted
  return (
    <>
      <ResultCard
        label="Factorización"
        value={factor ? <MonoResult>{String(n)} = {String(factor)} · {String(n / factor)}</MonoResult> : prime ? "N es primo" : "No encontrada"}
        detail={factor ? `En ${steps.toLocaleString("es-ES")} ${steps === 1 ? "paso" : "pasos"}.${isProbablePrime(factor) && isProbablePrime(n / factor) ? " Los dos factores son primos." : " Algún factor es compuesto: se puede seguir."}` : prime ? "No hay nada que factorizar. Los tests de primalidad lo dicen antes de empezar." : exhausted ? (result.method === "p1" ? "Ningún primo p de N tiene p − 1 dividiendo a B!: sube la cota o cambia de método." : `Se ha parado tras ${(result.method === "bruta" ? steps : MAX_STEPS).toLocaleString("es-ES")} pasos: prueba otro método.`) : "El mcd ha saltado de 1 a N: cambia la semilla o la base."}
      />
      <StatGrid>
        <Stat label="Pasos" value={steps.toLocaleString("es-ES")} />
        <Stat label="Cifras de N" value={String(n).length} />
        <Stat label="Bits de N" value={n.toString(2).length} />
      </StatGrid>
      {result.method === "bruta" && <DataTable caption="Los primeros primos probados" columns={["p", "Resto de N entre p"]} rows={result.run.tried.map((t) => ({ key: t.p, highlighted: t.remainder === 0, cells: [t.p, t.remainder] }))} />}
      {result.method === "fermat" && <DataTable caption="a desde ⌈√N⌉ hasta que a² − N sea un cuadrado" columns={["a", "a² − N", "⌊√(a² − N)⌋", "¿Exacta?"]} rows={result.run.rows.map((r) => ({ key: String(r.a), highlighted: r.exact, cells: [m(r.a), m(r.square), m(r.root), r.exact ? "Sí" : "No"] }))} moreLabel={`Ver ${result.run.rows.length} filas`} />}
      {result.method === "rho" && <DataTable caption="aᵢ₊₁ = aᵢ² + 1 y bᵢ₊₁ = (bᵢ² + 1)² + 1, módulo N" columns={["i", "aᵢ", "bᵢ", "mcd(aᵢ − bᵢ, N)"]} rows={result.run.rows.map((r) => ({ key: r.i, highlighted: r.gcd !== BigInt(1), cells: [r.i, m(r.a), m(r.b), m(r.gcd)] }))} moreLabel={`Ver ${result.run.rows.length} filas`} />}
      {result.method === "p1" && <DataTable caption="Potencias aᵏꜝ módulo N" columns={["k", "a^(k!) mod N", "mcd(a^(k!) − 1, N)"]} rows={result.run.rows.map((r) => ({ key: r.k, highlighted: r.gcd !== BigInt(1), cells: [r.k, m(r.value), m(r.gcd)] }))} moreLabel={`Ver ${result.run.rows.length} filas`} />}
      <Callout>Ninguno de estos métodos es polinomial. El mejor conocido, la criba general sobre cuerpos de números, factorizó en 2020 un RSA de 829 bits: las claves se eligen de 2048 o más.</Callout>
      <Steps title="Cuándo funciona bien">
        {result.method === "bruta" && <p>Si N tiene un factor pequeño. En el peor caso hay que llegar a √N, que son del orden de 2ᵇᐟ² divisiones para un número de b bits.</p>}
        {result.method === "fermat" && <p>Se busca N = a² − b² = (a + b)(a − b). Si los factores están próximos, a está cerca de √N y sale enseguida; si no, puede ser peor que dividir. Por eso los dos primos de una clave RSA no pueden parecerse demasiado.</p>}
        {result.method === "rho" && <p>La sucesión módulo N parece aleatoria, y módulo un factor p entra en un ciclo tras unos √p pasos (la paradoja del cumpleaños). Entonces aᵢ − bᵢ es múltiplo de p y el mcd lo descubre. Cuesta del orden de √p, es decir, 2ᵇᐟ⁴ si los dos factores son parecidos, y no guarda nada en memoria.</p>}
        {result.method === "p1" && <p>Si p − 1 divide a k!, por el teorema de Fermat aᵏꜝ ≡ 1 módulo p y el mcd da p. Encuentra primos enormes si p − 1 solo tiene factores pequeños: en el ejemplo, 65537 − 1 = 2¹⁶. Se evita con primos seguros. El método con curvas elípticas es la misma idea cambiando el grupo.</p>}
      </Steps>
    </>
  )
}

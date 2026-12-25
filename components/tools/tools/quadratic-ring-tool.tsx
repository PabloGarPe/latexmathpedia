"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LatticeDivisionFigure } from "@/components/tools/lattice-division-figure"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseInteger } from "@/lib/tools/discrete/modular"
import {
  checkN,
  combinationTex,
  divide,
  type Division,
  EUCLIDEAN_N,
  euclideanGcd,
  type EuclidStep,
  fundamentalUnit,
  gaussianAssociates,
  isQZero,
  MAX_N,
  qAdd,
  qConjugate,
  qMul,
  qNorm,
  qPow,
  quad,
  quadTex,
  quadText,
  ringTex,
  ringText,
  unitInverse,
  type Quad,
} from "@/lib/tools/algebra/quadratic"

const DEFAULTS = { n: "-1", r1: "3", s1: "2", r2: "1", s2: "-5", k: "3" }

function parseCoordinate(text: string, name: string): { ok: true; value: bigint } | { ok: false; error: string } {
  const result = parseInteger(text, name)
  if (!result.ok) return result
  return result.value > BigInt(1e12) || result.value < BigInt(-1e12) ? { ok: false, error: `${name} no puede pasar de 10¹² en valor absoluto.` } : result
}

function parseSmall(text: string, min: number, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim().replace("−", "-")
  if (!/^[+-]?\d+$/.test(clean)) return { ok: false, error: "Tiene que ser un número entero." }
  const value = Number(clean)
  if (value < min || value > max) return { ok: false, error: `Tiene que estar entre ${min} y ${max}.` }
  return { ok: true, value }
}

export function QuadraticRingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const nParsed = parseSmall(values.n, -MAX_N, MAX_N)
  const nError = nParsed.ok ? checkN(nParsed.value) : nParsed.error
  const r1 = parseCoordinate(values.r1, "r")
  const s1 = parseCoordinate(values.s1, "s")
  const r2 = parseCoordinate(values.r2, "r'")
  const s2 = parseCoordinate(values.s2, "s'")
  const k = parseSmall(values.k, 0, 500)
  const ready = nParsed.ok && !nError && r1.ok && s1.ok && r2.ok && s2.ok && k.ok
  const sqrt = nParsed.ok && nParsed.value === -1 ? "i" : "√n"
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="n (el anillo es ℤ[√n])" value={values.n} onChange={(v) => setValue("n", v)} error={nError} hint="Entero que no sea un cuadrado perfecto. n = −1 da los enteros gaussianos ℤ[i]." />
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField label={`α = r + s${sqrt}: r`} value={values.r1} onChange={(v) => setValue("r1", v)} error={r1.ok ? null : r1.error} />
            <NumberField label="s" value={values.s1} onChange={(v) => setValue("s1", v)} error={s1.ok ? null : s1.error} />
            <NumberField label={`β = r' + s'${sqrt}: r'`} value={values.r2} onChange={(v) => setValue("r2", v)} error={r2.ok ? null : r2.error} />
            <NumberField label="s'" value={values.s2} onChange={(v) => setValue("s2", v)} error={s2.ok ? null : s2.error} />
          </div>
          <NumberField label="Exponente k (αᵏ)" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} hint="De 0 a 500." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? (
        <Results n={(nParsed as { value: number }).value} alpha={quad(r1.value, s1.value)} beta={quad(r2.value, s2.value)} exponent={(k as { value: number }).value} />
      ) : (
        <InvalidNotice>{nError && nParsed.ok ? nError : undefined}</InvalidNotice>
      )}
    </ToolLayout>
  )
}

function Results({ n, alpha, beta, exponent }: { n: number; alpha: Quad; beta: Quad; exponent: number }) {
  const t = (a: Quad) => quadTex(a, n)
  const product = qMul(alpha, beta, n)
  const normA = qNorm(alpha, n)
  const normB = qNorm(beta, n)
  const normProduct = qNorm(product, n)
  const inverse = unitInverse(alpha, n)
  const division = divide(beta, alpha, n)
  const euclidean = EUCLIDEAN_N.includes(n)
  const gcdResult = euclidean && !isQZero(beta) ? euclideanGcd(beta, alpha, n) : null
  const ring = ringTex(n)
  const unit = n > 0 ? fundamentalUnit(n) : null
  const power = qPow(alpha, exponent, n)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\text{En }${ring}:\\quad \\alpha=${t(alpha)},\\quad \\beta=${t(beta)}`} />}
        label="α · β"
        value={<MathBlock display={false} tex={t(product)} />}
        detail={`N(αβ) = ${normProduct} = N(α)·N(β) = ${normA}·${normB}: la norma es multiplicativa.`}
      />
      <StatGrid>
        <Stat label="N(α) = r² − n s²" value={String(normA)} />
        <Stat label="N(β)" value={String(normB)} />
        <Stat label="¿α es unidad?" value={inverse ? "Sí (N = ±1)" : "No"} />
        <Stat label="¿α | β?" value={division === null ? "α = 0" : division.divides ? "Sí" : "No"} />
      </StatGrid>
      <DataTable
        caption="Operaciones"
        columns={["Operación", "Resultado"]}
        rows={[
          { key: "sum", cells: ["α + β", <MathBlock key="s" display={false} tex={t(qAdd(alpha, beta))} />] },
          { key: "prod", cells: ["α · β", <MathBlock key="p" display={false} tex={t(product)} />], highlighted: true },
          { key: "conj", cells: ["ᾱ (conjugado)", <MathBlock key="c" display={false} tex={t(qConjugate(alpha))} />] },
          { key: "inv", cells: ["α⁻¹ en ℤ[√n]", inverse ? <MathBlock key="i" display={false} tex={t(inverse)} /> : `no existe (N(α) = ${normA} ≠ ±1)`] },
          { key: "pow", cells: [`αᵏ con k = ${exponent}`, <MathBlock key="k" display={false} tex={t(power)} />] },
        ]}
      />
      {division && (
        <div className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">¿Divide α a β?</h2>
          <MathBlock tex={`\\frac{\\beta}{\\alpha}=\\frac{\\beta\\bar\\alpha}{N(\\alpha)}=\\frac{${t({ r: division.x, s: division.y })}}{${division.norm}}`} />
          <p className="text-sm text-muted-foreground">
            {division.divides && division.quotient ? (
              <>
                Los dos coeficientes son múltiplos de N(α) = {String(division.norm)}, así que el cociente cae en {ringText(n)}: <span className="font-medium"><MathBlock display={false} tex={`\\beta=\\alpha\\cdot\\left(${t(division.quotient)}\\right)`} /></span>.
              </>
            ) : (
              <>
                {String(division.x)} y {String(division.y)} no son los dos múltiplos de {String(division.norm)}: el cociente está en ℚ(√n) pero <span className="font-medium">no</span> en {ringText(n)}, y α no divide a β.
              </>
            )}
          </p>
        </div>
      )}
      {euclidean ? (
        gcdResult && gcdResult.steps.length > 0 && (
          <>
            <div className="rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold">mcd(β, α) por Euclides</h2>
              <MathBlock tex={`\\gcd(\\beta,\\alpha)\\sim ${t(gcdResult.gcd)}\\quad (N=${qNorm(gcdResult.gcd, n)})`} />
              <p className="text-sm text-muted-foreground">
                {ringText(n)} es euclídeo con la norma: en cada paso el cociente es el entero más cercano a cada coordenada de β/α y el resto tiene norma menor. El mcd está definido salvo asociados
                {n === -1 ? `: ${gaussianAssociates(gcdResult.gcd).map((a) => quadText(a, n)).join(", ")}` : " (por unidades)"}.
              </p>
              <h3 className="mt-3 text-sm font-semibold">Identidad de Bézout</h3>
              <MathBlock tex={`${t(gcdResult.gcd)}=${combinationTex([[gcdResult.x, "\\beta"], [gcdResult.y, "\\alpha"]], n)}`} />
            </div>
            {n < 0 && division && <FirstDivision n={n} division={division} step={gcdResult.steps[0]} />}
            <Steps title="Ver los pasos de Euclides">
              <DataTable
                caption="Euclides: dividendo = cociente · divisor + resto"
                columns={["Dividendo", "Divisor", "Cociente", "Resto", "N(resto)"]}
                rows={gcdResult.steps.map((step, i) => ({
                  key: i,
                  cells: [
                    <MathBlock key="a" display={false} tex={t(step.dividend)} />,
                    <MathBlock key="b" display={false} tex={t(step.divisor)} />,
                    <MathBlock key="q" display={false} tex={t(step.quotient)} />,
                    <MathBlock key="r" display={false} tex={t(step.remainder)} />,
                    String(step.remainderNorm),
                  ],
                }))}
              />
            </Steps>
          </>
        )
      ) : (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          La división con resto y el mcd por Euclides solo se calculan en los anillos euclídeos ℤ[√n] con n = −2, −1, 2 y 3. Con n = {n} el método del «entero más cercano» no asegura un resto de norma menor.
        </p>
      )}
      {n > 0 && unit && (
        <div className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Unidades de {ringText(n)}</h2>
          <MathBlock tex={`\\varepsilon=${t(unit.unit)},\\quad N(\\varepsilon)=${unit.norm}`} />
          <p className="text-sm text-muted-foreground">
            Con n &gt; 0 hay infinitas unidades: son ±εᵏ con k ∈ ℤ, y ε es la menor solución de r² − n s² = ±1 (la ecuación de Pell; sale de las fracciones continuas de √{n}).
            {unit.norm === BigInt(-1) ? " Como N(ε) = −1, ε² es la menor con norma 1." : ""}
          </p>
        </div>
      )}
      {n < 0 && (
        <p className="text-sm text-muted-foreground">
          {n === -1 ? "Las unidades de ℤ[i] son ±1 y ±i (N = 1)." : `Con n < 0, N(α) = r² + ${-n}s² ≥ 0 vale 1 solo para ±1: las únicas unidades son 1 y −1.`}
        </p>
      )}
    </>
  )
}

const decimal = (value: number) => String(Number(value.toFixed(2))).replace(".", ",").replace("-", "−")

// β/α en el plano y el punto de la red que se toma como cociente.
function FirstDivision({ n, division, step }: { n: number; division: Division; step: EuclidStep }) {
  const exact: [number, number] = [Number(division.x) / Number(division.norm), Number(division.y) / Number(division.norm)]
  const chosen: [number, number] = [Number(step.quotient.r), Number(step.quotient.s)]
  const distance = Math.sqrt((exact[0] - chosen[0]) ** 2 - n * (exact[1] - chosen[1]) ** 2)
  const quotient = quadText(step.quotient, n)
  return (
    <LatticeDivisionFigure
      n={n}
      exact={exact}
      chosen={chosen}
      label={`El cociente exacto de β entre α está a distancia ${decimal(distance)} de ${quotient}, el elemento de ${ringText(n)} más cercano`}
      caption={`β/α cae a distancia ${decimal(distance)} de ${quotient}, el elemento de ${ringText(n)} más cercano. Como es menor que 1 (la circunferencia), el resto tiene norma ${step.remainderNorm}, menor que N(α) = ${division.norm}.`}
    />
  )
}

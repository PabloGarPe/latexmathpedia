"use client"

import { useMemo } from "react"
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
import { mod, parseCongruences, solveCrt, type Congruence } from "@/lib/tools/discrete/modular"

const DEFAULTS = { sistema: "x ≡ 2 (mod 3)\nx ≡ 3 (mod 5)\nx ≡ 2 (mod 7)" }

const text = (c: Congruence) => `x ≡ ${c.a} (mod ${c.m})`
const tex = (c: Congruence) => `x\\equiv ${c.a}\\pmod{${c.m}}`

export function CrtTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseCongruences(values.sistema), [values.sistema])
  const outcome = useMemo(() => (parsed.ok ? solveCrt(parsed.value) : null), [parsed])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Sistema de congruencias"
            value={values.sistema}
            onChange={(v) => setValue("sistema", v)}
            rows={7}
            error={parsed.ok ? (outcome && !outcome.ok ? outcome.error : null) : parsed.error}
            hint="Una por línea: «x ≡ 2 (mod 3)», «2 mod 3» o «2, 3» (resto y módulo). Los módulos no tienen por qué ser coprimos."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && outcome?.ok ? <Results system={parsed.value} outcome={outcome.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ system, outcome }: { system: Congruence[]; outcome: Extract<ReturnType<typeof solveCrt>, { ok: true }>["value"] }) {
  const statement = <MathBlock tex={`\\begin{cases}${system.map(tex).join("\\\\")}\\end{cases}`} />
  if (!outcome.solvable) {
    const { first, second, gcd } = outcome.conflict
    return (
      <>
        <ResultCard
          statement={statement}
          label="El sistema"
          value="No tiene solución"
          detail={`Al combinar ${text(first)} con ${text(second)}: mcd(${first.m}, ${second.m}) = ${gcd} no divide a ${second.a} − ${first.a} = ${second.a - first.a}.`}
        />
        <Steps title="Por qué no hay solución">
          <p>
            Dos congruencias x ≡ a₁ (mod m₁) y x ≡ a₂ (mod m₂) solo son compatibles si a₁ ≡ a₂ (mod mcd(m₁, m₂)): ambas dicen algo sobre el resto de x módulo el
            mcd, y tiene que coincidir.
          </p>
        </Steps>
      </>
    )
  }

  const { solution, steps, coprime, classic } = outcome
  return (
    <>
      <ResultCard
        statement={statement}
        label="Solución"
        value={<span className="text-2xl break-all">{text(solution)}</span>}
        detail={`Todas las soluciones son x = ${solution.a} + ${solution.m}·k, con k entero.${coprime && system.length > 1 ? " Los módulos son primos entre sí." : ""}`}
      />
      <StatGrid>
        <Stat label="Congruencias" value={system.length} />
        <Stat label="Módulo de la solución" value={<span className="break-all">{solution.m.toString()}</span>} />
        <Stat label="Módulos coprimos dos a dos" value={coprime ? "sí" : "no"} />
      </StatGrid>
      {steps.length > 0 && (
        <DataTable
          caption="Se combinan de dos en dos: x = a + m·t, con t calculado para que cumpla la siguiente congruencia"
          columns={["Paso", "Acumulada", "Se combina con", "mcd", "t", "Resultado"]}
          rows={steps.map((step, index) => ({
            key: index,
            highlighted: index === steps.length - 1,
            cells: [
              String(index + 1),
              text(step.current),
              text(step.with),
              step.gcd.toString(),
              step.t == null ? "—" : step.t.toString(),
              step.merged ? text(step.merged) : "—",
            ],
          }))}
        />
      )}
      {classic && (
        <DataTable
          caption={`Método clásico (módulos coprimos): M = ${classic.M}, Mᵢ = M/mᵢ, yᵢ = Mᵢ⁻¹ mod mᵢ y x = Σ aᵢ·Mᵢ·yᵢ (mod M)`}
          columns={["mᵢ", "aᵢ", "Mᵢ", "yᵢ", "aᵢ·Mᵢ·yᵢ"]}
          rows={classic.terms.map((term, index) => ({
            key: index,
            cells: [term.m.toString(), term.a.toString(), term.Mi.toString(), term.yi.toString(), (term.a * term.Mi * term.yi).toString()],
          }))}
        />
      )}
      <Steps title="Cómo se hace a mano">
        <p>
          Con módulos primos entre sí, el teorema chino del resto asegura una única solución módulo M = m₁·m₂···mₙ: x = Σ aᵢ·Mᵢ·yᵢ, donde Mᵢ = M/mᵢ e yᵢ es el
          inverso de Mᵢ módulo mᵢ (se calcula con Euclides extendido).
        </p>
        <p>
          Si los módulos no son coprimos hace falta comprobar la compatibilidad: x ≡ a₁ (mod m₁) y x ≡ a₂ (mod m₂) tienen solución si y solo si mcd(m₁, m₂)
          divide a a₂ − a₁, y entonces la solución es única módulo mcm(m₁, m₂). Se combinan de dos en dos hasta agotar el sistema.
        </p>
        <p>Comprobación: {system.map((c) => `${solution.a} mod ${c.m} = ${mod(solution.a, c.m)}`).join("; ")}.</p>
      </Steps>
    </>
  )
}

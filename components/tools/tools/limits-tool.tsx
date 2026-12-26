"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { tex } from "@/lib/tools/numeric/expression"
import { computeLimit, parseLimitFunction, parseTarget, type Behaviour, type Target } from "@/lib/tools/analysis/limits"
import { texNumber } from "@/lib/tools/format"

const DEFAULTS = { f: "sin(x)/x", a: "0" }

const targetTex = (t: Target) => (t.kind === "inf" ? (t.sign > 0 ? "+\\infty" : "-\\infty") : texNumber(t.value))

function behaviourTex(b: Behaviour): string {
  if (b.type === "finite") return b.niceTex ?? texNumber(b.value)
  if (b.type === "infinite") return b.sign > 0 ? "+\\infty" : "-\\infty"
  if (b.type === "none") return "\\text{no existe}"
  return "\\text{sin definir}"
}

const FORMS_TEX: Record<string, string> = { "0/0": "\\frac00", "∞/∞": "\\frac\\infty\\infty", "0·∞": "0\\cdot\\infty", "∞−∞": "\\infty-\\infty", "1^∞": "1^\\infty", "0^0": "0^0", "∞^0": "\\infty^0" }

export function LimitsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const node = useMemo(() => parseLimitFunction(values.f), [values.f])
  const target = useMemo(() => parseTarget(values.a), [values.a])
  const result = useMemo(() => (node.ok && target.ok ? computeLimit(node.value, target.value) : null), [node, target])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={node.ok ? null : node.error} hint="Por ejemplo sin(x)/x, (1+1/x)^x, x*ln(x), sqrt(x^2+x)-x." />
          <TextField label="x tiende a" value={values.a} onChange={(v) => setValue("a", v)} error={target.ok ? null : target.error} hint="Un número (0, 2, 1/2, pi) o +inf / -inf." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {node.ok && target.ok && result ? (
        <>
          <ResultCard
            statement={<MathBlock tex={`\\lim_{x\\to ${targetTex(target.value)}} ${tex(node.value)}`} />}
            label="Límite (numérico)"
            value={<MathBlock display={false} tex={behaviourTex(result.overall)} />}
            detail={
              result.overall.type === "none"
                ? `El límite no existe o no se decide con números: ${result.overall.reason}.`
                : "Estimado con sucesiones de valores que se acercan al punto. Es una comprobación, no una demostración."
            }
          />
          <StatGrid>
            <Stat label="Indeterminación" value={result.form ? <MathBlock display={false} tex={FORMS_TEX[result.form] ?? result.form} /> : "Ninguna"} />
            <Stat label="Pasos de L'Hôpital" value={result.steps.length} />
          </StatGrid>
          {result.sides.map((side) => (
            <DataTable
              key={side.label}
              caption={`Valores ${side.label} (${behaviourTextPlain(side.behaviour)})`}
              columns={["x", "f(x)"]}
              rows={side.samples.map((s, i) => ({ key: i, cells: [texNumber(s.x), Number.isFinite(s.y) ? texNumber(s.y) : "—"] }))}
            />
          ))}
          {result.steps.length > 0 && (
            <Steps title="Regla de L'Hôpital">
              {result.steps.map((step, i) => (
                <div key={i} className="space-y-1">
                  <MathBlock tex={`\\lim\\frac{(${tex(i === 0 && node.value.type === "bin" ? node.value.left : result.steps[i - 1].numerator)})'}{(${tex(i === 0 && node.value.type === "bin" ? node.value.right : result.steps[i - 1].denominator)})'}=\\lim\\frac{${tex(step.numerator)}}{${tex(step.denominator)}}=${behaviourTex(step.behaviour)}`} />
                  {step.form && <p className="text-muted-foreground text-sm">Sigue siendo una indeterminación; se aplica otra vez.</p>}
                </div>
              ))}
            </Steps>
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function behaviourTextPlain(b: Behaviour): string {
  if (b.type === "finite") return b.nice ?? String(Number(b.value.toPrecision(6)))
  if (b.type === "infinite") return b.sign > 0 ? "+∞" : "−∞"
  return b.type === "none" ? "no existe" : "sin definir"
}

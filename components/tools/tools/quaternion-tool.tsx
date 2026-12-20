"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex, isZero } from "@/lib/tools/algebra/fraction"
import {
  BASIS_TABLE,
  isIntegral,
  isPure,
  isQZero,
  MAX_POWER,
  parseQuaternion,
  qAdd,
  qCommutator,
  qConjugate,
  qEquals,
  qInverse,
  qMul,
  qNormSquared,
  qPow,
  quaternionTex,
  quaternionText,
  type Quaternion,
} from "@/lib/tools/algebra/quaternion"

const DEFAULTS = { a: "1 + 2i - j + 3k", b: "2 - i + 4j", n: "3" }

function parseExponent(text: string): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim().replace("−", "-")
  if (!/^[+-]?\d+$/.test(clean)) return { ok: false, error: "El exponente tiene que ser un entero." }
  const value = Number(clean)
  if (Math.abs(value) > MAX_POWER) return { ok: false, error: `El exponente no puede pasar de ${MAX_POWER} en valor absoluto.` }
  return { ok: true, value }
}

export function QuaternionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const a = parseQuaternion(values.a, "a")
  const b = parseQuaternion(values.b, "b")
  const n = parseExponent(values.n)
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} hint="Por ejemplo 1 + 2i - j + 3k o 1/2 + (1/2)i. Coeficientes enteros, decimales o fracciones." />
          <TextField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
          <NumberField label="Exponente n (para aⁿ)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint="Entero; con n negativo se usa el inverso." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {a.ok && b.ok && n.ok ? <Results a={a.value} b={b.value} exponent={n.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const tex = quaternionTex

function Results({ a, b, exponent }: { a: Quaternion; b: Quaternion; exponent: number }) {
  const ab = qMul(a, b)
  const ba = qMul(b, a)
  const commute = qEquals(ab, ba)
  const inverseA = qInverse(a)
  const inverseB = qInverse(b)
  const power = qPow(a, exponent)
  const normA = qNormSquared(a)
  const normB = qNormSquared(b)
  const normAB = qNormSquared(ab)
  const unitTex = (q: Quaternion) => (isQZero(q) ? "0" : tex(q))
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`a=${unitTex(a)},\\qquad b=${unitTex(b)}`} />}
        label="a · b"
        value={<MathBlock display={false} tex={unitTex(ab)} />}
        detail={
          commute ? (
            <>
              Aquí <span className="font-medium">ab = ba</span>: estos dos conmutan, pero en general no lo hacen.
            </>
          ) : (
            <>
              En cambio <span className="font-medium">b · a = {quaternionText(ba)}</span>: el producto de ℍ <span className="font-medium">no es conmutativo</span> (ab − ba = {quaternionText(qCommutator(a, b))}).
            </>
          )
        }
      />
      <StatGrid>
        <Stat label="‖a‖² = a·ā" value={<MathBlock display={false} tex={fractionTex(normA)} />} />
        <Stat label="‖b‖² = b·b̄" value={<MathBlock display={false} tex={fractionTex(normB)} />} />
        <Stat label="‖ab‖² = ‖a‖²‖b‖²" value={<MathBlock display={false} tex={fractionTex(normAB)} />} />
        <Stat label="¿Entero (en ℤ1 + ℤi + ℤj + ℤk)?" value={isIntegral(a) && isIntegral(b) ? "a y b, sí" : "no todos"} />
      </StatGrid>
      <DataTable
        caption="Operaciones con a y b"
        columns={["Operación", "Resultado"]}
        rows={[
          { key: "sum", cells: ["a + b", <MathBlock key="s" display={false} tex={unitTex(qAdd(a, b))} />] },
          { key: "ab", cells: ["a · b", <MathBlock key="ab" display={false} tex={unitTex(ab)} />], highlighted: true },
          { key: "ba", cells: ["b · a", <MathBlock key="ba" display={false} tex={unitTex(ba)} />] },
          { key: "com", cells: ["ab − ba", <MathBlock key="c" display={false} tex={unitTex(qCommutator(a, b))} />] },
          { key: "ca", cells: ["ā (conjugado de a)", <MathBlock key="ca" display={false} tex={unitTex(qConjugate(a))} />] },
          { key: "ia", cells: ["a⁻¹ = ā / ‖a‖²", inverseA ? <MathBlock key="ia" display={false} tex={tex(inverseA)} /> : "no existe (a = 0)"] },
          { key: "ib", cells: ["b⁻¹ = b̄ / ‖b‖²", inverseB ? <MathBlock key="ib" display={false} tex={tex(inverseB)} /> : "no existe (b = 0)"] },
          { key: "pow", cells: [`aⁿ con n = ${exponent}`, power ? <MathBlock key="p" display={false} tex={unitTex(power)} /> : "no existe (a = 0 y n < 0)"] },
        ]}
      />
      <p className="text-sm text-muted-foreground">
        {isPure(a) && !isQZero(a) ? "a es un cuaternio puro (parte real 0): a² = −‖a‖² es un número real negativo. " : ""}
        {inverseA ? `Como ‖a‖² ≠ 0, a es invertible: ℍ es un anillo de división.` : "a = 0 no tiene inverso, pero todo cuaternio no nulo sí lo tiene."}
      </p>
      <Steps title="Ver el producto término a término">
        <p className="text-sm text-muted-foreground">
          Con a = a₁ + b₁i + c₁j + d₁k y b = a₂ + b₂i + c₂j + d₂k, se expande por bilinealidad y se usan i² = j² = k² = −1, ij = k = −ji, jk = i = −kj y ki = j = −ik:
        </p>
        <MathBlock
          tex={`\\begin{aligned}1:&\\ a_1a_2-b_1b_2-c_1c_2-d_1d_2\\\\ i:&\\ a_1b_2+b_1a_2+c_1d_2-d_1c_2\\\\ j:&\\ a_1c_2-b_1d_2+c_1a_2+d_1b_2\\\\ k:&\\ a_1d_2+b_1c_2-c_1b_2+d_1a_2\\end{aligned}`}
        />
        <p className="text-sm text-muted-foreground">Con los datos de arriba:</p>
        <MathBlock
          tex={`ab=\\left(${unitTex(a)}\\right)\\left(${unitTex(b)}\\right)=${unitTex(ab)}`}
        />
        {!isZero(normA) && (
          <MathBlock tex={`a\\bar a=${fractionTex(normA)}=\\|a\\|^2,\\qquad a^{-1}=\\frac{\\bar a}{\\|a\\|^2}=${inverseA ? tex(inverseA) : "?"}`} />
        )}
      </Steps>
      <DataTable
        caption="Tabla del producto de la base: fila · columna"
        columns={["·", "1", "i", "j", "k"]}
        rows={BASIS_TABLE.map((row, r) => ({ key: r, cells: [["1", "i", "j", "k"][r], ...row] }))}
      />
    </>
  )
}

"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  addElements,
  elementTex,
  equalElements,
  groupSpecError,
  identityElement,
  integers,
  inverseInZ,
  inverseModP,
  makeGroup,
  MAX_MODULUS,
  MAX_ORDER,
  MAX_POWER,
  modCoefficients,
  mulElements,
  parseElement,
  powElement,
  rationalCoefficients,
  subElements,
  type Coefficients,
  type Group,
  type GroupRingElement,
  type GroupSpec,
} from "@/lib/tools/algebra/group-ring"
import { inverseInRationals } from "@/lib/tools/algebra/group-ring"
import { isPrime } from "@/lib/tools/algebra/zn"

const GROUPS = [
  { value: "cyclic", label: "Cíclico Cₙ" },
  { value: "product", label: "Producto Cₙ × Cₘ" },
  { value: "dihedral", label: "Diedral Dₙ (orden 2n)" },
  { value: "quaternion", label: "Cuaterniones Q₈" },
] as const

const RINGS = [
  { value: "z", label: "ℤ (enteros)" },
  { value: "q", label: "ℚ (racionales)" },
  { value: "m", label: "ℤ/mℤ" },
] as const

const DEFAULTS = { g: "dihedral", n: "3", m: "2", c: "z", mod: "5", a: "1 + r + s", b: "2 - sr", k: "3" }

function parseInt_(text: string, name: string, min: number, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim().replace("−", "-")
  if (!/^[+-]?\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un entero.` }
  const value = Number(clean)
  if (value < min || value > max) return { ok: false, error: `${name} tiene que estar entre ${min} y ${max}.` }
  return { ok: true, value }
}

export function GroupRingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const kind = GROUPS.some((g) => g.value === values.g) ? (values.g as GroupSpec["kind"]) : "dihedral"
  const ringKind = RINGS.some((r) => r.value === values.c) ? values.c : "z"
  const n = parseInt_(values.n, "n", 1, MAX_ORDER)
  const m = parseInt_(values.m, "m", 1, MAX_ORDER)
  const modulus = parseInt_(values.mod, "m", 2, MAX_MODULUS)
  const k = parseInt_(values.k, "k", 0, MAX_POWER)
  const spec: GroupSpec | null = !n.ok ? null : kind === "cyclic" ? { kind, n: n.value } : kind === "product" ? (m.ok ? { kind, n: n.value, m: m.value } : null) : kind === "dihedral" ? { kind, n: n.value } : { kind }
  const specError = spec ? groupSpecError(spec) : null
  const group = useMemo(() => (spec && !specError ? makeGroup(spec) : null), [spec?.kind, n.ok ? n.value : 0, m.ok ? m.value : 0, specError]) // eslint-disable-line react-hooks/exhaustive-deps
  const ring: Coefficients<unknown> | null =
    ringKind === "z" ? (integers as Coefficients<unknown>) : ringKind === "q" ? (rationalCoefficients as Coefficients<unknown>) : modulus.ok ? (modCoefficients(modulus.value) as Coefficients<unknown>) : null
  const a = useMemo(() => (group && ring ? parseElement(group, ring, values.a, "a") : null), [group, ring, values.a])
  const b = useMemo(() => (group && ring ? parseElement(group, ring, values.b, "b") : null), [group, ring, values.b])
  const showN = kind !== "quaternion"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Grupo G" value={kind} onChange={(v) => setValue("g", v)} options={GROUPS} />
          {showN && <NumberField label={kind === "product" ? "n" : "n"} value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? specError : n.error} hint={`Orden del grupo hasta ${MAX_ORDER}.`} />}
          {kind === "product" && <NumberField label="m" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} />}
          <SelectField label="Anillo de coeficientes A" value={ringKind as "z"} onChange={(v) => setValue("c", v)} options={RINGS} />
          {ringKind === "m" && <NumberField label="m" value={values.mod} onChange={(v) => setValue("mod", v)} error={modulus.ok ? null : modulus.error} hint="Para calcular inversos hace falta que m sea primo." />}
          {group && <p className="text-xs text-muted-foreground">{group.presentation}</p>}
          <TextField
            label="a"
            value={values.a}
            onChange={(v) => setValue("a", v)}
            error={a && !a.ok ? a.error : null}
            hint={group ? `Combinación de elementos de G: coeficientes y ${group.generators.join(", ")}. Por ejemplo ${group.generators.length > 1 ? "2 + r - sr" : "2 + 3g - g^2"}.` : undefined}
          />
          <TextField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b && !b.ok ? b.error : null} />
          <NumberField label="Exponente k (aᵏ)" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {group && ring && a?.ok && b?.ok && k.ok ? (
        <Results group={group} ring={ring} ringKind={ringKind} modulus={modulus.ok ? modulus.value : 0} a={a.value} b={b.value} exponent={k.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({
  group: G,
  ring: C,
  ringKind,
  modulus,
  a,
  b,
  exponent,
}: {
  group: Group
  ring: Coefficients<unknown>
  ringKind: string
  modulus: number
  a: GroupRingElement<unknown>
  b: GroupRingElement<unknown>
  exponent: number
}) {
  const t = (x: GroupRingElement<unknown>) => elementTex(G, C, x)
  const ab = mulElements(G, C, a, b)
  const ba = mulElements(G, C, b, a)
  const commute = equalElements(C, ab, ba)
  const one = identityElement(G, C)
  const inverse = inverseText(G, ringKind, modulus, a)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\text{En }${C.tex}[${G.tex}]:\\quad a=${t(a)},\\quad b=${t(b)}`} />}
        label="a · b"
        value={<MathBlock display={false} tex={t(ab)} />}
        detail={
          commute ? (
            <>
              Aquí <span className="font-medium">ab = ba</span>.{G.abelian ? ` G es abeliano, así que ${C.name}[G] es conmutativo.` : " Pero G no es abeliano y en general no conmutan."}
            </>
          ) : (
            <>
              <span className="font-medium">b · a</span> es distinto: como G no es abeliano, {C.name}[G] <span className="font-medium">no es conmutativo</span>.
            </>
          )
        }
      />
      <StatGrid>
        <Stat label="|G| = dimensión de A[G] sobre A" value={G.order} />
        <Stat label="¿G abeliano?" value={G.abelian ? "Sí: A[G] conmutativo" : "No: A[G] no conmutativo"} />
        <Stat label="Identidad" value={<MathBlock display={false} tex={`1_A\\cdot 1_G=${t(one)}`} />} />
      </StatGrid>
      <DataTable
        caption="Operaciones"
        columns={["Operación", "Resultado"]}
        rows={[
          { key: "sum", cells: ["a + b", <MathBlock key="s" display={false} tex={t(addElements(C, a, b))} />] },
          { key: "ab", cells: ["a · b", <MathBlock key="p" display={false} tex={t(ab)} />], highlighted: true },
          { key: "ba", cells: ["b · a", <MathBlock key="q" display={false} tex={t(ba)} />] },
          { key: "com", cells: ["ab − ba", <MathBlock key="c" display={false} tex={t(subElements(C, ab, ba))} />] },
          { key: "pow", cells: [`aᵏ con k = ${exponent}`, <MathBlock key="k" display={false} tex={t(powElement(G, C, a, exponent))} />] },
          { key: "inv", cells: ["a⁻¹", inverse] },
        ]}
      />
      <Steps title="Ver la tabla de multiplicar del grupo">
        <p className="text-sm text-muted-foreground">
          Cada producto <span className="font-medium">(a_g g)(b_h h) = a_g b_h (gh)</span> cae en el elemento gh de esta tabla, y los coeficientes que caen en el mismo elemento se suman.
        </p>
        <DataTable
          caption={`Tabla de ${G.name}: fila · columna`}
          columns={["·", ...Array.from({ length: G.order }, (_, h) => G.label(h))]}
          rows={Array.from({ length: G.order }, (_, g) => ({ key: g, cells: [G.label(g), ...Array.from({ length: G.order }, (_, h) => G.label(G.mul[g][h]))] }))}
        />
      </Steps>
    </>
  )
}

function inverseText(G: Group, ringKind: string, modulus: number, a: GroupRingElement<unknown>): React.ReactNode {
  if (ringKind === "z") {
    const result = inverseInZ(G, a as never)
    if (result.status === "inverse") return <MathBlock display={false} tex={elementTex(G, integers, result.inverse)} />
    if (result.status === "rational-only") return <span>no está en ℤ[G]; en ℚ[G] sí: <MathBlock display={false} tex={elementTex(G, rationalCoefficients, result.inverse)} /></span>
    return "no existe (a es un divisor de cero)"
  }
  if (ringKind === "q") {
    const inverse = inverseInRationals(G, a as never)
    return inverse ? <MathBlock display={false} tex={elementTex(G, rationalCoefficients, inverse)} /> : "no existe (a es un divisor de cero)"
  }
  if (!isPrime(modulus)) return "se calcula solo si m es primo"
  const result = inverseModP(G, a as never, modulus)
  if (result.status === "inverse") return <MathBlock display={false} tex={elementTex(G, modCoefficients(modulus), result.inverse)} />
  return "no existe (a es un divisor de cero)"
}

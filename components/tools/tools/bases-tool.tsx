"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { blockProduct, changeOfBasis, checkBasis, coordinates, innerProduct, matrixInBases, orthogonalCoordinates, orthogonalize, similar } from "@/lib/tools/algebra/bases"
import { characteristicPolynomial, polynomialTex } from "@/lib/tools/algebra/eigen"
import { fractionTex, isZero, type Fraction } from "@/lib/tools/algebra/fraction"
import { determinant, matrixTex, multiply, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "coordenadas", label: "Coordenadas de un vector en una base" },
  { value: "cambio", label: "Matriz de cambio de base P_{B→B′}" },
  { value: "aplicacion", label: "Matriz de una aplicación en dos bases" },
  { value: "semejanza", label: "Semejanza A′ = P⁻¹AP" },
  { value: "ortogonal", label: "Base ortogonal (Gram-Schmidt) y coordenadas" },
  { value: "bloques", label: "Producto por bloques" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = {
  modo: "coordenadas",
  b1: "1 1\n0 1",
  b2: "2 0\n1 1",
  v: "3 2",
  u: "1 2",
  a: "1 2\n3 4",
  g: "1 1 0\n1 0 1\n0 1 1",
  gv: "2 3 4",
  ba: "1 2 3\n4 5 6\n7 8 9",
  bb: "1 0\n0 1\n1 1",
  rc: "1",
  ic: "2",
  cc: "1",
}
const MAX = 6

function parseVector(text: string, n: number): { ok: true; value: Fraction[] } | { ok: false; error: string } {
  const parsed = parseMatrix(text, 100)
  if (!parsed.ok) return parsed
  if (parsed.value.length !== 1 || parsed.value[0].length !== n) return { ok: false, error: `Hacen falta ${n} valores separados por espacios.` }
  return { ok: true, value: parsed.value[0] }
}
const col = (values: Fraction[]) => matrixTex(values.map((value) => [value]))

export function BasesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "coordenadas"
  const b1 = useMemo(() => parseMatrix(values.b1, MAX), [values.b1])
  const b2 = useMemo(() => parseMatrix(values.b2, MAX), [values.b2])
  const a = useMemo(() => parseMatrix(values.a, MAX), [values.a])
  const g = useMemo(() => parseMatrix(values.g, MAX), [values.g])
  const ba = useMemo(() => parseMatrix(values.ba, MAX), [values.ba])
  const bb = useMemo(() => parseMatrix(values.bb, MAX), [values.bb])

  const basisError = (m: typeof b1) => (!m.ok ? m.error : checkBasis(m.value))
  const n1 = b1.ok ? b1.value.length : 0
  const v = parseVector(values.v, n1)
  const u = parseVector(values.u, n1)
  const gv = parseVector(values.gv, g.ok ? g.value.length : 0)
  const sameSize = b1.ok && b2.ok && b1.value.length === b2.value.length
  const b2Error = basisError(b2) ?? (b1.ok && b2.ok && !sameSize ? "Las dos bases tienen que ser del mismo espacio (mismo tamaño)." : null)
  const mapError = !a.ok ? a.error : null
  const rows = ba.ok ? ba.value.length : 2
  const cols = ba.ok ? ba.value[0].length : 2
  const rc = parseIntegerIn(values.rc, "El corte de filas de A", 1, Math.max(1, rows - 1))
  const ic = parseIntegerIn(values.ic, "El corte de columnas de A", 1, Math.max(1, cols - 1))
  const cc = parseIntegerIn(values.cc, "El corte de columnas de B", 1, Math.max(1, bb.ok ? bb.value[0].length - 1 : 1))

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(val) => setValue("modo", val)} options={MODES} />
          {(mode === "coordenadas" || mode === "cambio") && <TextAreaField label="Base B (una columna por vector)" value={values.b1} onChange={(val) => setValue("b1", val)} error={basisError(b1)} hint="Cuadrada: n vectores de n componentes, como columnas." />}
          {mode === "coordenadas" && <TextField label="Vector v" value={values.v} onChange={(val) => setValue("v", val)} error={v.ok ? null : v.error} />}
          {mode === "cambio" && (
            <>
              <TextAreaField label="Base B′ (una columna por vector)" value={values.b2} onChange={(val) => setValue("b2", val)} error={b2Error} />
              <TextField label="Coordenadas de un vector en B" value={values.u} onChange={(val) => setValue("u", val)} error={u.ok ? null : u.error} />
            </>
          )}
          {(mode === "aplicacion" || mode === "semejanza") && (
            <>
              <TextAreaField label={mode === "aplicacion" ? "Matriz A de la aplicación (en las bases canónicas)" : "Matriz A"} value={values.a} onChange={(val) => setValue("a", val)} error={mapError} />
              <TextAreaField label={mode === "aplicacion" ? "Base P del espacio de partida" : "Matriz de paso P"} value={values.b1} onChange={(val) => setValue("b1", val)} error={basisError(b1)} />
              {mode === "aplicacion" && <TextAreaField label="Base Q del espacio de llegada" value={values.b2} onChange={(val) => setValue("b2", val)} error={basisError(b2)} />}
            </>
          )}
          {mode === "ortogonal" && (
            <>
              <TextAreaField label="Vectores (uno por columna)" value={values.g} onChange={(val) => setValue("g", val)} error={g.ok ? null : g.error} />
              <TextField label="Vector v" value={values.gv} onChange={(val) => setValue("gv", val)} error={gv.ok ? null : gv.error} />
            </>
          )}
          {mode === "bloques" && (
            <>
              <TextAreaField label="Matriz A" value={values.ba} onChange={(val) => setValue("ba", val)} error={ba.ok ? null : ba.error} />
              <TextAreaField label="Matriz B" value={values.bb} onChange={(val) => setValue("bb", val)} error={bb.ok ? null : bb.error} />
              <div className="grid grid-cols-3 gap-2">
                <NumberField label="Corte filas A" value={values.rc} onChange={(val) => setValue("rc", val)} error={rc.ok ? null : rc.error} />
                <NumberField label="Corte cols. A" value={values.ic} onChange={(val) => setValue("ic", val)} error={ic.ok ? null : ic.error} />
                <NumberField label="Corte cols. B" value={values.cc} onChange={(val) => setValue("cc", val)} error={cc.ok ? null : cc.error} />
              </div>
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <Content
        mode={mode}
        b1={b1.ok && !basisError(b1) ? b1.value : null}
        b2={b2.ok && !b2Error ? b2.value : null}
        a={a.ok ? a.value : null}
        v={v.ok ? v.value : null}
        u={u.ok ? u.value : null}
        g={g.ok ? g.value : null}
        gv={gv.ok ? gv.value : null}
        ba={ba.ok ? ba.value : null}
        bb={bb.ok ? bb.value : null}
        cuts={rc.ok && ic.ok && cc.ok ? [rc.value, ic.value, cc.value] : null}
      />
    </ToolLayout>
  )
}

type ContentProps = {
  mode: Mode
  b1: Matrix | null
  b2: Matrix | null
  a: Matrix | null
  v: Fraction[] | null
  u: Fraction[] | null
  g: Matrix | null
  gv: Fraction[] | null
  ba: Matrix | null
  bb: Matrix | null
  cuts: number[] | null
}

function Content({ mode, b1, b2, a, v, u, g, gv, ba, bb, cuts }: ContentProps) {
  if (mode === "coordenadas") return b1 && v ? <CoordinateResults basis={b1} v={v} /> : <InvalidNotice />
  if (mode === "cambio") return b1 && b2 && u ? <ChangeResults from={b1} to={b2} u={u} /> : <InvalidNotice />
  if (mode === "aplicacion") return a && b1 && b2 ? <MapResults a={a} domain={b1} codomain={b2} /> : <InvalidNotice />
  if (mode === "semejanza") return a && b1 ? <SimilarityResults a={a} p={b1} /> : <InvalidNotice />
  if (mode === "ortogonal") return g && gv ? <OrthogonalResults g={g} v={gv} /> : <InvalidNotice />
  return ba && bb && cuts ? <BlockResults a={ba} b={bb} cuts={cuts} /> : <InvalidNotice />
}

function CoordinateResults({ basis, v }: { basis: Matrix; v: Fraction[] }) {
  const c = coordinates(basis, v)
  const n = basis.length
  return (
    <>
      <ResultCard
        label="Coordenadas [v]_B"
        value={<MathBlock display={false} tex={col(c)} />}
        detail="Los números que combinan los vectores de B para dar v: v = c₁b₁ + … + cₙbₙ."
        statement={<MathBlock tex={`B=${matrixTex(basis)},\\quad v=${col(v)}`} />}
      />
      <MathBlock tex={`v=${c.map((value, i) => `${fractionTex(value)}\\,b_{${i + 1}}`).join("+")},\\qquad B\\,[v]_B=${matrixTex(multiply(basis, c.map((value) => [value])))}=v`} />
      <Steps title="Cómo se calcula">
        <p>Las coordenadas resuelven el sistema B·c = v, es decir, c = B⁻¹v (B es invertible porque sus {n} columnas son independientes).</p>
        <MathBlock tex="[v]_B=B^{-1}v" />
      </Steps>
    </>
  )
}

function ChangeResults({ from, to, u }: { from: Matrix; to: Matrix; u: Fraction[] }) {
  const p = changeOfBasis(from, to)
  const q = changeOfBasis(to, from)
  const converted = multiply(p, u.map((value) => [value])).map((row) => row[0])
  const canonical = multiply(from, u.map((value) => [value])).map((row) => row[0])
  return (
    <>
      <ResultCard
        label="Matriz de cambio de base P_{B→B′}"
        value={<MathBlock display={false} tex={matrixTex(p)} />}
        detail="Sus columnas son las coordenadas en B′ de los vectores de B, y [v]_{B′} = P·[v]_B."
        statement={<MathBlock tex={`P_{B\\to B'}=B'^{-1}B=${matrixTex(to)}^{-1}${matrixTex(from)}`} />}
      />
      <MathBlock tex={`P_{B'\\to B}=P_{B\\to B'}^{-1}=${matrixTex(q)}`} />
      <StatGrid>
        <Stat label="Vector (en la base canónica)" value={<MathBlock display={false} tex={col(canonical)} />} />
        <Stat label="[v]_B" value={<MathBlock display={false} tex={col(u)} />} />
        <Stat label="[v]_{B′} = P·[v]_B" value={<MathBlock display={false} tex={col(converted)} />} />
      </StatGrid>
      <Steps title="Cómo se calcula">
        <MathBlock tex="B\,[v]_B=v=B'\,[v]_{B'}\ \Longrightarrow\ [v]_{B'}=B'^{-1}B\,[v]_B" />
        <MathBlock tex="P_{B'\to B}=P_{B\to B'}^{-1}" />
      </Steps>
    </>
  )
}

function MapResults({ a, domain, codomain }: { a: Matrix; domain: Matrix; codomain: Matrix }) {
  const [m, n] = [a.length, a[0].length]
  if (domain.length !== n) return <InvalidNotice>La base P tiene que ser de {n}×{n}: el espacio de partida tiene dimensión {n} (columnas de A).</InvalidNotice>
  if (codomain.length !== m) return <InvalidNotice>La base Q tiene que ser de {m}×{m}: el espacio de llegada tiene dimensión {m} (filas de A).</InvalidNotice>
  const result = matrixInBases(a, domain, codomain)
  return (
    <>
      <ResultCard
        label="Matriz de la aplicación en las bases P (partida) y Q (llegada)"
        value={<MathBlock display={false} tex={matrixTex(result)} />}
        detail="La columna j son las coordenadas en Q de la imagen del j-ésimo vector de P."
        statement={<MathBlock tex={`A_{P,Q}=Q^{-1}AP,\\qquad A=${matrixTex(a)}`} />}
      />
      <MathBlock tex={`P=${matrixTex(domain)},\\qquad Q=${matrixTex(codomain)}`} />
      <Steps title="Cómo se calcula">
        <MathBlock tex="[f(x)]_Q=A_{P,Q}\,[x]_P,\qquad A_{P,Q}=Q^{-1}\,A\,P" />
        <p>Con P y Q las bases canónicas sale la propia A; si A es cuadrada y P = Q, es la matriz semejante P⁻¹AP.</p>
      </Steps>
    </>
  )
}

function SimilarityResults({ a, p }: { a: Matrix; p: Matrix }) {
  if (a.length !== a[0].length) return <InvalidNotice>A tiene que ser cuadrada.</InvalidNotice>
  if (p.length !== a.length) return <InvalidNotice>P tiene que ser de {a.length}×{a.length}.</InvalidNotice>
  const s = similar(a, p)
  const trace = (m: Matrix) => m.reduce((sum, row, i) => ({ n: sum.n * row[i].d + row[i].n * sum.d, d: sum.d * row[i].d }), { n: BigInt(0), d: BigInt(1) })
  const diagonal = s.every((row, i) => row.every((value, j) => i === j || isZero(value)))
  const [detA, detS] = [determinant(a).value, determinant(s).value]
  const [polyA, polyS] = [polynomialTex(characteristicPolynomial(a)), polynomialTex(characteristicPolynomial(s))]
  return (
    <>
      <ResultCard
        label="Matriz semejante A′ = P⁻¹AP (la misma aplicación en la base de las columnas de P)"
        value={<MathBlock display={false} tex={matrixTex(s)} />}
        detail={diagonal ? "A′ es diagonal: las columnas de P son vectores propios de A (A diagonaliza)." : "A′ no es diagonal: las columnas de P no son una base de vectores propios."}
        statement={<MathBlock tex={`A=${matrixTex(a)},\\quad P=${matrixTex(p)}`} />}
      />
      <DataTable
        caption="Lo que comparten las matrices semejantes"
        columns={["Invariante", "A", "A′"]}
        rows={[
          { key: "trace", cells: ["Traza", <MathBlock key="a" display={false} tex={fractionTex(normalize(trace(a)))} />, <MathBlock key="b" display={false} tex={fractionTex(normalize(trace(s)))} />] },
          { key: "det", cells: ["Determinante", <MathBlock key="a" display={false} tex={fractionTex(detA)} />, <MathBlock key="b" display={false} tex={fractionTex(detS)} />] },
          { key: "poly", cells: ["Polinomio característico", <MathBlock key="a" display={false} tex={polyA} />, <MathBlock key="b" display={false} tex={polyS} />] },
        ]}
      />
      <Steps title="Cómo se calcula">
        <MathBlock tex="A'=P^{-1}AP,\qquad \det A'=\det A,\qquad \operatorname{tr}A'=\operatorname{tr}A,\qquad p_{A'}=p_A" />
        <p>Si las columnas de P son vectores propios de A, A′ es la diagonal de los valores propios (diagonalización).</p>
      </Steps>
    </>
  )
}

const normalize = (value: Fraction): Fraction => {
  let [x, y] = [value.n < BigInt(0) ? -value.n : value.n, value.d]
  while (y !== BigInt(0)) [x, y] = [y, x % y]
  return { n: value.n / x, d: value.d / x }
}

function OrthogonalResults({ g, v }: { g: Matrix; v: Fraction[] }) {
  const vectors = g[0].map((_, j) => g.map((row) => row[j]))
  const result = orthogonalize(vectors)
  if (!result.ok) return <ResultCard label="Gram-Schmidt" value="No se puede" detail={result.error} />
  const coords = orthogonalCoordinates(result.steps, v)
  return (
    <>
      <ResultCard
        label="Base ortogonal {u₁, …, uₙ} (sin normalizar, con fracciones exactas)"
        value={<MathBlock display={false} tex={`\\{${result.steps.map((step) => col(step.vector)).join(",\\ ")}\\}`} />}
        detail="Para normalizar, divide cada uᵢ entre √⟨uᵢ,uᵢ⟩."
        statement={<MathBlock tex={`u_i=v_i-\\sum_{j<i}\\frac{\\langle v_i,u_j\\rangle}{\\langle u_j,u_j\\rangle}u_j`} />}
      />
      <DataTable
        caption="Normas y coordenadas de v en la base ortogonal: cᵢ = ⟨v, uᵢ⟩ / ⟨uᵢ, uᵢ⟩"
        columns={["i", "⟨uᵢ,uᵢ⟩", "⟨v,uᵢ⟩", "cᵢ"]}
        rows={result.steps.map((step, i) => ({
          key: i,
          cells: [i + 1, <MathBlock key="n" display={false} tex={fractionTex(step.normSquared)} />, <MathBlock key="p" display={false} tex={fractionTex(innerProduct(v, step.vector))} />, <MathBlock key="c" display={false} tex={fractionTex(coords[i])} />],
        }))}
      />
      <MathBlock tex={`[v]_{U}=${col(coords)},\\qquad v=${coords.map((c, i) => `${fractionTex(c)}\\,u_{${i + 1}}`).join("+")}`} />
      <Steps title="Por qué no hace falta resolver un sistema">
        <p>Con una base ortogonal, ⟨v, uᵢ⟩ = cᵢ⟨uᵢ, uᵢ⟩, así que cada coordenada sale con un producto escalar. Con la ortonormal, cᵢ = ⟨v, eᵢ⟩ directamente.</p>
        <MathBlock tex="v=\sum_i\frac{\langle v,u_i\rangle}{\langle u_i,u_i\rangle}\,u_i" />
      </Steps>
    </>
  )
}

function BlockResults({ a, b, cuts }: { a: Matrix; b: Matrix; cuts: number[] }) {
  const result = blockProduct(a, b, cuts[0], cuts[1], cuts[2])
  if (!result.ok) return <InvalidNotice>{result.error}</InvalidNotice>
  const { blocksA, blocksB, blocksC, joined, equal } = result
  const grid = (blocks: Matrix[][], name: string) => `\\begin{pmatrix}${blocks.map((row, i) => row.map((_, j) => `${name}_{${i + 1}${j + 1}}`).join("&")).join("\\\\")}\\end{pmatrix}`
  return (
    <>
      <ResultCard
        label="AB calculado por bloques"
        value={<MathBlock display={false} tex={matrixTex(joined)} />}
        detail={equal ? "Coincide con el producto de las matrices enteras (comprobado exactamente)." : "No coincide con el producto directo."}
        statement={<MathBlock tex={`\\begin{pmatrix}A_{11}&A_{12}\\\\A_{21}&A_{22}\\end{pmatrix}\\begin{pmatrix}B_{11}&B_{12}\\\\B_{21}&B_{22}\\end{pmatrix}=\\begin{pmatrix}A_{11}B_{11}+A_{12}B_{21}&A_{11}B_{12}+A_{12}B_{22}\\\\A_{21}B_{11}+A_{22}B_{21}&A_{21}B_{12}+A_{22}B_{22}\\end{pmatrix}`} />}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <MathBlock tex={`A=${grid(blocksA, "A")}`} />
        <MathBlock tex={`B=${grid(blocksB, "B")}`} />
      </div>
      <DataTable
        caption="Bloques de A y B"
        columns={["Bloque", "Valor"]}
        rows={[
          ...blocksA.flatMap((row, i) => row.map((block, j) => ({ key: `A${i}${j}`, cells: [`A${i + 1}${j + 1}`, <MathBlock key="m" display={false} tex={matrixTex(block)} />] }))),
          ...blocksB.flatMap((row, i) => row.map((block, j) => ({ key: `B${i}${j}`, cells: [`B${i + 1}${j + 1}`, <MathBlock key="m" display={false} tex={matrixTex(block)} />] }))),
        ]}
      />
      <DataTable
        caption="Bloques del producto: C_ij = A_i1·B_1j + A_i2·B_2j"
        columns={["Bloque", "Valor"]}
        rows={blocksC.flatMap((row, i) => row.map((block, j) => ({ key: `C${i}${j}`, cells: [`C${i + 1}${j + 1}`, <MathBlock key="m" display={false} tex={matrixTex(block)} />] })))}
      />
      <Steps title="Cuándo se puede">
        <p>Se puede multiplicar por bloques si las columnas de A se parten igual que las filas de B; cada bloque del resultado es una suma de productos de bloques, como si fueran números.</p>
      </Steps>
    </>
  )
}

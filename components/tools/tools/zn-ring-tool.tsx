"use client"

import { useMemo } from "react"
import { DataTable } from "@/components/tools/data-table"
import { EuclidTable } from "@/components/tools/euclid-table"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { modInverse } from "@/lib/tools/discrete/modular"
import {
  cayleyTables,
  chineseIsomorphism,
  divisors,
  factorize,
  MAX_CAYLEY,
  MAX_CHINESE,
  MAX_N,
  primePowerTex,
  znElement,
  znStructure,
  type ChineseIsomorphism,
  type ZnStructure,
} from "@/lib/tools/algebra/zn"

const VIEWS = [
  { value: "estructura", label: "Estructura: unidades, ideales…" },
  { value: "tablas", label: "Tablas de Cayley" },
  { value: "chino", label: "Isomorfismo chino ℤ/mkℤ ≅ ℤ/mℤ × ℤ/kℤ" },
] as const

type View = (typeof VIEWS)[number]["value"]

const DEFAULTS = { vista: "estructura", n: "12", a: "8", m: "3", k: "4" }

function parseCount(text: string, name: string, min: number, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un número entero positivo.` }
  const value = Number(clean)
  if (value < min) return { ok: false, error: `${name} tiene que ser al menos ${min}.` }
  if (value > max) return { ok: false, error: `${name} no puede pasar de ${max}.` }
  return { ok: true, value }
}

const ring = (n: number | string) => `\\mathbb{Z}/${n}\\mathbb{Z}`

function listText(values: number[], max = 40) {
  if (values.length === 0) return "ninguno"
  return values.length > max ? `${values.slice(0, max).join(", ")}… (${values.length} en total)` : values.join(", ")
}

export function ZnRingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view: View = VIEWS.some((item) => item.value === values.vista) ? (values.vista as View) : "estructura"
  const limit = view === "tablas" ? MAX_CAYLEY : MAX_N
  const n = parseCount(values.n, "n", 2, limit)
  const m = parseCount(values.m, "m", 2, MAX_CHINESE)
  const k = parseCount(values.k, "k", 2, MAX_CHINESE)
  const a = values.a.trim() === "" ? null : /^[+\-−]?\d+$/.test(values.a.trim()) ? Number(values.a.trim().replace("−", "-")) : NaN
  const product = m.ok && k.ok ? m.value * k.value : 0
  const productError = product > MAX_CHINESE ? `m·k = ${product}: el máximo es ${MAX_CHINESE}.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué ver" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view !== "chino" ? (
            <NumberField
              label="n"
              value={values.n}
              onChange={(v) => setValue("n", v)}
              error={n.ok ? null : n.error}
              hint={view === "tablas" ? `Hasta ${MAX_CAYLEY} para que las tablas quepan.` : `Entero de 2 a ${MAX_N}.`}
            />
          ) : (
            <>
              <NumberField label="m" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} />
              <NumberField label="k" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? productError : k.error} hint="El anillo es ℤ/(m·k)ℤ." />
            </>
          )}
          {view === "estructura" && (
            <NumberField
              label="Un elemento a (opcional)"
              value={values.a}
              onChange={(v) => setValue("a", v)}
              error={Number.isNaN(a) ? "a tiene que ser un entero." : null}
              hint="Dice si es unidad, divisor de cero, nilpotente o idempotente y da su inverso con Euclides."
            />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "estructura" && n.ok && !Number.isNaN(a) ? (
        <StructureResults n={n.value} a={a} />
      ) : view === "tablas" && n.ok ? (
        <CayleyResults n={n.value} />
      ) : view === "chino" && m.ok && k.ok && !productError ? (
        <ChineseResults iso={chineseIsomorphism(m.value, k.value)} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function StructureResults({ n, a }: { n: number; a: number | null }) {
  const s = useMemo(() => znStructure(n), [n])
  const factors = s.factors
  const kind = s.isField ? "Cuerpo" : "Anillo con divisores de cero"
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${ring(n)}\\ \\ (n=${primePowerTex(factors)})`} />}
        label="Tipo de anillo"
        value={kind}
        detail={
          s.isField
            ? `n = ${n} es primo: todo elemento no nulo es una unidad, así que es un cuerpo (y un dominio de integridad). Característica ${n}.`
            : `n = ${n} no es primo: hay ${s.zeroDivisors.length} divisores de cero, así que no es dominio de integridad (ni cuerpo). Característica ${n}.`
        }
      />
      <StatGrid>
        <Stat label="Unidades φ(n)" value={s.phi} />
        <Stat label="Divisores de cero" value={s.zeroDivisors.length} />
        <Stat label="Nilpotentes" value={s.nilpotents.length} />
        <Stat label="Idempotentes" value={s.idempotents.length} />
        <Stat label="Ideales" value={s.ideals.length} />
        <Stat label="Característica" value={n} />
      </StatGrid>
      {a !== null && <ElementCard n={n} a={a} />}
      <DataTable
        caption="Clasificación de los elementos de ℤ/nℤ"
        columns={["Conjunto", "Cuántos", "Elementos"]}
        rows={[
          { key: "u", cells: ["Unidades (mcd(a, n) = 1)", s.units.length, <span key="u" className="block text-left break-words">{listText(s.units)}</span>] },
          { key: "z", cells: ["Divisores de cero (a ≠ 0, mcd > 1)", s.zeroDivisors.length, <span key="z" className="block text-left break-words">{listText(s.zeroDivisors)}</span>] },
          { key: "n", cells: ["Nilpotentes (aᵏ = 0)", s.nilpotents.length, <span key="n" className="block text-left break-words">{listText(s.nilpotents)}</span>] },
          { key: "i", cells: ["Idempotentes (a² = a)", s.idempotents.length, <span key="i" className="block text-left break-words">{listText(s.idempotents)}</span>] },
        ]}
      />
      <DataTable
        caption="Ideales de ℤ/nℤ: uno por cada divisor d de n, (d) = dℤ/nℤ. Primo y maximal coinciden: (d) lo es si y solo si d es primo"
        columns={["Ideal", "Elementos", "Cuántos", "Cociente", "Primo / maximal"]}
        rows={s.ideals.map((ideal) => ({
          key: ideal.generator,
          cells: [
            ideal.generator === n ? `(${n}) = (0)` : ideal.generator === 1 ? "(1) = todo" : `(${ideal.generator})`,
            <span key="e" className="block text-left break-words">{ideal.elements ? ideal.elements.join(", ") : `los múltiplos de ${ideal.generator}`}</span>,
            ideal.size,
            `ℤ/${ideal.generator}ℤ`,
            ideal.prime ? "sí" : "no",
          ],
        }))}
      />
      {s.ideals.length <= 24 && <IdealLattice s={s} />}
      <Steps title="Cómo se hace a mano">
        <p>
          a es <strong>unidad</strong> si y solo si mcd(a, n) = 1 (Bézout), y entonces su inverso sale de Euclides extendido. Si mcd(a, n) = g &gt; 1, a es un{" "}
          <strong>divisor de cero</strong>: a·(n/g) ≡ 0 con n/g ≢ 0. Hay φ(n) unidades y n − φ(n) − 1 divisores de cero.
        </p>
        <p>
          a es <strong>nilpotente</strong> si todo primo que divide a n divide a a, y hay n/rad(n) (rad(n) = producto de los primos). a es{" "}
          <strong>idempotente</strong> si a² ≡ a: hay 2^ω(n), con ω(n) el número de primos distintos (por el teorema chino, ℤ/n ≅ ∏ ℤ/pᵉ y cada factor solo tiene el 0 y
          el 1).
        </p>
        <p>
          Los <strong>ideales</strong> de ℤ/nℤ son los subgrupos aditivos, uno por divisor d de n: (d) = {"{"}0, d, 2d, …{"}"} con n/d elementos, y (d) ⊆ (e) si y solo si e | d. El
          cociente (ℤ/nℤ)/(d) es ℤ/dℤ, que es un cuerpo cuando d es primo.
        </p>
      </Steps>
    </>
  )
}

function ElementCard({ n, a }: { n: number; a: number }) {
  const element = znElement(a, n)
  const inverse = modInverse(BigInt(element.a), BigInt(n))
  const traits = [
    element.isUnit ? "unidad" : element.isZeroDivisor ? "divisor de cero" : "cero",
    element.isNilpotent ? (element.a === 0 ? null : `nilpotente (a${element.nilpotencyIndex === 2 ? "²" : `^${element.nilpotencyIndex}`} = 0)`) : null,
    element.isIdempotent ? "idempotente" : null,
  ].filter(Boolean)
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">
        El elemento a = {element.a} en ℤ/{n}ℤ: {traits.join(", ")}
      </h2>
      <StatGrid>
        <Stat label="mcd(a, n)" value={element.gcd} />
        <Stat label="Orden aditivo" value={element.additiveOrder} />
        <Stat label="Orden en las unidades" value={element.multiplicativeOrder ?? "—"} />
      </StatGrid>
      {inverse.ok && inverse.value.inverse !== null ? (
        <>
          <p className="text-sm">
            Inverso: <strong>a⁻¹ = {inverse.value.inverse.toString()}</strong>, porque {element.a}·{inverse.value.inverse.toString()} ={" "}
            {(BigInt(element.a) * inverse.value.inverse).toString()} ≡ 1 (mod {n}).
          </p>
          <EuclidTable euclid={inverse.value.euclid} caption={`Euclides extendido para (a, n) = (${element.a}, ${n})`} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {element.a === 0 ? "El 0 no tiene inverso." : `No tiene inverso: mcd(${element.a}, ${n}) = ${element.gcd} ≠ 1.`}
          {element.annihilator !== null && ` Es divisor de cero: ${element.a}·${element.annihilator} = ${element.a * element.annihilator} ≡ 0 (mod ${n}) con ${element.annihilator} ≢ 0.`}
          {element.nilpotencyIndex !== null && element.a !== 0 && ` Además es nilpotente de índice ${element.nilpotencyIndex}.`}
        </p>
      )}
    </div>
  )
}

const Ω = (d: number) => factorize(d).reduce((total, f) => total + f.e, 0)

// Retículo de ideales: (d) ⊆ (e) si e | d. Arriba (1) = ℤ/nℤ y abajo (n) = (0); cada arista añade un primo.
function IdealLattice({ s }: { s: ZnStructure }) {
  const levels = new Map<number, number[]>()
  for (const { generator } of s.ideals) {
    const level = Ω(generator)
    levels.set(level, [...(levels.get(level) ?? []), generator])
  }
  const depth = Math.max(...levels.keys())
  const edges = s.ideals.flatMap(({ generator: d }) =>
    s.factors
      .filter(({ p }) => d % p === 0)
      .map(({ p }) => ({ from: d, to: d / p })),
  )
  return (
    <ToolFigure caption="Retículo de ideales de ℤ/nℤ. Cada línea baja de (e) a (d) cuando d = e·p con p primo: (d) ⊂ (e). Arriba, el anillo entero; abajo, el ideal cero.">
      {({ width, compact }) => {
        const row = compact ? 52 : 64
        const height = depth * row + 44
        const position = (d: number) => {
          const level = Ω(d)
          const siblings = levels.get(level)!
          const index = siblings.indexOf(d)
          return { x: ((index + 1) * width) / (siblings.length + 1), y: 22 + level * row }
        }
        return (
          <svg width={width} height={height} role="img" aria-label="Retículo de ideales de ℤ/nℤ" className="block">
            {edges.map(({ from, to }) => {
              const a = position(from)
              const b = position(to)
              return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeOpacity={0.35} />
            })}
            {s.ideals.map(({ generator: d }) => {
              const { x, y } = position(d)
              const label = `(${d})`
              const w = label.length * 8 + 12
              return (
                <g key={d}>
                  <rect x={x - w / 2} y={y - 12} width={w} height={24} rx={6} className="fill-card stroke-foreground/40" />
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={12} className="fill-foreground">
                    {label}
                  </text>
                </g>
              )
            })}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

function CayleyResults({ n }: { n: number }) {
  const { add, mul } = useMemo(() => cayleyTables(n), [n])
  const s = useMemo(() => znStructure(n), [n])
  const head = (symbol: string) => [symbol, ...Array.from({ length: n }, (_, i) => String(i))]
  const unitSet = new Set(s.units)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={ring(n)} />}
        label="Elementos"
        value={`0, 1, …, ${n - 1}`}
        detail={`Suma y producto módulo ${n}. En la tabla del producto, las filas resaltadas son las unidades (${listText(s.units, 16)}).`}
      />
      <DataTable
        caption={`Tabla de la suma en ℤ/${n}ℤ`}
        columns={head("+")}
        rows={add.map((row, a) => ({ key: a, cells: [String(a), ...row.map(String)] }))}
      />
      <DataTable
        caption={`Tabla del producto en ℤ/${n}ℤ (resaltadas, las unidades; los 0 fuera de la fila y la columna del 0 delatan los divisores de cero)`}
        columns={head("·")}
        rows={mul.map((row, a) => ({ key: a, highlighted: unitSet.has(a), cells: [String(a), ...row.map(String)] }))}
      />
      <Steps title="Cómo leer las tablas">
        <p>
          La fila a y la columna b dan a + b o a·b módulo n. En la tabla del producto, una fila con un 1 es la de una unidad (y el 1 está en la columna de su
          inverso); una fila con algún 0 fuera del 0·b es la de un divisor de cero. Si n es primo, el 0 solo aparece en la fila y la columna del 0: es un cuerpo.
        </p>
        <p>
          En la tabla de la suma, cada fila contiene los elementos de un subgrupo cíclico trasladado: los ideales son los subgrupos que generan los divisores de n
          {divisors(n).length > 2 ? "." : " (con n primo solo hay dos: el 0 y el total)."}
        </p>
      </Steps>
    </>
  )
}

function ChineseResults({ iso }: { iso: ChineseIsomorphism }) {
  const { m, k, product } = iso
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${ring(product)}\\ \\overset{?}{\\cong}\\ ${ring(m)}\\times ${ring(k)}`} />}
        label="¿Son isomorfos?"
        value={iso.coprime ? "Sí" : "No"}
        detail={
          iso.coprime
            ? `mcd(${m}, ${k}) = 1: la aplicación x ↦ (x mod ${m}, x mod ${k}) es un isomorfismo de anillos.`
            : `mcd(${m}, ${k}) = ${iso.gcd} ≠ 1: x ↦ (x mod ${m}, x mod ${k}) es un homomorfismo pero no es inyectivo (${iso.kernelWitness} ↦ (0, 0)), y su imagen solo tiene mcm = ${iso.imageSize} elementos de ${product}.`
        }
      />
      <StatGrid>
        <Stat label="Elementos de ℤ/mkℤ" value={product} />
        <Stat label="mcd(m, k)" value={iso.gcd} />
        <Stat label="Pares distintos alcanzados" value={iso.imageSize} />
        {iso.idempotents && <Stat label="e₁, e₂" value={`${iso.idempotents.e1}, ${iso.idempotents.e2}`} />}
      </StatGrid>
      <DataTable
        caption={`La aplicación x ↦ (x mod ${m}, x mod ${k})${iso.coprime ? ": cada par aparece una sola vez (biyectiva)" : `: cada par aparece ${iso.gcd} veces`}`}
        columns={["x en ℤ/mkℤ", `x mod ${m}`, `x mod ${k}`]}
        rows={iso.rows.map((row) => ({ key: row.x, highlighted: row.x === iso.kernelWitness, cells: [String(row.x), String(row.r), String(row.s)] }))}
        moreLabel={`Ver los ${product} elementos`}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          La aplicación φ(x) = (x mod m, x mod k) respeta la suma y el producto, y su núcleo es mcm(m, k)·ℤ/mkℤ. Es inyectiva si y solo si mcm(m, k) = m·k, es decir, si
          m y k son primos entre sí; entonces, como los dos anillos tienen m·k elementos, también es sobreyectiva.
        </p>
        {iso.idempotents ? (
          <p>
            La inversa se construye con los idempotentes e₁ = {iso.idempotents.e1} (e₁ ≡ 1 mod {m}, e₁ ≡ 0 mod {k}) y e₂ = {iso.idempotents.e2} (e₂ ≡ 0 mod {m}, e₂ ≡ 1 mod{" "}
            {k}): φ⁻¹(r, s) = r·e₁ + s·e₂ (mod {product}). Cumplen e₁ + e₂ ≡ 1 y e₁·e₂ ≡ 0.
          </p>
        ) : (
          <p>Sin módulos coprimos no hay inversa, y ℤ/mkℤ ni siquiera es isomorfo a ℤ/mℤ × ℤ/kℤ como grupo aditivo: el producto no tiene elementos de orden mk.</p>
        )}
      </Steps>
    </>
  )
}

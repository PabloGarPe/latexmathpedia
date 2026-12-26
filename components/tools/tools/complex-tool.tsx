"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import {
  add,
  argument,
  clean,
  conjugate,
  div,
  isZero,
  MAX_POWER,
  MAX_ROOTS,
  modulus,
  mul,
  parseComplex,
  piMultiple,
  power,
  roots,
  sub,
  type Complex,
} from "@/lib/tools/numeric/complex"

const DEFAULTS = { z: "1+i", w: "2-3i", n: "8", k: "3" }

// a + bi en TeX, con los casos «i», «−i», «3» y «−2i» sin ceros ni unos de más.
function complexTex(value: Complex): string {
  const { re, im } = clean(value)
  const imag = Math.abs(im) === 1 ? "i" : `${texNumber(Math.abs(im))}i`
  if (im === 0) return texNumber(re)
  if (re === 0) return `${im < 0 ? "-" : ""}${imag}`
  return `${texNumber(re)}${im < 0 ? "-" : "+"}${imag}`
}
const complexText = (value: Complex) => complexTex(value).replace(/\{,\}/g, ",")

function angleTex(theta: number): string {
  const multiple = piMultiple(theta)
  if (!multiple) return texNumber(theta)
  const { p, q } = multiple
  if (p === 0) return "0"
  const sign = p < 0 ? "-" : ""
  const top = Math.abs(p) === 1 ? "\\pi" : `${Math.abs(p)}\\pi`
  return q === 1 ? `${sign}${top}` : `${sign}\\frac{${top}}{${q}}`
}

function polarTex(value: Complex): string {
  if (isZero(value)) return "0"
  const r = modulus(value)
  const theta = argument(value)
  const radius = Math.abs(r - Math.round(r)) < 1e-12 ? String(Math.round(r)) : texNumber(r)
  return `${radius}\\left(\\cos ${angleTex(theta)}+i\\,\\sin ${angleTex(theta)}\\right)`
}

function parseInteger(text: string, min: number, max: number, name: string): { ok: true; value: number } | { ok: false; error: string } {
  const value = parseNumber(text)
  if (value == null || !Number.isInteger(value)) return { ok: false, error: `${name} tiene que ser un entero.` }
  if (value < min || value > max) return { ok: false, error: `${name} tiene que estar entre ${min} y ${max}.` }
  return { ok: true, value }
}

export function ComplexTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const z = parseComplex(values.z, "z")
  const w = parseComplex(values.w, "w")
  const n = parseInteger(values.n, -MAX_POWER, MAX_POWER, "El exponente")
  const k = parseInteger(values.k, 1, MAX_ROOTS, "El índice de la raíz")
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="z" value={values.z} onChange={(v) => setValue("z", v)} error={z.ok ? null : z.error} hint="Por ejemplo 3+4i, -2i, 1/2-i o 2,5. Vale i o j." />
          <TextField label="w" value={values.w} onChange={(v) => setValue("w", v)} error={w.ok ? null : w.error} />
          <NumberField label="Potencia n (zⁿ)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint="Entero; con n negativo se usa el inverso." />
          <NumberField label="Raíces k-ésimas de z" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} hint={`Entero de 1 a ${MAX_ROOTS}.`} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {z.ok && w.ok && n.ok && k.ok ? <Results z={z.value} w={w.value} exponent={n.value} rootIndex={k.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ z, w, exponent, rootIndex }: { z: Complex; w: Complex; exponent: number; rootIndex: number }) {
  const zero = isZero(z)
  const product = mul(z, w)
  const quotient = div(z, w)
  const powered = power(z, exponent)
  const rootList = roots(z, rootIndex) ?? []
  const theta = argument(z)
  const row = (key: string, label: string, value: Complex | null, note = "no existe") => ({
    key,
    cells: [label, value ? <MathBlock key={key} display={false} tex={complexTex(value)} /> : note],
  })
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`z=${complexTex(z)},\\qquad w=${complexTex(w)}`} />}
        label="z en forma polar"
        value={<MathBlock display={false} tex={`z=${polarTex(z)}`} />}
        detail={zero ? "El cero no tiene argumento." : `Argumento principal en (−π, π]: ${formatNumber(theta)} rad = ${formatNumber((theta * 180) / Math.PI)}°.`}
      />
      <StatGrid>
        <Stat label="Re z" value={formatNumber(clean(z).re)} />
        <Stat label="Im z" value={formatNumber(clean(z).im)} />
        <Stat label="|z|" value={<MathBlock display={false} tex={texNumber(modulus(z))} />} />
        <Stat label="arg z" value={zero ? "—" : <MathBlock display={false} tex={angleTex(theta)} />} />
      </StatGrid>
      <ArgandDiagram points={[{ value: z, label: "z", kind: "z" }, { value: w, label: "w", kind: "w" }, ...rootList.map((value, index) => ({ value, label: `r${index}`, kind: "root" as const }))]} />
      <DataTable
        caption="Operaciones con z y w"
        columns={["Operación", "Resultado"]}
        rows={[
          row("sum", "z + w", add(z, w)),
          row("dif", "z − w", sub(z, w)),
          { ...row("prod", "z · w", product), highlighted: true },
          row("quo", "z / w", quotient, "no existe (w = 0)"),
          row("conj", "z̄ (conjugado)", conjugate(z)),
          row("inv", "1 / z", div({ re: 1, im: 0 }, z), "no existe (z = 0)"),
          row("pow", `z^${exponent}`, powered, "no existe (z = 0 y n < 0)"),
        ]}
      />
      <DataTable
        caption={rootIndex === 1 ? "La raíz primera de z es el propio z" : `Las ${rootList.length} raíces ${rootIndex}-ésimas de z`}
        columns={["k", "Binómica", "Módulo", "Argumento (rad)"]}
        rows={rootList.map((root, index) => ({
          key: index,
          cells: [String(index), <MathBlock key={index} display={false} tex={complexTex(root)} />, formatNumber(modulus(root)), isZero(root) ? "—" : formatNumber(argument(root))],
        }))}
        moreLabel={`Ver las ${rootList.length} raíces`}
      />
      <Steps title="Cómo se calculan">
        <p>
          El producto es (a+bi)(c+di) = (ac−bd) + (ad+bc)i. Para el cociente se multiplica numerador y denominador por el conjugado del denominador:
          z/w = z·w̄ / |w|².
        </p>
        <p>
          En forma polar los módulos se multiplican y los argumentos se suman. De ahí la fórmula de De Moivre, zⁿ = rⁿ(cos nθ + i sen nθ), y las raíces: las k raíces
          k-ésimas de z = r·cis θ son ᵏ√r·cis((θ + 2πm)/k) con m = 0, …, k−1, repartidas sobre una circunferencia en los vértices de un polígono regular. Para z = {complexText(z)}
          hay {rootList.length} {rootList.length === 1 ? "raíz" : "raíces"} con módulo {formatNumber(rootList[0] ? modulus(rootList[0]) : 0)}.
        </p>
      </Steps>
    </>
  )
}

type Point = { value: Complex; label: string; kind: "z" | "w" | "root" }
const M = { left: 40, right: 14, top: 14, bottom: 28 }
const format = (value: number) => String(Number(value.toPrecision(3))).replace(".", ",")
const KIND_CLASS = {
  z: "fill-primary stroke-primary",
  w: "fill-orange-500 stroke-orange-500",
  root: "fill-background stroke-muted-foreground",
} as const

// Plano de Argand con la misma escala en los dos ejes: z, w y las raíces k-ésimas de z.
function ArgandDiagram({ points }: { points: Point[] }) {
  const extent = Math.max(1, ...points.flatMap((point) => [Math.abs(point.value.re), Math.abs(point.value.im)])) * 1.2
  return (
    <ToolFigure caption="Plano complejo: z en azul, w en naranja y las raíces de z como círculos huecos." captionHidden>
      {({ width: W, compact }) => {
        const side = Math.min(W, compact ? 280 : 380)
        const H = side
        const innerW = W - M.left - M.right
        const innerH = H - M.top - M.bottom
        const unit = Math.min(innerW, innerH) / (2 * extent)
        const cx = M.left + innerW / 2
        const cy = M.top + innerH / 2
        const x = (value: number) => cx + value * unit
        const y = (value: number) => cy - value * unit
        const ticks = niceTicks(-extent, extent, tickCount(5, compact)).filter((tick) => Math.abs(tick) < extent && tick !== 0)
        const radii = new Set(points.filter((point) => point.kind === "root").map((point) => Math.hypot(point.value.re, point.value.im)))
        return (
          <svg width={W} height={H} role="img" aria-label="Plano complejo con z, w y las raíces de z" className="block max-w-full">
            <title>Plano complejo con z, w y las raíces de z</title>
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={x(tick)} x2={x(tick)} y1={M.top} y2={M.top + innerH} className="stroke-border/50" />
                <line x1={M.left} x2={M.left + innerW} y1={y(tick)} y2={y(tick)} className="stroke-border/50" />
                <text x={x(tick)} y={cy + 14} textAnchor="middle" className="fill-muted-foreground" fontSize="11">{format(tick)}</text>
                <text x={cx - 5} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="11">{format(tick)}i</text>
              </g>
            ))}
            <line x1={M.left} x2={M.left + innerW} y1={cy} y2={cy} className="stroke-muted-foreground/70" />
            <line x1={cx} x2={cx} y1={M.top} y2={M.top + innerH} className="stroke-muted-foreground/70" />
            {[...radii].filter((r) => r > 0).map((r) => (
              <circle key={r} cx={cx} cy={cy} r={r * unit} fill="none" strokeDasharray="4 4" className="stroke-border" />
            ))}
            {points.filter((point) => point.kind !== "root").map((point) => (
              <line key={`v-${point.label}`} x1={cx} y1={cy} x2={x(point.value.re)} y2={y(point.value.im)} strokeWidth="1.5" className={point.kind === "z" ? "stroke-primary/60" : "stroke-orange-500/60"} />
            ))}
            {points.map((point) => (
              <g key={point.label}>
                <circle cx={x(point.value.re)} cy={y(point.value.im)} r={point.kind === "root" ? 4 : 5} strokeWidth="2" className={KIND_CLASS[point.kind]} />
                {point.kind !== "root" && (
                  <text x={x(point.value.re) + 8} y={y(point.value.im) - 8} className="fill-foreground" fontSize="13" fontWeight="600">{point.label}</text>
                )}
              </g>
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

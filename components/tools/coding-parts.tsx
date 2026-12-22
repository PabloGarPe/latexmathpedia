import { Cells } from "@/components/tools/crypto-parts"
import { fieldLegend } from "@/lib/tools/coding/field"
import { polyText, type Field, type Poly } from "@/lib/tools/algebra/poly-ring"
import type { Word } from "@/lib/tools/coding/words"
import { superscript } from "@/lib/tools/crypto/gf"

// Piezas comunes de las herramientas de códigos correctores.

export const paramsTex = (n: number, k: number, d: number | string | null, q: number) => `[${n},\\,${k}${d === null ? "" : `,\\,${d}`}]_{${q}}`

// W(X) = 1 + 7X³ + …
export function weightTex(counts: bigint[]): string {
  const terms = counts.flatMap((c, i) => (c ? [`${i > 0 && c === BigInt(1) ? "" : c}${i === 0 ? "" : i === 1 ? "X" : `X^{${i}}`}`] : []))
  return terms.join("+")
}

export function FieldLegend({ q }: { q: number }) {
  const legend = fieldLegend(q)
  return legend && <p className="text-xs text-muted-foreground">Los elementos de 𝔽{q} se escriben con números: {legend}.</p>
}

// Una palabra en casillas, con las posiciones de `error` distintas de cero en rojo (o en verde con `fixed`).
export function WordCells({ word, error, label, fixed = false }: { word: Word; error?: Word; label: string; fixed?: boolean }) {
  const positions = error?.flatMap((c, i) => (c ? [i] : [])) ?? []
  return <Cells label={label} values={word} wrong={fixed ? [] : positions} marked={fixed ? positions : []} />
}

export function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

// Un polinomio como texto («X³ + X + 1»), que solo se parte entre términos.
export function PolyLine({ field, poly }: { field: Field<number>; poly: Poly<number> }) {
  const text = polyText(field, poly, "X").replace(/\^(\d+)/g, (_, k: string) => superscript(Number(k)))
  return <span className="font-mono text-sm">{text}</span>
}

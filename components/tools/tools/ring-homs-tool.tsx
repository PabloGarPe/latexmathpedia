"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { correspondence, MAX_M, MAX_N, ringHoms, type RingHom } from "@/lib/tools/algebra/zn-homs"

const DEFAULTS = { n: "12", m: "6", e: "" }

function parseCount(text: string, name: string, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un entero positivo.` }
  const value = Number(clean)
  if (value < 1) return { ok: false, error: `${name} tiene que ser al menos 1.` }
  if (value > max) return { ok: false, error: `${name} no puede pasar de ${max}.` }
  return { ok: true, value }
}

const Zn = (n: number) => `\\mathbb{Z}/${n}\\mathbb{Z}`

export function RingHomsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const n = parseCount(values.n, "n", MAX_N)
  const m = parseCount(values.m, "m", MAX_M)
  const e = values.e.trim() === "" ? null : /^\d+$/.test(values.e.trim()) ? Number(values.e.trim()) : NaN
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="n (el dominio ℤ/nℤ)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint={`Hasta ${MAX_N}.`} />
          <NumberField label="m (el codominio ℤ/mℤ)" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} hint={`Hasta ${MAX_M}.`} />
          <NumberField
            label="Detallar el homomorfismo f(1) = e (opcional)"
            value={values.e}
            onChange={(v) => setValue("e", v)}
            error={Number.isNaN(e) ? "e tiene que ser un entero." : null}
            hint="Sin valor se detalla el unitario (e = 1) si existe, y si no el primero que no sea cero."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && m.ok && !Number.isNaN(e) ? <Results n={n.value} m={m.value} e={e} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ n, m, e }: { n: number; m: number; e: number | null }) {
  const result = useMemo(() => ringHoms(n, m), [n, m])
  const chosen: RingHom | null = (e !== null ? result.homs.find((h) => h.e === e % m) : null) ?? result.homs.find((h) => h.unital) ?? result.homs.find((h) => h.e !== 0) ?? result.homs[0] ?? null
  const missing = e !== null && !result.homs.some((h) => h.e === e % m)
  const injective = result.homs.filter((h) => h.injective).length
  const surjective = result.homs.filter((h) => h.surjective).length
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`f:\\ ${Zn(n)}\\longrightarrow ${Zn(m)}\\ \\text{ homomorfismo de anillos}`} />}
        label="Número de homomorfismos"
        value={result.homs.length}
        detail={
          <>
            Cada uno queda determinado por <span className="font-medium">e = f(1)</span>, que tiene que cumplir <span className="font-medium">e² = e</span> y <span className="font-medium">n·e ≡ 0 (mod m)</span>.{" "}
            {result.unitalCount ? `El único que lleva 1 en 1 es e = 1 (existe porque m | n).` : "Ninguno lleva 1 en 1: para eso haría falta m | n."}
          </>
        }
      />
      <StatGrid>
        <Stat label="Unitarios (f(1) = 1)" value={result.unitalCount} />
        <Stat label="Monomorfismos" value={injective} />
        <Stat label="Epimorfismos" value={surjective} />
        <Stat label="Isomorfismos" value={n === m ? 1 : 0} />
      </StatGrid>
      {missing && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">e = {e} no da un homomorfismo: tiene que cumplir e² ≡ e y {n}·e ≡ 0 (mod {m}).</p>}
      <DataTable
        caption="Todos los homomorfismos ℤ/nℤ → ℤ/mℤ"
        columns={["f(1) = e", "Unitario", "Núcleo", "Imagen", "ℤ/n / ker ≅ im", "Tipo"]}
        rows={result.homs.map((h) => ({
          key: h.e,
          highlighted: chosen?.e === h.e,
          cells: [
            h.e,
            h.unital ? "Sí" : "No",
            `(${h.kernelGenerator}), ${h.kernelSize} elem.`,
            `(${h.imageGenerator}), ${h.imageSize} elem.`,
            `ℤ/${h.imageSize}ℤ`,
            h.injective && h.surjective ? "isomorfismo" : h.injective ? "monomorfismo" : h.surjective ? "epimorfismo" : h.e === 0 ? "nulo" : "homomorfismo",
          ],
        }))}
        moreLabel={`Ver los ${result.homs.length} homomorfismos`}
      />
      {chosen && <Detail n={n} m={m} hom={chosen} />}
      <Steps title="Ver por qué hay 2ʳ homomorfismos">
        <p className="text-sm text-muted-foreground">
          Por el teorema chino, ℤ/mℤ ≅ ∏ ℤ/pᵃℤ y los idempotentes e de ℤ/mℤ son los que valen 0 o 1 en cada factor. La condición n·e ≡ 0 (mod m) obliga a e = 0 en los factores con pᵃ ∤ n. Así, cada potencia de primo pᵃ ∥ m con pᵃ | n deja libre elegir 0 o 1:
        </p>
        {result.primePowers.length ? (
          <MathBlock
            tex={`m=${m}=${result.primePowers.map((x) => x.q).join("\\cdot")}:\\quad ${result.primePowers.map((x) => `${x.q}${x.dividesN ? `\\mid ${n}` : `\\nmid ${n}`}`).join(",\\ ")}\\ \\Rightarrow\\ 2^{${result.primePowers.filter((x) => x.dividesN).length}}=${result.predicted}`}
          />
        ) : (
          <MathBlock tex={`${Zn(1)}=0:\\ \\text{solo hay el homomorfismo nulo}`} />
        )}
      </Steps>
    </>
  )
}

function Detail({ n, m, hom }: { n: number; m: number; hom: RingHom }) {
  const table = correspondence(n, hom, m)
  const kernelElements = hom.values.map((v, x) => (v === 0 ? x : -1)).filter((x) => x >= 0)
  return (
    <div className="rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">
        Detalle de <MathBlock display={false} tex={`f(x)=${hom.e}\\,x`} /> y primer teorema de isomorfía
      </h2>
      <MathBlock
        tex={`\\begin{aligned}\\ker f&=(${hom.kernelGenerator})\\ \\ (${hom.kernelSize}\\ \\text{elementos}),\\qquad \\operatorname{im}f=(${hom.imageGenerator})\\ \\ (${hom.imageSize}\\ \\text{elementos})\\\\ \\frac{${Zn(n)}}{\\ker f}&\\cong ${Zn(hom.kernelGenerator)}\\cong\\operatorname{im}f\\end{aligned}`}
      />
      <p className="text-sm text-muted-foreground">
        Núcleo = {"{"}
        {kernelElements.length > 12 ? `${kernelElements.slice(0, 12).join(", ")}, …` : kernelElements.join(", ")}
        {"}"}.
        {" "}
        {hom.injective ? "Es inyectivo (ker f = 0)." : "No es inyectivo."} {hom.surjective ? "Es suprayectivo (im f = ℤ/mℤ)." : "No es suprayectivo."}
      </p>
      {n <= 30 && (
        <DataTable caption="Valores de f" columns={["x", ...Array.from({ length: n }, (_, x) => String(x))]} rows={[{ key: "f", cells: ["f(x)", ...hom.values.map(String)] }]} />
      )}
      <h3 className="mt-3 text-sm font-semibold">Teorema de correspondencia</h3>
      <p className="text-sm text-muted-foreground">Los ideales de ℤ/nℤ que contienen al núcleo (los (d) con d | {hom.kernelGenerator}) se corresponden uno a uno con los ideales de la imagen:</p>
      <DataTable
        caption="Ideales de ℤ/nℤ que contienen a ker f y su imagen"
        columns={["Ideal (d) de ℤ/nℤ", "Elementos en ℤ/nℤ", "f((d)) en ℤ/mℤ", "Elementos en ℤ/mℤ"]}
        rows={table.map((row) => ({ key: row.d, cells: [`(${row.d})`, row.size, `(${row.imageIdeal})`, row.imageSize] }))}
      />
    </div>
  )
}

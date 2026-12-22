"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { FieldLegend, Labeled, paramsTex, PolyLine, WordCells } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, NumberMatrix, Panel, TraceRow } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { polyTex, type Poly } from "@/lib/tools/algebra/poly-ring"
import { cyclicAmbient, cyclicCode, encodeProduct, encodeSystematic, generatorOf, MAX_CYCLIC_LENGTH, type CyclicAmbient } from "@/lib/tools/coding/cyclic"
import { codeField, FIELD_OPTIONS } from "@/lib/tools/coding/field"
import { linearCode } from "@/lib/tools/coding/linear"
import { parseInformation } from "@/lib/tools/coding/words"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { q: "2", n: "7", factores: "2", info: "1011" }

export function CyclicCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const q = Number(FIELD_OPTIONS.find((f) => f.value === values.q)?.value ?? 2)
  const n = parseIntegerIn(values.n, "La longitud", 2, MAX_CYCLIC_LENGTH)
  const length = n.ok ? n.value : null
  const ambient = useMemo(() => (length === null ? null : cyclicAmbient(q, length)), [q, length])
  const total = ambient?.ok ? ambient.value.factors.length : 0
  const pieces = values.factores.split(/[\s,;]+/).filter(Boolean)
  const wrong = pieces.find((x) => !/^\d+$/.test(x) || Number(x) < 1 || Number(x) > total)
  const chosen = [...new Set(pieces.map((x) => Number(x) - 1))]
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuerpo" value={String(q)} onChange={(v) => setValue("q", v)} options={FIELD_OPTIONS} />
          <FieldLegend q={q} />
          <NumberField label="Longitud n" value={values.n} onChange={(v) => setValue("n", v)} error={!n.ok ? n.error : ambient && !ambient.ok ? ambient.error : null} />
          <TextField label="Factores de g(X)" value={values.factores} onChange={(v) => setValue("factores", v)} error={ambient?.ok && wrong ? `Los factores van del 1 al ${total}.` : null} hint="Números de la tabla de factores, como «2» o «1, 2». Vacío: g = 1." />
          <TextField label="Información" value={values.info} onChange={(v) => setValue("info", v)} hint="Se completa con ceros." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ambient?.ok ? <Results ambient={ambient.value} chosen={wrong ? [] : chosen} info={values.info} /> : <InvalidNotice>{ambient && !ambient.ok ? ambient.error : undefined}</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ ambient, chosen, info }: { ambient: CyclicAmbient; chosen: number[]; info: string }) {
  const { q, n, e, factors } = ambient
  const F = codeField(q)
  const tex = (f: Poly<number>) => polyTex(F, f, "X")
  const selection = chosen.join()
  const { code, d } = useMemo(() => {
    const code = cyclicCode(ambient, generatorOf(ambient, selection ? selection.split(",").map(Number) : []))
    return { code, d: code.ok && code.value.k ? linearCode(q, n, code.value.G, "G").d : null }
  }, [ambient, q, n, selection])
  const table = (
    <DataTable
      caption="Factores irreducibles de Xⁿ − 1 y la clase ciclotómica de sus raíces"
      columns={["Número", "Factor", "Raíces ξʲ con j en"]}
      rows={factors.map((f, i) => ({ key: i, highlighted: chosen.includes(i), cells: [i + 1, <PolyLine key="f" field={F} poly={f.poly} />, <Mono key="c">{`{${f.coset.join(", ")}}`}</Mono>] }))}
      moreLabel={`Ver los ${factors.length} factores`}
    />
  )
  if (!code.ok) return <InvalidNotice>{code.error}</InvalidNotice>
  const { g, h, k, G, H, dual, zeros, designed, run } = code.value
  if (!k)
    return (
      <>
        <ResultCard label="Código" value="Trivial" detail="Con todos los factores g = Xⁿ − 1 y solo queda la palabra nula." />
        {table}
      </>
    )
  const information = parseInformation(info, q, k)
  const systematic = information.ok ? encodeSystematic(q, n, g, information.value) : null
  return (
    <>
      <ResultCard statement={<MathBlock tex={`g(X)=${tex(g)}`} />} label="Código cíclico" value={<MathBlock display={false} tex={paramsTex(n, k, d, q)} />} detail={d === null ? `Tiene demasiadas palabras para calcular la distancia exacta; por la cota BCH, d ≥ ${designed}.` : `La cota BCH asegura d ≥ ${designed}, y la distancia es ${d}.`} />
      {table}
      <StatGrid>
        <Stat label="Dimensión k = n − grado(g)" value={k} />
        <Stat label="Códigos cíclicos de longitud n" value={(2 ** factors.length).toLocaleString("es-ES")} />
        <Stat label="Xⁿ − 1 se descompone en" value={`𝔽(${q}${e > 1 ? `^${e}` : ""})`} />
      </StatGrid>
      <Panel title="Polinomio de control y dual">
        <MathBlock tex={`h(X)=\\frac{X^{${n}}-1}{g(X)}=${tex(h)}`} />
        <MathBlock tex={`g^\\perp(X)=${tex(dual)}`} />
        <p className="text-sm text-muted-foreground">El dual también es cíclico y lo genera el recíproco de h.</p>
      </Panel>
      <Panel title="Generatriz: los coeficientes de g, desplazados"><NumberMatrix label="Matriz generatriz" rows={G} /></Panel>
      {H.length > 0 && <Panel title="Control: los coeficientes de h al revés, desplazados"><NumberMatrix label="Matriz de control" rows={H} /></Panel>}
      <Panel title="Ceros">
        <TraceRow label="J = {j : g(ξʲ) = 0}"><Mono>{zeros.length ? `{${zeros.join(", ")}}` : "∅"}</Mono></TraceRow>
        <TraceRow label="Ristra más larga"><Mono>{run.length ? run.join(", ") : "—"}</Mono> ({run.length} seguidos: d ≥ {designed})</TraceRow>
      </Panel>
      {information.ok && systematic ? (
        <Panel title="Codificar la información">
          <Labeled label="Sistemática: Xⁿ⁻ᵏ·i(X) menos su resto entre g; la información queda al final"><WordCells label="Palabra sistemática" word={systematic.word} /></Labeled>
          <Labeled label="Como producto i(X)·g(X)"><WordCells label="Palabra producto" word={encodeProduct(q, n, g, information.value)} /></Labeled>
        </Panel>
      ) : (
        !information.ok && <Callout tone="warning">{information.error}</Callout>
      )}
      <Steps title="Palabras y polinomios">
        <p>La palabra (y₀, y₁, …, yₙ₋₁) es el polinomio y₀ + y₁X + … + yₙ₋₁Xⁿ⁻¹. Girarla a la derecha es multiplicar por X módulo Xⁿ − 1, así que un código es cíclico cuando es un ideal de 𝔽q[X]/(Xⁿ − 1), y todos son principales: los genera un divisor de Xⁿ − 1.</p>
        <p>Los ceros de un factor irreducible son ξʲ con j en una clase {"{j, jq, jq², …}"}. Si entre los ceros de g hay δ − 1 exponentes seguidos (o en progresión con un paso primo con n), la distancia es al menos δ.</p>
      </Steps>
    </>
  )
}

"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { Labeled, paramsTex, PolyLine, WordCells } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { MonoResult, Panel, TraceRow } from "@/components/tools/crypto-parts"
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
import { bchCode, decodeBch, type BchCode } from "@/lib/tools/coding/bch"
import { encodeProduct, encodeSystematic, MAX_CYCLIC_LENGTH } from "@/lib/tools/coding/cyclic"
import { codeField } from "@/lib/tools/coding/field"
import { addWords } from "@/lib/tools/coding/linear"
import { parseErrors, parseInformation, weight, wordText, type Word } from "@/lib/tools/coding/words"
import { elementText, superscript } from "@/lib/tools/crypto/gf"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const FIELDS = [2, 3, 5, 7, 8, 11, 13, 16, 32].map((q) => ({ value: String(q), label: q === 2 ? "𝔽₂ (BCH binario)" : [8, 16, 32].includes(q) ? `𝔽(${q}), Reed-Solomon` : `𝔽(${q})` }))
const ENCODINGS = [
  { value: "producto", label: "c(X) = i(X)·g(X)" },
  { value: "sistematica", label: "Sistemática" },
] as const
const DEFAULTS = { q: "2", n: "15", delta: "7", codifica: "producto", info: "1", errores: "5, 8, 10" }

export function BchCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const q = Number(FIELDS.find((f) => f.value === values.q)?.value ?? 2)
  const n = parseIntegerIn(values.n, "La longitud", 2, MAX_CYCLIC_LENGTH)
  const delta = parseIntegerIn(values.delta, "δ", 2, n.ok ? n.value : MAX_CYCLIC_LENGTH)
  const [length, design] = [n.ok ? n.value : 0, delta.ok ? delta.value : 0]
  const code = useMemo(() => (length && design ? bchCode(q, length, design) : null), [q, length, design])
  const k = code?.ok ? code.value.k : 1
  const information = parseInformation(values.info, q, k)
  const errors = parseErrors(values.errores, q, length || 1, 0)
  const systematic = values.codifica === "sistematica"
  // Al cambiar de cuerpo se pone la longitud de su Reed-Solomon (15 en el binario).
  const changeField = (value: string) => {
    setValue("q", value)
    setValue("n", String(value === "2" ? 15 : Number(value) - 1))
    if (value !== "2") setValue("delta", Number(value) - 1 >= 6 ? "5" : "3")
    setValue("errores", value === "2" ? "5, 8, 10" : "1:2")
  }
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuerpo" value={String(q)} onChange={changeField} options={FIELDS} />
          <NumberField label="Longitud n" value={values.n} onChange={(v) => setValue("n", v)} error={!n.ok ? n.error : code && !code.ok ? code.error : null} hint={q === 2 ? "Impar. Con n = 2ᵉ − 1 es primitivo." : `Con n = ${q - 1} es un Reed-Solomon.`} />
          <NumberField label="Distancia de diseño δ" value={values.delta} onChange={(v) => setValue("delta", v)} error={delta.ok ? null : delta.error} />
          <SelectField label="Codificación" value={systematic ? "sistematica" : "producto"} onChange={(v) => setValue("codifica", v)} options={ENCODINGS} />
          <TextField label="Información" value={values.info} onChange={(v) => setValue("info", v)} error={information.ok ? null : information.error} hint={`Hasta ${k} símbolos de 0 a ${q - 1}, de menor a mayor grado.`} />
          <TextField label="Errores" value={values.errores} onChange={(v) => setValue("errores", v)} error={errors.ok ? null : errors.error} hint={q === 2 ? "Exponentes que se cambian, contando desde 0." : "exponente:valor que se suma, contando desde 0."} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {code?.ok && information.ok && errors.ok ? <Results code={code.value} information={information.value} error={errors.value} systematic={systematic} /> : <InvalidNotice>{code && !code.ok ? code.error : undefined}</InvalidNotice>}
    </ToolLayout>
  )
}

// Un elemento del cuerpo en una celda, sin partirlo en dos líneas.
const Element = ({ children }: { children: string }) => <span className="font-mono text-sm whitespace-nowrap">{children}</span>

function Results({ code, information, error, systematic }: { code: BchCode; information: Word; error: Word; systematic: boolean }) {
  const { ambient, g, k, zeros, delta, t, reedSolomon } = code
  const { q, n, e, big, root } = ambient
  const sent = systematic ? encodeSystematic(q, n, g, information).word : encodeProduct(q, n, g, information)
  const received = addWords(q, sent, error)
  const run = decodeBch(code, received)
  const small = codeField(q)
  // Si ξ no es el generador del cuerpo, los elementos se escriben con α, que sí lo es.
  const name = root === big.gf.exp[1 % (big.q - 1)] && big.q > big.p ? "ξ" : "α"
  const named = codeField(big.q, name)
  const show = (a: number) => (big.q === big.p ? String(a) : elementText(a, big.p, name))
  const poly = (f: Poly<number>) => <PolyLine field={named} poly={f} />
  const powerOf = (a: number) => (a ? `${name}${superscript(big.gf.log[a])}` : "0")
  const right = run.word !== null && wordText(run.word) === wordText(sent)
  const failed = run.failure !== null
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`g(X)=${polyTex(small, g, "X")}`} />}
        label={`${reedSolomon ? "Reed-Solomon" : "BCH"} con δ = ${delta}: corrige ${t} ${t === 1 ? "error" : "errores"}`}
        value={failed ? "No se puede corregir" : <MonoResult>{wordText(run.word!)}</MonoResult>}
        detail={failed ? run.failure! : weight(run.error!) ? `Errores en ${run.forney.map((f) => `X${superscript(f.position)}${q === 2 ? "" : ` (${f.value})`}`).join(", ")}.` : "Todos los síndromes son 0: no hay errores."}
      />
      {!failed && !right && <Callout tone="warning">No es la palabra que se envió: ha habido {weight(error)} errores y solo se garantiza corregir {t}.</Callout>}
      <StatGrid>
        <Stat label="Parámetros" value={<MathBlock display={false} tex={paramsTex(n, k, reedSolomon ? n - k + 1 : `\\ge ${code.designed}`, q)} />} />
        <Stat label="Ceros de g" value={<span className="font-mono text-sm">{zeros.join(", ")}</span>} />
        <Stat label="Se calcula en" value={`𝔽(${q}${e > 1 ? `^${e}` : ""})`} />
      </StatGrid>
      <Panel title="El camino de la palabra (de X⁰ a la potencia mayor)">
        <Labeled label="Se envía c"><WordCells label="Palabra enviada" word={sent} /></Labeled>
        <Labeled label="Llega y"><WordCells label="Palabra recibida" word={received} error={error} /></Labeled>
        {run.word && <Labeled label="Se corrige"><WordCells label="Palabra corregida" word={run.word} error={run.error!} fixed /></Labeled>}
      </Panel>
      <DataTable caption="1. Síndromes: y(X) en ξ, ξ², …, ξ^(δ−1)" columns={["j", "y(ξʲ)", "Como potencia"]} rows={run.syndromes.map((s, i) => ({ key: i, cells: [i + 1, <Element key="s">{show(s)}</Element>, big.q === big.p ? "—" : powerOf(s)] }))} moreLabel={`Ver los ${run.syndromes.length} síndromes`} />
      {run.euclid.length > 0 && (
        <DataTable
          caption={`2. Ecuación clave: Euclides con X${superscript(delta - 1)} y S(X) hasta un resto de grado menor que ${t}`}
          columns={["Paso", "Cociente", "Resto r(X)", "n(X)"]}
          rows={run.euclid.map((s, i) => ({ key: i, highlighted: i === run.euclid.length - 1, cells: [i + 1, <span key="q" className="block max-w-64 min-w-32">{poly(s.quotient)}</span>, <span key="r" className="block max-w-80 min-w-40">{poly(s.remainder)}</span>, <span key="n" className="block max-w-80 min-w-40">{poly(s.n)}</span>] }))}
        />
      )}
      {weight(run.syndromes) > 0 && run.omega.length > 0 && (
        <Panel title="Localizador y evaluador (dividiendo entre n(0))">
          <TraceRow label="σ(X)">{poly(run.lambda)}</TraceRow>
          <TraceRow label="ω(X)">{poly(run.omega)}</TraceRow>
        </Panel>
      )}
      {run.chien.length > 0 && (
        <DataTable caption="3. Búsqueda de Chien: si σ(ξⁱ) = 0, hay un error en X^(n−i)" columns={["i", "σ(ξⁱ)", "Error en"]} rows={run.chien.map((c) => ({ key: c.i, highlighted: c.zero, cells: [c.i, <Element key="v">{show(c.value)}</Element>, c.zero ? `X${superscript(c.position)}` : ""] }))} moreLabel={`Ver las ${n} potencias`} />
      )}
      {run.forney.length > 0 && (
        <DataTable caption="4. Fórmula de Forney: e = −ω(ξ⁻ᵏ)/σ′(ξ⁻ᵏ)" columns={["Posición k", "ω(ξ⁻ᵏ)", "σ′(ξ⁻ᵏ)", "Valor del error"]} rows={run.forney.map((f) => ({ key: f.position, cells: [f.position, <Element key="o">{show(f.omega)}</Element>, <Element key="d">{show(f.derivative)}</Element>, f.value >= q ? "Fuera de 𝔽q" : f.value] }))} />
      )}
      <Steps title="Cómo está hecho el código">
        <p>g(X) es el mínimo común múltiplo de los polinomios irreducibles de ξ, ξ², …, ξ^(δ−1), con ξ una raíz n-ésima primitiva de la unidad. Tener δ − 1 ceros seguidos garantiza distancia al menos δ.</p>
        <p>El cuerpo se construye con {name === "ξ" ? "ξ" : "α"} raíz de <PolyLine field={codeField(big.p)} poly={big.gf.modulus} />{name === "ξ" ? "" : `, y ξ = ${big.q === big.p ? root : powerOf(root)}`}.</p>
        {[8, 16, 32].includes(q) && <p>Los símbolos se numeran con sus bits: 1 es 1, 2 es ξ, 3 es ξ + 1, 4 es ξ²…</p>}
        <p>En un Reed-Solomon n = q − 1 y no hace falta ampliar el cuerpo: cada cero cuesta un solo símbolo de redundancia, y d = n − k + 1 es lo máximo posible.</p>
      </Steps>
    </>
  )
}

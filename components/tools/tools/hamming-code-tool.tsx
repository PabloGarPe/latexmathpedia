"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { FieldLegend, Labeled, paramsTex, WordCells } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { MonoResult, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { FIELD_OPTIONS } from "@/lib/tools/coding/field"
import { decodeHamming, extendControl, hammingLength, hammingMatrix } from "@/lib/tools/coding/hamming"
import { addWords, encode, linearCode, type LinearCode, type Matrix } from "@/lib/tools/coding/linear"
import { parseErrors, parseInformation, parseWord, weight, wordText, type Word } from "@/lib/tools/coding/words"
import { formatNumber } from "@/lib/tools/format"

const VIEWS = [
  { value: "enviar", label: "Codificar, estropear y corregir" },
  { value: "recibida", label: "Corregir una palabra recibida" },
] as const
const EXTENSIONS = [
  { value: "no", label: "Hamming" },
  { value: "si", label: "Extendido, con un bit de paridad más" },
] as const
const DEFAULTS = { q: "2", r: "3", extendido: "no", vista: "enviar", info: "1011", errores: "5", y: "1011110" }
const MAX_LENGTH = 63

export function HammingCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const q = Number(FIELD_OPTIONS.find((f) => f.value === values.q)?.value ?? 2)
  const sizes = [2, 3, 4, 5, 6].filter((r) => hammingLength(q, r) <= MAX_LENGTH)
  const r = sizes.includes(Number(values.r)) ? Number(values.r) : sizes[sizes.length - 1]
  const extended = q === 2 && values.extendido === "si"
  const { H, code } = useMemo(() => {
    const base = hammingMatrix(q, r)
    const H = extended ? extendControl(base) : base
    return { H, code: linearCode(q, H[0].length, H, "H") }
  }, [q, r, extended])
  const direct = values.vista === "recibida"
  const information = parseInformation(values.info, q, code.k)
  const errors = parseErrors(values.errores, q, code.n)
  const received = parseWord(values.y, "La palabra", q, code.n)
  const ready = direct ? received.ok : information.ok && errors.ok
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuerpo" value={String(q)} onChange={(v) => setValue("q", v)} options={FIELD_OPTIONS} />
          <FieldLegend q={q} />
          <SelectField label="Redundancia r" value={String(r)} onChange={(v) => setValue("r", v)} options={sizes.map((s) => ({ value: String(s), label: `${s} (longitud ${hammingLength(q, s)})` }))} />
          {q === 2 && <SelectField label="Código" value={extended ? "si" : "no"} onChange={(v) => setValue("extendido", v)} options={EXTENSIONS} />}
          <SelectField label="Qué hacer" value={direct ? "recibida" : "enviar"} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {direct ? (
            <TextField label="Palabra recibida y" value={values.y} onChange={(v) => setValue("y", v)} error={received.ok ? null : received.error} />
          ) : (
            <>
              <TextField label="Información" value={values.info} onChange={(v) => setValue("info", v)} error={information.ok ? null : information.error} hint={`Hasta ${code.k} símbolos; si faltan se ponen ceros.`} />
              <TextField label="Errores" value={values.errores} onChange={(v) => setValue("errores", v)} error={errors.ok ? null : errors.error} hint={q === 2 ? "Posiciones que se cambian: «5» o «2, 5»." : "Posición, o posición:valor que se suma: «5:2»."} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? (
        <InvalidNotice />
      ) : direct && received.ok ? (
        <Results code={code} H={H} received={received.value} extended={extended} />
      ) : (
        information.ok && errors.ok && <Results code={code} H={H} sent={encode(q, code.G, information.value)} received={addWords(q, encode(q, code.G, information.value), errors.value)} error={errors.value} extended={extended} />
      )}
    </ToolLayout>
  )
}

function Results({ code, H, sent, received, error, extended }: { code: LinearCode; H: Matrix; sent?: Word; received: Word; error?: Word; extended: boolean }) {
  const { q, n, k } = code
  const run = decodeHamming(q, H, received, extended)
  const right = sent && run.word && wordText(run.word) === wordText(sent)
  const change = run.position === null ? undefined : received.map((_, i) => (i === run.position ? 1 : 0))
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${paramsTex(n, k, extended ? 4 : 3, q)}\\qquad s(y)=H\\,y^t=(${run.syndrome.join("\\;")})^t`} />}
        label="Palabra corregida"
        value={run.word ? <MonoResult>{wordText(run.word)}</MonoResult> : "Error detectado, sin corregir"}
        detail={!run.word ? "El síndrome no es ninguna columna de H: ha habido dos errores." : run.position === null ? "El síndrome es 0: no se detecta ningún error." : `El síndrome es ${q === 2 ? "" : `${run.value} por `}la columna ${run.position + 1} de H: el error está en la posición ${run.position + 1}${q === 2 ? "" : ` y vale ${run.value}`}.`}
      />
      <Panel title="El camino de la palabra">
        {sent && <Labeled label="Se envía c"><WordCells label="Palabra enviada" word={sent} /></Labeled>}
        <Labeled label="Llega y"><WordCells label="Palabra recibida" word={received} error={error ?? change} /></Labeled>
        {run.word && <Labeled label="Se corrige"><WordCells label="Palabra corregida" word={run.word} error={change} fixed /></Labeled>}
      </Panel>
      {sent && run.word && !right && <Callout tone="warning">No es la palabra que se envió: ha habido {weight(error ?? [])} errores y el código solo corrige uno{extended ? "" : ". Sin la extensión, dos errores ni siquiera se detectan"}.</Callout>}
      <Panel title="Matriz de control: una columna por cada vector no nulo, sin repetir proporcionales">
        <NumberMatrix label="Matriz de control" rows={H} />
      </Panel>
      <StatGrid>
        <Stat label="Tasa R = k/n" value={formatNumber(k / n, 3)} />
        <Stat label="Palabras" value={q ** k <= 1e9 ? (q ** k).toLocaleString("es-ES") : `${q}^${k}`} />
        <Stat label="¿Perfecto?" value={extended ? "No" : "Sí"} />
        <Stat label="Posiciones de información" value={k <= 12 ? code.information.map((c) => c + 1).join(", ") : k} />
      </StatGrid>
      <Panel title="Matriz generatriz"><NumberMatrix label="Matriz generatriz" rows={code.G} /></Panel>
      <Steps title="Por qué corrige un error">
        <p>Si el error tiene un solo símbolo a en la posición i, el síndrome es a veces la columna i de H. Como no hay dos columnas proporcionales, eso dice cuál es la posición y cuál es el valor.</p>
        <p>Con r filas caben (qʳ − 1)/(q − 1) columnas no proporcionales, y el código de Hamming las usa todas. Por eso las bolas de radio 1 llenan el espacio: 1 + n(q − 1) = qʳ.</p>
        {extended && <p>El bit de paridad distingue un error (la última componente del síndrome es 1) de dos (es 0 y el resto no).</p>}
      </Steps>
    </>
  )
}

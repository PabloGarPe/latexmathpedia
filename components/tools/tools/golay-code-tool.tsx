"use client"

import { Callout } from "@/components/tools/callout"
import { Labeled, paramsTex, weightTex, WordCells } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { decodeG23, decodeG24, decodeTernary, GOLAY, golayCode, golayGenerator, type GolayId } from "@/lib/tools/coding/hamming"
import { addWords, encode } from "@/lib/tools/coding/linear"
import { ballSize, correctable, parseErrors, parseInformation, weight, wordText, type Word } from "@/lib/tools/coding/words"

const DEFAULTS = { codigo: "24", info: "101", errores: "3, 15, 20", ternarios: "2:2, 9" }

export function GolayCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const golay = GOLAY.find((g) => g.value === values.codigo) ?? GOLAY[0]
  const { q, n, k } = golay
  const field = q === 2 ? "errores" : "ternarios"
  const information = parseInformation(values.info, q, k)
  const errors = parseErrors(values[field], q, n)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Código" value={golay.value} onChange={(v) => setValue("codigo", v)} options={GOLAY} />
          <TextField label="Información" value={values.info} onChange={(v) => setValue("info", v)} error={information.ok ? null : information.error} hint={`Hasta ${k} símbolos; si faltan se ponen ceros.`} />
          <TextField label="Errores" value={values[field]} onChange={(v) => setValue(field, v)} error={errors.ok ? null : errors.error} hint={q === 2 ? "Posiciones que se cambian, como «3, 15, 20»." : "Posición, o posición:valor que se suma, como «2:2, 9»."} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {information.ok && errors.ok ? <Results id={golay.value} information={information.value} error={errors.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ id, information, error }: { id: GolayId; information: Word; error: Word }) {
  const { q, n, k, d } = GOLAY.find((g) => g.value === id)!
  const code = golayCode(id)
  const G = golayGenerator(id)
  const t = correctable(d)
  const sent = encode(q, G, information)
  const received = addWords(q, sent, error)
  const binary = id === "24" ? decodeG24(received) : id === "23" ? decodeG23(received) : null
  const ternary = id === "12" || id === "11" ? decodeTernary(id, received) : null
  const word = (binary ?? ternary)!.word
  const found = (binary ?? ternary)!.error ?? undefined
  const right = word !== null && wordText(word) === wordText(sent)
  const perfect = id === "23" || id === "11"
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={paramsTex(n, k, d, q)} />}
        label="Palabra corregida"
        value={word ? <MonoResult>{wordText(word)}</MonoResult> : "Error detectado, sin corregir"}
        detail={word ? (weight(found ?? []) ? `Error encontrado: ${wordText(found!)}, de peso ${weight(found!)}. Las ${k} primeras posiciones son la información.` : "No hay errores.") : `Ha habido más de ${t} errores.`}
      />
      {word && !right && <Callout tone="warning">No es la palabra que se envió: ha habido {weight(error)} errores y el código corrige {t}.</Callout>}
      <Panel title="El camino de la palabra">
        <Labeled label="Se envía c = i·G"><WordCells label="Palabra enviada" word={sent} /></Labeled>
        <Labeled label="Llega y"><WordCells label="Palabra recibida" word={received} error={error} /></Labeled>
        {word && <Labeled label="Se corrige"><WordCells label="Palabra corregida" word={word} error={found} fixed /></Labeled>}
      </Panel>
      {binary && (
        <DataTable
          caption={id === "23" ? "Se añade un bit para que el peso sea impar y se descodifica en G₂₄" : "Descodificación de G₂₄: se para en el primer síndrome de peso pequeño"}
          columns={["Intento", "Síndrome", "Peso", "Vale si es"]}
          rows={binary.steps.map((s, i) => ({ key: i, highlighted: s.accepted, cells: [s.action, <Mono key="s">{wordText(s.syndrome)}</Mono>, s.weight, `≤ ${s.limit}`] }))}
          moreLabel={`Ver los ${binary.steps.length} intentos`}
        />
      )}
      {ternary && (
        <Panel title="Síndrome">
          <Mono>{wordText(ternary.syndrome)}</Mono>
          <p className="text-sm text-muted-foreground">Se busca en la tabla de los {String(ballSize(q, n, t))} errores de peso 2 o menos{perfect ? ", que son exactamente todos los síndromes" : `; hay ${q ** (n - k)} síndromes en total`}.</p>
        </Panel>
      )}
      <Panel title={perfect ? "Matriz generatriz (la del extendido sin la última columna)" : "Matriz generatriz (I | A)"}><NumberMatrix label="Matriz generatriz" rows={G} split={k} /></Panel>
      <StatGrid>
        <Stat label="Corrige" value={`${t} errores`} />
        <Stat label="Palabras" value={(q ** k).toLocaleString("es-ES")} />
        <Stat label="¿Perfecto?" value={perfect ? "Sí" : "No"} />
        <Stat label="¿Autodual?" value={code.selfDual ? "Sí" : "No"} />
      </StatGrid>
      <Panel title="Enumerador de pesos"><MathBlock tex={`W(X)=${weightTex(code.weights!)}`} /></Panel>
      <Steps title="La idea">
        {q === 2 ? (
          <>
            <p>G₂₄ = (I | A) con A simétrica es autodual, así que G también es matriz de control y hay dos síndromes: el de H, lA + r, y el de G, l + rA, con l y r las dos mitades de lo recibido. Si los errores, como mucho 3, están todos en una mitad, uno de los síndromes es el propio error.</p>
            <p>Si están repartidos, en una mitad hay uno solo: se prueba a cambiar cada posición hasta que el otro síndrome tenga peso 2 o menos.</p>
          </>
        ) : (
          <p>El ternario perfecto es la «quiniela finlandesa»: con 3⁶ = 729 apuestas de 11 partidos, sea cual sea el resultado, alguna falla como mucho 2. Lo publicó Virtakallio en 1947, dos años antes que Golay.</p>
        )}
        {perfect && <p>Perfecto quiere decir que las bolas de radio {t} llenan el espacio: {String(ballSize(q, n, t))} = {q}^{n - k} palabras cada una.</p>}
      </Steps>
    </>
  )
}

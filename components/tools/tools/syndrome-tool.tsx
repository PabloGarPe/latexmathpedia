"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { FieldLegend, paramsTex, WordCells } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { FIELD_OPTIONS } from "@/lib/tools/coding/field"
import { addWords, codewords, cosetLeaders, leaderDecode, linearCode, MAX_SYNDROMES, parseCodeMatrix, rowReduce, type Matrix } from "@/lib/tools/coding/linear"
import { correctable, parseWord, weight, wordText, type Word } from "@/lib/tools/coding/words"

const KINDS = [
  { value: "H", label: "De control (H)" },
  { value: "G", label: "Generatriz (G)" },
] as const
const DEFAULTS = { q: "2", tipo: "H", matriz: "1110\n1001", y: "1111" }

export function SyndromeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const q = Number(FIELD_OPTIONS.find((f) => f.value === values.q)?.value ?? 2)
  const kind = values.tipo === "G" ? "G" : "H"
  const matrix = parseCodeMatrix(values.matriz, q)
  const received = parseWord(values.y, "La palabra", q, matrix.ok ? matrix.value[0].length : undefined)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuerpo" value={String(q)} onChange={(v) => setValue("q", v)} options={FIELD_OPTIONS} />
          <FieldLegend q={q} />
          <SelectField label="Matriz que se da" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          <TextAreaField label={`Matriz ${kind}`} rows={5} value={values.matriz} onChange={(v) => setValue("matriz", v)} error={matrix.ok ? null : matrix.error} hint="Una fila por línea." />
          <TextField label="Palabra recibida y" value={values.y} onChange={(v) => setValue("y", v)} error={matrix.ok && !received.ok ? received.error : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {matrix.ok && received.ok ? <Results q={q} matrix={matrix.value} kind={kind} received={received.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ q, matrix, kind, received }: { q: number; matrix: Matrix; kind: "G" | "H"; received: Word }) {
  const n = matrix[0].length
  const data = useMemo(() => {
    const code = linearCode(q, n, matrix, kind)
    // Si la H que se da tiene las filas independientes se usa tal cual, para que los síndromes sean los del enunciado.
    const H = kind === "H" && rowReduce(q, matrix).rows.length === matrix.length ? matrix : code.H
    return { code, H, cosets: H.length ? cosetLeaders(q, H, n) : null, words: q ** code.k <= 16 && code.k ? codewords(q, code.G, n) : null }
  }, [q, n, matrix, kind])
  const { code, H, cosets, words } = data
  if (!H.length) return <InvalidNotice>El código es todo el espacio: no hay síndromes ni errores que detectar.</InvalidNotice>
  if (!cosets) return <InvalidNotice>Hay {q}^{H.length} síndromes: esta página llega hasta {MAX_SYNDROMES}.</InvalidNotice>
  const { syndrome, coset, word } = leaderDecode(q, H, cosets, received)
  const t = code.d === null ? null : correctable(code.d)
  const clean = weight(syndrome) === 0
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${paramsTex(n, code.k, code.d, q)}\\qquad s(y)=H\\,y^t=(${syndrome.join("\\;")})^t`} />}
        label="Palabra corregida c = y − e"
        value={<MonoResult>{wordText(word)}</MonoResult>}
        detail={clean ? "El síndrome es 0: y es una palabra del código." : `Se resta el líder e = ${wordText(coset.leader)}, de peso ${coset.weight}.`}
      />
      <Panel title="Recibida y corregida">
        <WordCells label="Palabra recibida" word={received} error={coset.leader} />
        <WordCells label="Palabra corregida" word={word} error={coset.leader} fixed />
      </Panel>
      {coset.leaders > 1 && <Callout tone="warning">En esta clase hay {coset.leaders} errores de peso {coset.weight}, y todos explican igual de bien lo recibido. Se ha elegido uno: la corrección puede no ser la palabra enviada.</Callout>}
      <StatGrid>
        <Stat label="Clases (síndromes)" value={cosets.length} />
        <Stat label="Con líder único" value={cosets.filter((c) => c.leaders === 1).length} />
        {t !== null && <Stat label="Errores que corrige siempre" value={t} />}
        <Stat label="Mayor peso de un líder" value={Math.max(...cosets.map((c) => c.weight))} />
      </StatGrid>
      <Panel title="Matriz de control"><NumberMatrix label="Matriz de control" rows={H} /></Panel>
      <DataTable
        caption="Tabla de síndromes y líderes"
        columns={["Síndrome", "Líder", "Peso", "¿Único?"]}
        rows={cosets.slice(0, 512).map((c) => ({ key: c.syndrome.join(), highlighted: c === coset, cells: [<Mono key="s">{wordText(c.syndrome)}</Mono>, <Mono key="l">{wordText(c.leader)}</Mono>, c.weight, c.leaders === 1 ? "Sí" : `No, hay ${c.leaders}`] }))}
        moreLabel={`Ver ${Math.min(cosets.length, 512)} clases`}
      />
      {words && cosets.length <= 32 && (
        <DataTable
          caption="Las clases completas: cada fila es el líder más las palabras del código"
          columns={["Clase de", ...words.map((w) => `+ ${wordText(w)}`)]}
          rows={cosets.map((c) => ({ key: c.syndrome.join(), highlighted: c === coset, cells: [<Mono key="l">{wordText(c.leader)}</Mono>, ...words.map((w) => <Mono key={w.join()}>{wordText(addWords(q, c.leader, w))}</Mono>)] }))}
        />
      )}
      <Steps title="El algoritmo del líder">
        <p>Si se envía c y llega y = c + e, el síndrome H·yᵗ es el de e, porque H·cᵗ = 0. Todos los errores posibles forman la clase y + C, y se elige el de menor peso, que es el más probable: el líder.</p>
        <p>Construir la tabla cuesta mucho, pero se hace una vez. Descodificar es calcular un síndrome, buscar en la tabla y restar.</p>
      </Steps>
    </>
  )
}

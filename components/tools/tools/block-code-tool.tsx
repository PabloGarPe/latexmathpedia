"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Cells, Mono, MonoResult, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ballSize, checkIsbn, correctable, isbnText, isPerfect, nearest, parseBlockCode, type BlockCode } from "@/lib/tools/coding/words"
import { formatNumber } from "@/lib/tools/format"

const VIEWS = [
  { value: "codigo", label: "Código bloque" },
  { value: "isbn", label: "ISBN-10" },
] as const
const DEFAULTS = { vista: "codigo", palabras: "00000\n01101\n10110\n11011", y: "11111", isbn: "0-306-40615-2" }

export function BlockCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const isbnView = values.vista === "isbn"
  const code = parseBlockCode(values.palabras)
  const received = values.y.trim()
  const wrongLength = code.ok && received !== "" && [...received].length !== code.value.n
  const isbn = checkIsbn(values.isbn)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué analizar" value={isbnView ? "isbn" : "codigo"} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {isbnView ? (
            <TextField label="ISBN-10" value={values.isbn} onChange={(v) => setValue("isbn", v)} error={isbn.ok ? null : isbn.error} hint="Con 9 cifras se calcula la de control." />
          ) : (
            <>
              <TextAreaField label="Palabras del código" rows={6} value={values.palabras} onChange={(v) => setValue("palabras", v)} error={code.ok ? null : code.error} hint="Una por línea, todas igual de largas y con cualquier símbolo." />
              <TextField label="Palabra recibida y" value={values.y} onChange={(v) => setValue("y", v)} error={code.ok && wrongLength ? `Tiene que tener ${code.value.n} símbolos.` : null} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {isbnView ? isbn.ok ? <Isbn result={isbn.value} /> : <InvalidNotice /> : code.ok ? <Code code={code.value} received={wrongLength ? "" : received} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Code({ code, received }: { code: BlockCode; received: string }) {
  const { words, n, q, d, closest } = code
  const t = correctable(d)
  const size = BigInt(words.length)
  const perfect = isPerfect(q, n, size, t)
  const run = received ? nearest(words, received) : null
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={"d=\\min\\{d(x,y)\\;:\\;x\\neq y\\text{ palabras del código}\\}"} />}
        label="Distancia mínima"
        value={d}
        detail={`La alcanzan ${closest ? `${words[closest[0]]} y ${words[closest[1]]}` : "todas las parejas"}. Detecta hasta ${d - 1} ${d === 2 ? "error" : "errores"} y corrige hasta ${t}.`}
      />
      <StatGrid>
        <Stat label="Palabras" value={words.length} />
        <Stat label="Longitud n" value={n} />
        <Stat label="Tasa de transmisión" value={formatNumber(Math.log(words.length) / Math.log(q) / n, 3)} />
        <Stat label="¿Perfecto?" value={perfect ? "Sí" : "No"} />
      </StatGrid>
      {run && (
        <>
          <Panel title={`Descodificar y = ${received} por mínima distancia`}>
            {run.candidates.length === 1 ? (
              <>
                <MonoResult>{words[run.candidates[0]]}</MonoResult>
                <p className="text-sm text-muted-foreground">{run.best === 0 ? "Es una palabra del código: no se detecta ningún error." : `Está a distancia ${run.best}.${run.best > t ? " Es más de lo que el código garantiza corregir: puede no ser la palabra enviada." : ""}`}</p>
              </>
            ) : (
              <p className="text-sm">Hay un empate a distancia {run.best} entre <Mono>{run.candidates.map((i) => words[i]).join(", ")}</Mono>: se detecta el error, pero no se puede corregir.</p>
            )}
          </Panel>
          <DataTable caption="Distancia de y a cada palabra" columns={["Palabra", "d(c, y)"]} rows={words.map((w, i) => ({ key: w, highlighted: run.candidates.includes(i), cells: [<Mono key="w">{w}</Mono>, run.distances[i]] }))} moreLabel={`Ver las ${words.length} palabras`} />
        </>
      )}
      <Steps title="Bolas alrededor de las palabras">
        <p>Las bolas de radio t = {t} centradas en las palabras del código no se cortan. Con {q} símbolos, cada una tiene {String(ballSize(q, n, t))} palabras, así que entre todas ocupan {String(size * ballSize(q, n, t))} de las {String(BigInt(q) ** BigInt(n))} posibles. {perfect ? "Lo llenan todo: el código es perfecto." : "Las que quedan fuera están lejos de todas."}</p>
        <p>Comparar y con cada palabra cuesta tanto como palabras haya, que en un código útil son muchísimas. Los códigos lineales permiten hacerlo mejor.</p>
      </Steps>
    </>
  )
}

function Isbn({ result }: { result: Extract<ReturnType<typeof checkIsbn>, { ok: true }>["value"] }) {
  const { digits, products, sum, valid, expected, isbn13, complete } = result
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={"10x_1+9x_2+\\dots+2x_9+x_{10}\\equiv0\\pmod{11}"} />}
        label={complete ? "¿Es válido?" : "Cifra de control"}
        value={complete ? (valid ? "Sí" : "No") : expected}
        detail={complete ? (valid ? "La suma es múltiplo de 11." : `La suma no es múltiplo de 11. Si las nueve primeras cifras están bien, la última tendría que ser ${expected}.`) : `El ISBN completo es ${isbnText(digits)}.`}
      />
      <Panel title="Las cifras">
        <Cells label="Cifras del ISBN" values={digits.map((c) => (c === 10 ? "X" : c))} marked={[9]} wrong={valid ? [] : [9]} />
      </Panel>
      <DataTable caption={`Suma: ${sum} = 11·${Math.floor(sum / 11)}${sum % 11 ? ` + ${sum % 11}` : ""}`} columns={["Cifra", "Peso", "Producto"]} rows={digits.map((c, i) => ({ key: i, cells: [c === 10 ? "X = 10" : c, 10 - i, products[i]] }))} />
      <Callout>El mismo libro en ISBN-13: {isbn13}. Ahí la suma es módulo 10 con pesos 1 y 3, y no detecta que se cambien de orden dos cifras seguidas que se diferencien en 5.</Callout>
      <Steps title="Qué errores detecta">
        <p>Es un código [10, 9, 2] sobre 𝔽₁₁: el símbolo que falta es la X, que vale 10. Si cambia una cifra, la suma cambia en (peso)·(diferencia), que no es múltiplo de 11 porque 11 es primo. Si se intercambian dos cifras seguidas distintas, la suma cambia justo en su diferencia. En los dos casos se nota, aunque no se sepa cuál es la cifra mala.</p>
      </Steps>
    </>
  )
}

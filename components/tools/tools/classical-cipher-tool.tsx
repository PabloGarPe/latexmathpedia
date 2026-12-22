"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { ALPHABET_OPTIONS, Mono, MonoResult, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  affine, affineInverse, ALPHABETS, hill, inverseMatrix, inverseMod, normalizeText, parseHillKey, polybius, polybiusInverse, polybiusSquare, scytale, scytaleInverse, toNumbers, vigenere,
  type AlphabetId, type Matrix,
} from "@/lib/tools/crypto/classical"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const CIPHERS = [
  { value: "cesar", label: "César" },
  { value: "afin", label: "Afín" },
  { value: "vigenere", label: "Vigenère" },
  { value: "hill", label: "Hill" },
  { value: "escitala", label: "Escítala (permutación)" },
  { value: "polibio", label: "Polibio" },
] as const
const DIRECTIONS = [
  { value: "cifrar", label: "Cifrar" },
  { value: "descifrar", label: "Descifrar" },
] as const

const DEFAULTS = { cifrado: "vigenere", sentido: "cifrar", alfabeto: "es", texto: "Hola amigos", k: "3", a: "2", b: "5", clave: "CIFRA", matriz: "PELIGROSO", filas: "3", palabra: "" }

const matrixTex = (m: Matrix) => `\\begin{pmatrix}${m.map((row) => row.join("&")).join("\\\\")}\\end{pmatrix}`

type Outcome = { output: string; detail: string } | { error: string }

export function ClassicalCipherTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const cipher = CIPHERS.find((c) => c.value === values.cifrado)?.value ?? "vigenere"
  const decrypt = values.sentido === "descifrar"
  const id: AlphabetId = values.alfabeto === "en" ? "en" : "es"
  const N = ALPHABETS[id].length
  const text = normalizeText(values.texto, id)
  const k = parseIntegerIn(values.k, "k", -100, 100)
  const a = parseIntegerIn(values.a, "a", 0, 100)
  const b = parseIntegerIn(values.b, "b", -100, 100)
  const rows = parseIntegerIn(values.filas, "k", 2, 30)
  const word = normalizeText(values.clave, id)
  const matrix = parseHillKey(values.matriz, id)
  const inverse = matrix.ok ? inverseMatrix(matrix.value, N) : null
  const square = polybiusSquare(values.palabra)

  const run = (): Outcome | null => {
    if (cipher === "polibio") {
      if (!decrypt) return { output: polybius(values.texto, square), detail: "Cada letra es su fila y su columna en el tablero." }
      const plain = polybiusInverse(values.texto, square)
      return plain === null ? { error: "Para descifrar escribe parejas de cifras del 1 al 5." } : { output: plain, detail: "La I y la J comparten casilla." }
    }
    if (!text) return { error: "Escribe un texto con alguna letra." }
    if (cipher === "cesar") return k.ok ? { output: affine(text, 1, decrypt ? -k.value : k.value, id), detail: `${decrypt ? "D(k, C) = C −" : "E(k, M) = M +"} ${k.value} mod ${N}` } : null
    if (cipher === "afin") {
      if (!a.ok || !b.ok) return null
      const inv = inverseMod(a.value, N)
      if (inv === null) return { error: `a = ${a.value} no tiene inverso módulo ${N}: dos letras se cifrarían igual y no se podría descifrar.` }
      return decrypt ? { output: affineInverse(text, a.value, b.value, id)!, detail: `D(k, C) = ${inv}·(C − ${b.value}) mod ${N}` } : { output: affine(text, a.value, b.value, id), detail: `E(k, M) = ${a.value}·M + ${b.value} mod ${N}` }
    }
    if (cipher === "vigenere") return word ? { output: vigenere(text, word, id, decrypt ? -1 : 1), detail: `La clave ${word} se repite: son ${word.length} cifrados de César.` } : null
    if (cipher === "escitala") {
      if (!rows.ok) return null
      if (!decrypt) return { output: scytale(text, rows.value).cipher, detail: "Se escribe por filas y se lee por columnas (se completa con X)." }
      const plain = scytaleInverse(text, rows.value)
      return plain === null ? { error: `La longitud (${text.length}) tiene que ser múltiplo de ${rows.value}.` } : { output: plain, detail: "Se escribe por columnas y se lee por filas." }
    }
    if (!matrix.ok) return null
    if (!inverse) return { error: `El determinante no tiene inverso módulo ${N}: esa matriz no vale como clave.` }
    if (decrypt && text.length % matrix.value.length) return { error: `La longitud (${text.length}) tiene que ser múltiplo de ${matrix.value.length}.` }
    return { output: hill(text, decrypt ? inverse.inverse : matrix.value, id), detail: `Bloques de ${matrix.value.length} letras puestos en columna${decrypt ? "" : " (se completa con Z)"}.` }
  }
  const outcome = run()

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cifrado" value={cipher} onChange={(v) => setValue("cifrado", v)} options={CIPHERS} />
          <SelectField label="Sentido" value={decrypt ? "descifrar" : "cifrar"} onChange={(v) => setValue("sentido", v)} options={DIRECTIONS} />
          {cipher !== "polibio" && <SelectField label="Alfabeto" value={id} onChange={(v) => setValue("alfabeto", v)} options={ALPHABET_OPTIONS} />}
          <TextAreaField label={decrypt ? "Texto cifrado" : "Texto en claro"} rows={3} value={values.texto} onChange={(v) => setValue("texto", v)} hint="Se quitan espacios, tildes y signos." />
          {cipher === "cesar" && <NumberField label="Desplazamiento k" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />}
          {cipher === "afin" && (
            <>
              <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} hint={`Tiene que ser primo con ${N}.`} />
              <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
            </>
          )}
          {cipher === "vigenere" && <TextField label="Clave" value={values.clave} onChange={(v) => setValue("clave", v)} error={word ? null : "La clave necesita alguna letra."} />}
          {cipher === "hill" && <TextField label="Matriz clave" value={values.matriz} onChange={(v) => setValue("matriz", v)} error={matrix.ok ? null : matrix.error} hint="Por filas: 4, 9 o 16 letras, o números separados por espacios." />}
          {cipher === "escitala" && <NumberField label="Filas k" value={values.filas} onChange={(v) => setValue("filas", v)} error={rows.ok ? null : rows.error} />}
          {cipher === "polibio" && <TextField label="Palabra clave (opcional)" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Sus letras van primero en el tablero." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!outcome ? (
        <InvalidNotice />
      ) : "error" in outcome ? (
        <InvalidNotice>{outcome.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard label={decrypt ? "Texto en claro" : "Texto cifrado"} value={<MonoResult>{outcome.output}</MonoResult>} detail={outcome.detail} />
          {cipher === "escitala" && rows.ok && (
            <Panel title="La tira enrollada">
              <NumberMatrix label="Texto escrito por filas" rows={scytale(decrypt ? outcome.output : text, rows.value).grid.map((row) => [...row])} />
              <p className="text-sm text-muted-foreground">Las letras no cambian, solo su orden: las frecuencias del idioma siguen ahí. Hay tan pocas claves que basta probar todas las k.</p>
            </Panel>
          )}
          {cipher === "polibio" && (
            <Panel title="Tablero">
              <NumberMatrix label="Tablero de Polibio con sus coordenadas" rows={[["", 1, 2, 3, 4, 5], ...Array.from({ length: 5 }, (_, r) => [r + 1, ...[...square.slice(5 * r, 5 * r + 5)].map((c) => (c === "I" ? "I/J" : c))])]} split={1} />
            </Panel>
          )}
          {cipher === "hill" && matrix.ok && inverse && (
            <Panel title="La clave y su inversa">
              <MathBlock tex={`k=${matrixTex(matrix.value)},\\qquad |k|\\equiv ${inverse.det}\\pmod{${N}},\\qquad |k|^{-1}\\equiv ${inverse.detInverse}`} />
              <MathBlock tex={`k^{-1}=|k|^{-1}\\,\\mathrm{adj}(k)=${matrixTex(inverse.inverse)}\\pmod{${N}}`} />
            </Panel>
          )}
          {(cipher === "cesar" || cipher === "afin" || cipher === "vigenere") && (
            <DataTable
              caption={`Letra a letra, con A = 0 … Z = ${N - 1}`}
              columns={cipher === "vigenere" ? ["Entrada", "N.º", "Clave", "Salida", "N.º de salida"] : ["Entrada", "N.º", "Salida", "N.º de salida"]}
              rows={[...text].slice(0, 200).map((c, i) => {
                const out = [...outcome.output][i]
                const cells: React.ReactNode[] = [<Mono key="c">{c}</Mono>, toNumbers(c, id)[0], <Mono key="o">{out}</Mono>, toNumbers(out, id)[0]]
                if (cipher === "vigenere") cells.splice(2, 0, `${word[i % word.length]} (${toNumbers(word[i % word.length], id)[0]})`)
                return { key: i, cells }
              })}
              moreLabel="Ver todas las letras"
            />
          )}
          <Callout>Ninguno de estos cifrados es seguro hoy: se rompen a mano o en milisegundos. Prueba a hacerlo con la herramienta de criptoanálisis.</Callout>
          <Steps title="Cuántas claves hay">
            <p>César tiene {N - 1} claves útiles; el afín, {id === "es" ? "18 · 27 = 486" : "12 · 26 = 312"}. Una sustitución cualquiera tiene {N}! claves, demasiadas para probarlas, pero cada letra se cifra siempre igual y las frecuencias la delatan.</p>
            <p>Hill con bloques de 3 tiene menos de {N}⁹ claves (hay que quitar las matrices sin inversa) y no se deja atacar por frecuencias de letras sueltas, pero es lineal: con unos pocos bloques conocidos se despeja la matriz.</p>
          </Steps>
        </>
      )}
    </ToolLayout>
  )
}

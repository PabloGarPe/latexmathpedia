"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { ALPHABET_OPTIONS, Mono, MonoResult, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  affineInverse, ALPHABETS, bestKeyLength, countLetters, hillAttack, KASISKI_SAMPLE, keyLengths, languageFrequencies, normalizeText, rankAffineKeys, repeatedGrams, toLetters, vigenereAttack,
  type AlphabetId,
} from "@/lib/tools/crypto/classical"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const ATTACKS = [
  { value: "vigenere", label: "Vigenère (Kasiski)" },
  { value: "afin", label: "Afín (frecuencias)" },
  { value: "cesar", label: "César (frecuencias)" },
  { value: "hill", label: "Hill (texto en claro conocido)" },
] as const

const SHIFT_SAMPLE = "LZAHLZBTHWYBLIHXBLKLILYPHZLYCHSPKH"
const AFFINE_SAMPLE = "NAQÑFEKNDPNCIVUFPUANEJUIPFCNERNFRÑFUNPLNAFPFQTFPEIJRTÑEFPKÑIKTAPFLIKIÑAIPÑURCUJIPCIVUCUNERIRLNPTJIAFNEOIÑCFLNCNLUFATEF"
const DEFAULTS = {
  ataque: "vigenere", alfabeto: "es", vigenere: KASISKI_SAMPLE, afin: AFFINE_SAMPLE, cesar: SHIFT_SAMPLE, r: "",
  claro: "En un lugar de la Mancha de cuyo no", hill: "WVXIDQDDOITQJGOGJIYMGFVCUÑT", bloque: "3",
}

export function CryptanalysisTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const attack = ATTACKS.find((a) => a.value === values.ataque)?.value ?? "vigenere"
  const id: AlphabetId = values.alfabeto === "en" ? "en" : "es"
  const text = normalizeText(values[attack], id)
  const r = values.r.trim() ? parseIntegerIn(values.r, "La longitud", 1, 30) : null
  const size = parseIntegerIn(values.bloque, "El tamaño de bloque", 2, 4)
  const enough = text.length >= (attack === "hill" ? 1 : 12)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cifrado que se ataca" value={attack} onChange={(v) => setValue("ataque", v)} options={ATTACKS} />
          <SelectField label="Alfabeto" value={id} onChange={(v) => setValue("alfabeto", v)} options={ALPHABET_OPTIONS} />
          {attack === "hill" && (
            <>
              <TextAreaField label="Texto en claro conocido" rows={3} value={values.claro} onChange={(v) => setValue("claro", v)} />
              <NumberField label="Tamaño de bloque" value={values.bloque} onChange={(v) => setValue("bloque", v)} error={size.ok ? null : size.error} />
            </>
          )}
          <TextAreaField label="Texto cifrado" rows={attack === "vigenere" ? 8 : 5} value={values[attack]} onChange={(v) => setValue(attack, v)} error={enough ? null : "Hace falta más texto: al menos 12 letras."} />
          {attack === "vigenere" && <NumberField label="Longitud de la clave" value={values.r} onChange={(v) => setValue("r", v)} error={r && !r.ok ? r.error : null} hint="Vacío: se usa la estimada." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!enough || (r && !r.ok) || (attack === "hill" && !size.ok) ? (
        <InvalidNotice />
      ) : attack === "vigenere" ? (
        <KasiskiResults text={text} id={id} forced={r?.ok ? r.value : null} />
      ) : attack === "hill" ? (
        <HillResults plain={normalizeText(values.claro, id)} cipher={text} size={size.ok ? size.value : 3} id={id} />
      ) : (
        <FrequencyResults text={text} id={id} shiftOnly={attack === "cesar"} />
      )}
    </ToolLayout>
  )
}

function FrequencyResults({ text, id, shiftOnly }: { text: string; id: AlphabetId; shiftOnly: boolean }) {
  const ranked = useMemo(() => rankAffineKeys(text, id, shiftOnly), [text, id, shiftOnly])
  const [best] = ranked
  const key = (a: number, b: number) => (shiftOnly ? `k = ${b}` : `a = ${a}, b = ${b}`)
  return (
    <>
      <ResultCard label={`Clave más probable: ${key(best.a, best.b)}`} value={<MonoResult>{affineInverse(text, best.a, best.b, id)}</MonoResult>} detail={`La mejor de las ${ranked.length} claves según las frecuencias del castellano.`} />
      <FrequencyChart text={text} id={id} />
      <DataTable
        caption="Las claves que más se parecen al castellano (χ² menor es mejor)"
        columns={["Clave", "χ²", "Empieza por"]}
        rows={ranked.slice(0, 10).map((g, i) => ({ key: `${g.a}-${g.b}`, highlighted: i === 0, cells: [key(g.a, g.b), formatNumber(g.score, 4), <Mono key="t">{affineInverse(text.slice(0, 24), g.a, g.b, id)}</Mono>] }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>Las letras más frecuentes en castellano son E, A, O y S. Se supone que la más repetida en el criptograma es una de ellas{shiftOnly ? ": con una sola correspondencia se despeja k." : ", y otra de las más repetidas, otra. Dos correspondencias dan dos ecuaciones y = a·x + b y se despejan a y b."}</p>
        <p>Si el texto que sale no se entiende, se prueba otra asignación. Aquí se prueban todas las claves y se ordenan por la distancia χ² entre las frecuencias del texto descifrado y las del idioma. Con textos muy cortos puede fallar: mira las siguientes de la tabla.</p>
      </Steps>
    </>
  )
}

function FrequencyChart({ text, id }: { text: string; id: AlphabetId }) {
  const letters = [...ALPHABETS[id]]
  const counts = countLetters(text, id).map((c) => c / text.length)
  const expected = languageFrequencies(id)
  const top = Math.max(...counts, ...expected)
  const height = 150
  return (
    <ToolFigure caption="Frecuencia de cada letra en el criptograma (barra) y en el castellano (raya).">
      {({ width }) => {
        const step = width / letters.length
        return (
          <svg width={width} height={height + 18} role="img" aria-label="Frecuencias de las letras del criptograma comparadas con las del castellano">
            {letters.map((c, i) => (
              <g key={c}>
                <rect x={i * step + 1} width={Math.max(step - 2, 1)} y={height - (counts[i] / top) * height} height={(counts[i] / top) * height} className="fill-lime-600/60" />
                <line x1={i * step} x2={(i + 1) * step} y1={height - (expected[i] / top) * height} y2={height - (expected[i] / top) * height} className="stroke-foreground" strokeWidth={2} />
                <text x={(i + 0.5) * step} y={height + 14} textAnchor="middle" className="fill-muted-foreground" fontSize={Math.min(12, step)}>
                  {c}
                </text>
              </g>
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

function KasiskiResults({ text, id, forced }: { text: string; id: AlphabetId; forced: number | null }) {
  const { grams, lengths, guess } = useMemo(() => {
    const grams = repeatedGrams(text)
    const lengths = keyLengths(text, id, grams)
    return { grams, lengths, guess: bestKeyLength(lengths) }
  }, [text, id])
  const r = forced ?? guess
  const attack = useMemo(() => vigenereAttack(text, r, id), [text, r, id])
  return (
    <>
      <ResultCard label={`Clave ${attack.key} (${r} ${r === 1 ? "letra" : "letras"})`} value={<Mono className="block max-h-56 overflow-y-auto text-base font-medium">{attack.plain}</Mono>} detail={forced ? "Con la longitud que has fijado." : "La longitud se ha estimado con el índice de coincidencia."} />
      <StatGrid>
        <Stat label="Letras del criptograma" value={text.length} />
        <Stat label="n-gramas repetidos" value={grams.length} />
        <Stat label="Longitud estimada" value={guess} />
      </StatGrid>
      <DataTable
        caption="Repeticiones de 3 a 5 letras y a qué distancia están: casi siempre es un múltiplo de la longitud de la clave"
        columns={["n-grama", "Posiciones", "Distancias"]}
        rows={grams.map((g) => ({ key: g.gram, cells: [<Mono key="g">{g.gram}</Mono>, g.positions.map((p) => p + 1).join(", "), g.distances.join(", ")] }))}
        moreLabel={`Ver las ${grams.length} repeticiones`}
      />
      <DataTable
        caption="Candidatas a longitud: cuántas distancias divide y el índice de coincidencia medio de los subcriptogramas (0,077 en castellano, 0,037 al azar)"
        columns={["r", "Distancias que divide", "Índice de coincidencia"]}
        rows={lengths.map((l) => ({ key: l.length, highlighted: l.length === r, cells: [l.length, l.votes, formatNumber(l.index, 3)] }))}
        moreLabel={`Ver las ${lengths.length} longitudes`}
      />
      <DataTable
        caption="Cada subcriptograma es un César: se rompe por frecuencias"
        columns={["n.º", "Letra de la clave", "Segunda opción", "Empieza por"]}
        rows={attack.parts.map((p, i) => ({ key: i, cells: [i + 1, toLetters([p.shift], id), toLetters([p.second], id), <Mono key="t">{p.text.slice(0, 18)}…</Mono>] }))}
      />
      <Callout>Si el texto sale casi bien, cambia la longitud o prueba la «segunda opción» de la letra que falla. Cuanto más largo es el criptograma, mejor funciona.</Callout>
      <Steps title="El método de Kasiski">
        <p>Si un mismo trozo del mensaje cae sobre el mismo trozo de la clave, se cifra igual. Por eso las distancias entre repeticiones suelen ser múltiplos de la longitud r, y su mcd la da (descartando las repeticiones casuales).</p>
        <p>Conocida r, las letras 1, 1 + r, 1 + 2r… se han cifrado con el mismo desplazamiento: son r cifrados de César.</p>
      </Steps>
    </>
  )
}

function HillResults({ plain, cipher, size, id }: { plain: string; cipher: string; size: number; id: AlphabetId }) {
  const attack = useMemo(() => hillAttack(plain, cipher, size, id), [plain, cipher, size, id])
  const N = ALPHABETS[id].length
  if (!attack.ok) return <InvalidNotice>{attack.error}</InvalidNotice>
  const { key, blocks, plain: P, cipher: C, plainInverse, verified } = attack.value
  return (
    <>
      <ResultCard label="Matriz clave" value={<NumberMatrix label="Matriz clave" rows={key} />} detail={<>Leída por filas como letras: <Mono>{toLetters(key.flat(), id)}</Mono></>} />
      <Callout tone={verified ? "info" : "warning"}>{verified ? "Comprobado: con esa matriz se cifran bien todos los bloques conocidos." : "Con esa matriz no se cifran bien todos los bloques: el texto en claro no corresponde al cifrado, o el tamaño de bloque no es ese."}</Callout>
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel title={`M (bloques ${blocks.map((b) => b + 1).join(", ")})`}>
          <NumberMatrix label="Bloques en claro en columnas" rows={P} />
        </Panel>
        <Panel title="C (los mismos bloques)">
          <NumberMatrix label="Bloques cifrados en columnas" rows={C} />
        </Panel>
        <Panel title={`M⁻¹ mod ${N}`}>
          <NumberMatrix label="Inversa de M" rows={plainInverse} />
        </Panel>
      </div>
      <Steps title="El ataque">
        <p>Como C = k·M, basta juntar {size} bloques conocidos en columnas de forma que M tenga inversa módulo {N}: entonces k = C·M⁻¹. No todos los grupos sirven, porque |M| tiene que ser primo con {N}: se han usado los primeros que valen.</p>
        <p>Es lo mismo que hacer eliminación con las filas (M | C) traspuestas hasta tener la identidad a la izquierda.</p>
      </Steps>
    </>
  )
}

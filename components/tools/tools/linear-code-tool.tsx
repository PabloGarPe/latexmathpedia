"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { FieldLegend, paramsTex, weightTex } from "@/components/tools/coding-parts"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, NumberMatrix, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { FIELD_OPTIONS } from "@/lib/tools/coding/field"
import { automorphisms, bounds, codewords, cycleText, extendCode, linearCode, MAX_AUTOMORPHISM_LENGTH, parseCodeMatrix, punctureCode, shortenCode, type LinearCode, type Matrix } from "@/lib/tools/coding/linear"
import { correctable, weight, wordText } from "@/lib/tools/coding/words"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const KINDS = [
  { value: "H", label: "De control (H)" },
  { value: "G", label: "Generatriz (G)" },
] as const
const CHANGES = [
  { value: "no", label: "Ninguna" },
  { value: "extender", label: "Extender con un dígito de control" },
  { value: "perforar", label: "Perforar: quitar una posición" },
  { value: "recortar", label: "Recortar: quedarse con las que tienen 0" },
] as const
const DEFAULTS = { q: "2", tipo: "H", matriz: "1110\n1001", cambio: "no", posicion: "1" }

export function LinearCodeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const q = Number(FIELD_OPTIONS.find((f) => f.value === values.q)?.value ?? 2)
  const kind = values.tipo === "G" ? "G" : "H"
  const change = CHANGES.find((c) => c.value === values.cambio)?.value ?? "no"
  const matrix = parseCodeMatrix(values.matriz, q)
  const n = matrix.ok ? matrix.value[0].length : 2
  const position = parseIntegerIn(values.posicion, "La posición", 1, n)
  const needsPosition = change === "perforar" || change === "recortar"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuerpo" value={String(q)} onChange={(v) => setValue("q", v)} options={FIELD_OPTIONS} />
          <FieldLegend q={q} />
          <SelectField label="Matriz que se da" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          <TextAreaField label={`Matriz ${kind}`} rows={5} value={values.matriz} onChange={(v) => setValue("matriz", v)} error={matrix.ok ? null : matrix.error} hint="Una fila por línea. Los símbolos, juntos o separados por espacios." />
          <SelectField label="Modificación" value={change} onChange={(v) => setValue("cambio", v)} options={CHANGES} />
          {needsPosition && <NumberField label="Posición" value={values.posicion} onChange={(v) => setValue("posicion", v)} error={position.ok ? null : position.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {matrix.ok && (!needsPosition || (position.ok && n > 1)) ? <Results q={q} matrix={matrix.value} kind={kind} change={change} position={position.ok ? position.value - 1 : 0} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function build(q: number, matrix: Matrix, kind: "G" | "H", change: string, position: number): { code: LinearCode; original: LinearCode | null } {
  const n = matrix[0].length
  const original = linearCode(q, n, matrix, kind)
  if (change === "extender") return { original, code: linearCode(q, n + 1, extendCode(q, original.G), "G") }
  if (change === "perforar") return { original, code: linearCode(q, n - 1, punctureCode(original.G, position), "G") }
  if (change === "recortar") return { original, code: linearCode(q, n - 1, original.H.length ? shortenCode(q, original.H, position) : punctureCode(original.G.filter((row) => !row[position]), position), "G") }
  return { original: null, code: original }
}

function Results({ q, matrix, kind, change, position }: { q: number; matrix: Matrix; kind: "G" | "H"; change: string; position: number }) {
  const { code, original } = useMemo(() => build(q, matrix, kind, change, position), [q, matrix, kind, change, position])
  const { n, k, d } = code
  const words = useMemo(() => (k && q ** k <= 256 ? codewords(q, code.G, n) : null), [q, k, n, code])
  const group = useMemo(() => (k ? automorphisms(code) : null), [k, code])
  if (!k) return <ResultCard label="Código" value="Trivial" detail="Solo contiene la palabra nula." />
  const limit = d === null ? null : bounds({ q, n, k, d })
  const nothing = <p className="text-sm text-muted-foreground">No tiene filas.</p>
  return (
    <>
      <ResultCard
        statement={original ? <MathBlock tex={`${paramsTex(original.n, original.k, original.d, q)}\\;\\longrightarrow\\;${paramsTex(n, k, d, q)}`} /> : undefined}
        label="Parámetros [n, k, d]"
        value={<MathBlock display={false} tex={paramsTex(n, k, d, q)} />}
        detail={d === null ? "Tiene demasiadas palabras para calcular aquí la distancia mínima." : `${q ** k <= 1e9 ? (q ** k).toLocaleString("es-ES") : `${q}^${k}`} palabras. Detecta ${d - 1} ${d === 2 ? "error" : "errores"} y corrige ${correctable(d)}.`}
      />
      <StatGrid>
        <Stat label="Tasa R = k/n" value={formatNumber(k / n, 3)} />
        <Stat label="¿Autoortogonal?" value={code.selfDual ? "Sí, y autodual" : code.selfOrthogonal ? "Sí" : "No"} />
        <Stat label="¿Sistemático?" value={code.systematic ? "Sí" : "Permutando columnas"} />
        <Stat label="Distancia del dual" value={code.dualD ?? (n === k ? "—" : "?")} />
      </StatGrid>
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel title="Generatriz G (reducida)"><NumberMatrix label="Matriz generatriz" rows={code.G} split={code.systematic ? k : undefined} /></Panel>
        <Panel title="Control H (reducida)">{code.H.length ? <NumberMatrix label="Matriz de control" rows={code.H} /> : nothing}</Panel>
      </div>
      <Panel title="En forma estándar: G = (I | A) y H = (−Aᵗ | I)">
        {!code.systematic && <p className="text-sm text-muted-foreground">Poniendo las columnas en el orden {code.order.map((c) => c + 1).join(", ")}, que da un código equivalente.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberMatrix label="Generatriz en forma estándar" rows={code.standardG} split={k} />
          {code.standardH.length > 0 && <NumberMatrix label="Control en forma estándar" rows={code.standardH} split={k} />}
        </div>
      </Panel>
      {code.weights && code.dualWeights && (
        <Panel title="Polinomios enumeradores de pesos">
          <MathBlock tex={`W(X)=${weightTex(code.weights)}`} />
          <MathBlock tex={`W^\\perp(X)=${weightTex(code.dualWeights)}`} />
          <p className="text-sm text-muted-foreground">El del dual sale del otro con la identidad de MacWilliams, sin escribir sus palabras.</p>
        </Panel>
      )}
      {words && <DataTable caption="Palabras del código" columns={["Palabra", "Peso"]} rows={words.map((w) => ({ key: w.join(), highlighted: weight(w) === d, cells: [<Mono key="w">{wordText(w)}</Mono>, weight(w)] }))} moreLabel={`Ver las ${words.length} palabras`} />}
      {limit && d !== null && (
        <DataTable
          caption="Cotas"
          columns={["Cota", "Dice que", "Aquí", "¿Se alcanza?"]}
          rows={[
            { key: "s", highlighted: limit.mds, cells: ["Singleton", "d ≤ n − k + 1", `${d} ≤ ${limit.singleton}`, limit.mds ? "Sí: es MDS" : "No"] },
            { key: "h", highlighted: limit.perfect, cells: ["Hamming", "bola de radio t ≤ q^(n−k)", `${limit.ball} ≤ ${limit.room}`, limit.perfect ? "Sí: es perfecto" : "No"] },
          ]}
        />
      )}
      {group && (
        <Panel title="Grupo de automorfismos">
          <p className="text-sm">Hay {group.length} {group.length === 1 ? "permutación" : "permutaciones"} de las posiciones que {group.length === 1 ? "deja" : "dejan"} el código igual{group.length > 24 ? "; las primeras" : ""}:</p>
          <Mono>{group.slice(0, 24).map(cycleText).join(", ")}{group.length > 24 ? "…" : ""}</Mono>
        </Panel>
      )}
      {n > MAX_AUTOMORPHISM_LENGTH && <Callout>Los automorfismos se calculan hasta longitud {MAX_AUTOMORPHISM_LENGTH}.</Callout>}
      <Steps title="De dónde sale cada cosa">
        <p>Las filas de G son una base del código; las de H, las ecuaciones que cumplen sus palabras: x está en el código si y solo si H·xᵗ = 0. Con operaciones por filas G se deja escalonada, y con ella se despeja H.</p>
        <p>La distancia mínima es el menor peso de una palabra no nula, porque d(x, y) es el peso de x − y. También es el menor número de columnas linealmente dependientes de H.</p>
        <p>G es la matriz de control del dual y H, su generatriz.</p>
      </Steps>
    </>
  )
}

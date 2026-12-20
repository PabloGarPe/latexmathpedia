"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { decodeProgram, encodeProgram, formatBig, MAX_DECODED_COMMANDS, MAX_DIGITS, PAIR_KINDS, pair, unpair, type PairKind } from "@/lib/tools/computability/encoding"
import { parseProgram } from "@/lib/tools/computability/while"
import { cn } from "@/lib/utils"

const MODES = [
  { value: "par", label: "Pareja de Cantor y su inversa" },
  { value: "pn", label: "Programa → número" },
  { value: "np", label: "Número → programa" },
  { value: "enum", label: "Enumerar los primeros programas" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = {
  modo: "par",
  tipo: "cantor",
  x: "2",
  y: "3",
  z: "100",
  prog: "while X1 ≠ 0 do\n  X1 := X1 - 1\nod",
  n: "714611",
  desde: "0",
  cuantos: "12",
}

function parseBig(text: string, name: string, max = MAX_DIGITS): { ok: true; value: bigint } | { ok: false; error: string } {
  const clean = text.trim().replace(/[\s_]/g, "")
  if (!/^\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un número natural.` }
  if (clean.length > max) return { ok: false, error: `${name} no puede tener más de ${max} cifras.` }
  return { ok: true, value: BigInt(clean) }
}

export function CantorTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "par") as Mode
  const kind = (values.tipo === "cutland" ? "cutland" : "cantor") as PairKind

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <SelectField label="Función de pareja" value={kind} onChange={(v) => setValue("tipo", v)} options={PAIR_KINDS} />
          {mode === "par" && (
            <>
              <TextField label="x" value={values.x} onChange={(v) => setValue("x", v)} />
              <TextField label="y" value={values.y} onChange={(v) => setValue("y", v)} />
              <TextField label="z (para la inversa)" value={values.z} onChange={(v) => setValue("z", v)} />
            </>
          )}
          {mode === "pn" && (
            <TextAreaField
              label="Programa While básico"
              value={values.prog}
              onChange={(v) => setValue("prog", v)}
              rows={9}
              hint="Solo Xi := 0, Xi := Xi + 1, Xi := Xi − 1 y while Xi ≠ 0 do … od, con variables X0, X1, X2… (Y es X0)."
            />
          )}
          {mode === "np" && <TextField label="Número" value={values.n} onChange={(v) => setValue("n", v)} hint="Un natural: todo número es un programa." />}
          {mode === "enum" && (
            <>
              <TextField label="Desde el número" value={values.desde} onChange={(v) => setValue("desde", v)} />
              <TextField label="Cuántos" value={values.cuantos} onChange={(v) => setValue("cuantos", v)} hint="Hasta 60." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "par" && <PairView kind={kind} x={values.x} y={values.y} z={values.z} />}
      {mode === "pn" && <ProgramToNumber kind={kind} source={values.prog} />}
      {mode === "np" && <NumberToProgram kind={kind} text={values.n} />}
      {mode === "enum" && <Enumeration kind={kind} from={values.desde} count={values.cuantos} />}
    </ToolLayout>
  )
}

function PairView({ kind, x, y, z }: { kind: PairKind; x: string; y: string; z: string }) {
  const px = parseBig(x, "x", 60)
  const py = parseBig(y, "y", 60)
  const pz = parseBig(z, "z")
  if (!px.ok && !pz.ok) return <InvalidNotice>{px.error}</InvalidNotice>
  if (kind === "cutland" && px.ok && px.value > BigInt(4000)) return <InvalidNotice>Con 2ˣ(2y+1)−1, x tiene que ser como mucho 4000.</InvalidNotice>
  const forward = px.ok && py.ok ? pair(kind, px.value, py.value) : null
  const backward = pz.ok ? unpair(kind, pz.value) : null
  // Rejilla de los primeros valores, con la celda (x, y) marcada.
  const size = 8
  const mark = px.ok && py.ok ? [px.value, py.value] : null
  return (
    <>
      {forward != null && px.ok && py.ok ? (
        <ResultCard
          label="⟨x, y⟩"
          statement={<span className="font-mono text-sm">{`⟨${px.value}, ${py.value}⟩`}</span>}
          value={formatBig(forward, 30)}
          detail={kind === "cantor" ? `(${px.value} + ${py.value})(${px.value} + ${py.value} + 1)/2 + ${py.value}` : `2^${px.value} · (2·${py.value} + 1) − 1`}
        />
      ) : (
        <Callout tone="warning">{!px.ok ? px.error : !py.ok ? py.error : ""}</Callout>
      )}
      {backward && pz.ok ? (
        <ResultCard
          peek={false}
          label="La inversa de z"
          statement={<span className="font-mono text-sm">{`z = ${formatBig(pz.value, 30)}`}</span>}
          value={`(${formatBig(backward[0], 20)}, ${formatBig(backward[1], 20)})`}
          detail={kind === "cantor" ? "Se busca la diagonal w = ⌊(√(8z+1) − 1)/2⌋ y y = z − w(w+1)/2." : "Se factoriza z + 1 = 2ˣ(2y + 1)."}
        />
      ) : (
        <Callout tone="warning">{pz.ok ? "" : pz.error}</Callout>
      )}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-center text-sm tabular-nums">
          <caption className="px-3 py-2 text-left text-xs text-muted-foreground">
            Los primeros valores de ⟨x, y⟩ (filas: x; columnas: y){kind === "cutland" ? "" : "; cada diagonal x + y = k es un tramo consecutivo"}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="px-2 py-1.5 text-muted-foreground">x \ y</th>
              {Array.from({ length: size }, (_, j) => (
                <th key={j} scope="col" className="px-2 py-1.5 font-medium">
                  {j}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: size }, (_, i) => (
              <tr key={i}>
                <th scope="row" className="px-2 py-1.5 font-medium">
                  {i}
                </th>
                {Array.from({ length: size }, (_, j) => (
                  <td key={j} className={cn("border-t px-2 py-1.5", mark && mark[0] === BigInt(i) && mark[1] === BigInt(j) && "bg-primary/15 font-semibold")}>
                    {formatBig(pair(kind, BigInt(i), BigInt(j)), 10)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function ProgramToNumber({ kind, source }: { kind: PairKind; source: string }) {
  const program = useMemo(() => parseProgram(source), [source])
  const encoded = useMemo(() => (program.ok ? encodeProgram(program.value, kind) : null), [program, kind])
  if (!program.ok) return <InvalidNotice>{program.error}</InvalidNotice>
  if (!encoded || !encoded.ok) return <InvalidNotice>{encoded && !encoded.ok ? encoded.error : ""}</InvalidNotice>
  const { code, listing } = encoded.value
  return (
    <>
      <ResultCard
        label="Número del programa"
        value={<span className="break-all text-2xl">{formatBig(code, 60)}</span>}
        detail={`${listing.length} instrucci${listing.length === 1 ? "ón" : "ones"}, ${code.toString().length} cifra${code.toString().length === 1 ? "" : "s"}.`}
      />
      <Steps title="Código de cada instrucción" >
        {listing.length ? (
          <DataTable
            caption="Instrucciones de fuera adentro; el while lleva dentro el número de su cuerpo"
            columns={["Instrucción", "Código"]}
            rows={listing.map((item, i) => ({
              key: i,
              cells: [<span key="t" className="block text-left font-mono" style={{ paddingLeft: `${item.depth * 1.25}rem` }}>{item.text}</span>, formatBig(item.code, 30)],
            }))}
          />
        ) : (
          <p>El programa vacío tiene el código 0.</p>
        )}
        <p className="text-muted-foreground">
          Con la lista de instrucciones I₁…Iₘ, el programa vale 1 + ⟨c(I₁), 1 + ⟨c(I₂), … 1 + ⟨c(Iₘ), 0⟩⟩⟩.
        </p>
      </Steps>
    </>
  )
}

function NumberToProgram({ kind, text }: { kind: PairKind; text: string }) {
  const parsed = parseBig(text, "El número")
  const decoded = useMemo(() => (parsed.ok ? decodeProgram(parsed.value, kind) : null), [parsed, kind])
  if (!parsed.ok) return <InvalidNotice>{parsed.error}</InvalidNotice>
  if (!decoded) return <InvalidNotice>El programa de ese número tiene más de {MAX_DECODED_COMMANDS} comandos: prueba con un número más pequeño.</InvalidNotice>
  return (
    <>
      <ResultCard label={`El programa número ${formatBig(parsed.value, 30)}`} value={decoded.commands === 0 ? "El programa vacío" : `${decoded.commands} comando${decoded.commands === 1 ? "" : "s"}`} />
      {decoded.commands > 0 && (
        <pre className="overflow-x-auto rounded-xl border bg-card p-3 font-mono text-sm leading-6" aria-label="Programa decodificado">
          {decoded.text}
        </pre>
      )}
    </>
  )
}

function Enumeration({ kind, from, count }: { kind: PairKind; from: string; count: string }) {
  const start = parseBig(from, "El número inicial", 40)
  const amount = parseBig(count, "La cantidad", 3)
  if (!start.ok) return <InvalidNotice>{start.error}</InvalidNotice>
  if (!amount.ok) return <InvalidNotice>{amount.error}</InvalidNotice>
  const n = Number(amount.value > BigInt(60) ? BigInt(60) : amount.value)
  if (n < 1) return <InvalidNotice>Pide al menos un programa.</InvalidNotice>
  const rows = Array.from({ length: n }, (_, i) => {
    const code = start.value + BigInt(i)
    const decoded = decodeProgram(code, kind)
    return { code, text: decoded ? decoded.text.replace(/\n\s*/g, "; ") || "(programa vacío)" : "(demasiado grande)" }
  })
  return (
    <>
      <ResultCard label="Programas enumerados" value={`${formatBig(start.value, 20)} … ${formatBig(start.value + BigInt(n - 1), 20)}`} detail="Todos los números son programas: la enumeración no se salta ninguno ni repite." />
      <StatGrid>
        <Stat label="Función de pareja" value={kind === "cantor" ? "Cantor" : "2ˣ(2y+1)−1"} />
        <Stat label="Programas" value={n} />
      </StatGrid>
      <DataTable caption="Cada número con el programa que codifica (los comandos separados por «;»)" columns={["Número", "Programa"]} rows={rows.map((row) => ({ key: row.code.toString(), cells: [formatBig(row.code, 20), <span key="p" className="block text-left font-mono">{row.text}</span>] }))} />
    </>
  )
}

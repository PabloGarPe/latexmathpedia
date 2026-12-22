"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, MonoResult } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { normalizeText } from "@/lib/tools/crypto/classical"
import { parsePlugs, parseThree, plugboardSettings, ROTORS, runEnigma, type RotorId } from "@/lib/tools/crypto/enigma"

const ROTOR_OPTIONS = (Object.keys(ROTORS) as RotorId[]).map((r) => ({ value: r, label: `Rotor ${r}` }))
const REFLECTOR_OPTIONS = [
  { value: "B", label: "Reflector B" },
  { value: "C", label: "Reflector C" },
] as const
const DEFAULTS = { texto: "ATAQUE AL AMANECER", izq: "I", cen: "II", der: "III", reflector: "B", anillos: "AAA", inicio: "AAA", panel: "AV BS CG" }

export function EnigmaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const rotors = [values.izq, values.cen, values.der].map((r, i) => (r in ROTORS ? r : (["I", "II", "III"] as const)[i])) as RotorId[]
  const reflector = values.reflector === "C" ? "C" : "B"
  const rings = parseThree(values.anillos, "Los anillos")
  const positions = parseThree(values.inicio, "La posición inicial")
  const plugs = parsePlugs(values.panel)
  const text = normalizeText(values.texto, "en").slice(0, 1000)
  const repeated = new Set(rotors).size < 3
  const steps = useMemo(
    () => (rings.ok && positions.ok && plugs.ok && !repeated ? runEnigma(text, { rotors, reflector, rings: rings.value, positions: positions.value, plugs: plugs.value }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, rotors.join(), reflector, values.anillos, values.inicio, values.panel],
  )
  const output = steps?.map((s) => s.output).join("") ?? ""
  const keys = plugs.ok ? BigInt(60) * BigInt(26 ** 3) * plugboardSettings(plugs.value.length) : BigInt(0)
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Texto" rows={3} value={values.texto} onChange={(v) => setValue("texto", v)} hint="26 letras. Escribe aquí el cifrado, con la misma posición inicial, para descifrarlo." />
          <SelectField label="Rotor izquierdo" value={rotors[0]} onChange={(v) => setValue("izq", v)} options={ROTOR_OPTIONS} />
          <SelectField label="Rotor central" value={rotors[1]} onChange={(v) => setValue("cen", v)} options={ROTOR_OPTIONS} />
          <SelectField label="Rotor derecho" value={rotors[2]} onChange={(v) => setValue("der", v)} options={ROTOR_OPTIONS} />
          <SelectField label="Reflector" value={reflector} onChange={(v) => setValue("reflector", v)} options={REFLECTOR_OPTIONS} />
          <TextField label="Anillos" value={values.anillos} onChange={(v) => setValue("anillos", v)} error={rings.ok ? null : rings.error} />
          <TextField label="Posición inicial" value={values.inicio} onChange={(v) => setValue("inicio", v)} error={positions.ok ? null : positions.error} />
          <TextField label="Panel de conexiones" value={values.panel} onChange={(v) => setValue("panel", v)} error={plugs.ok ? null : plugs.error} hint="Parejas de letras: AV BS CG." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!steps ? (
        <InvalidNotice>{repeated ? "Los tres rotores tienen que ser distintos." : undefined}</InvalidNotice>
      ) : !text ? (
        <InvalidNotice>Escribe alguna letra.</InvalidNotice>
      ) : (
        <>
          <ResultCard label="Salida" value={<MonoResult>{output.match(/.{1,5}/g)?.join(" ")}</MonoResult>} detail="En grupos de cinco, como se transmitía." />
          <StatGrid>
            <Stat label="Ventanas al acabar" value={steps[steps.length - 1].window} />
            <Stat label="Claves con este n.º de cables" value={<Mono>{keys.toLocaleString("es-ES")}</Mono>} />
          </StatGrid>
          <DataTable
            caption="El camino de cada letra: panel, tres rotores, reflector, tres rotores de vuelta y panel"
            columns={["Letra", "Ventanas", "Camino", "Sale"]}
            rows={steps.map((s, i) => ({ key: i, cells: [s.input, <Mono key="w">{s.window}</Mono>, <Mono key="p">{[s.input, ...s.path].join(" → ")}</Mono>, <strong key="o">{s.output}</strong>] }))}
            moreLabel={`Ver las ${steps.length} letras`}
          />
          <Steps title="Por qué fue tan difícil de romper, y por dónde se rompió">
            <p>El rotor derecho avanza con cada letra, así que la sustitución cambia en cada pulsación: es un Vigenère con período de casi 26³. Las claves de arriba cuentan 60 formas de elegir y ordenar tres rotores entre cinco, 26³ posiciones y los cables del panel.</p>
            <p>El reflector hace que la máquina sea su propia inversa (cifrar dos veces devuelve el texto), pero también que <strong>ninguna letra se cifre en sí misma</strong>. Con una palabra que se sabía que estaba en el mensaje, eso descartaba posiciones: fue la base de las bombas de Bletchley Park.</p>
          </Steps>
        </>
      )}
    </ToolLayout>
  )
}

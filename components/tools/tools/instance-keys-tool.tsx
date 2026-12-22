"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyze, nameSet, parseTable, type Table } from "@/lib/tools/db/instance-keys"

const DEFAULTS = { tabla: "dni,nombre,dept,jefe\n1,Ana,A,Marta\n2,Ana,A,Marta\n3,Luis,B,Pedro\n4,Eva,B,Pedro" }

export function InstanceKeysTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const table = useMemo(() => parseTable(values.tabla), [values.tabla])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Tabla (cabecera y filas)" value={values.tabla} onChange={(v) => setValue("tabla", v)} rows={9} error={table.ok ? null : table.error} hint="Valores separados por comas, punto y coma o tabuladores (puedes pegar desde una hoja de cálculo). Hasta 10 columnas y 500 filas." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {table.ok ? <Results table={table.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ table }: { table: Table }) {
  const r = useMemo(() => analyze(table), [table])
  const text = (m: number) => nameSet(m, table.attrs)
  const primeAttrs = new Set(r.candidateKeys.flatMap((m) => table.attrs.filter((_, i) => m & (1 << i))))
  return (
    <>
      <ResultCard
        label="Claves candidatas que cumple la instancia"
        value={r.candidateKeys.length === 0 ? "Ninguna (hay filas repetidas)" : r.candidateKeys.map((m) => `{${text(m)}}`).join(" · ")}
        detail={`${table.rows.length} filas, ${table.attrs.length} atributos. ${r.superkeys.length} superclaves. ${primeAttrs.size ? `Atributos primos: ${[...primeAttrs].join(", ")}.` : ""}${r.duplicates > 0 ? ` Hay ${r.duplicates} fila(s) repetida(s): una relación es un conjunto, así que no puede haber ninguna clave.` : ""}`}
      />
      <DataTable caption="Dependencias funcionales mínimas que no contradicen los datos" columns={["Determinante", "Determina a"]} rows={r.fds.length === 0 ? [{ key: "none", cells: ["—", "ninguna con menos de 4 atributos a la izquierda"] }] : r.fds.map((f, i) => ({ key: i, cells: [text(f.lhs), text(f.rhs)] }))} />
      <DataTable caption="Superclaves" columns={["Superclave", "¿Candidata?"]} rows={r.superkeys.slice(0, 40).map((m) => ({ key: m, cells: [text(m), r.candidateKeys.includes(m) ? "Sí (mínima)" : "No"] }))} />
      <Callout>Una instancia solo puede <strong>refutar</strong> una dependencia o una clave, nunca demostrarla: lo que sale es lo que estos datos no contradicen. Una clave de verdad es una restricción del esquema, no de la tabla de hoy.</Callout>
    </>
  )
}

"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { EXAMPLE, parseModel, toSql, toTables } from "@/lib/tools/db/er"

const DEFAULTS = { modelo: EXAMPLE }

export function ErTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const model = useMemo(() => parseModel(values.modelo), [values.modelo])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Modelo entidad-relación" value={values.modelo} onChange={(v) => setValue("modelo", v)} rows={10} error={model.ok ? null : model.error} hint="«entidad A(*clave, atributo)»; «debil B(*parcial, x) de A»; «relacion R(A N, B 1; atributo)». El número es la cardinalidad máxima del participante (1 o N); un ! al final marca participación total." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {model.ok ? <Results model={model.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ model }: { model: Parameters<typeof toTables>[0] }) {
  const { tables, notes } = useMemo(() => toTables(model), [model])
  const sql = useMemo(() => toSql(tables, model), [tables, model])
  return (
    <>
      <ResultCard label="Paso a tablas" value={`${tables.length} tabla${tables.length === 1 ? "" : "s"}`} detail={`${model.entities.length} entidad${model.entities.length === 1 ? "" : "es"} y ${model.relations.length} relación${model.relations.length === 1 ? "" : "es"}: ${tables.map((t) => t.name).join(", ")}.`} />
      {tables.map((t) => (
        <DataTable
          key={t.name}
          caption={`${t.name} (de la ${t.origin})`}
          columns={["Columna", "Clave", "Restricciones"]}
          rows={t.columns.map((c, i) => ({ key: i, cells: [c.name, c.pk ? (c.fk ? "PK, FK" : "PK") : c.fk ? "FK" : "", [!c.nullable && !c.pk ? "NOT NULL" : "", c.unique ? "UNIQUE" : "", ...t.fks.filter((f) => f.columns.includes(c.name)).map((f) => `→ ${f.table}`)].filter(Boolean).join(", ")] }))}
        />
      ))}
      <Steps title="Reglas aplicadas">
        {notes.length === 0 ? <p>Solo hay entidades: cada una es una tabla.</p> : notes.map((n, i) => <p key={i}>{n}</p>)}
      </Steps>
      <Steps title="SQL">
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">{sql}</pre>
      </Steps>
      <Callout>Es la traducción estándar. Hay decisiones de diseño que no se ven en el diagrama: en una 1:1 la clave foránea puede ir en cualquiera de las dos tablas, y los tipos de datos son una suposición (INTEGER o VARCHAR(50)).</Callout>
    </>
  )
}

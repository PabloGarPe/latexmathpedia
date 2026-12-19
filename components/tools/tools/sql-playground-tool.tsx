"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Play } from "lucide-react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { useSqlEngine, type RunOutcome } from "@/hooks/use-sql-engine"
import { DEFAULT_DB, SAMPLE_DBS, defaultQuery, getSampleDb, sampleScript } from "@/lib/tools/db/sample-data"
import { SHOWN_ROWS } from "@/lib/tools/db/sql-types"

const DEFAULTS = { bd: DEFAULT_DB, q: defaultQuery(DEFAULT_DB) }

export function SqlPlaygroundTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const db = getSampleDb(values.bd)
  const script = useMemo(() => sampleScript(db), [db])
  const engine = useSqlEngine(script)
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [running, setRunning] = useState(false)
  const autoRun = useRef(typeof initial.q === "string")

  const execute = async () => {
    if (engine.state !== "ready" || running) return
    setRunning(true)
    setOutcome(await engine.run(values.q))
    setRunning(false)
  }

  // Un enlace con una consulta (la de la herramienta de álgebra relacional, o una compartida) se ejecuta al cargar.
  useEffect(() => {
    if (engine.state === "ready" && autoRun.current) {
      autoRun.current = false
      void execute()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine.state])

  // Cambiar de base cambia la consulta si todavía era la de ejemplo de la anterior.
  const changeDb = (id: string) => {
    if (values.q === defaultQuery(values.bd)) setValue("q", defaultQuery(id))
    setValue("bd", id)
    setOutcome(null)
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Base de ejemplo" value={db.id} onChange={changeDb} options={SAMPLE_DBS.map((d) => ({ value: d.id, label: d.label }))} />
          <p className="text-xs text-muted-foreground">{db.description}</p>
          <div
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault()
                void execute()
              }
            }}
          >
            <TextAreaField label="Consulta SQL" value={values.q} onChange={(v) => setValue("q", v)} hint="SQLite. Puedes escribir varias sentencias separadas por «;». Ctrl + Intro ejecuta." rows={9} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void execute()} disabled={engine.state !== "ready" || running} className="cursor-pointer">
              <Play aria-hidden="true" />
              {running ? "Ejecutando…" : "Ejecutar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                engine.reset()
                setOutcome(null)
              }}
              disabled={engine.state === "loading"}
              className="cursor-pointer"
            >
              Restablecer la base
            </Button>
          </div>
          <ToolActions
            onReset={() => {
              reset()
              setOutcome(null)
            }}
          />
        </>
      }
    >
      {engine.state === "loading" && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground" role="status">Cargando SQLite en tu navegador…</p>}
      {engine.state === "failed" && <Callout tone="warning">No se ha podido cargar SQLite en este navegador. Recarga la página; si sigue igual, prueba con otro navegador.</Callout>}
      {engine.state === "ready" && !outcome && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Escribe una consulta y pulsa <strong>Ejecutar</strong> (o Ctrl + Intro). La base se carga en tu navegador: lo que cambies no se guarda ni lo ve nadie.</p>}
      {outcome && !outcome.ok && (
        <Callout tone="warning">
          <strong>{outcome.timedOut ? "Consulta cancelada." : "Error de SQL."}</strong> {outcome.error}
        </Callout>
      )}
      {outcome?.ok && outcome.results.length === 0 && <Callout>La consulta no tiene ninguna sentencia que ejecutar.</Callout>}
      {outcome?.ok &&
        outcome.results.map((result, i) =>
          result.kind === "rows" ? (
            <div key={i} className="space-y-1.5">
              <DataTable
                caption={`${result.truncated ? `Más de ${result.total}` : result.total} ${result.total === 1 ? "fila" : "filas"}${result.total > SHOWN_ROWS ? ` (se muestran las primeras ${SHOWN_ROWS})` : ""} · ${result.sql.replace(/\s+/g, " ").slice(0, 80)}${result.sql.length > 80 ? "…" : ""}`}
                columns={result.columns.map((c, k) => c || `col${k + 1}`)}
                rows={result.rows.map((row, k) => ({ key: k, cells: row.map((c) => (c == null ? <span key="n" className="text-muted-foreground">NULL</span> : c)) }))}
              />
            </div>
          ) : (
            <Callout key={i}>
              <span className="font-mono text-xs">{result.sql.replace(/\s+/g, " ").slice(0, 80)}</span> — {result.changes} {result.changes === 1 ? "fila afectada" : "filas afectadas"}.
            </Callout>
          ),
        )}
      {engine.state === "ready" && engine.schema.length > 0 && (
        <Steps title={`Tablas de la base (${engine.schema.length})`}>
          <ul className="space-y-2">
            {engine.schema.map((table) => (
              <li key={table.name}>
                <span className="font-medium">{table.name}</span> <span className="text-muted-foreground">({table.rows} filas)</span>
                <br />
                <span className="font-mono text-xs text-muted-foreground">
                  {table.columns.map((c) => `${c.name}${c.type ? ` ${c.type}` : ""}${c.pk ? " PK" : ""}`).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        </Steps>
      )}
    </ToolLayout>
  )
}

"use client"

import Link from "next/link"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { evaluate, parseProgram, runProgram, toSql, type Statement, type Step, type Table } from "@/lib/tools/db/relational"
import { DEFAULT_DB, SAMPLE_DBS, getSampleDb, type Cell, type SampleDb } from "@/lib/tools/db/sample-data"

const DEFAULTS = { bd: DEFAULT_DB, e: "D ← ρ[cod->cod_dep, nombre->dep](Departamento)\nπ[nombre, dep](σ[salario > 2500](Empleado ⋈ D))" }
const SYMBOLS = [
  { symbol: "σ[ ]", title: "Selección σ[condición](R)" },
  { symbol: "π[ ]", title: "Proyección π[atributos](R)" },
  { symbol: "ρ[ ]", title: "Renombrado ρ[S](R) o ρ[viejo->nuevo](R)" },
  { symbol: "×", title: "Producto cartesiano" },
  { symbol: "⋈", title: "Reunión natural (⋈[condición] para la reunión θ)" },
  { symbol: "∪", title: "Unión" },
  { symbol: "∩", title: "Intersección" },
  { symbol: "−", title: "Diferencia" },
  { symbol: "←", title: "Guardar un resultado: T ← expresión" },
  { symbol: "∧", title: "y" },
  { symbol: "∨", title: "o" },
  { symbol: "¬", title: "no" },
  { symbol: "≠", title: "distinto" },
  { symbol: "≤", title: "menor o igual" },
  { symbol: "≥", title: "mayor o igual" },
] as const

const show = (cell: Cell) => (cell == null ? "NULL" : typeof cell === "number" ? String(cell).replace(".", ",") : cell)

export function RelationalAlgebraTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const db = getSampleDb(values.bd)
  const parsed = parseProgram(values.e)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Base de ejemplo" value={db.id} onChange={(v) => setValue("bd", v)} options={SAMPLE_DBS.map((d) => ({ value: d.id, label: d.label }))} />
          <p className="text-xs text-muted-foreground">{db.description}</p>
          <TextAreaField
            label="Expresión"
            value={values.e}
            onChange={(v) => setValue("e", v)}
            error={parsed.ok ? null : parsed.error}
            hint="Una línea por paso: «T ← expresión» guarda un resultado y la última línea es lo que se calcula."
            rows={6}
          />
          <SymbolButtons symbols={SYMBOLS} label="Símbolos del álgebra relacional" onInsert={(s) => setValue("e", `${values.e}${s}`)} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results db={db} statements={parsed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function TableView({ table, caption }: { table: Table; caption: string }) {
  return (
    <DataTable
      caption={caption}
      columns={table.columns.map((c, i) => (table.columns.filter((d) => d.name === c.name).length > 1 && c.rel ? `${c.rel}.${c.name}` : c.name) || String(i))}
      rows={table.rows.map((row, i) => ({ key: i, cells: row.map(show) }))}
    />
  )
}

function Results({ db, statements }: { db: SampleDb; statements: Statement[] }) {
  const program = runProgram(statements, db.relations)
  const last = statements[statements.length - 1]
  // La consulta SQL de la última línea (las anteriores pasan a ser vistas con su nombre).
  let sql = ""
  if (!program.error) {
    const names = new Set(db.relations.map((r) => r.name.toLowerCase()))
    const columnsOf = (expr: (typeof last)["expr"]) => evaluate(expr, program.env, [] as Step[]).columns.map((c) => c.name)
    const views: string[] = []
    for (const [index, statement] of statements.entries()) {
      const text = toSql(statement.expr, { isBase: (name) => names.has(name.toLowerCase()), columnsOf })
      if (statement.name) {
        views.push(`CREATE VIEW ${statement.name} AS\n${text};`)
        names.add(statement.name.toLowerCase())
      } else if (index === statements.length - 1) sql = text + ";"
    }
    if (!sql) sql = `SELECT * FROM ${last.name};`
    if (views.length) sql = `${views.join("\n\n")}\n\n${sql}`
  }
  const sqlLink = `/herramientas/zona-de-pruebas-sql?bd=${db.id}&q=${encodeURIComponent(sql)}`
  return (
    <>
      {program.error ? (
        <Callout tone="warning">
          <strong>No se puede evaluar.</strong> {program.error}
        </Callout>
      ) : (
        <ResultCard label="Resultado" value={`${program.result.rows.length} ${program.result.rows.length === 1 ? "fila" : "filas"}`} detail={`${program.result.columns.length} ${program.result.columns.length === 1 ? "atributo" : "atributos"}: ${program.result.columns.map((c) => c.name).join(", ")}`} />
      )}
      {!program.error && <TableView table={program.result} caption={`Resultado de ${last.name ?? "la expresión"}`} />}
      {!program.error && (
        <div className="rounded-xl border bg-card p-3">
          <h3 className="mb-2 text-sm font-medium">Consulta SQL equivalente</h3>
          <pre className="overflow-x-auto rounded-md bg-muted/50 p-3 text-sm leading-relaxed">
            <code>{sql}</code>
          </pre>
          <p className="mt-2 text-xs text-muted-foreground">
            En SQL se quitan las repeticiones con <code>DISTINCT</code> y las operaciones de conjuntos con <code>UNION</code>, <code>INTERSECT</code> y <code>EXCEPT</code>.{" "}
            <Link href={sqlLink} className="font-medium text-foreground underline underline-offset-2">
              Probarla en la zona de pruebas SQL
            </Link>
            .
          </p>
        </div>
      )}
      {program.steps.length > 0 && (
        <Steps title={`Resultado de cada operador (${program.steps.length})`}>
          <div className="space-y-4">
            {program.steps.map((step, i) => (
              <div key={i}>
                <p className="mb-1.5 text-sm">
                  <span className="font-medium">{i + 1}. {step.operator}</span>
                  {step.name && <span className="text-muted-foreground"> → se guarda como {step.name}</span>}
                </p>
                <p className="mb-2 overflow-x-auto font-mono text-xs text-muted-foreground">{step.label}</p>
                <TableView table={step.table} caption={`${step.table.rows.length} ${step.table.rows.length === 1 ? "fila" : "filas"}`} />
              </div>
            ))}
          </div>
        </Steps>
      )}
      <StatGrid>
        <Stat label="Líneas" value={String(statements.length)} />
        <Stat label="Operadores" value={String(program.steps.length)} />
        <Stat label="Relaciones" value={String(db.relations.length)} />
      </StatGrid>
      <Steps title="Relaciones de la base de ejemplo">
        <div className="space-y-4">
          {db.relations.map((r) => (
            <TableView key={r.name} caption={`${r.name}(${r.columns.join(", ")})`} table={{ columns: r.columns.map((name) => ({ name, rel: r.name })), rows: r.rows }} />
          ))}
        </div>
      </Steps>
    </>
  )
}

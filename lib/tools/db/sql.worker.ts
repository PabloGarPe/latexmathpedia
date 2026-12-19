/// <reference lib="webworker" />
// SQLite (sql.js, WebAssembly) en un Web Worker: una consulta que no termina (una CTE recursiva sin fin) se
// corta cerrando el worker en vez de congelar la página. El binario está en `public/sql-wasm-browser.wasm`.
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js"
import { COUNTED_ROWS, SHOWN_ROWS, type SqlResult, type TableInfo, type WorkerRequest, type WorkerResponse } from "./sql-types"

let engine: Promise<SqlJsStatic> | null = null
let db: Database | null = null

const cell = (value: unknown): string | number | null => (value == null ? null : typeof value === "number" || typeof value === "string" ? value : value instanceof Uint8Array ? `[BLOB ${value.length} bytes]` : String(value))

function schema(database: Database): TableInfo[] {
  const tables = database.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name")[0]?.values ?? []
  return tables.map(([name]) => {
    const info = database.exec(`PRAGMA table_info("${String(name).replace(/"/g, '""')}")`)[0]?.values ?? []
    const count = database.exec(`SELECT COUNT(*) FROM "${String(name).replace(/"/g, '""')}"`)[0]?.values[0][0]
    return { name: String(name), columns: info.map((c) => ({ name: String(c[1]), type: String(c[2] || ""), pk: Number(c[5]) > 0 })), rows: Number(count ?? 0) }
  })
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const message = event.data
  const reply = (response: WorkerResponse) => (self as unknown as Worker).postMessage(response)
  try {
    const SQL = await (engine ??= initSqlJs({ locateFile: () => "/sql-wasm-browser.wasm" }))
    if (message.type === "init") {
      db?.close()
      db = new SQL.Database()
      db.run(message.script)
      reply({ id: message.id, ok: true, results: [], schema: schema(db) })
      return
    }
    if (!db) throw new Error("La base de datos no está lista.")
    const results: SqlResult[] = []
    try {
      for (const statement of db.iterateStatements(message.sql)) {
        const columns = statement.getColumnNames()
        const sql = statement.getSQL().trim()
        if (columns.length === 0) {
          statement.step()
          results.push({ kind: "run", sql, changes: db.getRowsModified() })
          continue
        }
        const rows: (string | number | null)[][] = []
        let total = 0
        let truncated = false
        while (statement.step()) {
          total++
          if (rows.length < SHOWN_ROWS) rows.push(statement.get().map(cell))
          if (total >= COUNTED_ROWS) {
            truncated = true
            break
          }
        }
        results.push({ kind: "rows", sql, columns, rows, total, truncated })
      }
    } catch (error) {
      reply({ id: message.id, ok: false, error: error instanceof Error ? error.message : String(error), schema: schema(db) })
      return
    }
    reply({ id: message.id, ok: true, results, schema: schema(db) })
  } catch (error) {
    reply({ id: message.id, ok: false, error: error instanceof Error ? error.message : String(error) })
  }
}

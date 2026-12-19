// Mensajes entre la página y el worker de SQLite (`sql.worker.ts`). Va aparte para poder importar las constantes
// desde la página sin cargar el worker.
export type WorkerRequest = { id: number; type: "init"; script: string } | { id: number; type: "exec"; sql: string }
export type SqlResult =
  | { kind: "rows"; sql: string; columns: string[]; rows: (string | number | null)[][]; total: number; truncated: boolean }
  | { kind: "run"; sql: string; changes: number }
export type TableInfo = { name: string; columns: { name: string; type: string; pk: boolean }[]; rows: number }
export type WorkerResponse = { id: number; ok: true; results: SqlResult[]; schema: TableInfo[] } | { id: number; ok: false; error: string; schema?: TableInfo[] }

export const SHOWN_ROWS = 500
export const COUNTED_ROWS = 20000


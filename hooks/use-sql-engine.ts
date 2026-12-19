"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { SqlResult, TableInfo, WorkerRequest, WorkerResponse } from "@/lib/tools/db/sql-types"

// SQLite en un Web Worker (`lib/tools/db/sql.worker.ts`): se crea al montar, carga el guion de la base de ejemplo
// y ejecuta consultas. Una consulta que pasa de `TIMEOUT_MS` se cancela cerrando el worker, y la base se vuelve a
// cargar desde el guion (los cambios que se hubieran hecho se pierden, y así se avisa).
export const TIMEOUT_MS = 5000

type Request<T> = T extends unknown ? Omit<T, "id"> : never

export type RunOutcome = { ok: true; results: SqlResult[] } | { ok: false; error: string; timedOut?: boolean }
export type EngineState = "loading" | "ready" | "failed"

export function useSqlEngine(script: string) {
  const workerRef = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, (response: WorkerResponse) => void>())
  const nextId = useRef(1)
  const scriptRef = useRef(script)
  const [state, setState] = useState<EngineState>("loading")
  const [schema, setSchema] = useState<TableInfo[]>([])

  const spawn = useCallback(() => {
    const worker = new Worker(new URL("../lib/tools/db/sql.worker.ts", import.meta.url), { type: "module" })
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      pending.current.get(event.data.id)?.(event.data)
      pending.current.delete(event.data.id)
    }
    worker.onerror = () => setState("failed")
    workerRef.current = worker
    return worker
  }, [])

  const post = useCallback((worker: Worker, request: Request<WorkerRequest>, timeout = TIMEOUT_MS) => {
    return new Promise<WorkerResponse | "timeout">((resolve) => {
      const id = nextId.current++
      const timer = window.setTimeout(() => {
        pending.current.delete(id)
        resolve("timeout")
      }, timeout)
      pending.current.set(id, (response) => {
        window.clearTimeout(timer)
        resolve(response)
      })
      worker.postMessage({ ...request, id } as WorkerRequest)
    })
  }, [])

  const init = useCallback(
    async (worker: Worker) => {
      setState("loading")
      const response = await post(worker, { type: "init", script: scriptRef.current }, 20000)
      if (response === "timeout" || !response.ok) {
        setState("failed")
        return false
      }
      setSchema(response.schema)
      setState("ready")
      return true
    },
    [post],
  )

  // La base cambia con el guion: se vuelve a cargar en el mismo worker.
  useEffect(() => {
    scriptRef.current = script
    const worker = workerRef.current ?? spawn()
    void init(worker)
  }, [script, spawn, init])

  useEffect(
    () => () => {
      workerRef.current?.terminate()
      workerRef.current = null
    },
    [],
  )

  const run = useCallback(
    async (sql: string): Promise<RunOutcome> => {
      const worker = workerRef.current
      if (!worker) return { ok: false, error: "El motor SQL aún no está listo." }
      const response = await post(worker, { type: "exec", sql })
      if (response === "timeout") {
        // Se descarta el worker (sigue ocupado) y se levanta otro con la base original.
        worker.terminate()
        pending.current.clear()
        void init(spawn())
        return { ok: false, timedOut: true, error: `La consulta tardó más de ${TIMEOUT_MS / 1000} s y se ha cancelado. La base ha vuelto a su estado inicial.` }
      }
      if (response.schema) setSchema(response.schema)
      return response.ok ? { ok: true, results: response.results } : { ok: false, error: response.error }
    },
    [post, spawn, init],
  )

  const reset = useCallback(() => {
    const worker = workerRef.current
    if (worker) void init(worker)
  }, [init])

  return { state, schema, run, reset }
}

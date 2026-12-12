"use client"

import { useCallback, useEffect, useRef, useState } from "react"

const MAX_LENGTH = 4000

// Estado de los campos de una herramienta, guardado en la URL para poder compartir un cálculo
// (`?n=10&p=0,25`). Parte de los valores por defecto y de los parámetros de la URL que llegan del
// servidor (así el HTML ya trae el resultado compartido). Los cambios se escriben con
// `history.replaceState`, sin pasar por el router: no se vuelve a pedir la página al servidor en cada
// tecla. Solo se escriben los valores distintos del de por defecto.
export function useToolState<T extends Record<string, string>>(defaults: T, initial: Record<string, string | undefined>) {
  const defaultsRef = useRef(defaults)
  const [values, setValues] = useState<T>(() => {
    const start = { ...defaults } as Record<string, string>
    for (const key of Object.keys(defaults)) {
      const value = initial[key]
      if (typeof value === "string") start[key] = value.slice(0, MAX_LENGTH)
    }
    return start as T
  })

  const setValue = useCallback(<K extends keyof T>(key: K, value: string) => setValues((previous) => ({ ...previous, [key]: value })), [])

  useEffect(() => {
    const params = new URLSearchParams()
    for (const key of Object.keys(defaultsRef.current)) {
      if (values[key] !== defaultsRef.current[key]) params.set(key, values[key])
    }
    const query = params.toString()
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url)
  }, [values])

  const reset = useCallback(() => setValues({ ...defaultsRef.current }), [])

  return { values, setValue, reset }
}

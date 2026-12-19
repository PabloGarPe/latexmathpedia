"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"

// Etiqueta de la última miga de pan cuando solo la conoce la página (el título de un post del blog:
// la cabecera es de cliente y no tiene los posts). La página la declara con <BreadcrumbLabel> y
// la cabecera la lee; no hace falta ninguna petición. Mientras no llega, la cabecera usa su texto genérico.
// `parents` son las migas de encima (asignatura y tema de una chuleta, #379) cuando la ruta no sigue su jerarquía.
export type BreadcrumbParent = { label: string; href: string }
type Value = { label: string | null; parents: BreadcrumbParent[]; setLabel: (label: string | null, parents?: BreadcrumbParent[]) => void }

const BreadcrumbLabelContext = createContext<Value>({ label: null, parents: [], setLabel: () => {} })

export function BreadcrumbLabelProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ label: string | null; parents: BreadcrumbParent[] }>({ label: null, parents: [] })
  const value = useMemo<Value>(
    () => ({ ...state, setLabel: (label, parents = []) => setState({ label, parents }) }),
    [state],
  )
  return <BreadcrumbLabelContext.Provider value={value}>{children}</BreadcrumbLabelContext.Provider>
}

export function useBreadcrumbLabel() {
  return useContext(BreadcrumbLabelContext).label
}

export function useBreadcrumbParents() {
  return useContext(BreadcrumbLabelContext).parents
}

// Se puede pintar desde un Server Component (la página); no renderiza nada.
export function BreadcrumbLabel({ label, parents }: { label: string; parents?: BreadcrumbParent[] }) {
  const { setLabel } = useContext(BreadcrumbLabelContext)
  // Clave estable: `parents` llega como un array nuevo en cada render de la página.
  const key = parents ? JSON.stringify(parents) : ""
  useEffect(() => {
    setLabel(label, key ? (JSON.parse(key) as BreadcrumbParent[]) : [])
    return () => setLabel(null)
  }, [label, key, setLabel])
  return null
}

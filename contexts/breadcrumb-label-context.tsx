"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

// Etiqueta de la última miga de pan cuando solo la conoce la página (el título de un post del blog:
// la cabecera es de cliente y no tiene los posts). La página la declara con <BreadcrumbLabel> y
// la cabecera la lee; no hace falta ninguna petición. Mientras no llega, la cabecera usa su texto genérico.
// `parents` son las migas de encima (asignatura y tema de una chuleta, #379) cuando la ruta no sigue su jerarquía.
export type BreadcrumbParent = { label: string; href: string }
type Value = { label: string | null; parents: BreadcrumbParent[]; setLabel: (label: string | null, parents?: BreadcrumbParent[]) => void }

const BreadcrumbLabelContext = createContext<Value>({ label: null, parents: [], setLabel: () => {} })

const sameParents = (a: BreadcrumbParent[], b: BreadcrumbParent[]) => a.length === b.length && a.every((p, i) => p.label === b[i].label && p.href === b[i].href)

export function BreadcrumbLabelProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ label: string | null; parents: BreadcrumbParent[] }>({ label: null, parents: [] })
  // `setLabel` tiene que ser estable y no cambiar el estado si no cambia nada: `BreadcrumbLabel` lo lleva en las
  // dependencias de su efecto, y su limpieza lo llama con `null`; con una función nueva en cada estado, o un
  // estado nuevo en cada llamada, el efecto se repetía sin fin (bucle de renderizados en blog, chuletas y herramientas).
  const setLabel = useCallback(
    (label: string | null, parents: BreadcrumbParent[] = []) => setState((previous) => (previous.label === label && sameParents(previous.parents, parents) ? previous : { label, parents })),
    [],
  )
  const value = useMemo<Value>(() => ({ ...state, setLabel }), [state, setLabel])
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

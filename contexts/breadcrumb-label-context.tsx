"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"

// Etiqueta de la última miga de pan cuando solo la conoce la página (el título de un post del blog:
// la cabecera es de cliente y no tiene los posts). La página la declara con <BreadcrumbLabel> y
// la cabecera la lee; no hace falta ninguna petición. Mientras no llega, la cabecera usa su texto genérico.
type Value = { label: string | null; setLabel: (label: string | null) => void }

const BreadcrumbLabelContext = createContext<Value>({ label: null, setLabel: () => {} })

export function BreadcrumbLabelProvider({ children }: { children: React.ReactNode }) {
  const [label, setLabel] = useState<string | null>(null)
  const value = useMemo(() => ({ label, setLabel }), [label])
  return <BreadcrumbLabelContext.Provider value={value}>{children}</BreadcrumbLabelContext.Provider>
}

export function useBreadcrumbLabel() {
  return useContext(BreadcrumbLabelContext).label
}

// Se puede pintar desde un Server Component (la página); no renderiza nada.
export function BreadcrumbLabel({ label }: { label: string }) {
  const { setLabel } = useContext(BreadcrumbLabelContext)
  useEffect(() => {
    setLabel(label)
    return () => setLabel(null)
  }, [label, setLabel])
  return null
}

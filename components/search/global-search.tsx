"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { OPEN_SEARCH_EVENT } from "@/lib/search"
import { cn } from "@/lib/utils"

const loadDialog = () => import("@/components/search/search-dialog").then((module) => module.SearchDialog)
const SearchDialog = dynamic(loadDialog, { ssr: false })
// Adelanta la descarga para que al pulsar ya esté; si falla, se vuelve a pedir al abrir.
const preload = () => void loadDialog().catch(() => {})

// Buscador global: botón del header (lupa en móvil) que abre una paleta con asignaturas, apuntes,
// cuestionarios y blog. También se abre con Ctrl/⌘ K desde cualquier página.
export function GlobalSearch({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  // La paleta se monta al abrirla por primera vez y ya se queda, con lo que se había escrito.
  const [mounted, setMounted] = useState(false)
  const [isMac, setIsMac] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent)), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  // Otros botones de la página (el buscador de la portada) lo abren con un evento.
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_SEARCH_EVENT, onOpen)
  }, [])

  // Al navegar (también con el botón atrás) se cierra.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        onPointerEnter={preload}
        onFocus={preload}
        aria-label="Buscar"
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          "h-8 cursor-pointer justify-start gap-2 px-2 font-normal text-muted-foreground shadow-none max-sm:w-8 max-sm:justify-center sm:w-64",
          className,
        )}
      >
        <Search className="size-4 opacity-60" />
        <span className="hidden flex-1 text-left sm:inline">Buscar…</span>
        <kbd className="pointer-events-none hidden rounded border bg-muted px-1.5 font-mono text-[0.625rem] font-medium sm:inline">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </Button>

      {mounted && <SearchDialog open={open} onOpenChange={setOpen} />}
    </>
  )
}

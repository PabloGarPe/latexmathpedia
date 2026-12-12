"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export type PdfPanelTab = "comments" | "details"

type Snap = "half" | "full"

const MOBILE_QUERY = "(max-width: 767px)"
// Alturas de la hoja en móvil: media (se sigue viendo la página) y entera (menos un margen arriba).
const HALF_RATIO = 0.62
const FULL_GAP_PX = 8
// Movimiento mínimo para que cuente como arrastre (por debajo es un toque) y velocidad de "lanzar".
const DRAG_THRESHOLD_PX = 6
const FLICK_PX_PER_MS = 0.5

type DragState = {
  pointerId: number
  startY: number
  startHeight: number
  lastY: number
  lastTime: number
  velocity: number
  active: boolean
}

/**
 * Arrastre de la hoja inferior en móvil desde el asa o la cabecera: sigue al dedo y al soltar se
 * ajusta a media altura o entera, o se cierra si baja mucho. Un "lanzamiento" rápido manda más que
 * la posición. No se arrastra desde las pestañas ni desde el botón de cerrar.
 */
function useSheetDrag(snap: Snap, setSnap: (snap: Snap) => void, onClose: () => void) {
  const panelRef = useRef<HTMLElement>(null)
  const suppressClick = useRef(false)
  const [dragHeight, setDragHeight] = useState<number | null>(null)
  // Cierre más reciente de snap/onClose para los listeners de window, que viven durante el arrastre.
  const latest = useRef({ snap, setSnap, onClose })
  useLayoutEffect(() => {
    latest.current = { snap, setSnap, onClose }
  })

  const containerHeight = () => panelRef.current?.parentElement?.clientHeight ?? 0

  // Al moverse, el puntero sale enseguida de la hoja: el seguimiento va en window hasta soltar.
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    // Si tras el último arrastre el navegador no emitió click, que no se trague este toque.
    suppressClick.current = false
    if (event.button !== 0 || !window.matchMedia(MOBILE_QUERY).matches || !panelRef.current) return
    // Solo desde el asa o el hueco libre de la cabecera: la lista de dentro tiene su propio scroll.
    const target = event.target as Element
    if (!target.closest("[data-sheet-drag]")) return
    if (target.closest("button, [role=tab]") && !target.closest("[data-sheet-handle]")) return

    const state: DragState = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: panelRef.current.getBoundingClientRect().height,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      active: false,
    }

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== state.pointerId) return
      const delta = move.clientY - state.startY
      if (!state.active) {
        if (Math.abs(delta) < DRAG_THRESHOLD_PX) return
        state.active = true
      }
      const elapsed = move.timeStamp - state.lastTime
      if (elapsed > 0) state.velocity = (move.clientY - state.lastY) / elapsed
      state.lastY = move.clientY
      state.lastTime = move.timeStamp
      setDragHeight(Math.min(Math.max(state.startHeight - delta, 0), containerHeight() - FULL_GAP_PX))
    }

    const finish = (end: PointerEvent) => {
      if (end.pointerId !== state.pointerId) return
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", finish)
      window.removeEventListener("pointercancel", finish)
      if (!state.active) return
      setDragHeight(null)
      if (end.type === "pointercancel") return
      // El click que sigue al soltar no debe activar el asa (que cambia la altura).
      suppressClick.current = true
      const { snap: current, setSnap: set, onClose: close } = latest.current
      const height = panelRef.current?.getBoundingClientRect().height ?? 0
      const half = containerHeight() * HALF_RATIO
      const full = containerHeight() - FULL_GAP_PX
      // Quieto un momento antes de soltar = sin lanzamiento.
      const velocity = end.timeStamp - state.lastTime > 100 ? 0 : state.velocity
      if (velocity > FLICK_PX_PER_MS) {
        if (current === "full" && height > half * 0.8) set("half")
        else close()
      } else if (velocity < -FLICK_PX_PER_MS) {
        set("full")
      } else if (height < half * 0.6) {
        close()
      } else {
        set(Math.abs(height - half) <= Math.abs(height - full) ? "half" : "full")
      }
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", finish)
    window.addEventListener("pointercancel", finish)
  }

  const onClickCapture = (event: React.MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return { panelRef, dragHeight, handlers: { onPointerDown, onClickCapture } }
}

export function PdfSidePanel({
  tab,
  onTabChange,
  onClose,
  commentCount,
  comments,
  details,
}: {
  tab: PdfPanelTab
  onTabChange: (tab: PdfPanelTab) => void
  onClose: () => void
  commentCount?: number
  comments: React.ReactNode
  details: React.ReactNode
}) {
  // Solo en móvil: media altura (para seguir viendo la página) o entera.
  const [snap, setSnap] = useState<Snap>("half")
  const { panelRef, dragHeight, handlers } = useSheetDrag(snap, setSnap, onClose)
  const dragging = dragHeight !== null

  return (
    <aside
      ref={panelRef}
      aria-label="Comentarios y detalles"
      // El botón flotante del chat taparía la caja de escribir: se esconde mientras el panel está abierto.
      data-hide-chat-fab=""
      className={cn(
        "z-30 flex flex-col bg-background",
        "max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-2xl max-md:border-t max-md:shadow-[0_-12px_40px_rgba(0,0,0,0.22)]",
        snap === "full" ? "max-md:h-[calc(100%-0.5rem)]" : "max-md:h-[62%]",
        !dragging && "max-md:transition-[height] max-md:duration-200 motion-reduce:transition-none",
        "md:absolute md:inset-y-0 md:right-0 md:w-96 md:border-l md:shadow-xl",
        "xl:static xl:shrink-0 xl:shadow-none",
      )}
      style={dragging ? { height: dragHeight } : undefined}
      {...handlers}
    >
      <button
        type="button"
        data-sheet-handle=""
        data-sheet-drag=""
        aria-label={snap === "full" ? "Reducir el panel" : "Ampliar el panel"}
        className="flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:hidden"
        onClick={() => setSnap(snap === "full" ? "half" : "full")}
      >
        <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
      </button>

      <Tabs
        value={tab}
        onValueChange={(value) => onTabChange(value as PdfPanelTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div data-sheet-drag="" className="flex h-11 shrink-0 items-center gap-1 border-b px-2 max-md:touch-none md:h-12">
          <TabsList variant="line" className="h-full gap-0 p-0">
            <TabsTrigger value="comments" className="h-full cursor-pointer rounded-none px-3 after:bottom-0">
              Comentarios
              {commentCount !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                    tab === "comments" ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
                  )}
                >
                  {commentCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="details" className="h-full cursor-pointer rounded-none px-3 after:bottom-0">
              Detalles
            </TabsTrigger>
          </TabsList>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar el panel"
            className="ml-auto h-8 w-8 cursor-pointer"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <TabsContent value="comments" className="min-h-0 flex-1">
          {comments}
        </TabsContent>
        <TabsContent value="details" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {details}
        </TabsContent>
      </Tabs>
    </aside>
  )
}

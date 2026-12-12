"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export type PdfPanelTab = "comments" | "details"

// Panel del visor con "Comentarios" y "Detalles". Va dentro del visor (sigue visible en pantalla
// completa) y se coloca según el ancho:
// - móvil (< md): hoja que sube desde abajo, a media altura o entera;
// - tablet/portátil estrecho (md–xl): superpuesto a la derecha, sin encoger las páginas;
// - escritorio (≥ xl): columna a la derecha de las páginas.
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
  const [tall, setTall] = useState(false)

  return (
    <aside
      aria-label="Comentarios y detalles"
      // El botón flotante del chat taparía la caja de escribir: se esconde mientras el panel está abierto.
      data-hide-chat-fab=""
      className={cn(
        "z-30 flex flex-col bg-background",
        "max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-2xl max-md:border-t max-md:shadow-[0_-12px_40px_rgba(0,0,0,0.22)]",
        tall ? "max-md:top-2" : "max-md:h-[62%]",
        "md:absolute md:inset-y-0 md:right-0 md:w-96 md:border-l md:shadow-xl",
        "xl:static xl:shrink-0 xl:shadow-none",
      )}
    >
      <button
        type="button"
        aria-label={tall ? "Reducir el panel" : "Ampliar el panel"}
        className="flex h-5 w-full cursor-pointer items-center justify-center md:hidden"
        onClick={() => setTall((value) => !value)}
      >
        <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
      </button>

      <Tabs
        value={tab}
        onValueChange={(value) => onTabChange(value as PdfPanelTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex h-11 shrink-0 items-center gap-1 border-b px-2 md:h-12">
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

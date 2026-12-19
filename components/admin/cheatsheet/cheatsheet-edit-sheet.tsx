"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { CheatsheetForm, type CheatsheetFormValue } from "@/components/admin/cheatsheet/cheatsheet-form"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useCheatsheetContent, useUpdateCheatsheet } from "@/hooks/api/use-cheatsheets"
import { useToast } from "@/hooks/use-toast"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import { draftSections, sectionsToDraft } from "@/lib/cheatsheet"

function EditBody({ cheatsheet, onDone }: { cheatsheet: CheatsheetDto; onDone: () => void }) {
  const toast = useToast()
  const id = cheatsheet.id as number
  const { data, isPending, isError } = useCheatsheetContent(id, { admin: true })
  const update = useUpdateCheatsheet()
  const [error, setError] = useState<string | null>(null)

  if (isPending) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Cargando la chuleta…
      </div>
    )
  }
  if (isError || !data) return <p className="px-4 text-sm text-destructive">No se pudo cargar la chuleta para editarla.</p>

  const initial: CheatsheetFormValue = {
    draft: { title: data.title ?? "", description: data.description ?? "", sections: sectionsToDraft(data.sections) },
    subjectId: data.subject?.id ?? null,
    subjectUnitId: data.subjectUnit?.id ?? null,
    accessLevel: data.accessLevel ?? "REGISTERED",
    publish: false,
  }

  const save = async (value: CheatsheetFormValue) => {
    setError(null)
    try {
      await update.mutateAsync({
        id,
        body: {
          subjectId: value.subjectId as number,
          subjectUnitId: value.subjectUnitId,
          title: value.draft.title.trim(),
          description: value.draft.description.trim() || null,
          accessLevel: value.accessLevel,
          sections: draftSections(value.draft),
        },
      })
      toast.success("Chuleta guardada.")
      onDone()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo guardar la chuleta.")
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
      <CheatsheetForm initial={initial} mode="edit" submitting={update.isPending} submitLabel="Guardar cambios" onSubmit={save} error={error} />
    </div>
  )
}

// Panel para editar una chuleta desde la ficha de asignatura (#379): el mismo formulario que la importación,
// con el contenido actual (la lectura del admin trae también las ocultas). Guardar sustituye el contenido entero;
// no cambia la visibilidad (eso es «Publicar»/«Ocultar» del menú).
export function CheatsheetEditSheet({ cheatsheet, onOpenChange }: { cheatsheet: CheatsheetDto | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={cheatsheet != null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Editar chuleta</SheetTitle>
          <SheetDescription>{cheatsheet?.title}</SheetDescription>
        </SheetHeader>
        {/* Se monta al abrir y se desmonta al cerrar: cada apertura empieza con los datos de entonces. */}
        {cheatsheet && <EditBody key={cheatsheet.id} cheatsheet={cheatsheet} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

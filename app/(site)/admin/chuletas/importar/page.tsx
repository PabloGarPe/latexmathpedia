"use client"

import Link from "next/link"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { CheatsheetForm, type CheatsheetFormValue } from "@/components/admin/cheatsheet/cheatsheet-form"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { Button } from "@/components/ui/button"
import { useImportCheatsheet } from "@/hooks/api/use-cheatsheets"
import { useAdminRoute } from "@/hooks/use-protected-route"
import { useToast } from "@/hooks/use-toast"
import { draftSections, emptyDraft } from "@/lib/cheatsheet"

// Solo rutas internas: un `returnTo` externo se descarta.
const safeReturn = (value: string | null) => (value && value.startsWith("/") && !value.startsWith("//") ? value : null)
const positiveInt = (value: string | null) => (value && /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null)

function ImportCheatsheet() {
  const { isAuthenticated, isAdmin, loading } = useAdminRoute()
  const params = useSearchParams()
  const router = useRouter()
  const toast = useToast()
  const importCheatsheet = useImportCheatsheet()
  const [error, setError] = useState<string | null>(null)

  const subjectId = positiveInt(params.get("subjectId"))
  const returnTo = safeReturn(params.get("returnTo"))
  const initial: CheatsheetFormValue = {
    draft: emptyDraft(),
    subjectId,
    // Un tema sin asignatura no tiene sentido.
    subjectUnitId: subjectId != null ? positiveInt(params.get("subjectUnitId")) : null,
    accessLevel: "REGISTERED",
    publish: false,
  }

  if (loading || !isAuthenticated || !isAdmin) return null

  const submit = async (value: CheatsheetFormValue) => {
    setError(null)
    try {
      const created = await importCheatsheet.mutateAsync({
        subjectId: value.subjectId as number,
        subjectUnitId: value.subjectUnitId,
        title: value.draft.title.trim(),
        description: value.draft.description.trim() || null,
        publish: value.publish,
        accessLevel: value.accessLevel,
        sections: draftSections(value.draft),
      })
      toast.success(value.publish ? "Chuleta importada y publicada." : "Chuleta importada (oculta: publícala desde la asignatura).")
      router.push(returnTo ?? (created.subject?.id != null ? `/asignaturas/${created.subject.id}` : "/asignaturas"))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo importar la chuleta.")
    }
  }

  return (
    <PageContainer className="max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 w-fit">
        <Link href={returnTo ?? "/asignaturas"}>
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>
      </Button>
      <PageHeader
        title="Importar una chuleta"
        description="Rellena el formulario o pega el JSON que te ha generado Claude (formato y prompt en docs/chuletas/). Nace oculta salvo que marques «Publicarla»."
      />
      <CheatsheetForm initial={initial} mode="import" submitting={importCheatsheet.isPending} submitLabel="Importar chuleta" onSubmit={submit} error={error} />
    </PageContainer>
  )
}

export default function ImportCheatsheetPage() {
  return (
    <Suspense fallback={null}>
      <ImportCheatsheet />
    </Suspense>
  )
}

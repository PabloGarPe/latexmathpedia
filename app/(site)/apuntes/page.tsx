import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { SearchX } from "lucide-react"
import { ApuntesToolbar } from "./apuntes-client"
import { ApuntesPagination } from "@/components/apuntes/apuntes-pagination"
import { SubjectBlockView } from "@/components/apuntes/subject-block"
import ContentCard from "@/components/content-card"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { Button } from "@/components/ui/button"
import { getPublicDegrees, getPublicPdfs, getPublicQuizzes, getPublicSubjects } from "@/lib/api/server"
import {
  apuntesCanonical,
  apuntesHref,
  buildApuntesPage,
  hasFilters,
  LIST_PER_PAGE,
  SUBJECTS_PER_PAGE,
  parseApuntesQuery,
  type ApuntesPage,
} from "@/lib/apuntes"
import { PDF_SORT_OPTIONS } from "@/lib/pdf-sort"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

// Los filtros, la vista y la página van en la URL y el servidor devuelve ya la página cortada: el
// HTML lleva los apuntes sin JavaScript. Los datos salen de la caché de `fetch` de lib/api/server.ts
// (una petición por listado cada pocos minutos, no una por visita), hasta que el backend pagine
// (mathtexpedia-backend#99).
export const dynamic = "force-dynamic"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function loadData() {
  return Promise.all([getPublicPdfs(), getPublicSubjects(), getPublicQuizzes(), getPublicDegrees()])
}

const BASE_DESCRIPTION =
  "Apuntes en PDF de las asignaturas de Matemáticas e Informática de la Universidad de Oviedo, agrupados por asignatura y tema. Filtra por grado y curso."

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const query = parseApuntesQuery(await searchParams)
  if (!query) return pageMetadata({ title: "Apuntes", description: BASE_DESCRIPTION, path: "/apuntes" })

  // Si el backend falla, la descripción genérica: los metadatos no deben tirar la página.
  let description = BASE_DESCRIPTION
  try {
    const [pdfs, subjects, quizzes] = await loadData()
    const { catalog } = buildApuntesPage({ pdfs, subjects, quizzes }, query)
    description = `${catalog.pdfs} apuntes en PDF de ${catalog.subjects} asignaturas de la Universidad de Oviedo, por asignatura y tema. Filtra por grado y curso.`
  } catch {
    // se queda con la genérica
  }
  const page = query.pagina > 1 ? ` (página ${query.pagina})` : ""
  return pageMetadata({
    title: `${query.vista === "lista" ? "Apuntes en lista" : "Apuntes por asignatura"}${page}`,
    description,
    path: apuntesCanonical(query),
  })
}

function EmptyState({ page }: { page: ApuntesPage }) {
  const filtered = hasFilters(page.query)
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <SearchX className="size-4 shrink-0" aria-hidden="true" />
        {filtered ? "No hay apuntes que coincidan con estos filtros." : "No hay apuntes disponibles todavía."}
      </p>
      {filtered && (
        <Button variant="outline" size="sm" asChild>
          <Link href={apuntesHref({ vista: page.query.vista, orden: page.query.orden })}>Quitar filtros</Link>
        </Button>
      )}
    </div>
  )
}

// "Asignaturas 1–6 de 29 · …" / "170 apuntes · 1–24, más recientes primero"
function resultsLine({ query, matches, blocks, list }: ApuntesPage) {
  if (query.vista === "lista") {
    const start = (query.pagina - 1) * LIST_PER_PAGE + 1
    const order = PDF_SORT_OPTIONS.find((option) => option.key === query.orden)?.label.toLowerCase() ?? ""
    return `${matches.pdfs} apuntes · ${start}–${start + list.length - 1}, ${order}`
  }
  const start = (query.pagina - 1) * SUBJECTS_PER_PAGE + 1
  return `Asignaturas ${start}–${start + blocks.length - 1} de ${matches.subjects} · cada asignatura con sus apuntes ordenados por tema`
}

export default async function ApuntesPageRoute({ searchParams }: { searchParams: SearchParams }) {
  const query = parseApuntesQuery(await searchParams)
  if (!query) notFound()

  const [pdfs, subjects, quizzes, degrees] = await loadData()
  const page = buildApuntesPage({ pdfs, subjects, quizzes }, query)
  // Fuera de rango = no existe. Con filtros sin resultados sigue habiendo una página 1 (con el aviso).
  if (query.pagina > page.totalPages) notFound()

  const degreeOptions = degrees.flatMap((degree) =>
    degree.id != null && degree.name ? [{ id: degree.id, name: degree.name, university: degree.university, years: degree.years ?? 0 }] : [],
  )
  const empty = page.blocks.length === 0 && page.list.length === 0

  return (
    <PageContainer>
      <JsonLd data={breadcrumbJsonLd([{ name: "Apuntes", path: "/apuntes" }])} />
      <PageHeader
        title="Apuntes"
        intro="Apuntes en PDF de las asignaturas de Matemáticas e Informática de la Universidad de Oviedo, ordenados por tema. La ficha de cada apunte es pública; para leerlo entero necesitas una cuenta gratuita."
        stats={[
          { value: page.catalog.pdfs, one: "apunte", many: "apuntes" },
          { value: page.catalog.subjects, one: "asignatura", many: "asignaturas" },
        ]}
      />

      <ApuntesToolbar query={query} degrees={degreeOptions} subjects={page.subjectOptions} />

      {!empty && <p className="mb-4 text-[13px] text-muted-foreground">{resultsLine(page)}</p>}

      {empty ? (
        <EmptyState page={page} />
      ) : query.vista === "lista" ? (
        <section aria-label="Lista de apuntes" className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
          {page.list.map((pdf) => (
            <ContentCard key={pdf.id} item={{ kind: "pdf", data: pdf }} />
          ))}
        </section>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,27.5rem),1fr))] items-start gap-4">
          {page.blocks.map((block) => (
            <SubjectBlockView key={block.id} block={block} />
          ))}
        </div>
      )}

      <ApuntesPagination query={query} totalPages={page.totalPages} />
    </PageContainer>
  )
}

"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useCheatsheetCatalog } from "@/hooks/api/use-cheatsheets"
import { useAllPdfs } from "@/hooks/api/use-pdfs"
import { usePublicQuizzes } from "@/hooks/api/use-quizzes"
import { useSubjects } from "@/hooks/api/use-subjects"
import { getBlogIndex } from "@/lib/content/blog-index"
import { POST_KIND_LABELS, THEME_LABELS } from "@/lib/content/post-fields"
import { getToolIndex } from "@/lib/content/tool-index"
import { queryKeys } from "@/lib/query/keys"
import { cheatsheetHref } from "@/lib/cheatsheet"
import { examMeta, kindOf, type PdfKind } from "@/lib/pdf-kind"
import type { SearchItem, SearchKind } from "@/lib/search"
import { createSearch } from "@/lib/search-engine"

const SEARCH_KIND_OF_PDF: Record<PdfKind, SearchKind> = { NOTES: "pdf", EXERCISES: "exercises", EXAM: "exam" }

const joinContext = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ")

// Índice del buscador global sobre los catálogos públicos que ya usa la app (mismas claves de
// caché: no añade peticiones si ya están cargados). Solo pide datos con `enabled`.
export function useGlobalSearch(query: string, enabled: boolean) {
  const subjects = useSubjects({}, enabled)
  // Apuntes, ejercicios resueltos y exámenes (#378): cada tipo es su propia consulta.
  const pdfs = useAllPdfs(enabled)
  const cheatsheets = useCheatsheetCatalog(enabled)
  const quizzes = usePublicQuizzes(enabled)
  const blog = useQuery({
    queryKey: queryKeys.blog.index(),
    queryFn: getBlogIndex,
    enabled,
    staleTime: Infinity,
  })

  const tools = useQuery({
    queryKey: queryKeys.tools.index(),
    queryFn: getToolIndex,
    enabled,
    staleTime: Infinity,
  })

  const items = useMemo<SearchItem[]>(() => {
    const list: SearchItem[] = []
    // Apuntes y tests heredan las palabras clave de su asignatura (se cruzan por id con el catálogo
    // de asignaturas; el SubjectDto embebido solo es el respaldo).
    const subjectKeywords = new Map((subjects.data ?? []).map((subject) => [subject.id, subject.keywords]))
    const inherited = (subject: { id?: number; keywords?: string[] } | undefined) =>
      (subject?.id != null ? subjectKeywords.get(subject.id) : undefined) ?? subject?.keywords
    for (const subject of subjects.data ?? []) {
      if (subject.id == null) continue
      list.push({
        kind: "subject",
        key: `subject-${subject.id}`,
        title: subject.name ?? "",
        keywords: subject.keywords,
        href: `/asignaturas/${subject.id}`,
        subjectId: subject.id,
      })
    }
    for (const pdf of pdfs.data ?? []) {
      if (pdf.id == null) continue
      const kind = kindOf(pdf)
      list.push({
        kind: SEARCH_KIND_OF_PDF[kind],
        key: `pdf-${pdf.id}`,
        title: pdf.name ?? "",
        // En un examen cuentan también el curso, la convocatoria y «con solución» («examen 2024 solución»).
        context: joinContext(pdf.subject?.name, pdf.subjectUnit?.name, kind === "EXAM" ? examMeta(pdf, { year: true }) : undefined),
        keywords: pdf.keywords,
        inheritedKeywords: inherited(pdf.subject),
        href: `/apuntes/${pdf.id}`,
        subjectId: pdf.subject?.id,
      })
    }
    for (const cheatsheet of cheatsheets.data ?? []) {
      if (cheatsheet.id == null) continue
      list.push({
        kind: "cheatsheet",
        key: `cheatsheet-${cheatsheet.id}`,
        title: cheatsheet.title ?? "",
        context: joinContext(cheatsheet.subject?.name, cheatsheet.subjectUnit?.name),
        inheritedKeywords: inherited(cheatsheet.subject),
        href: cheatsheetHref(cheatsheet.id),
        subjectId: cheatsheet.subject?.id,
      })
    }
    for (const quiz of quizzes.data ?? []) {
      if (quiz.id == null) continue
      list.push({
        kind: "quiz",
        key: `quiz-${quiz.id}`,
        title: quiz.name ?? "",
        context: joinContext(quiz.subject?.name, quiz.subjectUnit?.name),
        keywords: quiz.keywords,
        inheritedKeywords: inherited(quiz.subject),
        href: `/cuestionarios/${quiz.id}`,
        subjectId: quiz.subject?.id,
      })
    }
    // De una herramienta se enseña el resumen; el área y las asignaturas también cuentan al buscar.
    const subjectNames = new Map((subjects.data ?? []).map((subject) => [subject.id, subject.name]))
    for (const tool of tools.data ?? []) {
      list.push({
        kind: "tool",
        key: `tool-${tool.href}`,
        title: tool.title,
        context: tool.summary,
        hiddenContext: joinContext(tool.area, ...tool.subjectIds.map((id) => subjectNames.get(id))),
        keywords: tool.keywords,
        href: tool.href,
        subjectId: tool.subjectIds[0],
      })
    }
    for (const post of blog.data ?? []) {
      list.push({
        kind: "blog",
        key: `blog-${post.slug}`,
        title: post.title,
        context: joinContext(post.theme ? "Curiosidad" : POST_KIND_LABELS[post.kind], post.question),
        hiddenContext: [...post.tags, ...(post.theme ? [THEME_LABELS[post.theme]] : [])].join(" · "),
        keywords: post.keywords,
        href: `/blog/${post.slug}`,
      })
    }
    return list
  }, [subjects.data, pdfs.data, cheatsheets.data, quizzes.data, blog.data, tools.data])

  const search = useMemo(() => createSearch(items), [items])
  const { results, approximate } = useMemo(() => search(query), [search, query])
  const loading = enabled && (subjects.isPending || pdfs.isPending || quizzes.isPending || blog.isPending || tools.isPending)

  return { results, approximate, loading }
}

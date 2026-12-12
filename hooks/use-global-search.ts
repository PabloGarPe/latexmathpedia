"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { usePdfs } from "@/hooks/api/use-pdfs"
import { usePublicQuizzes } from "@/hooks/api/use-quizzes"
import { useSubjects } from "@/hooks/api/use-subjects"
import { getBlogIndex } from "@/lib/content/blog-index"
import { queryKeys } from "@/lib/query/keys"
import { searchItems, type SearchItem, type SearchResult } from "@/lib/search"

const joinContext = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ")

// Índice del buscador global sobre los catálogos públicos que ya usa la app (mismas claves de
// caché: no añade peticiones si ya están cargados). Solo pide datos con `enabled`.
export function useGlobalSearch(query: string, enabled: boolean) {
  const subjects = useSubjects({}, enabled)
  const pdfs = usePdfs(enabled)
  const quizzes = usePublicQuizzes(enabled)
  const blog = useQuery({
    queryKey: queryKeys.blog.index(),
    queryFn: getBlogIndex,
    enabled,
    staleTime: Infinity,
  })

  const items = useMemo<SearchItem[]>(() => {
    const list: SearchItem[] = []
    for (const subject of subjects.data ?? []) {
      if (subject.id == null) continue
      list.push({
        kind: "subject",
        key: `subject-${subject.id}`,
        title: subject.name ?? "",
        href: `/dashboard/subjects/${subject.id}`,
        subjectId: subject.id,
      })
    }
    for (const pdf of pdfs.data ?? []) {
      if (pdf.id == null) continue
      list.push({
        kind: "pdf",
        key: `pdf-${pdf.id}`,
        title: pdf.name ?? "",
        context: joinContext(pdf.subject?.name, pdf.subjectUnit?.name),
        href: `/dashboard/pdfs/${pdf.id}`,
        subjectId: pdf.subject?.id,
      })
    }
    for (const quiz of quizzes.data ?? []) {
      if (quiz.id == null) continue
      list.push({
        kind: "quiz",
        key: `quiz-${quiz.id}`,
        title: quiz.name ?? "",
        context: joinContext(quiz.subject?.name, quiz.subjectUnit?.name),
        href: `/dashboard/quizzes/${quiz.id}`,
        subjectId: quiz.subject?.id,
      })
    }
    for (const post of blog.data ?? []) {
      list.push({
        kind: "blog",
        key: `blog-${post.slug}`,
        title: post.title,
        context: post.tags.join(" · "),
        href: `/dashboard/blog/${post.slug}`,
      })
    }
    return list
  }, [subjects.data, pdfs.data, quizzes.data, blog.data])

  const results = useMemo<SearchResult[]>(() => searchItems(items, query), [items, query])
  const loading = enabled && (subjects.isPending || pdfs.isPending || quizzes.isPending || blog.isPending)

  return { results, loading }
}

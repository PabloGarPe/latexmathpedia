import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { formatDegree } from "@/lib/degrees"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getPublicCheatsheets, getPublicQuizzes, getStudyPath, getSubject, getSubjectPdfs, getSubjectUnits, parseId, type PublicSubject } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { PageContainer } from "@/components/page-shell"
import { SubjectAboutCard, SubjectPostsSection, SubjectToolsSection } from "@/components/subjects/subject-footer"
import { getTool, toolsOfSubject } from "@/lib/tools/registry"
import { linkedSlugs, unplacedTools } from "@/lib/unit-tools"
import { getAllBlogPosts } from "@/lib/content/posts"
import { postsOfSubject } from "@/lib/content/related"
import { placePosts } from "@/lib/content/unit-posts"
import { BlogCover } from "@/components/blog/blog-cover"
import { formatYearLong } from "@/lib/degrees"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import SubjectDetailPage from "./subject-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd, courseJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ subjectId: string }> }

// Next deduplica estos `fetch` con los de la página dentro del mismo render.
async function loadSubject(rawId: string) {
  const id = parseId(rawId)
  if (id == null) return null
  const subject = await getSubject(id)
  return subject ? { id, subject } : null
}

// La descripción la escribe un admin y a veces es solo una firma («By …»): se usa si dice algo.
function subjectBlurb(subject: PublicSubject) {
  const description = subject.description?.trim() ?? ""
  if (description.length >= 40) return description
  const placement = subject.placements?.[0]
  const degree = placement ? formatDegree({ name: placement.degreeName, university: placement.university }) : ""
  return `Apuntes de ${subject.name ?? "la asignatura"}${degree ? ` del ${degree}` : ""}.`
}

// Párrafo de texto propio de la ficha (además de las tarjetas): lo que contiene y dónde se cursa.
function subjectSummary(subject: PublicSubject, counts: { units: number; pdfs: number; exercises: number; exams: number; quizzes: number; posts: number }) {
  const name = subject.name ?? "La asignatura"
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const placement = subject.placements?.[0]
  const where = placement
    ? `${name} forma parte del ${formatDegree({ name: placement.degreeName, university: placement.university })}${
        placement.year != null ? `, en ${formatYearLong(placement.year)}` : ""
      }.`
    : `${name} es una asignatura de MathTexpedia.`
  const contents = [
    counts.units > 0 && plural(counts.units, "tema", "temas"),
    counts.pdfs > 0 && `${plural(counts.pdfs, "apunte", "apuntes")} en PDF`,
    counts.exercises > 0 && `${plural(counts.exercises, "documento", "documentos")} de ejercicios resueltos`,
    counts.exams > 0 && plural(counts.exams, "examen", "exámenes"),
    counts.quizzes > 0 && plural(counts.quizzes, "cuestionario tipo test", "cuestionarios tipo test"),
    counts.posts > 0 && plural(counts.posts, "artículo del blog", "artículos del blog"),
  ].filter((item): item is string => !!item)
  const list = contents.length > 1 ? `${contents.slice(0, -1).join(", ")} y ${contents.at(-1)}` : (contents[0] ?? "")
  return `${where}${list ? ` Reúne ${list}.` : ""}`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await loadSubject((await params).subjectId)
  if (!found) notFound()
  const { id, subject } = found

  const [units, pdfs] = await Promise.all([getSubjectUnits(id), getSubjectPdfs(id)])
  const name = subject.name ?? "Asignatura"

  const contents = [
    units.length > 0 && `${units.length} ${units.length === 1 ? "tema" : "temas"}`,
    pdfs.length > 0 && `${pdfs.length} ${pdfs.length === 1 ? "apunte" : "apuntes"} en PDF`,
  ].filter(Boolean)
  const text = truncateDescription(
    [
      subjectBlurb(subject),
      contents.length > 0 ? `Incluye ${contents.join(" y ")}.` : "",
    ].join(" "),
  )

  return pageMetadata({ title: `Apuntes de ${name}`, description: text, path: `/asignaturas/${id}`, generatedImage: true })
}

export default async function Page({ params }: Props) {
  const found = await loadSubject((await params).subjectId)
  if (!found) notFound()
  const { id, subject } = found

  // Cabecera, temas, PDFs y cuestionarios públicos de la asignatura (los de quien no tiene sesión: con
  // sesión el cliente pide `GET /subject/{id}/quizzes`, que incluye los ocultos al admin). Si falla el
  // backend, la página sale sin cuestionarios y el cliente los pide.
  const publicQuizzes = await getPublicQuizzes().catch(() => null)
  const quizzes = (publicQuizzes ?? []).filter((quiz) => quiz.subject?.id === id)
  const allPosts = getAllBlogPosts()
  const posts = postsOfSubject(allPosts, subject.name)
  const tools = toolsOfSubject(id)
  const [units, pdfs] = await Promise.all([getSubjectUnits(id), getSubjectPdfs(id)])
  // Ejercicios resueltos y exámenes (#378). Si el back falla no se precargan (una lista vacía se tomaría por
  // buena) y los pide el cliente.
  const [exercises, exams] = await Promise.all([
    getSubjectPdfs(id, "EXERCISES").catch(() => null),
    getSubjectPdfs(id, "EXAM").catch(() => null),
  ])
  // Chuletas visibles (#379). Un back anterior a #160 da 404: sin chuletas. Si falla, las pide el cliente.
  const cheatsheets = await getPublicCheatsheets(id).catch(() => null)
  // Ruta de estudio (#391). Si falla, la ficha sale sin ella y el cliente la pide.
  const studyPath = await getStudyPath(id).catch(() => null)
  // Títulos de las herramientas de la asignatura, de las que salen en la ruta y de las que el admin ha
  // vinculado a un tema (el cliente no importa el registro: pesa). Es lo que necesita el editor del admin,
  // los pasos de tipo herramienta y la sección «Herramientas» de cada tema (#441, con el resumen de la fila).
  const unitToolSlugs = linkedSlugs(units)
  const toolSlugs = new Set([
    ...tools.map((tool) => tool.slug),
    ...unitToolSlugs,
    ...[...(studyPath?.units ?? []).flatMap((unit) => unit.steps ?? []), ...(studyPath?.closing ?? [])]
      .map((step) => step.toolSlug)
      .filter((slug): slug is string => !!slug),
  ])
  const toolInfo = [...toolSlugs].flatMap((slug) => {
    const tool = getTool(slug)
    return tool ? [{ slug, title: tool.title, ...(unitToolSlugs.has(slug) && { summary: tool.summary }) }] : []
  })

  // Las que ya salen dentro de un tema no se repiten en la entrada rápida de la ficha (#441).
  const looseTools = unplacedTools(tools, units)

  // Las entradas del blog salen en su tema; las que no tienen, en «Del blog» (#698). Las portadas se pintan aquí:
  // sus trazos no viajan en el JavaScript.
  const { placed, loose } = placePosts(posts, units, allPosts.filter((post) => !posts.includes(post)))
  const covers = Object.fromEntries(
    placed.filter((post) => post.kind === "idea").map((post) => [post.slug, <BlogCover key={post.slug} slug={post.slug} subject={subject.name} subjectId={id} />]),
  )

  const state = await prefetchQueries([
    [queryKeys.subjects.detail(id), () => Promise.resolve(subject)],
    [queryKeys.subjects.units(id), () => Promise.resolve(units)],
    [queryKeys.subjects.pdfs(id), () => Promise.resolve(pdfs)],
    [queryKeys.cheatsheets.ofSubject(id), () => (cheatsheets ? Promise.resolve(cheatsheets) : Promise.reject(new Error("sin chuletas")))],
    [queryKeys.subjects.pdfs(id, "EXERCISES"), () => (exercises ? Promise.resolve(exercises) : Promise.reject(new Error("sin ejercicios")))],
    [queryKeys.subjects.pdfs(id, "EXAM"), () => (exams ? Promise.resolve(exams) : Promise.reject(new Error("sin exámenes")))],
    // Si el backend falló no se precarga (una lista vacía se tomaría por buena): lo pide el cliente.
    [queryKeys.subjects.publicQuizzes(id), () => (publicQuizzes ? Promise.resolve(quizzes) : Promise.reject(new Error("sin cuestionarios")))],
    [queryKeys.studyPath.public(id), () => (studyPath ? Promise.resolve(studyPath) : Promise.reject(new Error("sin ruta")))],
  ])

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Asignaturas", path: "/asignaturas" },
            { name: subject.name ?? "Asignatura", path: `/asignaturas/${id}` },
          ]),
          courseJsonLd({
            id,
            name: subject.name ?? "Asignatura",
            description: subjectBlurb(subject),
            universityName: subject.placements?.[0]?.university,
          }),
        ]}
      />
      <ServerHydration state={state}>
        <SubjectDetailPage tools={toolInfo} posts={placed} covers={covers} />
      </ServerHydration>
      <PageContainer className="space-y-6 pt-0">
        <SubjectToolsSection tools={looseTools} subjectId={id} />
        <SubjectPostsSection posts={loose} subjectId={id} />
        <SubjectAboutCard
          subject={subject}
          summary={subjectSummary(subject, { units: units.length, pdfs: pdfs.length, exercises: exercises?.length ?? 0, exams: exams?.length ?? 0, quizzes: quizzes.length, posts: posts.length })}
        />
      </PageContainer>
    </>
  )
}

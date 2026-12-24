import "server-only"

import { getPublicQuizzes, getSubjectPdfs } from "@/lib/api/server"
import { placeLabel, tabOf } from "@/lib/content/blog-catalog"
import { getPostPlaces, type PostPlace } from "@/lib/content/post-places"
import { getAllBlogPosts, type BlogPostMeta } from "@/lib/content/posts"
import { sameSubjectName } from "@/lib/content/related"
import { getTool, toolHref } from "@/lib/tools/registry"

export type NextLink = { href: string; title: string; hint: string }
export type NextStep = { verb: string; links: NextLink[] }

const MAX_LINKS = 2

const postLink = (post: BlogPostMeta, hint: string): NextLink => ({ href: `/blog/${post.slug}`, title: post.question ?? post.topic ?? post.title, hint })

// Qué hacer al acabar una entrada (#697): lo del mismo tema o, si no tiene, lo de su asignatura. Un paso sin nada no
// sale y, si el backend falla, quedan los artículos y las herramientas.
export async function postNext(post: BlogPostMeta, place: PostPlace, content: string): Promise<{ steps: NextStep[]; idea?: BlogPostMeta; ideaPlace?: PostPlace }> {
  const { subjectId, units } = place
  const unitIds = new Set(units.map((unit) => unit.id))
  const inPlace = (unitId: number | undefined) => unitIds.size === 0 || (unitId != null && unitIds.has(unitId))
  const [pdfs, quizzes] = await Promise.all([
    subjectId != null ? getSubjectPdfs(subjectId).catch(() => []) : [],
    subjectId != null ? getPublicQuizzes().catch(() => []) : [],
  ])

  const all = getAllBlogPosts()
  const siblings = all.filter((other) => other.slug !== post.slug && post.subject && sameSubjectName(other.subject, post.subject))
  const sameUnit = (kind: BlogPostMeta["kind"]) => (unitIds.size === 0 ? [] : siblings.filter((other) => other.kind === kind && other.units.some((id) => unitIds.has(id))))

  // En una curiosidad, las ideas de asignatura que enlaza el texto: es donde se estudia lo que cuenta.
  const linked = [...content.matchAll(/\]\(\/blog\/([a-z0-9-]+)/g)].flatMap(([, slug]) => all.find((other) => other.slug === slug && other.kind === "idea" && other.slug !== post.slug) ?? [])
  const ideas = post.theme
    ? [...new Set(linked)].map((other) => postLink(other, `Una idea de ${placeLabel(other)}`))
    : post.kind === "idea"
      ? []
      : sameUnit("idea").map((other) => postLink(other, "La idea de este tema, sin cuenta"))
  const notes = [
    ...pdfs
      .filter((pdf) => pdf.id != null && inPlace(pdf.subjectUnit?.id))
      .map((pdf) => ({ href: `/apuntes/${pdf.id}`, title: pdf.name ?? "Apuntes", hint: pdf.accessLevel === "PUBLIC" ? "Apuntes en PDF, sin cuenta" : "Apuntes en PDF, con cuenta" })),
    ...(post.kind === "apuntes" ? [] : sameUnit("apuntes").map((other) => postLink(other, "Apuntes en web, sin cuenta"))),
  ]
  const practice = [
    ...quizzes
      .filter((quiz) => quiz.id != null && quiz.subject?.id === subjectId && inPlace(quiz.subjectUnit?.id))
      .map((quiz) => ({ href: `/cuestionarios/${quiz.id}`, title: quiz.name ?? "Cuestionario", hint: "Cuestionario, con cuenta" })),
    ...(post.kind === "ejercicios" ? [] : sameUnit("ejercicios").map((other) => postLink(other, "Ejercicios resueltos, sin cuenta"))),
  ]
  // Primero las que enlaza el propio artículo, que son las de su concepto.
  const slugs = [...[...content.matchAll(/\]\(\/herramientas\/([a-z0-9-]+)/g)].map(([, slug]) => slug), ...units.flatMap((unit) => unit.tools)]
  const tools = [...new Set(slugs)].flatMap((slug) => {
    const tool = getTool(slug)
    return tool ? [{ href: toolHref(slug), title: tool.title, hint: "Herramienta con tus datos, sin cuenta" }] : []
  })

  const steps = [
    { verb: "Entiende", links: ideas },
    { verb: "Estudia", links: notes },
    { verb: "Practica", links: practice },
    { verb: "Prueba", links: tools },
  ]
    .map((step) => ({ ...step, links: step.links.slice(0, MAX_LINKS) }))
    .filter((step) => step.links.length > 0)
  if (post.kind !== "idea") return { steps }

  // La siguiente idea: la de después en el temario de la asignatura o en la serie o, si es la última o no tiene, la más
  // reciente que quede en su pestaña.
  const others = all.filter((other) => tabOf(other) === tabOf(post))
  const own = others.filter((other) => (post.theme ? other.theme === post.theme : sameSubjectName(other.subject, post.subject)))
  const places = await getPostPlaces(own)
  const position = (other: BlogPostMeta) => places.get(other.slug)?.units[0]?.position ?? Number.MAX_SAFE_INTEGER
  const ordered = [...own].sort((a, b) => position(a) - position(b))
  const idea = ordered[ordered.findIndex((other) => other.slug === post.slug) + 1] ?? others.find((other) => other.slug !== post.slug)
  return { steps, idea, ideaPlace: idea && (places.get(idea.slug) ?? (await getPostPlaces([idea])).get(idea.slug)) }
}

import "server-only"

import { getPublicSubjects, getSubjectUnits } from "@/lib/api/server"
import { unitsLabel, type CatalogPost } from "@/lib/content/blog-catalog"
import { themeTone } from "@/lib/content/post-fields"
import type { BlogPostMeta } from "@/lib/content/posts"
import { sameSubjectName } from "@/lib/content/related"

// `tools`: los slugs de las herramientas que el admin ha puesto en el tema.
export type PostUnit = { id: number; name: string; position: number; tools: string[] }
// Dónde está una entrada en el catálogo: su asignatura y los temas a los que acompaña.
export type PostPlace = { subjectId?: number; units: PostUnit[] }

// Cruza las entradas con el catálogo del backend, que es quien sabe cómo se llama cada tema. Si falla, o un tema ya
// no existe, la entrada sale sin él.
export async function getPostPlaces(posts: BlogPostMeta[]): Promise<Map<string, PostPlace>> {
  const subjects = await getPublicSubjects().catch(() => [])
  const idOf = (post: BlogPostMeta) => subjects.find((subject) => sameSubjectName(subject.name, post.subject))?.id
  const ids = new Map(posts.map((post) => [post.slug, idOf(post)]))
  const wanted = new Set(posts.flatMap((post) => (post.units.length > 0 ? [ids.get(post.slug)] : [])).filter((id) => id != null))
  const units = new Map<number, PostUnit & { subjectId: number }>()
  await Promise.all(
    [...wanted].map(async (subjectId) => {
      for (const unit of await getSubjectUnits(subjectId).catch(() => [])) {
        if (unit.id != null && unit.name) units.set(unit.id, { subjectId, id: unit.id, name: unit.name, position: unit.position ?? 0, tools: unit.tools ?? [] })
      }
    }),
  )
  // `units` puede llevar también temas de otras asignaturas, donde la entrada sale como invitada: aquí, solo los suyos.
  return new Map(
    posts.map((post) => {
      const subjectId = ids.get(post.slug)
      return [post.slug, { subjectId, units: post.units.flatMap((id) => units.get(id) ?? []).filter((unit) => unit.subjectId === subjectId).sort((a, b) => a.position - b.position) }]
    }),
  )
}

export function toCatalogPost(post: BlogPostMeta, place: PostPlace | undefined): CatalogPost {
  const part = post.kind === "ejercicios" && post.series ? `Parte ${post.series.part}` : undefined
  return {
    slug: post.slug,
    heading: post.question ?? post.topic ?? post.title,
    title: post.title,
    subject: post.subject,
    theme: post.theme,
    tone: place?.subjectId ?? themeTone(post.theme),
    subjectId: place?.subjectId,
    where: part ?? unitsLabel(place?.units.map((unit) => unit.name) ?? []),
    order: (post.kind === "ejercicios" ? post.series?.part : place?.units[0]?.position) ?? Number.MAX_SAFE_INTEGER,
    minutes: post.minutes,
    animations: post.animations,
    terms: [...post.keywords, ...post.tags],
  }
}

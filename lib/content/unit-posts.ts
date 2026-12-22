// Entradas del blog dentro de los temas de una asignatura (#698): cuáles salen en cada tema y cuáles no salen en
// ninguno. Puro, con tests.

import type { PostKind } from "./post-fields.ts"

type Post = { slug: string; kind: PostKind; question?: string; topic?: string; title: string; units: number[]; minutes: number; animations: number; series?: { part: number } }

// Lo mínimo que viaja al navegador. `heading`: la pregunta de una idea o el tema de unos apuntes o ejercicios.
export type UnitPost = { slug: string; kind: PostKind; heading: string; units: number[]; minutes: number; animations: number }

// Reparte las entradas de una asignatura: las de algún tema suyo (`placed`, en orden de serie) y las demás (`loose`).
// `others` son las de otras asignaturas: solo salen si acompañan también a un tema de esta.
export function placePosts<T extends Post>(posts: T[], units: { id?: number }[], others: T[] = []): { placed: UnitPost[]; loose: T[] } {
  const known = new Set(units.map((unit) => unit.id))
  const inUnit = (post: T) => post.units.some((id) => known.has(id))
  const placed = [...posts, ...others]
    .filter(inUnit)
    .sort((a, b) => (a.series?.part ?? 0) - (b.series?.part ?? 0))
    .map((post) => ({
      slug: post.slug,
      kind: post.kind,
      heading: post.question ?? post.topic ?? post.title,
      units: post.units.filter((id) => known.has(id)),
      minutes: post.minutes,
      animations: post.animations,
    }))
  return { placed, loose: posts.filter((post) => !inUnit(post)) }
}

export type UnitPosts = { ideas: UnitPost[]; notes: UnitPost[]; exercises: UnitPost[] }

export function postsOfUnit(placed: UnitPost[], unitId: number | null | undefined): UnitPosts {
  const own = unitId == null ? [] : placed.filter((post) => post.units.includes(unitId))
  const ofKind = (kind: PostKind) => own.filter((post) => post.kind === kind)
  return { ideas: ofKind("idea"), notes: ofKind("apuntes"), exercises: ofKind("ejercicios") }
}

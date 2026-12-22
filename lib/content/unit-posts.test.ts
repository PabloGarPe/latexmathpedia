import assert from "node:assert/strict"
import test from "node:test"
import { placePosts, postsOfUnit } from "./unit-posts.ts"

const post = (slug: string, kind: "idea" | "apuntes" | "ejercicios", units: number[], more = {}) => ({ slug, kind, title: `Título ${slug}`, units, minutes: 5, animations: 0, ...more })
const UNITS = [{ id: 1 }, { id: 2 }]

test("una entrada de otra asignatura sale en el tema al que acompaña, y si no, no", () => {
  const { placed, loose } = placePosts([post("propia", "idea", [1])], UNITS, [post("invitada", "idea", [2, 70]), post("ajena", "idea", [70]), post("sin-tema", "idea", [])])
  assert.deepEqual(placed.map(({ slug, units }) => [slug, units]), [["propia", [1]], ["invitada", [2]]])
  assert.deepEqual(loose, [])
})

test("cada entrada sale en todos sus temas y la que no tiene ninguno queda suelta", () => {
  const { placed, loose } = placePosts(
    [
      post("idea", "idea", [1], { question: "¿Qué es?" }),
      post("parte-2", "ejercicios", [1, 2], { topic: "Series", series: { part: 2 } }),
      post("parte-1", "ejercicios", [1], { series: { part: 1 } }),
      post("web", "apuntes", [2]),
      post("sin-tema", "idea", []),
      post("tema-borrado", "idea", [99]),
    ],
    UNITS,
  )
  const slugs = (posts: { slug: string }[]) => posts.map((item) => item.slug)
  assert.deepEqual(slugs(loose), ["sin-tema", "tema-borrado"])
  const one = postsOfUnit(placed, 1)
  assert.deepEqual([slugs(one.ideas), slugs(one.notes), slugs(one.exercises)], [["idea"], [], ["parte-1", "parte-2"]])
  const two = postsOfUnit(placed, 2)
  assert.deepEqual([slugs(two.ideas), slugs(two.notes), slugs(two.exercises)], [[], ["web"], ["parte-2"]])
  assert.deepEqual(postsOfUnit(placed, null), { ideas: [], notes: [], exercises: [] })
  assert.deepEqual(placed.map((item) => item.heading), ["¿Qué es?", "Título web", "Título parte-1", "Series"])
})

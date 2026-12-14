import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { HOME_TOOLS_LIMIT, pickHomeTools, type HomeTool } from "./home-tools.ts"
import { HOME_FEATURED_TOOLS, TOOLS, TOOL_CATEGORY_LABELS } from "./tools/registry.ts"

const tool = (slug: string, subjectIds: number[], category = "estadistica"): HomeTool => ({ slug, title: slug, category, subjectIds })
const slugs = (items: HomeTool[]) => items.map((item) => item.slug)

const SMALL = [
  tool("a1", [1]),
  tool("a2", [1]),
  tool("a3", [1]),
  tool("b1", [2]),
  tool("b2", [2]),
  tool("ab", [1, 2]),
  tool("c1", [3]),
  tool("u1", []),
  tool("u2", []),
  tool("u3", []),
]

suite("pickHomeTools", () => {
  test("sin suscripciones, la selección fija en su orden", () => {
    assert.deepEqual(slugs(pickHomeTools(SMALL, [], ["u1", "u2", "c1"], 6)), ["u1", "u2", "c1"])
  })

  test("las asignaturas suscritas se turnan, una herramienta cada vez", () => {
    // 1: a1 a2 a3 ab · 2: b1 b2 ab · 3: c1
    assert.deepEqual(slugs(pickHomeTools(SMALL, [1, 2, 3], [], 6)), ["a1", "b1", "c1", "a2", "b2", "a3"])
  })

  test("el orden de la suscripción manda", () => {
    assert.deepEqual(slugs(pickHomeTools(SMALL, [2, 1], [], 4)), ["b1", "a1", "b2", "a2"])
  })

  test("una herramienta de dos asignaturas no se repite", () => {
    const picked = slugs(pickHomeTools(SMALL, [1, 2], [], 10))
    assert.equal(new Set(picked).size, picked.length)
    assert.deepEqual(picked, ["a1", "b1", "a2", "b2", "a3", "ab"])
  })

  test("si no llegan al límite se completa con la fija, sin repetir", () => {
    assert.deepEqual(slugs(pickHomeTools(SMALL, [3], ["c1", "u1", "u2"], 3)), ["c1", "u1", "u2"])
    assert.deepEqual(slugs(pickHomeTools(SMALL, [3], ["u1", "c1", "u2", "u3"], 4)), ["c1", "u1", "u2", "u3"])
  })

  test("respeta el límite y no cuenta dos veces una suscripción repetida", () => {
    assert.equal(pickHomeTools(SMALL, [1, 1, 2], [], 3).length, 3)
    assert.deepEqual(slugs(pickHomeTools(SMALL, [1, 1], [], 2)), ["a1", "a2"])
  })

  test("una asignatura sin herramientas no estorba", () => {
    assert.deepEqual(slugs(pickHomeTools(SMALL, [99, 3], ["u1"], 3)), ["c1", "u1"])
  })

  test("un slug fijo que no existe se ignora", () => {
    assert.deepEqual(slugs(pickHomeTools(SMALL, [], ["nope", "u1"], 6)), ["u1"])
  })
})

suite("selección fija de Inicio", () => {
  test("son 6, existen y cada una es de un área distinta", () => {
    assert.equal(HOME_FEATURED_TOOLS.length, HOME_TOOLS_LIMIT)
    const chosen = HOME_FEATURED_TOOLS.map((slug) => TOOLS.find((item) => item.slug === slug))
    assert.ok(chosen.every(Boolean))
    const areas = chosen.map((item) => item?.category)
    assert.equal(new Set(areas).size, areas.length)
    assert.ok(areas.every((area) => area && area in TOOL_CATEGORY_LABELS))
  })

  test("sin sesión salen justo esas 6", () => {
    assert.deepEqual(slugs(pickHomeTools(TOOLS, [], HOME_FEATURED_TOOLS)), [...HOME_FEATURED_TOOLS])
  })

  test("suscrito solo a Computabilidad (17): sus herramientas por orden del registro, sin repetir", () => {
    const picked = slugs(pickHomeTools(TOOLS, [17], HOME_FEATURED_TOOLS))
    assert.equal(picked.length, 6)
    assert.equal(new Set(picked).size, 6)
    assert.equal(picked[0], "simulador-automatas-finitos")
    const own = TOOLS.filter((tool) => tool.subjectIds.includes(17)).map((tool) => tool.slug)
    assert.deepEqual(picked.slice(0, Math.min(6, own.length)), own.slice(0, 6))
  })
})

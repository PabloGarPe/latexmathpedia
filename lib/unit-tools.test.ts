import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { addableTools, linkedSlugs, moveSlug, resolveUnitTools, unplacedTools } from "./unit-tools.ts"

const known = new Map([
  ["a", { slug: "a", title: "Distribución normal", summary: "…" }],
  ["b", { slug: "b", title: "Distribución t" }],
  ["c", { slug: "c", title: "Raíces de ecuaciones" }],
])

describe("resolveUnitTools", () => {
  it("respeta el orden del tema, descarta los slugs desconocidos y los repetidos", () => {
    assert.deepEqual(resolveUnitTools(["c", "zzz", "a", "c"], known).map((tool) => tool.slug), ["c", "a"])
  })
  it("sin lista (back antiguo) no hay nada", () => {
    assert.deepEqual(resolveUnitTools(undefined, known), [])
    assert.deepEqual(resolveUnitTools(null, known), [])
  })
})

describe("unplacedTools", () => {
  const tools = [{ slug: "a" }, { slug: "b" }, { slug: "c" }]
  it("quita las que ya están en algún tema", () => {
    const units = [{ tools: ["b"] }, { tools: [] }, {}, { tools: ["x", "c"] }]
    assert.deepEqual([...linkedSlugs(units)].sort(), ["b", "c", "x"])
    assert.deepEqual(unplacedTools(tools, units).map((tool) => tool.slug), ["a"])
  })
  it("sin temas con herramientas, las deja todas", () => {
    assert.equal(unplacedTools(tools, [{ tools: [] }]).length, 3)
    assert.equal(unplacedTools(tools, undefined).length, 3)
  })
})

describe("moveSlug", () => {
  it("sube y baja una posición", () => {
    assert.deepEqual(moveSlug(["a", "b", "c"], 1, -1), ["b", "a", "c"])
    assert.deepEqual(moveSlug(["a", "b", "c"], 1, 1), ["a", "c", "b"])
  })
  it("no se sale de los extremos ni modifica la original", () => {
    const list = ["a", "b"]
    assert.deepEqual(moveSlug(list, 0, -1), ["a", "b"])
    assert.deepEqual(moveSlug(list, 1, 1), ["a", "b"])
    assert.deepEqual(moveSlug(list, 5, 1), ["a", "b"])
    assert.deepEqual(list, ["a", "b"])
  })
})

describe("addableTools", () => {
  const catalog = [
    { slug: "a", title: "Distribución normal", subjectIds: [22], keywords: ["gauss"] },
    { slug: "b", title: "Raíces de ecuaciones", subjectIds: [21] },
    { slug: "c", title: "Distribución t de Student", subjectIds: [7, 22] },
    { slug: "d", title: "Editor de LaTeX", subjectIds: [] },
  ]
  it("excluye las ya vinculadas y pone primero las de la asignatura", () => {
    assert.deepEqual(addableTools(catalog, ["a"], 22, "").map((tool) => tool.slug), ["c", "b", "d"])
    assert.deepEqual(addableTools(catalog, [], 21, "").map((tool) => tool.slug), ["b", "a", "c", "d"])
  })
  it("filtra sin tildes, sin mayúsculas y con todas las palabras (título o palabras clave)", () => {
    assert.deepEqual(addableTools(catalog, [], 22, "RAICES ecuac").map((tool) => tool.slug), ["b"])
    assert.deepEqual(addableTools(catalog, [], 22, "gauss").map((tool) => tool.slug), ["a"])
    assert.deepEqual(addableTools(catalog, [], 22, "distribucion zzz"), [])
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  CHEATSHEET_JSON_TEMPLATE,
  LIMITS,
  cheatsheetImportHref,
  cheatsheetsOfUnit,
  collectIssues,
  countBlocks,
  draftSections,
  draftToJson,
  emptyDraft,
  fieldLabel,
  parseCheatsheetJson,
  sectionsToDraft,
  type CheatsheetDraft,
} from "./cheatsheet.ts"

const ok = (): CheatsheetDraft => ({
  title: "Tema 3",
  description: "",
  sections: [{ title: "Fórmulas", blocks: [{ type: "formula", title: "", content: "$a^2+b^2=c^2$" }] }],
})

describe("collectIssues", () => {
  it("un borrador correcto no tiene problemas, y uno vacío sí", () => {
    assert.deepEqual(collectIssues(ok()), [])
    const issues = collectIssues(emptyDraft()).map((i) => i.full)
    assert.ok(issues.includes("El título es obligatorio"))
    assert.ok(issues.some((message) => message.startsWith("Sección 1 · bloque 1: el contenido está vacío")))
    assert.ok(issues.includes("Sección 1: el título está vacío"))
  })

  it("aplica los límites del back", () => {
    const draft = ok()
    draft.title = "x".repeat(LIMITS.title + 1)
    draft.description = "x".repeat(LIMITS.description + 1)
    draft.sections[0].blocks[0].content = "x".repeat(LIMITS.blockContent + 1)
    const paths = collectIssues(draft).map((i) => i.path.join("."))
    assert.deepEqual(paths.sort(), ["description", "sections.0.blocks.0.content", "title"])
    draft.title = "x".repeat(LIMITS.title)
    draft.description = ""
    draft.sections[0].blocks[0].content = "x".repeat(LIMITS.blockContent)
    assert.deepEqual(collectIssues(draft), [])
  })

  it("limita secciones y bloques por sección", () => {
    const draft = ok()
    draft.sections = Array.from({ length: LIMITS.sections + 1 }, () => ok().sections[0])
    assert.equal(collectIssues(draft).filter((i) => i.path.join(".") === "sections").length, 1)
    const many = ok()
    many.sections[0].blocks = Array.from({ length: LIMITS.blocksPerSection + 1 }, () => ok().sections[0].blocks[0])
    assert.equal(collectIssues(many)[0].sectionIndex, 0)
  })

  it("sin secciones o con una sección sin bloques lo dice", () => {
    assert.ok(collectIssues({ ...ok(), sections: [] }).some((i) => i.full === "Añade al menos una sección"))
    assert.ok(collectIssues({ ...ok(), sections: [{ title: "A", blocks: [] }] }).some((i) => i.full.includes("necesita al menos un bloque")))
  })
})

describe("conversión", () => {
  it("recorta y omite el título vacío de un bloque", () => {
    const sections = draftSections({ ...ok(), sections: [{ title: " S ", blocks: [{ type: "note", title: "  ", content: " hola " }] }] })
    assert.deepEqual(sections, [{ title: "S", blocks: [{ type: "note", content: "hola" }] }])
  })

  it("va y vuelve sin perder nada (título de bloque nulo incluido)", () => {
    const back = sectionsToDraft([{ title: "A", blocks: [{ type: "theorem", title: null, content: "c" }] }])
    assert.deepEqual(back, [{ title: "A", blocks: [{ type: "theorem", title: "", content: "c" }] }])
    assert.equal(countBlocks(back), 1)
    assert.equal(countBlocks(null), 0)
  })
})

describe("parseCheatsheetJson", () => {
  it("lee la plantilla sin problemas y sin avisos", () => {
    const result = parseCheatsheetJson(CHEATSHEET_JSON_TEMPLATE)
    assert.equal(result.error, undefined)
    assert.deepEqual(collectIssues(result.draft!), [])
    assert.deepEqual(result.warnings, [])
    assert.equal(result.draft!.sections.length, 2)
  })

  it("el JSON de un borrador vuelve igual", () => {
    const draft = ok()
    draft.description = "Resumen"
    const result = parseCheatsheetJson(draftToJson(draft))
    assert.deepEqual(result.draft, draft)
  })

  it("un tipo desconocido pasa a nota con un aviso", () => {
    const result = parseCheatsheetJson(JSON.stringify({ title: "T", sections: [{ title: "S", blocks: [{ type: "lemma", content: "x" }] }] }))
    assert.equal(result.draft!.sections[0].blocks[0].type, "note")
    assert.equal(result.warnings?.length, 1)
  })

  it("recoge asignatura, tema, acceso y publicación como sugerencias", () => {
    const result = parseCheatsheetJson(
      JSON.stringify({ title: "T", subjectId: 22, subjectUnitId: 105, accessLevel: "PUBLIC", publish: true, sections: [] }),
    )
    assert.deepEqual(result.hints, { subjectId: 22, subjectUnitId: 105, accessLevel: "PUBLIC", publish: true })
    assert.deepEqual(parseCheatsheetJson(JSON.stringify({ sections: [], accessLevel: "ROOT", subjectId: "22" })).hints, {})
  })

  it("rechaza lo que no se puede leer, con línea y columna si el JSON está roto", () => {
    assert.ok(parseCheatsheetJson("[]").error)
    assert.ok(parseCheatsheetJson('{"title":"T"}').error)
    assert.ok(parseCheatsheetJson('{"sections":[{"title":"S"}]}').error)
    assert.ok(parseCheatsheetJson('{"sections":[{"title":"S","blocks":[1]}]}').error)
    const broken = parseCheatsheetJson('{\n  "title": "T",\n  oops\n}')
    assert.equal(broken.error?.message, "El JSON no es válido.")
    assert.equal(broken.error?.line, 3)
  })

  it("acepta un BOM", () => {
    assert.equal(parseCheatsheetJson("\uFEFF" + JSON.stringify({ title: "T", sections: [] })).error, undefined)
  })
})

describe("listados y enlaces", () => {
  const list = [
    { id: 1, title: "Zeta", subjectUnit: { id: 5 } },
    { id: 2, title: "Álgebra", subjectUnit: null },
    { id: 3, title: "Beta", subjectUnit: { id: 5 } },
    { id: 4, title: "Gamma" },
  ]
  it("separa las de un tema de las de toda la asignatura, por título", () => {
    assert.deepEqual(cheatsheetsOfUnit(list, 5).map((c) => c.id), [3, 1])
    assert.deepEqual(cheatsheetsOfUnit(list, null).map((c) => c.id), [2, 4])
  })

  it("el enlace de importación lleva asignatura, tema y vuelta, y no tema sin asignatura", () => {
    assert.equal(cheatsheetImportHref(), "/admin/chuletas/importar")
    assert.equal(cheatsheetImportHref({ subjectId: 22, subjectUnitId: 5, returnTo: "/asignaturas/22" }), "/admin/chuletas/importar?subjectId=22&subjectUnitId=5&returnTo=%2Fasignaturas%2F22")
    assert.equal(cheatsheetImportHref({ subjectUnitId: 5 }), "/admin/chuletas/importar")
  })
})

describe("fieldLabel", () => {
  it("traduce la ruta de un 400 del back", () => {
    assert.equal(fieldLabel("sections[2].blocks[0].content"), "Sección 3 · bloque 1 · contenido")
    assert.equal(fieldLabel("sections[0].title"), "Sección 1 · título")
    assert.equal(fieldLabel("title"), "título")
    assert.equal(fieldLabel("algo"), "algo")
  })
})

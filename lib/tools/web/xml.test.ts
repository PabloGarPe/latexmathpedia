import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { DOMParser } from "@xmldom/xmldom"
import xpath from "xpath"
import { buildTree, evaluateXPath, nodePath, nodeValue, parseErrorText, translateError, type XNode } from "./xml.ts"

const parse = (text: string) => new DOMParser().parseFromString(text, "text/xml") as unknown as XNode & Parameters<typeof evaluateXPath>[0]
// `xpath.evaluate` tiene la misma firma que `document.evaluate`: el documento de xmldom no la trae.
const withEvaluate = (text: string) => {
  const doc = parse(text) as unknown as Record<string, unknown>
  doc.evaluate = (expression: string, context: unknown, resolver: unknown, type: number) => xpath.evaluate(expression, context as never, resolver as never, type, null)
  return doc as unknown as XNode & Parameters<typeof evaluateXPath>[0]
}

const LIBRARY = `<?xml version="1.0"?>
<biblioteca>
  <libro id="a1" anyo="1999"><titulo>Rayuela</titulo><precio>12.5</precio></libro>
  <libro id="b2" anyo="2005"><titulo>El túnel</titulo><precio>8</precio></libro>
  <libro id="c3" anyo="2010"><titulo>Ficciones</titulo><precio>15</precio></libro>
  <!-- fin -->
</biblioteca>`

suite("errores del analizador", () => {
  test("mensaje de Chrome y Safari", () => {
    const error = parseErrorText("This page contains the following errors:error on line 3 at column 7: Opening and ending tag mismatch: b line 3 and a\nBelow is a rendering of the page up to the first error.")
    assert.equal(error.line, 3)
    assert.equal(error.column, 7)
    assert.match(error.message, /La etiqueta <b> abierta en la línea 3 se cierra con <\/a>/)
  })
  test("mensajes del analizador actual de Chrome (sin espacio antes de «Below»)", () => {
    const wrap = (line: number, column: number, message: string) => `This page contains the following errors:error on line ${line} at column ${column}: ${message}Below is a rendering of the page up to the first error.`
    assert.deepEqual(parseErrorText(wrap(1, 10, "Unexpected closing tag: a != b")), { message: "La etiqueta de cierre </a> no corresponde a la que estaba abierta, <b>.", line: 1, column: 10 })
    assert.match(parseErrorText(wrap(1, 4, "Unexpected end of stream: still inside the root element")).message, /falta alguna etiqueta de cierre/)
    assert.match(parseErrorText(wrap(1, 10, "Attribute 'x' is redefined")).message, /atributo x está repetido/)
    assert.match(parseErrorText(wrap(1, 8, "Unexpected entity: foo")).message, /&foo;/)
    assert.match(parseErrorText(wrap(1, 6, "Unexpected token: 1")).message, /entre comillas/)
  })
  test("mensaje de Firefox", () => {
    const error = parseErrorText("XML Parsing Error: mismatched tag. Expected: </b>.\nLocation: http://localhost/\nLine Number 2, Column 14:<a>\n<b>texto</a>\n-------------^")
    assert.equal(error.line, 2)
    assert.equal(error.column, 14)
    assert.match(error.message, /se esperaba <\/b>/)
  })
  test("traducciones y mensajes desconocidos", () => {
    assert.match(translateError("Extra content at the end of the document"), /elemento raíz/)
    assert.match(translateError("Attribute id redefined"), /id está repetido/)
    assert.match(translateError("xmlParseEntityRef: no name"), /&amp;/)
    assert.equal(translateError("algo nuevo"), "algo nuevo")
  })
})

suite("árbol y rutas", () => {
  test("árbol sin los espacios entre elementos", () => {
    const tree = buildTree(parse(LIBRARY))
    assert.equal(tree.root?.name, "biblioteca")
    assert.deepEqual(tree.root?.children.map((c) => c.kind), ["element", "element", "element", "comment"])
    assert.deepEqual(tree.root?.children[0].attrs, [{ name: "id", value: "a1" }, { name: "anyo", value: "1999" }])
    assert.equal(tree.truncated, false)
  })
  test("rutas con posición solo si hay hermanos iguales", () => {
    const doc = withEvaluate(LIBRARY)
    const result = evaluateXPath(doc, "//titulo")
    assert.ok(result.ok && result.kind === "nodes")
    if (!result.ok || result.kind !== "nodes") return
    assert.deepEqual(result.nodes.map((n) => nodePath(n)), ["/biblioteca/libro[1]/titulo", "/biblioteca/libro[2]/titulo", "/biblioteca/libro[3]/titulo"])
    const attrs = evaluateXPath(doc, "/biblioteca/libro[2]/@id")
    assert.ok(attrs.ok && attrs.kind === "nodes")
    if (attrs.ok && attrs.kind === "nodes") assert.equal(nodePath(attrs.nodes[0]), "/biblioteca/libro[2]/@id")
    const text = evaluateXPath(doc, "/biblioteca/libro[1]/titulo/text()")
    if (text.ok && text.kind === "nodes") assert.equal(nodePath(text.nodes[0]), "/biblioteca/libro[1]/titulo/text()")
    const comment = evaluateXPath(doc, "//comment()")
    if (comment.ok && comment.kind === "nodes") assert.equal(nodePath(comment.nodes[0]), "/biblioteca/comment()")
  })
})

suite("XPath", () => {
  const doc = withEvaluate(LIBRARY)
  test("conjuntos de nodos y filtros (valores contados a mano)", () => {
    const nodes = (expr: string) => {
      const r = evaluateXPath(doc, expr)
      assert.ok(r.ok && r.kind === "nodes", expr)
      return r.ok && r.kind === "nodes" ? r : { nodes: [], total: -1 }
    }
    assert.equal(nodes("//libro").total, 3)
    assert.equal(nodes("//libro[@anyo > 2000]").total, 2)
    assert.equal(nodes("//libro[precio < 13]/titulo").total, 2)
    assert.equal(nodeValue(nodes("//libro[last()]/titulo").nodes[0]), "Ficciones")
    assert.equal(nodes("//@id").total, 3)
    assert.equal(nodes("//libro[contains(titulo, 'ú')]").total, 1)
    assert.equal(nodes("//nada").total, 0)
  })
  test("valores escalares", () => {
    const value = (expr: string) => {
      const r = evaluateXPath(doc, expr)
      if (!r.ok || r.kind === "nodes") throw new Error(expr)
      return r.value
    }
    assert.equal(value("count(//libro)"), 3)
    assert.equal(value("sum(//precio)"), 35.5)
    assert.equal(value("string(//libro[1]/titulo)"), "Rayuela")
    assert.equal(value("boolean(//libro[@id='z9'])"), false)
    assert.equal(value("//libro[1]/@anyo = 1999"), true)
  })
  test("expresiones vacías o inválidas", () => {
    assert.equal(evaluateXPath(doc, "  ").ok, false)
    assert.equal(evaluateXPath(doc, "//libro[").ok, false)
  })
})

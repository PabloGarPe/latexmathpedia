// XML en el navegador: errores de `DOMParser`, árbol del documento, rutas de los nodos y evaluación de XPath 1.0
// con `document.evaluate`. Los tipos son estructurales (no dependen de `lib.dom`) para poder probarlo en Node
// con `@xmldom/xmldom` y `xpath`. Puro y sin React.

export type XAttr = { name: string; value: string; ownerElement: XNode | null; nodeType: number }
export type XNode = {
  nodeType: number
  nodeName: string
  nodeValue: string | null
  textContent: string | null
  parentNode: XNode | null
  childNodes: { length: number; item(index: number): XNode | null }
  attributes?: { length: number; item(index: number): XAttr | null } | null
}

export const ELEMENT = 1
export const ATTRIBUTE = 2
export const TEXT = 3
export const CDATA = 4
export const PROCESSING_INSTRUCTION = 7
export const COMMENT = 8
export const DOCUMENT = 9

export type XmlError = { message: string; line: number | null; column: number | null }

// El mensaje de `<parsererror>` según el navegador: Chrome y Safari («error on line 3 at column 7: …») y
// Firefox («XML Parsing Error: … Line Number 3, Column 7»).
export function parseErrorText(text: string): XmlError {
  const compact = text.replace(/\s+/g, " ").trim()
  const chrome = /error on line (\d+) at column (\d+): (.*?)\s*(?:Below is a rendering of the page up to the first error\.)?$/.exec(compact)
  if (chrome) return { message: translateError(chrome[3].trim()), line: Number(chrome[1]), column: Number(chrome[2]) }
  const firefoxMessage = /XML Parsing Error: (.*?)(?: Location:| Line Number|$)/.exec(compact)
  const firefoxPlace = /Line Number (\d+), Column (\d+)/.exec(compact)
  if (firefoxMessage || firefoxPlace) {
    return {
      message: translateError((firefoxMessage?.[1] ?? compact).trim()),
      line: firefoxPlace ? Number(firefoxPlace[1]) : null,
      column: firefoxPlace ? Number(firefoxPlace[2]) : null,
    }
  }
  return { message: translateError(compact.replace(/^This page contains the following errors:\s*/, "")), line: null, column: null }
}

// Los mensajes más comunes de Chrome (los de su analizador actual y los de libxml2), Safari y Firefox, en español.
const TRANSLATIONS: [RegExp, (match: RegExpExecArray) => string][] = [
  [/^Unexpected closing tag: (\S+) != (\S+)/, (m) => `La etiqueta de cierre </${m[1]}> no corresponde a la que estaba abierta, <${m[2]}>.`],
  [/^Unexpected token: <$/, () => "Hay un segundo elemento (o un «<» fuera de lugar) tras el elemento raíz: un documento XML tiene un solo elemento raíz."],
  [/^Unexpected end of stream: still inside the root element/, () => "El documento termina con elementos sin cerrar: falta alguna etiqueta de cierre."],
  [/^Unexpected end of stream: no root element found/, () => "No hay ningún elemento: escribe un elemento raíz, como <raiz/>."],
  [/^Unexpected end of stream$/, () => "El documento termina antes de cerrar un comentario, una sección CDATA o una etiqueta."],
  [/^Unexpected token inside entity/, () => "Hay un «&» suelto: escribe &amp; para un ampersand (solo existen &lt; &gt; &amp; &quot; y &apos;)."],
  [/^Unexpected token '<'/, () => "Hay un «<» donde no puede haberlo: en el texto o en el valor de un atributo se escribe &lt;."],
  [/^Unexpected entity: (\S+)/, (m) => `La entidad &${m[1]}; no existe: solo hay &lt; &gt; &amp; &quot; y &apos; (las demás se declaran en un DTD).`],
  [/^Invalid processing instruction: <\?xml/, () => "La declaración <?xml …?> solo puede ir al principio del documento, sin nada delante (ni un espacio)."],
  [/^Unexpected token inside qualified name/, () => "Un atributo necesita un valor entre comillas: nombre=\"…\"."],
  [/^Unexpected characters outside the root element/, () => "Hay texto fuera del elemento raíz: todo el contenido va dentro de un elemento."],
  [/^Unexpected token: (.+)$/, (m) => `Símbolo inesperado «${m[1]}» (si es el valor de un atributo, va entre comillas).`],
  [/Opening and ending tag mismatch: (\S+) line (\d+) and (\S+)/, (m) => `La etiqueta <${m[1]}> abierta en la línea ${m[2]} se cierra con </${m[3]}>: no coinciden.`],
  [/mismatched tag\. Expected: <\/(\S+?)>/, (m) => `La etiqueta de cierre no coincide: se esperaba </${m[1]}>.`],
  [/Extra content at the end of the document|junk after document element/, () => "Hay contenido después del elemento raíz: un documento XML tiene un solo elemento raíz."],
  [/Premature end of data in tag (\S+) line (\d+)/, (m) => `El documento acaba con la etiqueta <${m[1]}> (línea ${m[2]}) sin cerrar.`],
  [/Document is empty|Start tag expected, '<' not found|no root element found/, () => "No hay ningún elemento: escribe un elemento raíz, como <raiz/>."],
  [/Attribute '?(\S+?)'? (?:is )?redefined|duplicate attribute/, (m) => (m[1] ? `El atributo ${m[1]} está repetido en el mismo elemento.` : "Hay un atributo repetido en el mismo elemento.")],
  [/AttValue: " or ' expected|unquoted attribute value/, () => "El valor de un atributo tiene que ir entre comillas."],
  [/Specification mandates value for attribute (\S+)/, (m) => `El atributo ${m[1]} necesita un valor: ${m[1]}="…".`],
  [/xmlParseEntityRef: no name|EntityRef: expecting ';'|EntityRef: expecting|undefined entity/, () => "Hay un «&» suelto o una entidad desconocida: escribe &amp; para un ampersand (solo existen &lt; &gt; &amp; &quot; y &apos;)."],
  [/StartTag: invalid element name|not well-formed \(invalid token\)/, () => "Hay un «<» que no abre una etiqueta válida (escribe &lt; para el símbolo)."],
  [/Unescaped '<' not allowed in attributes values/, () => "Un «<» dentro del valor de un atributo tiene que escribirse &lt;."],
  [/Comment not terminated|unclosed token/, () => "Hay un comentario, un CDATA o una etiqueta sin terminar."],
  [/XML declaration allowed only at the start of the document|XML or text declaration not at start of entity/, () => "La declaración <?xml …?> solo puede ir al principio del documento, sin nada delante."],
]

export function translateError(message: string): string {
  for (const [pattern, build] of TRANSLATIONS) {
    const match = pattern.exec(message)
    if (match) return build(match)
  }
  return message
}

export type ParseOutcome<D> = { ok: true; doc: D } | { ok: false; error: XmlError }

// Lo que necesita de `DOMParser`: se pasa el del navegador (o el de xmldom en las pruebas).
export type XmlParser<D> = { parseFromString(text: string, type: string): D }
type MaybeErrorDoc = XNode & { getElementsByTagName?(name: string): { length: number; item(index: number): XNode | null } }

export function parseXml<D extends MaybeErrorDoc>(parser: XmlParser<D>, text: string): ParseOutcome<D> {
  if (!text.trim()) return { ok: false, error: { message: "Escribe un documento XML.", line: null, column: null } }
  const doc = parser.parseFromString(text, "application/xml")
  const errors = doc.getElementsByTagName?.("parsererror")
  if (errors && errors.length > 0) return { ok: false, error: parseErrorText(errors.item(0)?.textContent ?? "") }
  return { ok: true, doc }
}

// ───────────── Árbol ─────────────

export type TreeNode = {
  id: number
  kind: "element" | "text" | "comment" | "cdata" | "pi"
  name: string
  attrs: { name: string; value: string }[]
  text: string
  children: TreeNode[]
}

export const MAX_TREE_NODES = 1500

export type Tree = { root: TreeNode | null; ids: Map<XNode, number>; count: number; truncated: boolean }

// Árbol del documento para pintarlo. Se omiten los textos de solo espacios; cada nodo recibe un `id` y
// `ids` lo relaciona con el nodo del DOM (los atributos usan el de su elemento).
export function buildTree(doc: XNode): Tree {
  const ids = new Map<XNode, number>()
  let count = 0
  let truncated = false
  const visit = (node: XNode): TreeNode | null => {
    if (count >= MAX_TREE_NODES) {
      truncated = true
      return null
    }
    const kind = node.nodeType === ELEMENT ? "element" : node.nodeType === TEXT ? "text" : node.nodeType === COMMENT ? "comment" : node.nodeType === CDATA ? "cdata" : node.nodeType === PROCESSING_INSTRUCTION ? "pi" : null
    if (!kind) return null
    const text = kind === "element" ? "" : (node.nodeValue ?? "")
    if (kind === "text" && !text.trim()) return null
    const id = count++
    ids.set(node, id)
    const attrs: TreeNode["attrs"] = []
    if (kind === "element" && node.attributes) for (let i = 0; i < node.attributes.length; i++) attrs.push({ name: node.attributes.item(i)!.name, value: node.attributes.item(i)!.value })
    const children: TreeNode[] = []
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = visit(node.childNodes.item(i)!)
      if (child) children.push(child)
    }
    return { id, kind, name: node.nodeName, attrs, text, children }
  }
  let root: TreeNode | null = null
  for (let i = 0; i < doc.childNodes.length; i++) {
    const child = doc.childNodes.item(i)!
    if (child.nodeType === ELEMENT) root = visit(child)
  }
  return { root, ids, count, truncated }
}

// ───────────── Rutas ─────────────

const sameKind = (a: XNode, b: XNode) => a.nodeType === b.nodeType && (a.nodeType !== ELEMENT || a.nodeName === b.nodeName)

// Ruta absoluta del nodo, con posiciones solo cuando hay hermanos del mismo tipo: `/lista/libro[2]/@id`.
export function nodePath(node: XNode | XAttr): string {
  if (node.nodeType === DOCUMENT) return "/"
  if (node.nodeType === ATTRIBUTE) {
    const attr = node as XAttr
    const owner = attr.ownerElement
    return `${owner ? nodePath(owner) : ""}/@${attr.name}`
  }
  const element = node as XNode
  const parent = element.parentNode
  const step = element.nodeType === ELEMENT ? element.nodeName : element.nodeType === TEXT || element.nodeType === CDATA ? "text()" : element.nodeType === COMMENT ? "comment()" : "processing-instruction()"
  if (!parent || parent.nodeType === DOCUMENT) return `/${step}`
  let position = 0
  let total = 0
  for (let i = 0; i < parent.childNodes.length; i++) {
    const sibling = parent.childNodes.item(i)!
    const same = element.nodeType === CDATA || element.nodeType === TEXT ? sibling.nodeType === TEXT || sibling.nodeType === CDATA : sameKind(sibling, element)
    if (!same) continue
    total++
    if (sibling === element) position = total
  }
  return `${nodePath(parent)}/${step}${total > 1 ? `[${position}]` : ""}`
}

// ───────────── XPath ─────────────

const ANY_TYPE = 0
const NUMBER_TYPE = 1
const STRING_TYPE = 2
const BOOLEAN_TYPE = 3
const ORDERED_NODE_SNAPSHOT_TYPE = 7

export const MAX_MATCHES = 500

export type XPathOutcome =
  | { ok: true; kind: "nodes"; nodes: (XNode | XAttr)[]; total: number }
  | { ok: true; kind: "number" | "string" | "boolean"; value: number | string | boolean }
  | { ok: false; error: string }

type Evaluator = {
  documentElement: XNode | null
  evaluate(expression: string, context: XNode, resolver: unknown, type: number, result: null): {
    resultType: number
    numberValue: number
    stringValue: string
    booleanValue: boolean
    snapshotLength: number
    snapshotItem(index: number): XNode | XAttr | null
  }
  createNSResolver?(node: XNode | null): unknown
}

export function evaluateXPath(doc: Evaluator & XNode, expression: string): XPathOutcome {
  const text = expression.trim()
  if (!text) return { ok: false, error: "Escribe una expresión XPath." }
  const resolver = typeof doc.createNSResolver === "function" ? doc.createNSResolver(doc.documentElement) : null
  try {
    const first = doc.evaluate(text, doc, resolver, ANY_TYPE, null)
    if (first.resultType === NUMBER_TYPE) return { ok: true, kind: "number", value: first.numberValue }
    if (first.resultType === STRING_TYPE) return { ok: true, kind: "string", value: first.stringValue }
    if (first.resultType === BOOLEAN_TYPE) return { ok: true, kind: "boolean", value: first.booleanValue }
    // Un conjunto de nodos: se pide otra vez como instantánea ordenada, que se puede recorrer y contar.
    const snapshot = doc.evaluate(text, doc, resolver, ORDERED_NODE_SNAPSHOT_TYPE, null)
    const nodes: (XNode | XAttr)[] = []
    for (let i = 0; i < Math.min(snapshot.snapshotLength, MAX_MATCHES); i++) {
      const item = snapshot.snapshotItem(i)
      if (item) nodes.push(item)
    }
    return { ok: true, kind: "nodes", nodes, total: snapshot.snapshotLength }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return { ok: false, error: `Expresión XPath no válida o con un prefijo sin declarar. ${/^(Failed|Invalid|NamespaceError|SyntaxError)/i.test(detail) ? "" : detail}`.trim() }
  }
}

// Valor de texto de un nodo (el «string-value» de XPath), acortado.
export function nodeValue(node: XNode | XAttr, limit = 120): string {
  const raw = node.nodeType === ATTRIBUTE ? (node as XAttr).value : ((node as XNode).textContent ?? "")
  const text = raw.replace(/\s+/g, " ").trim()
  return text.length > limit ? `${text.slice(0, limit)}…` : text
}

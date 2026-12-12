// Referencias a páginas dentro del texto de un comentario ("p. 12", "pág. 3", "página 40"). Solo es
// presentación: el comentario no guarda ninguna página, así que si el PDF cambia no se rompe nada;
// como mucho el enlace lleva a otra página, igual que pasaría con el propio texto.

// "p." exige el punto ("p 3" es demasiado ambiguo); "pág"/"pag"/"página" lo admiten sin él.
const PAGE_REF = /(?<![\p{L}\p{N}])(?:p\.|p[áa]gs?\.?|p[áa]ginas?)\s?(\d{1,4})(?!\p{N})/giu

export type PageRefMatch = { start: number; end: number; page: number }

export function findPageRefs(text: string, maxPage: number): PageRefMatch[] {
  const found: PageRefMatch[] = []
  for (const match of text.matchAll(PAGE_REF)) {
    const page = Number(match[1])
    if (page < 1 || page > maxPage || match.index === undefined) continue
    found.push({ start: match.index, end: match.index + match[0].length, page })
  }
  return found
}

export const PAGE_REF_CLASS = "rt-page-ref"
const PAGE_HREF_PREFIX = "#pagina-"

export const pageRefHref = (page: number) => `${PAGE_HREF_PREFIX}${page}`

export function pageFromHref(href: string | undefined): number | null {
  if (!href?.startsWith(PAGE_HREF_PREFIX)) return null
  const page = Number(href.slice(PAGE_HREF_PREFIX.length))
  return Number.isSafeInteger(page) && page > 0 ? page : null
}

interface MdastNode {
  type: string
  value?: string
  url?: string
  children?: MdastNode[]
  data?: { hProperties?: Record<string, unknown> }
}

// Parte cada nodo de texto en texto + enlaces marcados con PAGE_REF_CLASS. No entra en enlaces, código
// ni fórmulas (esos no son nodos `text`, o se saltan aquí).
function transform(node: MdastNode, maxPage: number): void {
  if (!node.children || node.type === "link" || node.type === "linkReference") return
  const next: MdastNode[] = []
  for (const child of node.children) {
    if (child.type !== "text" || !child.value) {
      transform(child, maxPage)
      next.push(child)
      continue
    }
    const refs = findPageRefs(child.value, maxPage)
    if (refs.length === 0) {
      next.push(child)
      continue
    }
    let cursor = 0
    for (const ref of refs) {
      if (ref.start > cursor) next.push({ type: "text", value: child.value.slice(cursor, ref.start) })
      next.push({
        type: "link",
        url: pageRefHref(ref.page),
        children: [{ type: "text", value: child.value.slice(ref.start, ref.end) }],
        data: { hProperties: { className: [PAGE_REF_CLASS] } },
      })
      cursor = ref.end
    }
    if (cursor < child.value.length) next.push({ type: "text", value: child.value.slice(cursor) })
  }
  node.children = next
}

export function remarkPageRefs(options: { maxPage: number }) {
  return (tree: MdastNode) => transform(tree, options.maxPage)
}

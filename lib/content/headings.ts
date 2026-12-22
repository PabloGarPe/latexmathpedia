// Índice de un artículo (#697): sus títulos de segundo nivel o, si solo tiene uno, los de tercero. Puro, con tests.

export type Heading = { id: string; text: string }
export type Outline = { level: 2 | 3; headings: Heading[] }

const slugOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

// `text` conserva el Markdown y las fórmulas; el id sale de sus letras y no se repite. No cuentan los «##» de un
// bloque de código ni los de una fórmula.
export function outlineOf(mdx: string): Outline {
  const text = mdx.replace(/^\s*(```|\$\$)[\s\S]*?^\s*\1/gm, "")
  const titles = (level: 2 | 3) => [...text.matchAll(level === 2 ? /^ {0,3}## +(.+?) *$/gm : /^ {0,3}### +(.+?) *$/gm)].map((match) => match[1])
  const level = titles(2).length > 1 ? 2 : 3
  const used = new Map<string, number>()
  const headings = titles(level).map((title) => {
    const base = slugOf(title) || "apartado"
    const times = used.get(base) ?? 0
    used.set(base, times + 1)
    return { id: times === 0 ? base : `${base}-${times + 1}`, text: title }
  })
  return { level, headings }
}

type Node = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] }

// Plugin de rehype: pone a cada título del índice, por orden, el id que le da `outlineOf`.
export function rehypeHeadingIds({ level, headings }: Outline) {
  return () => (tree: Node) => {
    let index = 0
    const walk = (node: Node) => {
      if (node.type === "element" && node.tagName === `h${level}`) {
        const heading = headings[index++]
        if (heading) node.properties = { ...node.properties, id: heading.id }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}

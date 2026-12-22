import { Children, isValidElement, type ReactNode } from "react"

export type FencedBlock = { code: string; lang: string }

// Los bloques ```lenguaje que se escriben dentro de una animación en MDX, y el texto que los rodea.
export function splitFencedCode(children: ReactNode): { blocks: FencedBlock[]; rest: ReactNode[] } {
  const blocks: FencedBlock[] = []
  const rest: ReactNode[] = []
  for (const node of Children.toArray(children)) {
    const inner = isValidElement<{ children?: ReactNode }>(node) && node.type === "pre" ? Children.toArray(node.props.children)[0] : null
    if (!isValidElement<{ className?: string; children?: ReactNode }>(inner)) {
      rest.push(node)
      continue
    }
    blocks.push({ code: String(inner.props.children ?? "").trimEnd(), lang: /language-([\w-]+)/.exec(inner.props.className ?? "")?.[1] ?? "text" })
  }
  return { blocks, rest }
}

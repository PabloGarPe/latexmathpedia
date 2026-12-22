import { Children, isValidElement, type ReactNode } from "react"

// El bloque ```lenguaje que se escribe dentro de una animación en MDX, y lo que lo rodea.
export function splitFencedCode(children: ReactNode): { code: string; lang: string; rest: ReactNode[] } {
  const nodes = Children.toArray(children)
  const index = nodes.findIndex((node) => isValidElement(node) && node.type === "pre")
  const pre = nodes[index]
  if (!isValidElement<{ children?: ReactNode }>(pre)) throw new Error("Falta el bloque de código (```) dentro de la animación")
  const inner = Children.toArray(pre.props.children)[0]
  if (!isValidElement<{ className?: string; children?: ReactNode }>(inner)) throw new Error("El bloque de código está vacío")
  return {
    code: String(inner.props.children ?? "").trimEnd(),
    lang: /language-([\w-]+)/.exec(inner.props.className ?? "")?.[1] ?? "text",
    rest: nodes.filter((_, i) => i !== index),
  }
}

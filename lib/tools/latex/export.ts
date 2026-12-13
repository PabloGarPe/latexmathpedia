// Exportación del editor de LaTeX (solo navegador): MathML para Word y PNG/SVG de la fórmula. Nada va a
// ningún servidor. Las imágenes las genera `html-to-image` (se carga al pulsar, no con la página) a
// partir de una copia de la fórmula puesta fuera de pantalla con texto negro, para que salga igual aunque
// la web esté en modo oscuro.
import katex from "katex"

export type Background = "transparent" | "white"

const KATEX_OPTIONS = { throwOnError: true, strict: "ignore", trust: false, maxExpand: 1000, maxSize: 30 } as const

// KaTeX da el MathML dentro de un <span>; Word y los editores solo quieren el elemento <math>.
export function toMathML(tex: string, display: boolean): string {
  const html = katex.renderToString(tex, { ...KATEX_OPTIONS, displayMode: display, output: "mathml" })
  const match = html.match(/<math[\s\S]*<\/math>/)
  if (!match) throw new Error("No se pudo generar el MathML.")
  return match[0]
}

async function withFormula<T>(tex: string, display: boolean, background: Background, run: (node: HTMLElement, htmlToImage: typeof import("html-to-image")) => Promise<T>): Promise<T> {
  const [htmlToImage] = await Promise.all([import("html-to-image"), document.fonts?.ready])
  // La copia que se fotografía va dentro de un contenedor fuera de pantalla: `html-to-image` copia el
  // estilo del nodo (también `left`), así que si el propio nodo estuviera fuera de pantalla saldría vacío.
  const holder = document.createElement("div")
  holder.setAttribute("aria-hidden", "true")
  holder.style.cssText = "position:fixed;left:-100000px;top:0;pointer-events:none"
  const node = document.createElement("div")
  node.style.cssText = `display:block;width:max-content;max-width:1400px;padding:16px;color:#000;font-size:28px;background:${background === "white" ? "#fff" : "transparent"}`
  node.innerHTML = katex.renderToString(tex, { ...KATEX_OPTIONS, displayMode: display, output: "html" })
  node.querySelectorAll<HTMLElement>(".katex-display").forEach((element) => { element.style.margin = "0"; element.style.overflow = "visible" })
  holder.appendChild(node)
  document.body.appendChild(holder)
  try {
    return await run(node, htmlToImage)
  } finally {
    holder.remove()
  }
}

// Tipografías que se incrustan en la imagen: html-to-image mete las que usa la fórmula, pero cada una en
// los tres formatos de KaTeX (woff2, woff y ttf); con solo woff2 el SVG pesa la mitad. (La opción
// `preferredFontFormat` de la librería mezcla los pesos —sale todo en negrita—, por eso se filtra a mano.)
async function fontCSS(node: HTMLElement, lib: typeof import("html-to-image")): Promise<string> {
  const css = await lib.getFontEmbedCSS(node)
  return css.replace(/,\s*url\([^)]*\)\s*format\("(?:woff|truetype)"\)/g, "")
}

const options = (background: Background, fontEmbedCSS: string) => ({ pixelRatio: 3, cacheBust: false, fontEmbedCSS, backgroundColor: background === "white" ? "#ffffff" : undefined })

export const toPngBlob = (tex: string, display: boolean, background: Background) =>
  withFormula(tex, display, background, async (node, lib) => {
    const blob = await lib.toBlob(node, options(background, await fontCSS(node, lib)))
    if (!blob) throw new Error("No se pudo generar la imagen.")
    return blob
  })

// SVG con la fórmula incrustada (con sus tipografías); lo abre cualquier navegador, pero no es un trazado vectorial puro.
export const toSvgText = (tex: string, display: boolean, background: Background) =>
  withFormula(tex, display, background, async (node, lib) => {
    const dataUrl = await lib.toSvg(node, options(background, await fontCSS(node, lib)))
    return decodeURIComponent(dataUrl.slice(dataUrl.indexOf(",") + 1))
  })

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

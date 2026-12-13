// Fragmentos de LaTeX del editor: botones que insertan una construcción en la posición del cursor.
// `¦` marca dónde queda el cursor (y dónde entra el texto seleccionado, si lo hay).

export const CARET = "¦"

export type Snippet = { label: string; title: string; insert: string }
export type SnippetGroup = { title: string; snippets: Snippet[] }

// Los símbolos de las letras griegas (el botón muestra la letra, no el nombre de la orden).
const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", varepsilon: "ε", theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Sigma: "Σ", Phi: "Φ", Omega: "Ω",
}

const s = (label: string, title: string, insert: string): Snippet => ({ label, title, insert })

export const SNIPPET_GROUPS: SnippetGroup[] = [
  {
    title: "Estructuras",
    snippets: [
      s("a/b", "Fracción", "\\frac{¦}{}"),
      s("√", "Raíz cuadrada", "\\sqrt{¦}"),
      s("ⁿ√", "Raíz n-ésima", "\\sqrt[n]{¦}"),
      s("xⁿ", "Potencia", "^{¦}"),
      s("xₙ", "Subíndice", "_{¦}"),
      s("Σ", "Sumatorio", "\\sum_{i=1}^{n} ¦"),
      s("∏", "Productorio", "\\prod_{i=1}^{n} ¦"),
      s("∫", "Integral definida", "\\int_{a}^{b} ¦\\,dx"),
      s("lim", "Límite", "\\lim_{x\\to ¦}"),
      s("( )", "Paréntesis que se ajustan", "\\left(¦\\right)"),
      s("|x|", "Valor absoluto", "\\left|¦\\right|"),
      s("n k", "Número combinatorio", "\\binom{n}{¦}"),
    ],
  },
  {
    title: "Matrices y sistemas",
    snippets: [
      s("2×2", "Matriz 2×2", "\\begin{pmatrix} ¦ & \\\\ & \\end{pmatrix}"),
      s("3×3", "Matriz 3×3", "\\begin{pmatrix} ¦ & & \\\\ & & \\\\ & & \\end{pmatrix}"),
      s("|A|", "Determinante 2×2", "\\begin{vmatrix} ¦ & \\\\ & \\end{vmatrix}"),
      s("{ ", "Sistema o función a trozos", "\\begin{cases} ¦ & \\text{si } \\\\ & \\text{si } \\end{cases}"),
      s("align", "Ecuaciones alineadas", "\\begin{aligned} ¦ &= \\\\ &= \\end{aligned}"),
    ],
  },
  {
    title: "Letras griegas",
    snippets: [
      ...["alpha", "beta", "gamma", "delta", "varepsilon", "theta", "lambda", "mu", "pi", "rho", "sigma", "tau", "phi", "omega"].map((name) =>
        s(GREEK[name], name, `\\${name} `),
      ),
      ...["Gamma", "Delta", "Theta", "Lambda", "Sigma", "Phi", "Omega"].map((name) => s(GREEK[name], name, `\\${name} `)),
    ],
  },
  {
    title: "Símbolos",
    snippets: [
      s("≤", "Menor o igual", "\\le "),
      s("≥", "Mayor o igual", "\\ge "),
      s("≠", "Distinto", "\\ne "),
      s("≈", "Aproximadamente", "\\approx "),
      s("∞", "Infinito", "\\infty "),
      s("±", "Más menos", "\\pm "),
      s("·", "Producto", "\\cdot "),
      s("×", "Por", "\\times "),
      s("→", "Flecha", "\\to "),
      s("⇒", "Implica", "\\Rightarrow "),
      s("⇔", "Si y solo si", "\\Leftrightarrow "),
      s("∈", "Pertenece", "\\in "),
      s("⊂", "Contenido", "\\subset "),
      s("∪", "Unión", "\\cup "),
      s("∩", "Intersección", "\\cap "),
      s("∀", "Para todo", "\\forall "),
      s("∃", "Existe", "\\exists "),
      s("ℝ", "Números reales", "\\mathbb{R}"),
      s("ℕ", "Números naturales", "\\mathbb{N}"),
      s("∂", "Derivada parcial", "\\frac{\\partial ¦}{\\partial x}"),
      s("x̄", "Media muestral", "\\bar{¦}"),
      s("→v", "Vector", "\\vec{¦}"),
    ],
  },
]

// Inserta `snippet` en `text` sustituyendo la selección [start, end). Si el fragmento tiene marca de
// cursor, el texto seleccionado entra en su lugar (así «a+b» + «fracción» da `\frac{a+b}{}`); el cursor
// queda en la marca (sin selección) o tras el fragmento.
export function applySnippet(text: string, start: number, end: number, insert: string): { text: string; caret: number } {
  const from = Math.max(0, Math.min(start, end, text.length))
  const to = Math.min(text.length, Math.max(start, end))
  const selected = text.slice(from, to)
  const mark = insert.indexOf(CARET)
  const body = mark === -1 ? insert : insert.slice(0, mark) + selected + insert.slice(mark + CARET.length)
  const caret = mark === -1 ? from + body.length : from + mark + selected.length
  return { text: text.slice(0, from) + body + text.slice(to), caret }
}

// Atajos de teclado del editor: Alt + tecla (`KeyboardEvent.code`, no depende de la distribución) inserta
// el fragmento con ese título. Se evita Ctrl+Alt porque es AltGr en los teclados con él (escribe símbolos).
export const SHORTCUTS: Record<string, { title: string; key: string }> = {
  KeyF: { title: "Fracción", key: "F" },
  KeyR: { title: "Raíz cuadrada", key: "R" },
  KeyP: { title: "Potencia", key: "P" },
  KeyB: { title: "Subíndice", key: "B" },
  KeyS: { title: "Sumatorio", key: "S" },
  KeyI: { title: "Integral definida", key: "I" },
  KeyL: { title: "Límite", key: "L" },
  KeyM: { title: "Matriz 2×2", key: "M" },
}

export const findSnippet = (title: string): Snippet | undefined => SNIPPET_GROUPS.flatMap((group) => group.snippets).find((snippet) => snippet.title === title)

// Atajo de un fragmento, para enseñarlo en su botón («Alt+F»).
export const shortcutOf = (title: string): string | null => {
  const entry = Object.values(SHORTCUTS).find((shortcut) => shortcut.title === title)
  return entry ? `Alt+${entry.key}` : null
}

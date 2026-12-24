// Lo de las guías (#751): una demostración a la que se le quita una hipótesis y unas fórmulas de LaTeX para copiar.
import katex from "katex"

export type Missing = "nada" | "continua" | "signos" | "huecos"
export const CASES: Record<Missing, { text: string; f: (x: number) => number; broken: number | null; title: string; note: string }> = {
  nada: { text: "Con todo", f: (x) => x * x - 2, broken: null, title: "✓ Los cuatro pasos se sostienen", note: "La función es x² − 2 entre 0 y 2, y el punto que sale es la raíz de 2. Quita una hipótesis y mira qué paso se cae." },
  signos: { text: "Sin cambio de signo", f: (x) => x * x - x + 0.75, broken: 0, title: "✗ Ya no se puede ni empezar", note: "Si en los dos extremos es positiva, no hay ninguna mitad en la que cambie de signo. Y esta función no se anula." },
  huecos: { text: "Solo con fracciones", f: (x) => x * x - 2, broken: 1, title: "✗ Los trozos encogen hacia un agujero", note: "La función es la del principio, pero si solo existieran las fracciones, el punto al que apuntan los trozos no estaría: es la raíz de 2. Es la hipótesis que nadie dice en voz alta, porque va dentro de «números reales»." },
  continua: { text: "Sin ser continua", f: (x) => (x < 1.3 ? -1.2 + 0.4 * x : 0.5 + 0.6 * (x - 1.3)), broken: 2, title: "✗ Se llega a un punto, y no sirve", note: "Los trozos encogen hacia 1,3, pero ahí la función salta de negativa a positiva sin pasar por el cero." },
}
export const FROM = 0
export const TO = 2
// Los trozos que quedan al partir por la mitad y quedarse con el que cambia de signo.
export function halves(f: (x: number) => number, rounds: number): [number, number][] {
  const list: [number, number][] = [[FROM, TO]]
  if (f(FROM) * f(TO) > 0) return list
  for (let k = 0; k < rounds; k++) {
    const [a, b] = list[list.length - 1]
    const c = (a + b) / 2
    list.push(f(a) * f(c) <= 0 ? [a, c] : [c, b])
  }
  return list
}

// La demostración de que 2 = 1: se divide entre a − b, que es 0. Con a = b = 1 se ve qué línea deja de ser cierta.
export const FALSE_PROOF = [
  { line: "a = b", why: "lo suponemos", sides: [1, 1] },
  { line: "a² = ab", why: "multiplicamos por a", sides: [1, 1] },
  { line: "a² − b² = ab − b²", why: "restamos b²", sides: [0, 0] },
  { line: "(a + b)(a − b) = b(a − b)", why: "sacamos factor común", sides: [0, 0] },
  { line: "a + b = b", why: "quitamos a − b de los dos lados", sides: [2, 1] },
  { line: "2b = b, así que 2 = 1", why: "porque a = b", sides: [2, 1] },
]
export const BUG = 4

export const ORDERS = [
  { name: "Arriba", code: "x^2 + y^{10}", note: "El ^ sube solo lo siguiente. Si es más de una cosa, van entre llaves: prueba a quitarlas." },
  { name: "Abajo", code: "x_1, x_2, \\dots, x_n", note: "El guion bajo hace lo mismo hacia abajo, y \\dots pone los puntos suspensivos." },
  { name: "Fracción", code: "\\frac{a+b}{2}", note: "Una orden empieza con \\ y recibe lo suyo entre llaves: primero lo de arriba y luego lo de abajo." },
  { name: "Raíz", code: "\\sqrt{x+1} = \\sqrt[3]{y}", note: "Lo que va entre corchetes es opcional." },
  { name: "Griegas", code: "\\alpha + \\beta = \\pi, \\quad \\Delta", note: "Se escriben por su nombre. Con mayúscula, la mayúscula." },
  { name: "Suma", code: "\\sum_{i=1}^{n} i^2", note: "Los límites son un «abajo» y un «arriba», como los de antes." },
  { name: "Integral", code: "\\int_0^1 x^2 \\, dx", note: "El \\, es un espacio pequeño. LaTeX no hace caso de los espacios que pones tú." },
  { name: "Límite", code: "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1", note: "Las funciones también llevan \\. Si escribes sin a secas, sale como tres letras multiplicadas." },
  { name: "Símbolos", code: "x \\in \\mathbb{R}, \\quad x \\neq 0, \\quad x \\leq 1", note: "Pertenece, distinto y menor o igual." },
  { name: "Paréntesis", code: "\\left( \\frac{1}{2} \\right)^n", note: "Con \\left y \\right crecen hasta tapar lo de dentro." },
]
export const COPIES = [
  { name: "Para empezar", code: "\\frac{x^2+1}{2}", hint: "Una fracción con un cuadrado arriba." },
  { name: "La media", code: "\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i", hint: "La raya de encima es \\bar{x}." },
  { name: "La de segundo grado", code: "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}", hint: "El más menos es \\pm." },
]
export type Drawn = { html: string; error: null } | { html: null; error: string }
export function draw(code: string): Drawn {
  try {
    return { html: katex.renderToString(code, { displayMode: true, throwOnError: true, strict: false, trust: false, output: "html" }), error: null }
  } catch (error) {
    return { html: null, error: error instanceof Error ? error.message : "No se entiende" }
  }
}
// Dos códigos valen lo mismo si dicen lo mismo: se compara el MathML, sin el código original que lleva dentro.
const meaning = (code: string) => katex.renderToString(code, { throwOnError: true, strict: false, trust: false, output: "mathml" }).replace(/<annotation[\s\S]*?<\/annotation>/, "")
export const sameLook = (one: string, other: string) => draw(one).error === null && draw(other).error === null && meaning(one) === meaning(other)

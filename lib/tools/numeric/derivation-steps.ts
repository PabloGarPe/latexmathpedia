// Derivadas con pasos: recorre la expresión de arriba abajo y anota la regla que se aplica en cada nodo (suma, producto, cociente,
// potencia, cadena…). El resultado final sale de `differentiate` + `simplify` de `symbolic.ts`.
import { parseExpression, tex, type Node } from "./expression.ts"
import { differentiate, dependsOn, simplify } from "./symbolic.ts"

export type Step = { rule: string; tex: string }
export const VARIABLES = ["x", "y", "z", "t"] as const

const T = (n: Node) => tex(simplify(n))

export function steps(node: Node, v: string, limit = 14): Step[] {
  const out: Step[] = []
  const visit = (n: Node) => {
    if (out.length >= limit || !dependsOn(n, v)) return
    const d = `\\frac{d}{d${v}}`
    switch (n.type) {
      case "neg":
        out.push({ rule: "Regla del signo", tex: `${d}\\left(-u\\right)=-u'\\quad\\text{con }u=${T(n.arg)}` })
        visit(n.arg)
        return
      case "call": {
        const u = T(n.arg)
        const outer: Record<string, string> = { sin: "\\cos u", cos: "-\\sin u", tan: "\\sec^2 u", exp: "e^{u}", ln: "\\frac{1}{u}", sqrt: "\\frac{1}{2\\sqrt{u}}", asin: "\\frac{1}{\\sqrt{1-u^2}}", acos: "-\\frac{1}{\\sqrt{1-u^2}}", atan: "\\frac{1}{1+u^2}", sinh: "\\cosh u", cosh: "\\sinh u", tanh: "\\operatorname{sech}^2 u", log10: "\\frac{1}{u\\ln 10}", log2: "\\frac{1}{u\\ln 2}", cbrt: "\\frac{1}{3\\sqrt[3]{u^2}}", abs: "\\operatorname{sgn}(u)" }
        const simple = n.arg.type === "var"
        out.push({ rule: simple ? "Derivada elemental" : "Regla de la cadena", tex: `${d}\\,${n.name === "sqrt" ? "\\sqrt{u}" : `\\operatorname{${n.name}}(u)`}=${outer[n.name] ?? "f'(u)"}\\cdot u'\\quad\\text{con }u=${u}` })
        if (!simple) visit(n.arg)
        return
      }
      case "bin": {
        const u = T(n.left)
        const w = T(n.right)
        if (n.op === "+" || n.op === "-") {
          out.push({ rule: n.op === "+" ? "Regla de la suma" : "Regla de la resta", tex: `${d}\\left(u${n.op}w\\right)=u'${n.op}w'\\quad\\text{con }u=${u},\\ w=${w}` })
          visit(n.left)
          visit(n.right)
        } else if (n.op === "*") {
          if (!dependsOn(n.left, v) || !dependsOn(n.right, v)) {
            out.push({ rule: "Constante por función", tex: `${d}\\left(c\\,u\\right)=c\\,u'\\quad\\text{con }c=${dependsOn(n.left, v) ? w : u},\\ u=${dependsOn(n.left, v) ? u : w}` })
            visit(dependsOn(n.left, v) ? n.left : n.right)
          } else {
            out.push({ rule: "Regla del producto", tex: `${d}\\left(u\\,w\\right)=u'w+u\\,w'\\quad\\text{con }u=${u},\\ w=${w}` })
            visit(n.left)
            visit(n.right)
          }
        } else if (n.op === "/") {
          if (!dependsOn(n.right, v)) {
            out.push({ rule: "Función entre constante", tex: `${d}\\frac{u}{c}=\\frac{u'}{c}\\quad\\text{con }u=${u},\\ c=${w}` })
            visit(n.left)
          } else {
            out.push({ rule: "Regla del cociente", tex: `${d}\\frac{u}{w}=\\frac{u'w-u\\,w'}{w^2}\\quad\\text{con }u=${u},\\ w=${w}` })
            visit(n.left)
            visit(n.right)
          }
        } else if (!dependsOn(n.right, v)) {
          out.push({ rule: n.left.type === "var" ? "Regla de la potencia" : "Potencia y regla de la cadena", tex: `${d}\\left(u^{k}\\right)=k\\,u^{k-1}u'\\quad\\text{con }u=${u},\\ k=${w}` })
          if (n.left.type !== "var") visit(n.left)
        } else if (!dependsOn(n.left, v)) {
          out.push({ rule: "Exponencial de base constante", tex: `${d}\\left(a^{w}\\right)=a^{w}\\ln a\\;w'\\quad\\text{con }a=${u},\\ w=${w}` })
          visit(n.right)
        } else {
          out.push({ rule: "Derivación logarítmica", tex: `${d}\\left(u^{w}\\right)=u^{w}\\left(w'\\ln u+w\\,\\frac{u'}{u}\\right)\\quad\\text{con }u=${u},\\ w=${w}` })
          visit(n.left)
          visit(n.right)
        }
        return
      }
      default:
    }
  }
  visit(node)
  return out
}

export type Derivation = { function: string; variable: string; order: number; steps: Step[]; result: Node; resultTex: string; chain: string[] }

export const MAX_ORDER = 6

export function derive(text: string, variable: string, order: number): { ok: true; value: Derivation } | { ok: false; error: string } {
  if (!(VARIABLES as readonly string[]).includes(variable)) return { ok: false, error: "Variable no válida." }
  if (!Number.isInteger(order) || order < 1 || order > MAX_ORDER) return { ok: false, error: `El orden va de 1 a ${MAX_ORDER}.` }
  const parsed = parseExpression(text, VARIABLES, "Escribe una función, por ejemplo x^2·sin(x).")
  if (!parsed.ok) return parsed
  const f = simplify(parsed.value)
  let current = f
  const chain: string[] = []
  for (let k = 1; k <= order; k++) {
    current = simplify(differentiate(current, variable))
    chain.push(tex(current))
  }
  return { ok: true, value: { function: tex(f), variable, order, steps: steps(f, variable), result: current, resultTex: tex(current), chain } }
}


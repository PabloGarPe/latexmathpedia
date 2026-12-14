// Derivación numérica: fórmulas de diferencias finitas y el error frente al tamaño del paso.

export type DifferenceFormula = {
  id: string
  name: string
  // Derivada que aproxima y orden del error de truncamiento (O(hᵖ)).
  derivative: 1 | 2
  order: number
  // Desplazamientos (en unidades de h) y coeficientes; el total se divide por `divisor · h^derivative`.
  offsets: number[]
  coefficients: number[]
  divisor: number
  tex: string
}

export const DIFFERENCE_FORMULAS: DifferenceFormula[] = [
  { id: "progresiva-2", name: "Progresiva, 2 puntos", derivative: 1, order: 1, offsets: [0, 1], coefficients: [-1, 1], divisor: 1, tex: "\\frac{f(x+h)-f(x)}{h}" },
  { id: "regresiva-2", name: "Regresiva, 2 puntos", derivative: 1, order: 1, offsets: [-1, 0], coefficients: [-1, 1], divisor: 1, tex: "\\frac{f(x)-f(x-h)}{h}" },
  { id: "centrada-3", name: "Centrada, 3 puntos", derivative: 1, order: 2, offsets: [-1, 1], coefficients: [-1, 1], divisor: 2, tex: "\\frac{f(x+h)-f(x-h)}{2h}" },
  { id: "progresiva-3", name: "Progresiva, 3 puntos", derivative: 1, order: 2, offsets: [0, 1, 2], coefficients: [-3, 4, -1], divisor: 2, tex: "\\frac{-3f(x)+4f(x+h)-f(x+2h)}{2h}" },
  { id: "regresiva-3", name: "Regresiva, 3 puntos", derivative: 1, order: 2, offsets: [-2, -1, 0], coefficients: [1, -4, 3], divisor: 2, tex: "\\frac{3f(x)-4f(x-h)+f(x-2h)}{2h}" },
  { id: "centrada-5", name: "Centrada, 5 puntos", derivative: 1, order: 4, offsets: [-2, -1, 1, 2], coefficients: [1, -8, 8, -1], divisor: 12, tex: "\\frac{f(x-2h)-8f(x-h)+8f(x+h)-f(x+2h)}{12h}" },
  { id: "progresiva-5", name: "Progresiva, 5 puntos", derivative: 1, order: 4, offsets: [0, 1, 2, 3, 4], coefficients: [-25, 48, -36, 16, -3], divisor: 12, tex: "\\frac{-25f(x)+48f(x+h)-36f(x+2h)+16f(x+3h)-3f(x+4h)}{12h}" },
  { id: "segunda-3", name: "Segunda derivada, 3 puntos", derivative: 2, order: 2, offsets: [-1, 0, 1], coefficients: [1, -2, 1], divisor: 1, tex: "\\frac{f(x+h)-2f(x)+f(x-h)}{h^2}" },
  { id: "segunda-5", name: "Segunda derivada, 5 puntos", derivative: 2, order: 4, offsets: [-2, -1, 0, 1, 2], coefficients: [-1, 16, -30, 16, -1], divisor: 12, tex: "\\frac{-f(x-2h)+16f(x-h)-30f(x)+16f(x+h)-f(x+2h)}{12h^2}" },
]

export const differenceFormula = (id: string) => DIFFERENCE_FORMULAS.find((formula) => formula.id === id)

export function applyFormula(formula: DifferenceFormula, f: (x: number) => number, x: number, h: number): number {
  const sum = formula.offsets.reduce((total, offset, i) => total + formula.coefficients[i] * f(x + offset * h), 0)
  return sum / (formula.divisor * h ** formula.derivative)
}

// Orden de magnitud de la h que equilibra truncamiento (hᵖ) y redondeo (ε/hᵈ).
export const balancedStep = (formula: DifferenceFormula) => Number.EPSILON ** (1 / (formula.order + formula.derivative))

// h = 10⁻¹, 10⁻¹·⁵, …, 10⁻¹⁵.
export const STEP_SIZES = Array.from({ length: 29 }, (_, i) => 10 ** (-1 - i / 2))

export function errorSweep(formula: DifferenceFormula, f: (x: number) => number, x: number, exact: number) {
  return STEP_SIZES.map((h) => ({ h, error: Math.abs(applyFormula(formula, f, x, h) - exact) }))
}

// Formato de los resultados de las herramientas, con coma decimal (es-ES). Puras y sin framework.

function trimZeros(text: string) {
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text
}

// Mantisa y exponente de un número en notación científica (`1.23e-5` → ["1.23", -5]).
function scientific(value: number, digits: number): [string, number] {
  const [mantissa, exponent] = value.toExponential(digits - 1).split("e")
  return [trimZeros(mantissa), Number(exponent)]
}

const SUPERSCRIPT: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" }
const superscript = (exponent: number) => [...String(exponent)].map((char) => SUPERSCRIPT[char] ?? char).join("")

const useScientific = (value: number) => value !== 0 && (Math.abs(value) < 1e-4 || Math.abs(value) >= 1e9)

// «0,266828», «1,23·10⁻⁵»: `digits` cifras significativas, sin ceros de relleno.
export function formatNumber(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return "—"
  if (value === 0) return "0"
  if (useScientific(value)) {
    const [mantissa, exponent] = scientific(value, digits)
    return `${mantissa.replace(".", ",")}·10${superscript(exponent)}`
  }
  return trimZeros(Number(value.toPrecision(digits)).toString()).replace(".", ",")
}

// Lo mismo para KaTeX: la coma va entre llaves (`{,}`) para que no deje un espacio detrás.
export function texNumber(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return "\\text{—}"
  if (value === 0) return "0"
  if (useScientific(value)) {
    const [mantissa, exponent] = scientific(value, digits)
    return `${mantissa.replace(".", "{,}")}\\cdot 10^{${exponent}}`
  }
  return trimZeros(Number(value.toPrecision(digits)).toString()).replace(".", "{,}")
}

// Una probabilidad como porcentaje: «26,68 %». Las muy pequeñas pasan a notación científica.
export function formatPercent(probability: number, digits = 4): string {
  if (!Number.isFinite(probability)) return "—"
  return `${formatNumber(probability * 100, digits)} %`
}

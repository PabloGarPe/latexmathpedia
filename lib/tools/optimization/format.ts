// Formato de las fracciones de los resultados: signo menos tipográfico y, si no es entera, el valor aproximado.
import { fractionText, toNumber, type Fraction } from "../algebra/fraction.ts"
import { formatNumber } from "../format.ts"

export const exact = (value: Fraction) => fractionText(value).replace(/-/g, "−")
export const withDecimal = (value: Fraction) => (value.d === BigInt(1) ? exact(value) : `${exact(value)} ≈ ${formatNumber(toNumber(value), 6)}`)
export const tuple = (values: Fraction[]) => `(${values.map(exact).join(", ")})`

// Números de la forma a + b√r con a, b racionales y r un entero sin cuadrados (el mismo para todos los de
// una cuenta): los autovalores y autovectores de una matriz 2×2 racional, exactos.

import { add as addF, div as divF, fraction, fractionTex, gcd, isZero as isZeroF, mul as mulF, neg as negF, sign, sub as subF, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"

export type Surd = { a: Fraction; b: Fraction }

export const surd = (a: Fraction, b: Fraction = ZERO): Surd => ({ a, b })
export const rational = (a: Fraction): Surd => ({ a, b: ZERO })

export const add = (x: Surd, y: Surd): Surd => ({ a: addF(x.a, y.a), b: addF(x.b, y.b) })
export const sub = (x: Surd, y: Surd): Surd => ({ a: subF(x.a, y.a), b: subF(x.b, y.b) })
export const neg = (x: Surd): Surd => ({ a: negF(x.a), b: negF(x.b) })
export const isZero = (x: Surd) => isZeroF(x.a) && isZeroF(x.b)

export function mul(x: Surd, y: Surd, r: bigint): Surd {
  return { a: addF(mulF(x.a, y.a), mulF(mulF(x.b, y.b), fraction(r))), b: addF(mulF(x.a, y.b), mulF(x.b, y.a)) }
}

// 1/(a + b√r) = (a − b√r)/(a² − b²r).
export function div(x: Surd, y: Surd, r: bigint): Surd {
  const norm = subF(mulF(y.a, y.a), mulF(mulF(y.b, y.b), fraction(r)))
  const product = mul(x, { a: y.a, b: negF(y.b) }, r)
  return { a: divF(product.a, norm), b: divF(product.b, norm) }
}

export const value = (x: Surd, r: bigint) => toNumber(x.a) + toNumber(x.b) * Math.sqrt(Number(r))

const abs = (f: Fraction) => (sign(f) < 0 ? negF(f) : f)

// «\frac{3\sqrt{5}}{2}» (sin signo): el coeficiente con la raíz en el numerador.
function radicalTex(magnitude: Fraction, r: bigint): string {
  const root = `\\sqrt{${r}}`
  const top = magnitude.n === BigInt(1) ? root : `${magnitude.n}${root}`
  return magnitude.d === BigInt(1) ? top : `\\frac{${top}}{${magnitude.d}}`
}

export function surdTex(x: Surd, r: bigint): string {
  if (r === BigInt(1)) return fractionTex(addF(x.a, x.b))
  if (isZeroF(x.b)) return fractionTex(x.a)
  const radical = radicalTex(abs(x.b), r)
  if (isZeroF(x.a)) return `${sign(x.b) < 0 ? "-" : ""}${radical}`
  return `${fractionTex(x.a)}${sign(x.b) < 0 ? "-" : "+"}${radical}`
}

// Vector sin denominadores: se multiplica por el mínimo común múltiplo y se divide por el máximo común
// divisor de todo, con el primer componente no nulo positivo.
export function cleanVector(vector: Surd[], r: bigint): Surd[] {
  const parts = vector.flatMap((x) => [x.a, x.b])
  const lcm = parts.reduce((value, x) => (value / gcd(value, x.d)) * x.d, BigInt(1))
  const scaled = parts.map((x) => x.n * (lcm / x.d))
  let divisor = scaled.reduce((value, x) => gcd(value, x), BigInt(0))
  if (divisor === BigInt(0)) return vector
  const first = vector.find((x) => !isZero(x))
  if (first && value(first, r) < 0) divisor = -divisor
  return vector.map((x) => ({ a: fraction((x.a.n * (lcm / x.a.d)) / divisor), b: fraction((x.b.n * (lcm / x.b.d)) / divisor) }))
}

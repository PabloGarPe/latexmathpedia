import { formatNumber } from "../format.ts"

// Una distancia o un coste con coma decimal, «∞» si no hay camino y el signo menos de verdad.
export const dist = (value: number) => (value === Infinity ? "∞" : value === -Infinity ? "−∞" : formatNumber(value).replace(/^-/, "−"))

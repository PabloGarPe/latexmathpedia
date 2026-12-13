import tCdf from "@stdlib/stats-base-dists-t-cdf"
import tPdf from "@stdlib/stats-base-dists-t-pdf"
import tQuantile from "@stdlib/stats-base-dists-t-quantile"

// t de Student con `df` grados de libertad (df > 0). La función de distribución y el cuantil vienen
// de `@stdlib` (mantenida, con la beta incompleta de Boost/Cephes): son exactos en las colas y no hace
// falta reescribirlos. Aquí solo van los envoltorios con el orden de argumentos de la herramienta y
// la cola derecha por simetría.

export const STUDENT_MAX_DF = 1_000_000

export const studentPdf = (df: number, x: number) => tPdf(x, df)

export const studentCdf = (df: number, x: number) => tCdf(x, df)

// P(a ≤ T ≤ b). En la cola derecha se resta por simetría (F(−a) − F(−b)) para no perder cifras.
export function studentRange(df: number, a: number, b: number): number {
  const value = a > 0 ? tCdf(-a, df) - tCdf(-b, df) : tCdf(b, df) - tCdf(a, df)
  return Math.max(0, value)
}

export type StudentQuery = { type: "le"; x: number } | { type: "ge"; x: number } | { type: "between"; a: number; b: number }

export function studentQuery(df: number, query: StudentQuery): number {
  switch (query.type) {
    case "le":
      return tCdf(query.x, df)
    case "ge":
      return tCdf(-query.x, df)
    case "between":
      return studentRange(df, query.a, query.b)
  }
}

// El t con P(T ≤ t) = p, para 0 < p < 1.
export function studentQuantile(df: number, p: number): number {
  if (p === 0.5) return 0
  return tQuantile(p, df)
}

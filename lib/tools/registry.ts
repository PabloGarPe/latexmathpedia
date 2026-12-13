import { binomialContent } from "./content/binomial.ts"
import { descriptiveContent } from "./content/descriptive.ts"
import { meanIntervalContent } from "./content/mean-interval.ts"
import { meanTestContent } from "./content/mean-test.ts"
import { normalContent } from "./content/normal.ts"
import { poissonContent } from "./content/poisson.ts"
import { proportionIntervalContent } from "./content/proportion-interval.ts"
import { studentContent } from "./content/student.ts"

// Registro de las herramientas interactivas (#380). Las herramientas son código: añadir una exige
// desplegar, así que su colocación en asignaturas vive aquí y no en el backend. Solo datos y texto
// (sin componentes): lo usan el servidor (páginas, sitemap, metadatos) y el buscador del cliente.
// El componente de cada herramienta se enlaza en `components/tools/tool-loader.tsx`, con `next/dynamic`.
//
// Para añadir una: un componente en `components/tools/tools/`, su texto en `lib/tools/content/`
// (lo que posiciona la página: qué calcula, fórmulas y un ejemplo resuelto), una entrada aquí y otra
// en el `ToolLoader`. Los cálculos van en `lib/tools/<área>/` como funciones puras con tests.

export const TOOL_SLUGS = [
  "distribucion-binomial",
  "distribucion-poisson",
  "distribucion-normal",
  "estadistica-descriptiva",
  "distribucion-t-student",
  "intervalo-confianza-media",
  "intervalo-confianza-proporcion",
  "contraste-hipotesis-media",
] as const

export type ToolSlug = (typeof TOOL_SLUGS)[number]

export type ToolCategory = "estadistica" | "utilidades"

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  estadistica: "Estadística y probabilidad",
  utilidades: "Utilidades",
}

// Un apartado del texto de la página (Markdown con LaTeX): lleva su `<h2>`.
export type ToolSection = { title: string; body: string }

export type ToolMeta = {
  slug: ToolSlug
  title: string
  // Para el `<meta description>`: 120–160 caracteres (lo comprueba un test).
  description: string
  // Frase corta para las tarjetas.
  summary: string
  category: ToolCategory
  // Ids de asignatura del backend de producción (vacío = utilidad general). `unitIds` queda para
  // colocarlas también en un tema concreto cuando haya temas que las pidan.
  subjectIds: number[]
  unitIds?: number[]
  // Palabras que cuentan en el buscador (Ctrl K).
  keywords: string[]
  // Última revisión (ISO): la usan el sitemap y los datos estructurados.
  updated: string
  sections: ToolSection[]
}

// Probabilidad y Estadística, e Inferencia Estadística.
const STATISTICS_SUBJECTS = [22, 7]

export const TOOLS: ToolMeta[] = [
  {
    slug: "distribucion-binomial",
    title: "Calculadora de la distribución binomial",
    description:
      "Calcula probabilidades de la distribución binomial: P(X=k), P(X≤k), P(X≥k) y entre dos valores, con media, varianza, tabla, gráfico y los pasos.",
    summary: "P(X = k), acumuladas y rangos de una binomial B(n, p), con tabla y gráfico.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["binomial", "bernoulli", "probabilidad", "distribución discreta", "éxitos", "ensayos", "combinatorio"],
    updated: "2026-12-12",
    sections: binomialContent,
  },
  {
    slug: "distribucion-poisson",
    title: "Calculadora de la distribución de Poisson",
    description:
      "Calcula probabilidades de la distribución de Poisson: P(X=k), P(X≤k), P(X≥k) y entre dos valores, con media y varianza, tabla, gráfico y los pasos.",
    summary: "P(X = k), acumuladas y rangos de una Poisson de media λ, con tabla y gráfico.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["poisson", "lambda", "sucesos raros", "probabilidad", "distribución discreta", "tasa"],
    updated: "2026-12-12",
    sections: poissonContent,
  },
  {
    slug: "distribucion-normal",
    title: "Calculadora de la distribución normal",
    description:
      "Calcula probabilidades y cuantiles de la distribución normal N(μ, σ): P(X≤x), P(X≥x), entre dos valores y el valor para una probabilidad, con z y gráfico.",
    summary: "Probabilidades, valor z y cuantiles de una normal N(μ, σ), con la campana dibujada.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["normal", "gauss", "campana", "z", "tipificar", "cuantil", "percentil", "tabla normal", "probabilidad"],
    updated: "2026-12-12",
    sections: normalContent,
  },
  {
    slug: "estadistica-descriptiva",
    title: "Calculadora de estadística descriptiva",
    description:
      "Pega tus datos y obtén media, mediana, moda, varianza, desviación típica, cuartiles, rango y coeficiente de variación, con las fórmulas y los pasos.",
    summary: "Media, mediana, moda, varianza, desviación típica y cuartiles de una lista de datos.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["media", "mediana", "moda", "varianza", "desviación típica", "cuartiles", "rango", "muestra", "datos"],
    updated: "2026-12-12",
    sections: descriptiveContent,
  },
  {
    slug: "distribucion-t-student",
    title: "Calculadora de la distribución t de Student",
    description:
      "Calcula probabilidades y cuantiles de la t de Student: P(T≤t), P(T≥t), entre dos valores y el valor t para una probabilidad, con la curva y los pasos.",
    summary: "Probabilidades y valores críticos de la t de Student con ν grados de libertad, sin tablas.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["t de student", "student", "grados de libertad", "valor crítico", "cuantil", "tabla t", "distribución continua"],
    updated: "2026-12-13",
    sections: studentContent,
  },
  {
    slug: "intervalo-confianza-media",
    title: "Calculadora del intervalo de confianza de una media",
    description:
      "Calcula el intervalo de confianza de una media con la normal o la t de Student: introduce x̄, s y n y obtén el margen de error, el valor crítico y los pasos.",
    summary: "Intervalo de confianza de una media con z o t de Student, margen de error y pasos.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["intervalo de confianza", "media", "margen de error", "t de student", "nivel de confianza", "estimación", "inferencia"],
    updated: "2026-12-13",
    sections: meanIntervalContent,
  },
  {
    slug: "intervalo-confianza-proporcion",
    title: "Calculadora del intervalo de confianza de una proporción",
    description:
      "Calcula el intervalo de confianza de una proporción con la aproximación normal o el método de Wilson: éxitos y n, margen de error, gráfico y los pasos.",
    summary: "Intervalo de confianza de una proporción (normal y Wilson) a partir de los éxitos y el tamaño de muestra.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["intervalo de confianza", "proporción", "wilson", "margen de error", "porcentaje", "encuesta", "inferencia"],
    updated: "2026-12-13",
    sections: proportionIntervalContent,
  },
  {
    slug: "contraste-hipotesis-media",
    title: "Calculadora del contraste de hipótesis para una media",
    description:
      "Contraste de hipótesis para una media con z o t de Student: estadístico, p-valor, valor crítico y decisión, bilateral o unilateral, con la región de rechazo.",
    summary: "Contraste de la media (z o t): estadístico, p-valor, región de rechazo y decisión, con pasos.",
    category: "estadistica",
    subjectIds: STATISTICS_SUBJECTS,
    keywords: ["contraste de hipótesis", "test de hipótesis", "p-valor", "hipótesis nula", "región crítica", "nivel de significación", "media", "inferencia"],
    updated: "2026-12-13",
    sections: meanTestContent,
  },
]

export function getTool(slug: string): ToolMeta | undefined {
  return TOOLS.find((tool) => tool.slug === slug)
}

export function toolsOfSubject(subjectId: number): ToolMeta[] {
  return TOOLS.filter((tool) => tool.subjectIds.includes(subjectId))
}

export function toolHref(slug: string) {
  return `/herramientas/${slug}`
}

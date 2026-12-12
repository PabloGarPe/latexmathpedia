import { binomialContent } from "./content/binomial.ts"
import { descriptiveContent } from "./content/descriptive.ts"
import { normalContent } from "./content/normal.ts"
import { poissonContent } from "./content/poisson.ts"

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

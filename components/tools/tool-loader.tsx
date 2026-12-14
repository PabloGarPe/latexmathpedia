"use client"

import type { ComponentType } from "react"
import dynamic from "next/dynamic"
import { ToolSkeleton } from "@/components/tools/tool-skeleton"
import type { ToolProps } from "@/components/tools/types"
import type { ToolSlug } from "@/lib/tools/registry"

// Cada herramienta se carga con `next/dynamic` para que su código (y el de KaTeX) solo viaje en su página.
// El `Record<ToolSlug, …>` obliga a enlazar aquí toda herramienta nueva del registro.
const loading = () => <ToolSkeleton />

const TOOL_COMPONENTS: Record<ToolSlug, ComponentType<ToolProps>> = {
  "distribucion-binomial": dynamic(() => import("@/components/tools/tools/binomial-tool").then((m) => m.BinomialTool), { loading }),
  "distribucion-poisson": dynamic(() => import("@/components/tools/tools/poisson-tool").then((m) => m.PoissonTool), { loading }),
  "distribucion-normal": dynamic(() => import("@/components/tools/tools/normal-tool").then((m) => m.NormalTool), { loading }),
  "estadistica-descriptiva": dynamic(() => import("@/components/tools/tools/descriptive-tool").then((m) => m.DescriptiveTool), { loading }),
  "distribucion-t-student": dynamic(() => import("@/components/tools/tools/student-tool").then((m) => m.StudentTool), { loading }),
  "intervalo-confianza-media": dynamic(() => import("@/components/tools/tools/mean-interval-tool").then((m) => m.MeanIntervalTool), { loading }),
  "intervalo-confianza-proporcion": dynamic(() => import("@/components/tools/tools/proportion-interval-tool").then((m) => m.ProportionIntervalTool), { loading }),
  "contraste-hipotesis-media": dynamic(() => import("@/components/tools/tools/mean-test-tool").then((m) => m.MeanTestTool), { loading }),
  "distribucion-chi-cuadrado": dynamic(() => import("@/components/tools/tools/chi-square-tool").then((m) => m.ChiSquareTool), { loading }),
  "intervalo-confianza-varianza": dynamic(() => import("@/components/tools/tools/variance-interval-tool").then((m) => m.VarianceIntervalTool), { loading }),
  "comparacion-dos-medias": dynamic(() => import("@/components/tools/tools/two-means-tool").then((m) => m.TwoMeansTool), { loading }),
  "tamano-de-muestra": dynamic(() => import("@/components/tools/tools/sample-size-tool").then((m) => m.SampleSizeTool), { loading }),
  "distribucion-geometrica": dynamic(() => import("@/components/tools/tools/geometric-tool").then((m) => m.GeometricTool), { loading }),
  "distribucion-binomial-negativa": dynamic(() => import("@/components/tools/tools/negative-binomial-tool").then((m) => m.NegativeBinomialTool), { loading }),
  "distribucion-hipergeometrica": dynamic(() => import("@/components/tools/tools/hypergeometric-tool").then((m) => m.HypergeometricTool), { loading }),
  "distribucion-exponencial": dynamic(() => import("@/components/tools/tools/exponential-tool").then((m) => m.ExponentialTool), { loading }),
  "distribucion-uniforme": dynamic(() => import("@/components/tools/tools/uniform-tool").then((m) => m.UniformTool), { loading }),
  "distribucion-f-fisher": dynamic(() => import("@/components/tools/tools/fisher-tool").then((m) => m.FisherTool), { loading }),
  "aproximaciones-binomial": dynamic(() => import("@/components/tools/tools/approximation-tool").then((m) => m.ApproximationTool), { loading }),
  "contraste-hipotesis-proporcion": dynamic(() => import("@/components/tools/tools/proportion-test-tool").then((m) => m.ProportionTestTool), { loading }),
  "contraste-hipotesis-varianza": dynamic(() => import("@/components/tools/tools/variance-test-tool").then((m) => m.VarianceTestTool), { loading }),
  "contraste-bondad-de-ajuste": dynamic(() => import("@/components/tools/tools/goodness-of-fit-tool").then((m) => m.GoodnessOfFitTool), { loading }),
  "contraste-independencia": dynamic(() => import("@/components/tools/tools/independence-tool").then((m) => m.IndependenceTool), { loading }),
  "regresion-lineal": dynamic(() => import("@/components/tools/tools/regression-tool").then((m) => m.RegressionTool), { loading }),
  "metodo-simplex": dynamic(() => import("@/components/tools/tools/simplex-tool").then((m) => m.SimplexTool), { loading }),
  "problema-dual": dynamic(() => import("@/components/tools/tools/dual-tool").then((m) => m.DualTool), { loading }),
  "metodo-grafico-programacion-lineal": dynamic(() => import("@/components/tools/tools/graphical-lp-tool").then((m) => m.GraphicalLpTool), { loading }),
  "caminos-minimos-dijkstra-floyd": dynamic(() => import("@/components/tools/tools/shortest-paths-tool").then((m) => m.ShortestPathsTool), { loading }),
  "arbol-expansion-minimo-prim-kruskal": dynamic(() => import("@/components/tools/tools/spanning-tree-tool").then((m) => m.SpanningTreeTool), { loading }),
  "flujo-maximo-ford-fulkerson": dynamic(() => import("@/components/tools/tools/max-flow-tool").then((m) => m.MaxFlowTool), { loading }),
  "camino-critico-cpm-pert": dynamic(() => import("@/components/tools/tools/critical-path-tool").then((m) => m.CriticalPathTool), { loading }),
  "arbol-avl": dynamic(() => import("@/components/tools/tools/avl-tool").then((m) => m.AvlTool), { loading }),
  "arbol-rojinegro": dynamic(() => import("@/components/tools/tools/redblack-tool").then((m) => m.RedBlackTool), { loading }),
  "monticulo-binario": dynamic(() => import("@/components/tools/tools/heap-tool").then((m) => m.HeapTool), { loading }),
  "tablas-hash": dynamic(() => import("@/components/tools/tools/hash-tool").then((m) => m.HashTool), { loading }),
  "algoritmos-de-ordenacion": dynamic(() => import("@/components/tools/tools/sorting-tool").then((m) => m.SortingTool), { loading }),
  "busqueda-lineal-y-binaria": dynamic(() => import("@/components/tools/tools/search-tool").then((m) => m.SearchTool), { loading }),
  "recurrencias-teorema-maestro": dynamic(() => import("@/components/tools/tools/recurrence-tool").then((m) => m.RecurrenceTool), { loading }),
  "raices-de-ecuaciones": dynamic(() => import("@/components/tools/tools/roots-tool").then((m) => m.RootsTool), { loading }),
  "determinante-inversa-rango": dynamic(() => import("@/components/tools/tools/matrix-tool").then((m) => m.MatrixTool), { loading }),
  "sistemas-de-ecuaciones": dynamic(() => import("@/components/tools/tools/linear-system-tool").then((m) => m.LinearSystemTool), { loading }),
  "autovalores-autovectores": dynamic(() => import("@/components/tools/tools/eigen-tool").then((m) => m.EigenTool), { loading }),
  "descomposicion-lu-cholesky-qr": dynamic(() => import("@/components/tools/tools/decomposition-tool").then((m) => m.DecompositionTool), { loading }),
  "normas-y-condicionamiento": dynamic(() => import("@/components/tools/tools/norms-tool").then((m) => m.NormsTool), { loading }),
  "interpolacion-polinomica": dynamic(() => import("@/components/tools/tools/interpolation-tool").then((m) => m.InterpolationTool), { loading }),
  "integracion-numerica": dynamic(() => import("@/components/tools/tools/integration-tool").then((m) => m.IntegrationTool), { loading }),
  "ecuaciones-diferenciales-numericas": dynamic(() => import("@/components/tools/tools/ode-tool").then((m) => m.OdeTool), { loading }),
  "clasificacion-campos-lineales-plano": dynamic(() => import("@/components/tools/tools/planar-field-tool").then((m) => m.PlanarFieldTool), { loading }),
  "retrato-de-fases-no-lineal": dynamic(() => import("@/components/tools/tools/nonlinear-phase-tool").then((m) => m.NonlinearPhaseTool), { loading }),
  "exponencial-de-una-matriz": dynamic(() => import("@/components/tools/tools/matrix-exponential-tool").then((m) => m.MatrixExponentialTool), { loading }),
  "edo-lineal-coeficientes-constantes": dynamic(() => import("@/components/tools/tools/linear-ode-tool").then((m) => m.LinearOdeTool), { loading }),
  "ecuaciones-primer-orden": dynamic(() => import("@/components/tools/tools/first-order-tool").then((m) => m.FirstOrderTool), { loading }),
  "iterantes-de-picard": dynamic(() => import("@/components/tools/tools/picard-tool").then((m) => m.PicardTool), { loading }),
  "conversor-de-bases": dynamic(() => import("@/components/tools/tools/base-converter-tool").then((m) => m.BaseConverterTool), { loading }),
  "enteros-con-signo": dynamic(() => import("@/components/tools/tools/signed-integer-tool").then((m) => m.SignedIntegerTool), { loading }),
  "ieee-754": dynamic(() => import("@/components/tools/tools/ieee754-tool").then((m) => m.Ieee754Tool), { loading }),
  "algebra-de-boole-karnaugh": dynamic(() => import("@/components/tools/tools/boolean-tool").then((m) => m.BooleanTool), { loading }),
  "calculadora-de-subredes": dynamic(() => import("@/components/tools/tools/subnet-tool").then((m) => m.SubnetTool), { loading }),
  "simulador-de-cache": dynamic(() => import("@/components/tools/tools/cache-tool").then((m) => m.CacheTool), { loading }),
  "simulador-automatas-finitos": dynamic(() => import("@/components/tools/tools/automata-tool").then((m) => m.AutomataTool), { loading }),
  "minimizacion-afd": dynamic(() => import("@/components/tools/tools/minimization-tool").then((m) => m.MinimizationTool), { loading }),
  "expresion-regular-a-automata": dynamic(() => import("@/components/tools/tools/regex-to-automaton-tool").then((m) => m.RegexToAutomatonTool), { loading }),
  "afd-a-expresion-regular": dynamic(() => import("@/components/tools/tools/dfa-to-regex-tool").then((m) => m.DfaToRegexTool), { loading }),
  "equivalencia-de-afd": dynamic(() => import("@/components/tools/tools/dfa-equivalence-tool").then((m) => m.DfaEquivalenceTool), { loading }),
  "automata-de-pila": dynamic(() => import("@/components/tools/tools/pda-tool").then((m) => m.PdaTool), { loading }),
  "maquina-de-turing": dynamic(() => import("@/components/tools/tools/turing-tool").then((m) => m.TuringTool), { loading }),
  "calculadora-combinatoria": dynamic(() => import("@/components/tools/tools/combinatorics-tool").then((m) => m.CombinatoricsTool), { loading }),
  "mcd-extendido-inverso-modular": dynamic(() => import("@/components/tools/tools/modular-tool").then((m) => m.ModularTool), { loading }),
  "teorema-chino-del-resto": dynamic(() => import("@/components/tools/tools/crt-tool").then((m) => m.CrtTool), { loading }),
  "simplificacion-gramaticas-chomsky": dynamic(() => import("@/components/tools/tools/grammar-tool").then((m) => m.GrammarTool), { loading }),
  "cyk-derivaciones-gramaticas": dynamic(() => import("@/components/tools/tools/cyk-tool").then((m) => m.CykTool), { loading }),
  "grafos-grados-accesibilidad": dynamic(() => import("@/components/tools/tools/graph-properties-tool").then((m) => m.GraphPropertiesTool), { loading }),
  "grafos-eulerianos-hamiltonianos": dynamic(() => import("@/components/tools/tools/euler-hamilton-tool").then((m) => m.EulerHamiltonTool), { loading }),
  "grafos-coloreado-bipartito": dynamic(() => import("@/components/tools/tools/graph-coloring-tool").then((m) => m.GraphColoringTool), { loading }),
  "recorridos-de-arboles": dynamic(() => import("@/components/tools/tools/tree-traversal-tool").then((m) => m.TreeTraversalTool), { loading }),
  "tablas-de-verdad": dynamic(() => import("@/components/tools/tools/truth-table-tool").then((m) => m.TruthTableTool), { loading }),
  "consecuencia-logica-resolucion": dynamic(() => import("@/components/tools/tools/consequence-tool").then((m) => m.ConsequenceTool), { loading }),
  "editor-latex": dynamic(() => import("@/components/tools/tools/latex-tool").then((m) => m.LatexTool), { loading }),
}

export function ToolLoader({ slug, initial }: { slug: ToolSlug; initial: ToolProps["initial"] }) {
  const Tool = TOOL_COMPONENTS[slug]
  return <Tool initial={initial} />
}

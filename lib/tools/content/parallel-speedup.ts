import type { ToolSection } from "../registry.ts"

export const parallelSpeedupContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **aceleración** de un programa al repartirlo entre $n$ núcleos o hilos según las leyes de **Amdahl** y **Gustafson**, la eficiencia, cuántos núcleos hacen falta para una aceleración objetivo y, si has medido una aceleración real, la **fracción secuencial de Karp–Flatt**.`,
  },
  {
    title: "Fórmulas",
    body: `Con una fracción paralelizable $p$: $S_{\\text{Amdahl}}(n)=\\dfrac{1}{(1-p)+p/n}$, con límite $\\dfrac1{1-p}$ cuando $n\\to\\infty$. Si $\\alpha$ es la fracción secuencial de la ejecución paralela, $S_{\\text{Gustafson}}(n)=n-\\alpha(n-1)$. La eficiencia es $E=S/n$ y la fracción secuencial experimental es $e=\\dfrac{1/S-1/n}{1-1/n}$. Para llegar a una aceleración $S^*$ hacen falta $n=\\dfrac{p}{1/S^*-(1-p)}$ núcleos, posible solo si $S^*<\\dfrac1{1-p}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p=90\\,\\%$ y $8$ núcleos, $S=1/(0{,}1+0{,}9/8)\\approx4{,}71$ y la eficiencia es del $59\\,\\%$. Nunca se pasa de $10$, por muchos núcleos que haya; con $p=95\\,\\%$ se alcanza $S=10$ con $n=19$ núcleos.`,
  },
]

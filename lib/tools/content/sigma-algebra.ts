import type { ToolSection } from "../registry.ts"

export const sigmaAlgebraContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja con un conjunto finito $X$ de hasta 7 puntos y tiene tres modos:

- **¿Es una σ-álgebra?** Comprueba los axiomas de una familia de subconjuntos, da el contraejemplo si falla alguno y construye $\\sigma(\\mathcal F)$, la menor σ-álgebra que la contiene.
- **Medida de un conjunto.** Con un peso en cada punto (puede ser $\\infty$), dice si $A$ es medible, cuánto mide, si el espacio es completo y cuál es su compleción.
- **Función medible e integral.** Dada $f:X\\to\\mathbb R$, mira si es medible, escribe su expresión canónica y calcula $\\int f\\,d\\mu$ separando $f^+$ y $f^-$.`,
  },
  {
    title: "Cómo funciona",
    body: `Una familia $\\Sigma$ es una σ-álgebra si $\\emptyset\\in\\Sigma$, contiene el complementario de cada uno de sus conjuntos y contiene las uniones numerables. En un conjunto finito basta con las uniones de dos en dos.

Toda σ-álgebra finita está formada por las uniones de sus **átomos**, los medibles no vacíos más pequeños. Dos puntos están en el mismo átomo si ningún conjunto de la familia los separa. Con $k$ átomos hay $2^k$ conjuntos medibles.

La medida es $\\mu(E)=\\sum_{x\\in E}\\mu(\\{x\\})$ y la integral de una función simple $s=\\sum\\lambda_i\\chi_{A_i}\\ge 0$ es
$$\\int s\\,d\\mu=\\sum_i\\lambda_i\\,\\mu(A_i),\\qquad\\text{con el convenio }0\\cdot\\infty=0.$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X=\\{a,b,c,d\\}$ y $\\mathcal F=\\{\\emptyset,X,\\{a\\},\\{b,c\\}\\}$. No es una σ-álgebra: falta $\\{b,c,d\\}$, el complementario de $\\{a\\}$. Los átomos de $\\sigma(\\mathcal F)$ son $\\{a\\}$, $\\{b,c\\}$ y $\\{d\\}$, así que tiene $2^3=8$ conjuntos.

Con los pesos $\\mu(\\{a\\})=1$, $\\mu(\\{b\\})=\\tfrac12$ y $0$ en los demás, tomamos $f(a)=2$ y $f=-1$ en $b,c,d$. Es medible porque es constante en cada átomo, y
$$\\int f\\,d\\mu=2\\cdot\\mu(\\{a\\})-1\\cdot\\mu(\\{b,c,d\\})=2-\\tfrac12=\\tfrac32.$$

Si $f$ tomara valores distintos en $b$ y en $c$ no sería medible: algún conjunto $\\{f<\\alpha\\}$ separaría $b$ de $c$, y $\\Sigma$ no puede.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, para los ejercicios de σ-álgebras, medidas y funciones medibles con conjuntos pequeños, donde se ve cada axioma por separado. Dos errores frecuentes: creer que basta con las uniones y olvidar los complementarios, y dar por hecho que todo subconjunto de un conjunto nulo es medible. Eso solo pasa si el espacio es **completo**. Para longitudes de intervalos usa la herramienta de la medida de Lebesgue.`,
  },
]

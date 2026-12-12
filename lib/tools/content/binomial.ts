import type { ToolSection } from "../registry.ts"

// Texto de la página (se pinta en el servidor, es lo que lee un buscador). El ejemplo está calculado
// con las mismas funciones que la herramienta: si se cambia, hay que recalcularlo.
export const binomialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución binomial describe cuántos **éxitos** $X$ se obtienen en $n$ pruebas independientes, cada una con la misma probabilidad de éxito $p$ (pruebas de Bernoulli). Se escribe $X \\sim B(n, p)$.

Esta calculadora da la probabilidad de que $X$ valga exactamente $k$, de que sea menor o mayor que $k$ (con o sin igualdad) y de que caiga entre dos valores. Además muestra la media, la varianza y la desviación típica, la tabla de probabilidades y el gráfico con la zona calculada resaltada.`,
  },
  {
    title: "Fórmulas",
    body: `La función de probabilidad es

$$P(X=k)=\\binom{n}{k}\\,p^{k}\\,(1-p)^{n-k},\\qquad k=0,1,\\dots,n$$

donde $\\binom{n}{k}=\\dfrac{n!}{k!\\,(n-k)!}$ es el número combinatorio. Las probabilidades acumuladas se obtienen sumando:

$$P(X\\le k)=\\sum_{i=0}^{k}\\binom{n}{i}\\,p^{i}\\,(1-p)^{n-i},\\qquad P(X\\ge k)=1-P(X\\le k-1)$$

La media es $E[X]=np$, la varianza $\\operatorname{Var}(X)=np(1-p)$ y la desviación típica $\\sigma=\\sqrt{np(1-p)}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un test tiene 10 preguntas con 4 opciones cada una y respondes todas al azar, de modo que cada acierto tiene probabilidad $p=0{,}25$. Entonces $X\\sim B(10;\\,0{,}25)$.

**¿Probabilidad de acertar exactamente 2?**

$$P(X=2)=\\binom{10}{2}\\,0{,}25^{2}\\,0{,}75^{8}=45\\cdot 0{,}0625\\cdot 0{,}100113=0{,}281568$$

**¿Probabilidad de aprobar, es decir, de acertar 5 o más?** Se calcula con la complementaria, $P(X\\ge 5)=1-P(X\\le 4)$, o sumando directamente los términos desde $k=5$ hasta $10$:

$$P(X\\ge 5)=0{,}078127$$

Aprobar así tiene menos de un 8 % de probabilidad. El número medio de aciertos es $np=2{,}5$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Úsala cuando haya un número **fijo** de pruebas, cada una con solo dos resultados (éxito o fracaso), la misma probabilidad de éxito en todas e independencia entre ellas. Si las pruebas se hacen sin reemplazamiento sobre una población pequeña, el modelo correcto es la hipergeométrica. Si $n$ es muy grande y $p$ muy pequeña, la binomial se aproxima por una **Poisson** de media $np$; si $n$ es grande y $p$ no es extrema, por una **normal** $N(np,\\sqrt{np(1-p)})$ (con corrección de continuidad).

Puedes escribir $p$ como decimal (con coma o con punto) o como fracción, por ejemplo \`1/4\`.`,
  },
]

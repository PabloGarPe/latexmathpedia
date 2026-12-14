import type { ToolSection } from "../registry.ts"

export const combinatoricsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula **variaciones, permutaciones y combinaciones, con y sin repetición**, con aritmética **exacta** (enteros de precisión arbitraria: $100!$ o $C_{1000}^{500}$ salen con todas sus cifras). Para cada caso enseña el símbolo, la fórmula, la sustitución y el desarrollo, y una tabla con todos los tipos para los mismos $n$ y $k$, para que se vea la diferencia entre ellos.`,
  },
  {
    title: "Fórmulas",
    body: `Dos preguntas deciden la fórmula: ¿importa el orden? y ¿se pueden repetir los elementos?

| | Sin repetición | Con repetición |
| --- | --- | --- |
| **Variaciones** (orden, se eligen $k$ de $n$) | $V_n^k=\\dfrac{n!}{(n-k)!}$ | $VR_n^k=n^k$ |
| **Permutaciones** (orden, se usan los $n$) | $P_n=n!$ | $PR_n^{n_1,\\dots,n_m}=\\dfrac{n!}{n_1!\\cdots n_m!}$ |
| **Combinaciones** (sin orden, $k$ de $n$) | $C_n^k=\\dbinom nk=\\dfrac{n!}{k!\\,(n-k)!}$ | $CR_n^k=\\dbinom{n+k-1}{k}$ |

Se cumple $V_n^k=C_n^k\\cdot k!$: cada combinación de $k$ elementos se puede ordenar de $k!$ maneras.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**¿Cuántos podios (oro, plata y bronce) hay en una carrera de 10 corredores?** Importa el orden y no se repite nadie: variaciones sin repetición, $V_{10}^{3}=10\\cdot 9\\cdot 8=720$.

**¿Cuántas manos de 5 cartas hay en una baraja de 52?** El orden no importa y no se repiten: $C_{52}^{5}=\\frac{52\\cdot51\\cdot50\\cdot49\\cdot48}{5!}=2\\,598\\,960$.

**¿Cuántas palabras distintas se forman con las letras de MISSISSIPPI?** Hay 11 letras con 4 íes, 4 eses, 2 pes y 1 eme: $\\frac{11!}{4!\\,4!\\,2!\\,1!}=34\\,650$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios de combinatoria de Matemáticas Discretas y de Probabilidad (los casos favorables y posibles de la regla de Laplace, la distribución binomial, la hipergeométrica…). Con números pequeños el desarrollo muestra el producto a mano; con grandes, la herramienta evita los desbordamientos de una calculadora normal.`,
  },
]

import type { ToolSection } from "../registry.ts"

export const ringHomomorphismsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Lista **todos los homomorfismos de anillos** $f:\\mathbb{Z}/n\\mathbb{Z}\\to\\mathbb{Z}/m\\mathbb{Z}$, unitarios o no. De cada uno da $e=f(1)$, el **núcleo**, la **imagen**, el isomorfismo del **primer teorema de isomorfía** $\\mathbb{Z}/n\\mathbb{Z}\\big/\\ker f\\cong\\operatorname{im}f$ y si es monomorfismo, epimorfismo o isomorfismo. De uno elegido enseña los valores $f(x)$ y la **correspondencia** entre los ideales de $\\mathbb{Z}/n\\mathbb{Z}$ que contienen al núcleo y los de la imagen.`,
  },
  {
    title: "Cómo funciona",
    body: `**Un homomorfismo queda determinado por $e=f(1)$**, porque $f(x)=f(1+\\dots+1)=x\\,e$. Para que exista hacen falta dos condiciones:

- $e^2=e$, ya que $f(1\\cdot1)=f(1)^2$ (el $e$ es un **idempotente** de $\\mathbb{Z}/m\\mathbb{Z}$);
- $n\\,e\\equiv0\\pmod m$, ya que $f(n\\cdot1)=f(0)=0$ (la aplicación está bien definida).

El homomorfismo es **unitario** ($f(1)=1$) solo si $e=1$, y eso exige $m\\mid n$. Los apuntes no obligan a que sea unitario (un homomorfismo $K\\to\\mathcal M_2(K)$ con $f(1)=E_{11}$ es un ejemplo), así que se muestran todos.

**Núcleo e imagen.** Con $g=\\operatorname{mcd}(e,m)$ y $k=m/g$: $\\ker f=(k)$ con $n/k$ elementos y $\\operatorname{im}f=\\langle e\\rangle=(g)$ con $k$ elementos, luego $\\mathbb{Z}/n\\mathbb{Z}\\big/(k)\\cong\\mathbb{Z}/k\\mathbb{Z}\\cong\\operatorname{im}f$.

**Cuántos hay.** Por el teorema chino los idempotentes de $\\mathbb{Z}/m\\mathbb{Z}$ valen $0$ o $1$ en cada factor $\\mathbb{Z}/p^a\\mathbb{Z}$, y $n\\,e\\equiv0$ obliga a $e=0$ en los factores con $p^a\\nmid n$. Hay **$2^r$** homomorfismos, con $r$ el número de potencias de primo $p^a\\parallel m$ que dividen a $n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f:\\mathbb{Z}/12\\mathbb{Z}\\to\\mathbb{Z}/6\\mathbb{Z}$. Como $6=2\\cdot3$ y $2\\mid12$, $3\\mid12$, hay $2^2=4$ homomorfismos: $e\\in\\{0,1,3,4\\}$ (los idempotentes de $\\mathbb{Z}/6\\mathbb{Z}$ son $0,1,3,4$ y $12e\\equiv0$ siempre).

Para $e=1$ (la reducción módulo $6$): $\\ker f=(6)=\\{0,6\\}$ y $\\operatorname{im}f=\\mathbb{Z}/6\\mathbb{Z}$, un epimorfismo con $\\mathbb{Z}/12\\mathbb{Z}\\big/(6)\\cong\\mathbb{Z}/6\\mathbb{Z}$. Para $e=3$: $\\operatorname{mcd}(3,6)=3$ y $k=2$, luego $\\ker f=(2)$, $\\operatorname{im}f=\\{0,3\\}\\cong\\mathbb{Z}/2\\mathbb{Z}$.

Los ideales de $\\mathbb{Z}/12\\mathbb{Z}$ que contienen a $\\ker f=(6)$ son $(1),(2),(3),(6)$ y se corresponden con $(1),(2),(3),(6)$ de $\\mathbb{Z}/6\\mathbb{Z}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, con los homomorfismos, el núcleo y la imagen, los teoremas de isomorfía y el de correspondencia: para listar los homomorfismos entre anillos de enteros módulo $n$, comprobar un enunciado de «cuántos homomorfismos hay» o ver con un caso concreto la proyección $\\mathbb{Z}/mk\\mathbb{Z}\\to\\mathbb{Z}/m\\mathbb{Z}$. Para el isomorfismo chino completo está la herramienta de $\\mathbb{Z}/n\\mathbb{Z}$.`,
  },
]

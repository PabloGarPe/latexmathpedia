import type { ToolSection } from "../registry.ts"

export const seriesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia una serie $\\sum a_n$: sus **sumas parciales**, la condición necesaria, los criterios del **cociente** y de la **raíz**, la comparación con la **serie $p$**, el criterio de **Leibniz** y si la convergencia es **absoluta** o **condicional**. Estima la suma con la aceleración de Aitken.`,
  },
  {
    title: "Criterios",
    body: `Si $\\sum a_n$ converge, $a_n\\to0$ (la recíproca es falsa: la serie armónica). **Cociente:** si $\\lim|a_{n+1}/a_n|=L$, converge absolutamente si $L<1$ y diverge si $L>1$. **Raíz:** lo mismo con $\\lim\\sqrt[n]{|a_n|}$. Cuando $L=1$ no se concluye. La serie $\\sum n^{-p}$ converge si y solo si $p>1$ (**condensación de Cauchy**). **Leibniz:** si $|a_n|$ decrece a $0$ y los signos alternan, converge. Una serie es **absolutamente convergente** si $\\sum|a_n|$ converge, y **condicionalmente convergente** si converge pero $\\sum|a_n|$ no.

Es un estudio numérico con los primeros 5000 términos: sirve para orientarse y comprobar a mano, no para demostrar.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$\\sum\\dfrac{(-1)^{n+1}}n$ cumple Leibniz (converge, a $\\ln2$) pero $\\sum\\dfrac1n$ diverge: es **condicionalmente** convergente. $\\sum\\dfrac{n^2}{2^n}$ da $L=\\tfrac12<1$ por el cociente: converge absolutamente, a $6$.`,
  },
]

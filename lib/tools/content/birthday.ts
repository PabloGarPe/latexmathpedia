import type { ToolSection } from "../registry.ts"

export const birthdayContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la probabilidad de que, al elegir $w$ valores al azar entre $B$, **dos coincidan**, y cuántos hacen falta para llegar a la probabilidad que quieras. Sirve para cumpleaños ($B=365$) y para **funciones resumen** de $n$ bits ($B=2^n$).

La tercera vista hace el **ataque de verdad**: busca dos mensajes cuyos SHA-256 empiezan por los mismos bits.`,
  },
  {
    title: "Cómo funciona",
    body: `La probabilidad de que los $w$ valores sean todos distintos es $\\prod_{i=1}^{w-1}(1-\\frac iB)$, así que

$$P(\\text{coincidencia})=1-\\prod_{i=1}^{w-1}\\left(1-\\frac iB\\right)\\approx1-e^{-\\frac{w(w-1)}{2B}}.$$

Para llegar a $\\frac12$ hacen falta $w\\approx\\sqrt{2\\ln2\\cdot B}\\approx1{,}18\\sqrt B$ valores.

**Ataque del cumpleaños.** Para hallar una colisión en un resumen de $n$ bits se calculan unos $2^{n/2}$ resúmenes, se guardan y se busca uno repetido. Por eso un resumen de $n$ bits da como mucho $n/2$ bits de seguridad frente a colisiones.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 23 personas, $P\\approx0{,}507$: en una clase de 23 es más probable que haya dos cumpleaños iguales que no. Con 57, pasa del 99 %.

Con resúmenes de 20 bits ($B=2^{20}$) y 1024 mensajes, $\\frac{w(w-1)}{2B}\\approx0{,}4995$ y

$$P\\approx1-e^{-0{,}4995}\\approx0{,}39.$$

Ojo, porque en muchos apuntes se redondea diciendo que con $\\sqrt B$ la probabilidad ronda el 50 %: es el 39 %, y para llegar al 50 % hacen falta 1206 mensajes, $1{,}18\\sqrt B$.`,
  },
]

import type { ToolSection } from "../registry.ts"

export const derivativeStepsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Deriva una función de una o varias variables, de cualquier orden hasta 6, y escribe **qué regla se aplica en cada paso**: suma, producto, cociente, potencia o cadena. El resultado se **simplifica** para que se lea bien. Si hay varias variables, el resto se tratan como constantes, es decir, calcula **derivadas parciales**.`,
  },
  {
    title: "Reglas",
    body: `Producto: $(uw)'=u'w+uw'$. Cociente: $(u/w)'=(u'w-uw')/w^2$. Cadena: $(f\\circ u)'=f'(u)\\,u'$. Potencia: $(u^k)'=k\\,u^{k-1}u'$. Exponencial de base constante: $(a^w)'=a^w\\ln a\\,w'$. Cuando base y exponente dependen de la variable se usa la **derivación logarítmica**: $(u^w)'=u^w\\left(w'\\ln u+w\\,u'/u\\right)$. La derivada de orden $n$ se obtiene derivando $n$ veces y simplificando cada vez.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x)=x^2\\sin 3x$ se aplica la **regla del producto** con $u=x^2$ y $w=\\sin 3x$; para $w$ se usa la **regla de la cadena** con $3x$ dentro. Resulta $f'(x)=2x\\sin 3x+3x^2\\cos 3x$. La derivada parcial de $x^2y^3$ respecto a $y$ es $3x^2y^2$.`,
  },
]

import type { ToolSection } from "../registry.ts"

export const complexContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Opera con dos **números complejos** $z$ y $w$ escritos en forma binómica ($3+4i$, $-2i$, $1/2-i$) y da su **forma polar**, el módulo, el argumento, la suma, la resta, el producto, el cociente, el conjugado, el inverso, una **potencia** $z^n$ con $n$ entero y las **raíces $k$-ésimas** de $z$. Todo se dibuja en el plano de Argand con la misma escala en los dos ejes.`,
  },
  {
    title: "Cómo funciona",
    body: `El producto y el cociente en forma binómica salen de $i^2=-1$:

$$(a+bi)(c+di)=(ac-bd)+(ad+bc)i,\\qquad \\frac{z}{w}=\\frac{z\\,\\overline{w}}{|w|^2}.$$

En forma polar, $z=r(\\cos\\theta+i\\sin\\theta)$ con $r=|z|$ y $\\theta=\\arg z\\in(-\\pi,\\pi]$, los módulos se multiplican y los argumentos se suman. De ahí la **fórmula de De Moivre**

$$z^n=r^n\\bigl(\\cos n\\theta+i\\sin n\\theta\\bigr)$$

y las raíces: $z$ tiene exactamente $k$ raíces $k$-ésimas,

$$\\sqrt[k]{r}\\left(\\cos\\frac{\\theta+2\\pi m}{k}+i\\sin\\frac{\\theta+2\\pi m}{k}\\right),\\qquad m=0,\\dots,k-1,$$

que forman un polígono regular de $k$ lados inscrito en una circunferencia de radio $\\sqrt[k]{r}$. Si el ángulo es un múltiplo racional sencillo de $\\pi$ (como $\\pi/3$), se escribe exacto. La potencia se calcula multiplicando por cuadrados, así que con partes enteras sale sin error de redondeo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $z=1+i$: el módulo es $|z|=\\sqrt2$ y el argumento $\\theta=\\pi/4$, luego $z=\\sqrt2\\,(\\cos\\tfrac\\pi4+i\\sin\\tfrac\\pi4)$.

Con De Moivre, $z^8=(\\sqrt2)^8\\,(\\cos 2\\pi+i\\sin 2\\pi)=16$. Se comprueba multiplicando: $(1+i)^2=2i$, así que $(1+i)^8=(2i)^4=16$.

Con $w=2-3i$ el producto es $zw=(1+i)(2-3i)=2-3i+2i-3i^2=5-i$, y el cociente $z/w=\\dfrac{(1+i)(2+3i)}{13}=\\dfrac{-1+5i}{13}$.`,
  },
  {
    title: "Errores típicos",
    body: `- Dar el argumento con el cuadrante equivocado: $\\arctan(b/a)$ solo vale si $a>0$. La herramienta usa \`atan2\`, que distingue los cuatro cuadrantes. Por ejemplo, $-1-i$ tiene argumento $-3\\pi/4$ y no $\\pi/4$.
- Creer que $\\sqrt{z}$ tiene una sola raíz: tiene **dos** ($\\pm$ la una de la otra), y las $k$ raíces de $z$ no son «la raíz y su opuesta» salvo si $k=2$.
- Olvidar que el argumento está definido salvo múltiplos de $2\\pi$; por eso aquí se da el **principal**, en $(-\\pi,\\pi]$.
- El cero no tiene argumento y no tiene inverso; su única raíz $k$-ésima es él mismo.`,
  },
]

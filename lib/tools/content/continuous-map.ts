import type { ToolSection } from "../registry.ts"

export const continuousMapContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dados dos espacios topológicos finitos y una aplicación $f:X\\to Y$, dice si $f$ es **continua** y en qué puntos falla, si es **abierta** o **cerrada**, y si es un **homeomorfismo**, un **embebimiento** o una **identificación**. Para cada propiedad que no se cumple enseña el conjunto que lo prueba. También decide si los dos espacios son **homeomorfos**, probando todas las biyecciones posibles, y si no lo son da una propiedad que los distingue.`,
  },
  {
    title: "Cómo funciona",
    body: `La aplicación $f$ es **continua** si $f^{-1}(V)$ es abierto en $X$ para todo $V$ abierto de $Y$. Es continua **en el punto** $x$ si para cada abierto $V$ que contiene a $f(x)$ hay un abierto $U$ que contiene a $x$ con $f(U)\\subseteq V$. En un espacio finito basta tomar los menores abiertos: $f(U(x))\\subseteq U(f(x))$.

- **Abierta** (**cerrada**): la imagen de cada abierto (cerrado) lo es.
- **Homeomorfismo:** biyectiva, continua y con inversa continua. Si es biyectiva y continua, equivale a que sea abierta, o a que sea cerrada.
- **Embebimiento:** es un homeomorfismo entre $X$ y su imagen $f(X)$ con la topología inducida.
- **Identificación:** es suprayectiva y $V$ es abierto en $Y$ **si y solo si** $f^{-1}(V)$ lo es en $X$. Es decir, $Y$ lleva la topología cociente.

Una aplicación suprayectiva, continua y abierta (o cerrada) es siempre una identificación, pero no al revés.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X=\\{a,b\\}$ con la topología **discreta** e $Y=\\{1,2\\}$ con $\\{\\emptyset,\\{1\\},Y\\}$, y sea $f(a)=1$, $f(b)=2$.

Toda preimagen es abierta, porque en $X$ todo es abierto: $f$ es continua, y además es biyectiva. Pero no es abierta, porque $f(\\{b\\})=\\{2\\}$ no es abierto en $Y$. Su inversa **no es continua** y $f$ **no es un homeomorfismo**.

De hecho $X$ e $Y$ no son homeomorfos: $X$ tiene $4$ abiertos e $Y$ tiene $3$, y un homeomorfismo lleva abiertos en abiertos de forma biyectiva.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para comprobar ejercicios con espacios finitos y para buscar contraejemplos: una biyección continua que no es homeomorfismo, una aplicación abierta que no es continua o una identificación que no es abierta. Recuerda que el teorema «biyectiva y continua de un compacto en un $T_2$ implica homeomorfismo» necesita las dos hipótesis: aquí todo espacio es compacto, y el ejemplo de arriba falla porque $Y$ no es $T_2$.`,
  },
]

import type { ToolSection } from "../registry.ts"

export const predicateResolutionContent: ToolSection[] = [
  {
    title: "Qué comprueba",
    body: `Decide si una **conclusión** se sigue de unas **premisas** en lógica de predicados, $\\Phi\\models G$, por **resolución general**: pasa cada fórmula a **forma normal de Skolem** y a forma clausal, añade la negación de la conclusión y busca la **cláusula vacía** $\\square$. Enseña la forma de Skolem paso a paso, las cláusulas de partida y la refutación con los unificadores de cada resolvente.

Si dejas la conclusión vacía, comprueba si las premisas son contradictorias entre sí.`,
  },
  {
    title: "Cómo funciona",
    body: `$\\Phi\\models G$ si y solo si $\\Phi\\cup\\{\\lnot G\\}$ es inconsistente. Cada fórmula (una sentencia, sin variables libres) se transforma así: se eliminan $\\leftrightarrow$ y $\\to$; se reduce el ámbito de las negaciones (doble negación, De Morgan y su versión con cuantificadores); se renombran las variables para que no choquen; se suben los cuantificadores conservando su orden; se **eliminan los existenciales** con una constante o una función de Skolem de las variables universales que los preceden ($\\forall X\\exists Y\\,p(X,Y)\\mapsto\\forall X\\,p(X,f(X))$); y el núcleo se pasa a forma normal conjuntiva. Quitar los $\\forall$ da las cláusulas.

La **resolución general** toma dos cláusulas (con las variables de una renombradas), unifica un literal de cada una con signos opuestos y añade el resolvente con el umg aplicado. También se calculan **factores** (unificar dos literales iguales de una misma cláusula), necesarios para la completitud. Con la estrategia **a lo ancho** se prueban todas las parejas; con el **conjunto soporte** una de las dos cláusulas tiene que venir de $\\lnot G$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Premisas $\\forall X\\,(hombre(X)\\to mortal(X))$ y $hombre(socrates)$; conclusión $mortal(socrates)$. Las cláusulas son $\\{\\lnot hombre(X),mortal(X)\\}$, $\\{hombre(socrates)\\}$ y $\\{\\lnot mortal(socrates)\\}$. Resolviendo la primera con la segunda ($X/socrates$) sale $\\{mortal(socrates)\\}$, y con la tercera, $\\square$.

Con $\\forall X\\exists Y\\,quiere(X,Y)$ no se sigue $\\exists Y\\forall X\\,quiere(X,Y)$: la herramienta satura el conjunto sin llegar a $\\square$.`,
  },
  {
    title: "Límites",
    body: `La lógica de predicados es **semidecidible**: si la conclusión se sigue, la resolución llega tarde o temprano a $\\square$; si no, puede generar cláusulas sin fin (por ejemplo con $\\forall X\\,(p(X)\\to p(f(X)))$). Por eso la herramienta se detiene al llegar a un número máximo de cláusulas y dice «sin decidir» en vez de «no». Las fórmulas deben ser sentencias: una variable sin cuantificar es un error, y el cuantificador afecta solo a lo que le sigue (escribe $\\forall X\\,(p(X)\\to q(X))$ con paréntesis).`,
  },
]

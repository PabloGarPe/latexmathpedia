import type { ToolSection } from "../registry.ts"

export const firstIntegralContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Comprueba si una función $H(x,y)$ es una **integral primera** del sistema $x'=F(x,y)$, $y'=G(x,y)$, es decir, si es constante a lo largo de las soluciones. Calcula la derivada $\\dot H$ de forma simbólica, la contrasta en una malla, mide cuánto varía $H$ sobre órbitas reales y dibuja las curvas de nivel junto a las órbitas.`,
  },
  {
    title: "Teoría",
    body: `$H$ es integral primera si $\\dot H=\\partial_xH\\,F+\\partial_yH\\,G\\equiv0$; entonces cada órbita está contenida en una curva de nivel $H=c$ y el sistema se reduce a una dimensión. Dos integrales $H,K$ son **funcionalmente independientes** si $\\nabla H$ y $\\nabla K$ no son paralelos, es decir, $\\partial_xH\\,\\partial_yK-\\partial_yH\\,\\partial_xK\\ne0$ en un conjunto denso; en el plano no hay más de una independiente. Cerca de un **atractor o repulsor** no existe ninguna integral primera continua, porque todas las órbitas convergen al mismo punto. Las integrales primeras se conservan por conjugación topológica.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para el péndulo $x'=y$, $y'=-\\sin x$, la energía $H=\\tfrac12y^2-\\cos x$ cumple $\\dot H=\\sin x\\cdot y+y\\cdot(-\\sin x)=0$. En cambio $H=x+y$ da $\\dot H=y-\\sin x\\ne0$ y no es integral primera.`,
  },
]

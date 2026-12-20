import type { ToolSection } from "../registry.ts"

export const wcagContrastContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la **relación de contraste** entre el color del texto y el del fondo según las **WCAG** (el criterio 1.4.3 de contraste mínimo y el 1.4.6 de contraste mejorado), dice si cumple **AA** y **AAA** para texto normal y para texto grande, y si vale para componentes de interfaz y gráficos (1.4.11). Además:

- propone el **color más cercano que sí cumple**, cambiando solo la luminosidad del texto o la del fondo y conservando el tono;
- **simula el daltonismo** (protanopia, deuteranopia y tritanopia) y recalcula el contraste con lo que vería cada persona.

Acepta cualquier color CSS: \`#1a2b3c\`, \`#abc\`, \`rgb(26 43 60)\`, \`hsl(210 40% 17%)\`, \`oklch(0.3 0.05 250)\` o un nombre como \`tomato\`.`,
  },
  {
    title: "Fórmulas",
    body: `Con $R$, $G$ y $B$ entre 0 y 1 y cada canal $c$ pasado a luz lineal, $c_{\\text{lin}}=c/12{,}92$ si $c\\le 0{,}04045$ y $\\left(\\frac{c+0{,}055}{1{,}055}\\right)^{2{,}4}$ si no, la **luminancia relativa** es

$$L=0{,}2126\\,R_{\\text{lin}}+0{,}7152\\,G_{\\text{lin}}+0{,}0722\\,B_{\\text{lin}}$$

y la **relación de contraste** entre el color más claro $L_1$ y el más oscuro $L_2$ es

$$\\text{contraste}=\\frac{L_1+0{,}05}{L_2+0{,}05}\\in[1,21].$$

Los umbrales son 4,5 para texto normal (AA), 3 para texto grande (a partir de 24 px, o 18,66 px en negrita) y componentes de interfaz, 7 para texto normal en AAA y 4,5 para texto grande en AAA. La comparación se hace con la razón **sin redondear**: 4,49 no cumple el 4,5.

La simulación aplica a la luz lineal las matrices de Machado, Oliveira y Fernandes (2009) con gravedad 1.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El gris \`#777777\` sobre blanco tiene $L=0{,}184$, así que la relación es $\\frac{1{,}05}{0{,}184+0{,}05}\\approx 4{,}48$: **no llega** al 4,5 de AA para texto normal, aunque sí vale para texto grande. El \`#767676\`, un solo punto más oscuro, da $4{,}54$ y ya cumple: es el gris más claro que pasa AA sobre blanco.

Un rojo \`#cc0000\` sobre un verde \`#008800\` tiene un contraste aceptable para quien ve bien los colores, pero para una persona con deuteranopia ambos se parecen mucho: la herramienta lo enseña recalculando el contraste con los colores simulados. Por eso la norma pide no transmitir información **solo** con el color.

La luminancia relativa de WCAG 2.x no distingue bien los textos claros sobre fondos oscuros ni los colores muy saturados. Es el criterio legal vigente, pero un texto que pase puede seguir siendo incómodo de leer.`,
  },
]

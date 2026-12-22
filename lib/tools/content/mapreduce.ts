import type { ToolSection } from "../registry.ts"

export const mapreduceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula un trabajo **Map/Reduce** paso a paso: cada mapeador emite pares clave-valor de sus registros, la fase **shuffle** los agrupa por clave y reparte las claves entre reductores, y **reduce** combina los valores de cada clave. Sirve para WordCount, un índice invertido y para sumar, tomar el máximo o la media por clave.`,
  },
  {
    title: "Cómo funciona",
    body: `El patrón separa lo que se paraleliza (**map**, que procesa cada registro de forma independiente) de lo que agrega (**reduce**, que recibe todos los valores de una clave). Un **combinador** reduce localmente en cada mapeador antes del shuffle y ahorra tráfico de red, pero solo es válido si la operación es asociativa y conmutativa: sirve para la suma y el máximo, no para la media, que requiere llevar suma y cuenta. Las claves iguales llegan siempre al mismo reductor.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con las líneas «el gato» y «el perro», map emite $(el,1),(gato,1)$ y $(el,1),(perro,1)$. El shuffle agrupa $el:[1,1]$, $gato:[1]$, $perro:[1]$ y reduce suma: $el=2$, $gato=1$, $perro=1$. Con combinador, un mapeador que procese ambas líneas enviaría $(el,2)$ en vez de dos pares.`,
  },
]

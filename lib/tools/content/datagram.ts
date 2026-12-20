import type { ToolSection } from "../registry.ts"

export const datagramContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye la **cabecera de un datagrama IPv4** (20 bytes, sin opciones) con su suma de comprobación, la enseña palabra a palabra en hexadecimal y binario y calcula cómo se **fragmenta** al pasar por un enlace de una MTU dada.`,
  },
  {
    title: "Fórmulas",
    body: `La suma de comprobación es el complemento a 1 de la suma, en complemento a 1, de las 10 palabras de 16 bits de la cabecera, con ese campo a cero.

Fragmentación: si $L>\\text{MTU}$, cada fragmento lleva como mucho $8\\left\\lfloor\\dfrac{\\text{MTU}-\\text{cabecera}}{8}\\right\\rfloor$ bytes de datos, un **múltiplo de 8**, porque el desplazamiento se mide en unidades de 8 bytes. Todos menos el último llevan MF = 1.

$$\\text{desplazamiento}_i=\\frac{\\text{bytes de datos anteriores}}{8}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un datagrama de 4000 bytes (3980 de datos) por un enlace de MTU 1500: caben $8\\lfloor 1480/8\\rfloor=1480$ bytes de datos por fragmento.

| Fragmento | Datos | Longitud total | MF | Desplazamiento |
|---|---|---|---|---|
| 1 | 1480 | 1500 | 1 | 0 |
| 2 | 1480 | 1500 | 1 | 185 |
| 3 | 1020 | 1040 | 0 | 370 |

Con DF = 1 el router no puede fragmentar y descarta el datagrama.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Redes, para los ejercicios del datagrama IP: rellenar los campos, comprobar la suma de una cabecera dada (con el campo de suma puesto, la suma de todas las palabras da FFFFh) o repartir un datagrama por varios enlaces. Los fragmentos de uno ya fragmentado conservan el desplazamiento acumulado.`,
  },
]

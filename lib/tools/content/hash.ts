import type { ToolSection } from "../registry.ts"

export const hashContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **visualizador de tablas hash** con enteros: eliges cómo se resuelven las colisiones —**encadenamiento** (hashing abierto) o **direccionamiento cerrado** con exploración **lineal**, **cuadrática** o **doble**— y escribes una secuencia de inserciones, borrados y búsquedas. La herramienta enseña la tabla tras cada operación, **qué posiciones se exploran y en qué orden**, el **factor de carga** $\\alpha$ y los accesos, y **redispersa** (*rehashing*) cuando $\\alpha$ supera el umbral que fijes.

La función de dispersión es la de división, $h(k)=k \\bmod m$, con $m$ el tamaño de la tabla.`,
  },
  {
    title: "Resolución de colisiones",
    body: `Con **encadenamiento**, cada posición guarda una lista con las claves que caen en ella; se inserta al final de la lista. Con **direccionamiento cerrado**, todas las claves están en la propia tabla y la $i$-ésima posición que se prueba al insertar $k$ es:

| Exploración | Fórmula |
| --- | --- |
| Lineal | $(h(k)+i) \\bmod m$ |
| Cuadrática | $(h(k)+i^2) \\bmod m$ |
| Doble | $(h(k)+i\\cdot h_2(k)) \\bmod m$, con $h_2(k)=R-(k \\bmod R)$ |

En la exploración doble, $R$ es el mayor primo menor que $m$. La lineal sufre **agrupamiento primario** (las colisiones forman rachas que crecen); la cuadrática lo reduce, pero con $m$ primo solo garantiza hueco si $\\alpha\\le 1/2$; la doble es la que mejor reparte, con $m$ primo.

**Borrado.** En direccionamiento cerrado no se puede dejar la casilla vacía, porque cortaría la búsqueda de otras claves que pasaron por ahí: se marca como **borrada** (†), y una inserción posterior puede reutilizarla.

**Factor de carga y redispersión.** $\\alpha=n/m$. Cuanto mayor es, más colisiones y más accesos. Al superar el umbral, la tabla crece al primer **primo mayor o igual que $2m$** y se vuelven a insertar todas las claves con la nueva $h$. Si una exploración cuadrática o doble no encuentra hueco, la herramienta también redispersa y reintenta.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Tabla de $m=10$, claves $89, 18, 49, 58, 69$ (el ejemplo clásico de Weiss):

- **Lineal.** $89\\to 9$, $18\\to 8$. $49$: $h=9$ ocupada, prueba $0$ → libre. $58$: $8$, $9$, $0$ ocupadas, queda en $1$. $69$: $9,0,1$ ocupadas, queda en $2$. Tabla: $[49,\\,58,\\,69,\\,\\cdot,\\,\\cdot,\\,\\cdot,\\,\\cdot,\\,\\cdot,\\,18,\\,89]$.
- **Cuadrática.** $49$: $9$ ocupada, $9+1=10\\to 0$. $58$: $8$ y $9$ ocupadas, $8+4=12\\to 2$. $69$: $9$ y $0$ ocupadas, $9+4=13\\to 3$. Tabla: $[49,\\cdot,58,69,\\cdot,\\cdot,\\cdot,\\cdot,18,89]$.
- **Doble** ($R=7$). $49$: $h=9$ ocupada, $h_2=7$, $9+7=16\\to 6$. $58$: $h=8$ ocupada, $h_2=5$, $8+5=13\\to 3$. $69$: $h=9$ ocupada, $h_2=1$, $9+1=10\\to 0$. Tabla: $[69,\\cdot,\\cdot,58,\\cdot,\\cdot,49,\\cdot,18,89]$.
- **Encadenamiento.** Las cubetas $8$ y $9$ guardan $[18,58]$ y $[89,49,69]$; $\\alpha=5/10=0{,}5$.

**Redispersión.** Con $m=7$ y umbral $0{,}7$, la quinta clave deja $\\alpha=5/7\\approx 0{,}714$ y la tabla pasa a $17$ posiciones, que es el primo siguiente a $2\\cdot 7=14$.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para comprobar los ejercicios de **tablas de dispersión** de Estructuras de Datos: el orden de exploración, dónde cae cada clave, cuándo hay que redispersar y cuántos accesos cuesta una búsqueda con o sin éxito. Con \`?clave\` ves exactamente las posiciones que se miran.

Prueba la misma secuencia con las cuatro variantes para ver cómo cambian las colisiones. El coste esperado de una búsqueda sin éxito es aproximadamente $1/(1-\\alpha)$ accesos con exploración cerrada y $\\alpha$ con encadenamiento. Para estructuras ordenadas, consulta el [árbol AVL](/herramientas/arbol-avl) o el [rojinegro](/herramientas/arbol-rojinegro).`,
  },
]

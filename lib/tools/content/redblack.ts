import type { ToolSection } from "../registry.ts"

export const redBlackContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **visualizador de árboles rojinegros**: escribes las claves que se insertan, en orden, y la herramienta construye el árbol inserción a inserción, indicando en cada una **qué recoloreo o rotación** se hace y por qué. Con los controles de paso ves el árbol tras cada inserción, con los nodos rojos y negros, la altura, la **altura negra** y el recuento de recoloreos y rotaciones.

El árbol rojinegro es un árbol binario de búsqueda que se mantiene aproximadamente equilibrado con un bit de color por nodo. Garantiza que el camino más largo de la raíz a una hoja no es más del doble que el más corto, así que su altura es $O(\\log n)$.`,
  },
  {
    title: "Propiedades e inserción",
    body: `Un árbol es rojinegro si cumple las cinco propiedades de Cormen:

1. Todo nodo es rojo o negro.
2. La **raíz es negra**.
3. Las hojas nulas (\`nil\`) se consideran negras.
4. Un **nodo rojo no tiene hijos rojos**.
5. Todos los caminos de un nodo a sus hojas descendientes tienen el **mismo número de nodos negros** (la altura negra).

**Inserción.** La clave nueva entra como hoja **roja** (así no cambia la altura negra). Si su padre es negro, no hay nada más que hacer. Si el padre es rojo, hay dos rojos seguidos y se mira al **tío** (el hermano del padre):

- **Tío rojo:** se recolorean el padre y el tío a negro y el abuelo a rojo, y el problema sube al abuelo.
- **Tío negro, caso en triángulo** (el nodo es hijo derecho de un hijo izquierdo, o al revés): una rotación en el padre lo convierte en caso de línea.
- **Tío negro, caso en línea:** el padre pasa a negro, el abuelo a rojo y se rota en el abuelo hacia el lado contrario.

Al final, la raíz se vuelve a pintar de negro. Una inserción hace como mucho **dos rotaciones**, aunque puede hacer muchos recoloreos subiendo hacia la raíz.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Inserta $41, 38, 31, 12, 19, 8$:

1. $41$ es la raíz: se pinta de negro.
2. $38$ entra como rojo bajo $41$ (negro): nada más.
3. $31$ entra bajo $38$ (rojo) y el tío es nulo (negro). Forman una línea a la izquierda: $38$ pasa a negro, $41$ a rojo y se hace una **rotación derecha** en $41$. Árbol: $38(31,\\,41)$ con $38$ negro y los hijos rojos.
4. $12$ entra bajo $31$, y el tío $41$ es rojo: **recoloreo**. $31$ y $41$ pasan a negro y $38$ a rojo, y como $38$ es la raíz, vuelve a negro.
5. $19$ entra bajo $12$, con tío nulo. Es hijo derecho de un hijo izquierdo (**triángulo**): rotación izquierda en $12$ y luego, en línea, $19$ pasa a negro, $31$ a rojo y rotación derecha en $31$.
6. $8$ entra bajo $12$ y el tío $31$ es rojo: recoloreo, y el abuelo $19$ pasa a rojo. Como su padre ($38$) es negro, termina.

El resultado es $38_N(19_R(12_N(8_R,-),\\,31_N),\\,41_N)$: tres rotaciones en total y altura negra 3.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para practicar la inserción en rojinegros de **Estructuras de Datos**: distinguir tío rojo y tío negro y los casos en línea y en triángulo es lo que se pregunta en los exámenes. Es la estructura detrás de los \`TreeMap\` de Java y los \`std::map\` de C++.

Frente al [AVL](/herramientas/arbol-avl), el rojinegro tolera árboles menos equilibrados (altura hasta $2\\log_2(n+1)$) a cambio de **menos rotaciones** al insertar y al borrar. Esta herramienta solo cubre la inserción.`,
  },
]

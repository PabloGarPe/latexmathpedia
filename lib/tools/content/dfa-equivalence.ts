import type { ToolSection } from "../registry.ts"

export const dfaEquivalenceContent: ToolSection[] = [
  {
    title: "Qué comprueba",
    body: `Comprueba si **dos autómatas finitos reconocen el mismo lenguaje**, $L(A)=L(B)$. Si no es así, da un **contraejemplo**: la palabra **más corta** que acepta uno y rechaza el otro. Admite AFD y AFND (que antes pasa a AFD), y los compara sobre la unión de sus alfabetos.`,
  },
  {
    title: "Cómo funciona",
    body: `Se completan ambos autómatas con un sumidero y se recorre por anchura el **autómata producto**, cuyos estados son pares $(p,q)$ con $p$ de $A$ y $q$ de $B$, partiendo de $(q_0^A,q_0^B)$ y con $\\delta((p,q),a)=(\\delta_A(p,a),\\delta_B(q,a))$.

- Si algún par alcanzable tiene un estado de aceptación y el otro no, la palabra que llevó hasta él **distingue** los autómatas. Como el recorrido es por anchura, es la más corta.
- Si todos los pares alcanzables aceptan los dos o ninguno, $L(A)=L(B)$.

El producto tiene como mucho $|Q_A|\\cdot|Q_B|$ estados, así que siempre termina. Otra forma de decidirlo es minimizar los dos AFD y ver si son iguales salvo el nombre de los estados.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A$: palabras sobre $\\{a,b\\}$ que terminan en \`ab\` (tres estados). $B$: palabras que terminan en \`b\` (dos estados). Desde $(q_0,p_0)$, con \`a\` se llega a $(q_1,p_0)$, que no distingue nada, y con \`b\` a $(q_0,p_1)$: $p_1$ es de aceptación y $q_0$ no. El contraejemplo es \`b\`: lo acepta $B$ y lo rechaza $A$. Los lenguajes son distintos.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar que el AFD que has diseñado coincide con el de la solución, que una minimización o una conversión desde AFND no ha cambiado el lenguaje, o para ver por qué dos autómatas que parecen iguales no lo son. Es la forma más rápida de encontrar el fallo: el contraejemplo te dice qué palabra hay que revisar.`,
  },
]

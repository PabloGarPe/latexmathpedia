import type { ToolSection } from "../registry.ts"

export const unitGroupContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja en $(\\mathbb{Z}/n\\mathbb{Z})^*$, el grupo de los restos que tienen inverso módulo $n$. Da el **orden** de un elemento $g$, las potencias que forman $\\langle g\\rangle$, si es **raíz primitiva** (si genera todo el grupo) y la tabla con el orden de cada unidad.

Es el terreno del logaritmo discreto, de Diffie-Hellman y de RSA.`,
  },
  {
    title: "Cómo funciona",
    body: `**Orden.** Es el menor $k\\ge1$ con $g^k\\equiv1\\pmod n$. Por el teorema de Lagrange divide a $\\varphi(n)$, el número de unidades; de ahí sale el teorema de Euler, $g^{\\varphi(n)}\\equiv1$.

**Criterio.** No hace falta calcular todas las potencias: $g$ es raíz primitiva si y solo si $g^{\\varphi(n)/q}\\not\\equiv1$ para cada primo $q$ que divide a $\\varphi(n)$.

**Cuándo hay raíces primitivas.** Solo si $n$ es $1$, $2$, $4$, $p^k$ o $2p^k$ con $p$ primo impar. Entonces hay $\\varphi(\\varphi(n))$.

**Exponentes.** Las bases se operan módulo $n$ y los exponentes, módulo el orden: $g^a=g^b$ si y solo si $a\\equiv b\\pmod{\\operatorname{ord}(g)}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $(\\mathbb{Z}/13\\mathbb{Z})^*$ hay $\\varphi(13)=12=2^2\\cdot3$ elementos.

- $g=7$: $7^{12/2}=7^6\\equiv12$ y $7^{12/3}=7^4\\equiv9$. Ninguno es 1, así que 7 **genera** el grupo.
- $g=5$: $5^6\\equiv12$, pero $5^4\\equiv1$. No genera: $\\langle5\\rangle=\\{5,12,8,1\\}$ tiene 4 elementos.

Como $\\varphi(12)=4$, hay cuatro raíces primitivas: 2, 6, 7 y 11.

Módulo 8 no hay ninguna. Las unidades son 1, 3, 5 y 7, y todas elevadas al cuadrado dan 1: el grupo no es cíclico.`,
  },
]

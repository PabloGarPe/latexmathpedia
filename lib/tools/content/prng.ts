import type { ToolSection } from "../registry.ts"

export const prngContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Genera bits con cuatro generadores y enseña cómo trabajan por dentro:

- **Congruencia lineal** $x_{i+1}=ax_i+c\\bmod N$, con su período y cómo se rompe.
- **Blum-Blum-Shub**, $x_{i+1}=x_i^2\\bmod N$.
- **RC4**, con la mezcla de la caja de 256 bytes.
- **ChaCha20**, con el estado de 16 palabras antes y después de las 20 rondas.

A los bits que salen les pasa dos **pruebas estadísticas** y la complejidad lineal.`,
  },
  {
    title: "Cómo funciona",
    body: `**Congruencia lineal.** Tiene período máximo $N$ si $\\operatorname{mcd}(c,N)=1$, $a-1$ es múltiplo de todos los primos que dividen a $N$, y de 4 si $N$ lo es (Hull-Dobell). Con tres salidas seguidas se despeja $a=(x_3-x_2)(x_2-x_1)^{-1}$.

**Blum-Blum-Shub.** $N=pq$ con $p\\equiv q\\equiv3\\pmod4$. Predecir sus bits es tan difícil como factorizar $N$, pero es muy lento.

**RC4.** Baraja con la clave los 256 bytes de $S$ y luego, en cada paso, intercambia dos y devuelve un tercero.

**ChaCha20.** Mezcla constantes, clave, contador y *nonce* con sumas, XOR y rotaciones de 32 bits, y suma al final el estado inicial.

**Pruebas.** En $n$ bits, que unos y ceros difieran en menos de $10\\sqrt n$ y que las parejas 00 disten de $n/4$ menos de $10\\sqrt n$. Pasarlas es necesario, no suficiente: RC4 las pasa.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La congruencia $x_{i+1}=17x_i+43\\bmod101$ con $x_0=27$ da $x_1=98$, $x_2=93$ y $x_3=8$. Quien ve esas tres salidas calcula $a=(8-93)\\cdot(93-98)^{-1}=(-85)(-5)^{-1}\\equiv17\\pmod{101}$ y $c=98-17\\cdot27\\equiv43$: ya predice todas las siguientes.

En Blum-Blum-Shub con $N=209=11\\cdot19$ y semilla 3 salen 9, 81, 82, 36, 42… y los bits son sus paridades: 1, 1, 0, 0, 0…

RC4 con la clave «Key» empieza por \`eb 9f 77 81\`; sumado a «Plaintext» da \`bbf316e8d940af0ad3\`, uno de los vectores de prueba habituales.`,
  },
]

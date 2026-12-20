import type { ToolSection } from "../registry.ts"

export const fittsHickContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Reúne los modelos cuantitativos de la interacción persona-máquina:

- **Ley de Fitts**: el tiempo que se tarda en alcanzar un objetivo con el puntero según su distancia y su tamaño, con el índice de dificultad y la capacidad de transmisión (*throughput*).
- **Ley de Hick-Hyman**: el tiempo de decisión al elegir entre varias opciones, equiprobables o con probabilidades.
- **Ley de la práctica**: cómo baja el tiempo de una tarea al repetirla.
- **KLM-GOMS**: la estimación del tiempo de una tarea de un usuario experto sumando operadores (teclas, apuntar, pensar…).
- Un **experimento** en la propia página que mide *tus* tiempos, ajusta tu recta de Fitts y calcula tu throughput. No se envía nada: todo ocurre en tu navegador.`,
  },
  {
    title: "Fórmulas",
    body: `**Fitts.** Con $D$ la distancia al centro del objetivo y $W$ su anchura en la dirección del movimiento:

$$ID=\\log_2\\!\\left(\\frac{D}{W}+1\\right)\\ \\text{bits},\\qquad MT=a+b\\cdot ID,\\qquad TP=\\frac{ID}{MT}.$$

La herramienta también ofrece la forma original, $\\log_2(2D/W)$, y la de Welford, $\\log_2(D/W+0{,}5)$. Las constantes $a$ (ms) y $b$ (ms/bit) dependen del dispositivo y de la persona: se obtienen por regresión.

**Hick.** Con $n$ opciones equiprobables, $T=a+b\\log_2(n+1)$. Con probabilidades $p_i$:

$$T=a+b\\,H,\\qquad H=\\sum_i p_i\\log_2\\!\\left(\\frac{1}{p_i}+1\\right)$$

(la versión de Hick-Hyman usa la entropía $\\sum_i p_i\\log_2(1/p_i)$, que también se muestra).

**Práctica.** $T_n=T_1\\,n^{-\\alpha}$, de donde se necesitan $n=(T_1/T)^{1/\\alpha}$ ensayos para bajar a $T$.

**KLM.** Tiempo total = suma de los operadores: $K$ pulsar una tecla (0,28 s de media), $P$ apuntar con el ratón (1,10 s), $H$ cambiar de mano (0,40 s), $M$ preparación mental (1,35 s), $B$ pulsar o soltar el botón (0,10 s), $BB$ un clic (0,20 s) y $R(t)$ la espera del sistema.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un botón de $W=32$ px a $D=256$ px: $ID=\\log_2(256/32+1)=\\log_2 9\\approx 3{,}17$ bits. Con $a=50$ ms y $b=150$ ms/bit, $MT=50+150\\cdot 3{,}17\\approx 525$ ms y el throughput es $3{,}17/0{,}525\\approx 6{,}0$ bits/s. Si el botón mide el doble, $ID$ baja a $\\log_2 5\\approx 2{,}32$ y el tiempo a $398$ ms: **ampliar el objetivo ahorra casi un bit**.

Un menú de 7 opciones equiprobables cuesta $\\log_2 8=3$ bits de decisión; con 15, $4$ bits: duplicar las opciones añade solo un bit, no el doble de tiempo.

En KLM, seleccionar con el ratón un campo de texto y escribir en él 12 caracteres (cambiar de mano, apuntar, clic, volver al teclado, pensar y teclear) es $H\\,P\\,BB\\,H\\,M\\,12K$, que da $0{,}4+1{,}1+0{,}2+0{,}4+1{,}35+12\\cdot 0{,}28=6{,}81$ s con tecleo medio. La colocación de los $M$ sigue reglas (uno antes de cada unidad de la tarea, ninguno entre operadores que forman un bloque), que aquí aplicas tú al escribir la secuencia.`,
  },
]

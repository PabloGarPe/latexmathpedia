import type { ToolSection } from "../registry.ts"

export const enigmaContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula la **Enigma I**, la del ejército alemán: tres rotores elegidos entre cinco, reflector B o C, posición de los anillos, posición inicial y panel de conexiones. Da el texto cifrado y, para cada letra, las ventanas de los rotores y el **camino completo** que recorre la corriente. Con la misma configuración, cifrar el texto cifrado devuelve el original.`,
  },
  {
    title: "Cómo funciona",
    body: `Al pulsar una tecla los rotores avanzan **antes** de cifrar: el derecho siempre, y los otros cuando el de su derecha llega a su muesca (el central tiene además el famoso *doble paso*). Después la letra atraviesa el panel, los tres rotores de derecha a izquierda, el reflector, los rotores de vuelta y otra vez el panel.

Si $P$ es el panel, $R$ los tres rotores y $U$ el reflector, cada letra se cifra con $P^{-1}R^{-1}\\,U\\,R\\,P$. Como $U$ es una involución sin puntos fijos, la composición también lo es: la máquina **se descifra a sí misma** y **ninguna letra se cifra en sí misma**.

**Claves.** Hay $5\\cdot4\\cdot3=60$ órdenes de rotores, $26^3=17\\,576$ posiciones y, con 10 cables, $\\frac{26!}{6!\\,10!\\,2^{10}}=150\\,738\\,274\\,937\\,250$ formas de conectar el panel: en total, cerca de $1{,}6\\cdot10^{20}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los rotores I, II y III, el reflector B, los anillos y las ventanas en AAA y el panel vacío, escribir AAAAA da \`BDZGO\`: la misma letra se cifra cada vez de una forma, y nunca como A.

Para ver el doble paso, pon la posición inicial en ADU. Las ventanas pasan por ADV, AEW y BFX: en la tercera pulsación avanzan a la vez los tres rotores.

Los criptoanalistas aprovecharon que ninguna letra se cifra en sí misma. Si se sospecha que el mensaje contiene «WETTER», se desliza la palabra bajo el cifrado y se descartan las posiciones donde alguna letra coincide.`,
  },
]

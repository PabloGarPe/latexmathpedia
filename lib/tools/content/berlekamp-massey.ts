import type { ToolSection } from "../registry.ts"

export const berlekampMasseyContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una secuencia de bits, encuentra con el **algoritmo de Berlekamp-Massey** el **LFSR más corto** que la genera: cuántas celdas tiene (la **complejidad lineal**) y su polinomio conector. Enseña qué hace con cada bit y dibuja el perfil de complejidad.

También genera la secuencia combinando varios registros (**Geffe**, **shrinking** y **alternating step**), para ver cuánto sube la complejidad.`,
  },
  {
    title: "Cómo funciona",
    body: `El algoritmo guarda el registro que explica los bits leídos y predice el siguiente. Si acierta (**discrepancia** 0), sigue. Si falla, corrige el conector sumándole una versión desplazada del último que falló antes de alargarse, y alarga el registro a $k+1-L$ celdas cuando $2L\\le k$, con $k$ los bits ya leídos.

Si la complejidad es $L$ y se conocen al menos $2L$ bits seguidos, el registro es único y predice todos los demás. Es el **ataque con texto en claro conocido** a un cifrado que use un solo LFSR: $K=M\\oplus C$ da los bits de la clave.

**Combinar registros** con una función no lineal sube la complejidad. Con longitudes primas entre sí y conectores primitivos, el generador de Geffe $x_1x_2\\oplus x_2x_3\\oplus x_3$ llega a $L_1L_2+L_2L_3+L_3$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `De la secuencia \`11001000\` sale $L=4$ y $f(x)=x^4+x+1$: cada bit es la suma del anterior y del de cuatro puestos atrás. Con el método del sistema lineal, los bits 5.º a 8.º dan cuatro ecuaciones

$$x_t=c_1x_{t-1}+c_2x_{t-2}+c_3x_{t-3}+c_4x_{t-4}$$

cuya única solución es $c_1=c_4=1$, $c_2=c_3=0$. Con ocho bits ya se conocen los quince del período.

El generador de Geffe con registros de 2, 3 y 5 celdas llega a $2\\cdot3+3\\cdot5+5=26$, frente a las 10 celdas que tiene en total. Aun así es débil: su salida coincide con la del primer registro 3 de cada 4 veces.`,
  },
]

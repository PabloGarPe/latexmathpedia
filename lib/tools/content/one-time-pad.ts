import type { ToolSection } from "../registry.ts"

export const oneTimePadContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja con el **one time pad** (OTP), el cifrado de Vernam $C=M\\oplus K$, desde cuatro puntos de vista:

- **Secreto perfecto:** con las probabilidades que des para los mensajes y las claves, calcula $P(M,C)$ y $P(M\\mid C)$ y dice si ver el cifrado enseña algo.
- **Cifrar** un mensaje byte a byte.
- **Usar la clave dos veces:** qué obtiene quien junta los dos cifrados.
- **Alterar el cifrado:** cómo cambiar el mensaje sin conocer la clave.`,
  },
  {
    title: "Cómo funciona",
    body: `Un criptosistema tiene **secreto perfecto** si $P(M=m\\mid C=c)=P(M=m)$ para todo mensaje y todo cifrado posibles. En el OTP

$$P(M=m,\\,C=c)=P(M=m)\\cdot P(K=c\\oplus m),$$

y si la clave es uniforme el segundo factor es constante, de modo que $M$ y $C$ son independientes. El precio es que la clave ha de ser tan larga como el mensaje: **Shannon** demostró que con secreto perfecto $|\\mathcal{K}|\\ge|\\mathcal{M}|$.

**Reutilizar la clave** lo rompe todo: $C_1\\oplus C_2=M_1\\oplus M_2$. Y el OTP es **maleable**: quien conoce $M$ y su posición puede enviar $C\\oplus(M\\oplus M')$, que se descifra como $M'$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un mensaje de un bit con $P(M=1)=0{,}9$ y clave uniforme:

| | $C=0$ | $C=1$ |
|---|---|---|
| $M=0$ | $0{,}05$ | $0{,}05$ |
| $M=1$ | $0{,}45$ | $0{,}45$ |

$P(C=0)=0{,}5$ y $P(M=1\\mid C=0)=0{,}45/0{,}5=0{,}9$: ver el cifrado no cambia nada, hay secreto perfecto aunque los mensajes no sean equiprobables.

Si la clave valiera 0 el 80 % de las veces, $P(M=1\\mid C=1)=0{,}72/0{,}74\\approx0{,}97$: el cifrado ya da información.`,
  },
]

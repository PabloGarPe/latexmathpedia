import type { ToolSection } from "../registry.ts"

export const rsaSignatureContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Firma un mensaje con la clave privada y lo verifica con la pública, de tres formas:

- **Resumir y firmar:** se firma $H(M)$ con SHA-256. Cambiando el mensaje que llega se ve cómo la verificación falla.
- **De libro de texto:** se firma el número $M$ sin más, y se enseñan dos maneras de **falsificar** firmas sin tener la clave.
- **PKCS #1 v1.5:** el formato real, con el relleno byte a byte. Usa dos primos de 384 bits y da la misma firma que OpenSSL.`,
  },
  {
    title: "Cómo funciona",
    body: `La firma es la operación privada de RSA y la verificación, la pública:

$$T=H(M)^d\\bmod N,\\qquad T^e\\bmod N\\overset{?}{=}H(M).$$

**Sin función resumen** hay dos ataques inmediatos:

- Como $M_1^d\\cdot M_2^d=(M_1M_2)^d$, de dos firmas sale la del producto.
- Se elige $T$ al azar y se calcula $M=T^e$. La pareja $(M,T)$ es válida: es una **falsificación existencial**.

**PKCS #1 v1.5.** Antes de elevar a $d$ el resumen se completa hasta el tamaño del módulo: \`00 01 FF … FF 00\`, un identificador de la función resumen y el resumen.

**Firma y MAC.** Un MAC solo lo comprueba quien tiene la clave, que también podría haberlo hecho. La firma la comprueba cualquiera y solo la pudo hacer el dueño de la clave privada: hay **no repudio**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con la clave de $N=55$, $e=3$ y $d=27$, y sin función resumen:

- La firma de $M_1=2$ es $2^{27}\\equiv18$ y la de $M_2=3$, $3^{27}\\equiv42$.
- Su producto es $18\\cdot42=756\\equiv41\\pmod{55}$.
- Y 41 es la firma de $2\\cdot3=6$: $41^3\\equiv6\\pmod{55}$. El firmante nunca firmó el 6.

El otro ataque: se elige $T=20$ y se calcula $20^3\\equiv25$. La pareja $M=25$, $T=20$ pasa la verificación.

Con el resumen de por medio, multiplicar firmas daría la firma de $H(M_1)H(M_2)$, y habría que encontrar un mensaje con justo ese resumen.`,
  },
]

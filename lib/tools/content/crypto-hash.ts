import type { ToolSection } from "../registry.ts"

export const cryptoHashContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula el **resumen** de un texto con MD5, SHA-1, la familia SHA-2 (224, 256, 384 y 512) y SHA-3, y mide cuántos bits cambian al tocar uno del mensaje. Tiene tres vistas más:

- **Merkle-Damgård:** los bloques de SHA-256, el relleno y cada valor intermedio.
- **HMAC:** las dos pasadas, con la clave combinada con \`ipad\` y \`opad\`.
- **Sal:** lo que guarda un servidor cuando dos usuarios tienen la misma contraseña.

Todo se calcula en tu navegador: el texto no se envía a ningún sitio.`,
  },
  {
    title: "Cómo funciona",
    body: `Una función resumen $H$ convierte un mensaje de cualquier longitud en $n$ bits. Se le pide resistencia a **preimagen**, a **segunda preimagen** y a **colisiones**.

**Merkle-Damgård.** El mensaje se completa con un 1, ceros y su longitud hasta llenar bloques, y se encadena una función de compresión:

$$h_0=IV,\\qquad h_i=f(h_{i-1},M_i),\\qquad H(M)=h_t.$$

Si $f$ resiste colisiones, $H$ también. MD5, SHA-1 y SHA-2 se hacen así; SHA-3 usa una esponja.

**HMAC.** Convierte un resumen en un MAC:

$$T=H\\big((k\\oplus\\mathrm{opad})\\,\\|\\,H((k\\oplus\\mathrm{ipad})\\,\\|\\,M)\\big).$$

**Sal.** Se guarda $(s,\\,H(s\\,\\|\\,\\text{contraseña}))$ con una $s$ distinta por usuario, para que no sirvan tablas calculadas de antemano.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$\\text{SHA-256}$ del mensaje vacío es \`e3b0c442 98fc1c14 9afbf4c8 996fb924 27ae41e4 649b934c a495991b 7852b855\`. Se procesa un solo bloque: un byte \`80\` y ceros, porque la longitud es 0.

Un mensaje de 55 bytes cabe en un bloque ($55+1+8=64$), y uno de 56 ya necesita dos.

Si se cambia un solo bit del mensaje, cambia alrededor de la mitad de los bits del resumen: unos 128 de 256.

**Lo que no hace una función resumen:** cifrar. No lleva clave y no se puede deshacer. Tampoco sirve $H(k\\,\\|\\,M)$ como MAC con SHA-256, porque quien conoce el resumen puede continuar la cadena y firmar un mensaje más largo.`,
  },
]

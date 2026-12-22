import type { ToolSection } from "../registry.ts"

export const messageAuthenticationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Tiene dos partes:

- **MAC con un cifrado en bloque.** Calcula la marca de un mensaje con CBC «a secas», **ECBC-MAC**, la **cascada** y **NMAC**, usando AES, y hace el papel de un atacante que intenta **falsificar** otro mensaje sin la clave.
- **Cifrado autenticado.** Cifra y autentica en los tres órdenes posibles, cambia un bit de lo que viaja y enseña qué hace quien lo recibe.`,
  },
  {
    title: "Cómo funciona",
    body: `Un **MAC** es un par de algoritmos: $S(k,M)=T$ y $V(k,M,T)$, que acepta o rechaza. Es seguro si, viendo las marcas de los mensajes que quiera, el atacante no consigue una pareja $(M',T')$ nueva válida.

- **CBC:** se cifra en CBC con vector inicial fijo y la marca es el último bloque. Con mensajes de longitud variable **no es seguro**.
- **ECBC-MAC:** además, ese último bloque se cifra con otra clave.
- **Cascada:** $t_i=E(t_{i-1},M_i)$, con $t_0=k$. Tampoco es segura: se puede seguir la cadena.
- **NMAC:** cierra la cascada con otra clave.

**Combinar con el cifrado.** *Encrypt-then-MAC* (marca del cifrado) es siempre segura si lo son sus piezas. *MAC-then-encrypt* y *encrypt-and-MAC* dependen de cómo se usen.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Extensión en CBC.** Sea $M$ de un solo bloque, con marca $T=E(k,M)$. El mensaje de dos bloques $M\\,\\|\\,(M\\oplus T)$ tiene la misma marca:

$$E(k,\\,E(k,M)\\oplus M\\oplus T)=E(k,\\,T\\oplus M\\oplus T)=E(k,M)=T.$$

El atacante firma un mensaje nuevo con una marca que ya tenía.

**Cambiar 100 por 900.** En CBC sin autenticar, $M_1=D(k,C_1)\\oplus IV$. Si en la posición 7 del primer bloque está el 1 (\`31\`) y se quiere un 9 (\`39\`), basta hacer XOR con \`08\` en el séptimo byte del vector inicial... y ningún otro byte cambia. En la herramienta, el bit 53 del IV es justo ese. Con *encrypt-then-MAC* el cambio se detecta antes de descifrar.`,
  },
]

import type { ToolSection } from "../registry.ts"

export const subnetContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calculadora de **subredes IPv4**: a partir de una dirección y su prefijo da la red, el broadcast, el rango de equipos y la máscara, divide el bloque en subredes iguales o lo reparte con **VLSM**.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\text{red}=\\text{IP}\\ \\wedge\\ \\text{máscara},\\qquad \\text{broadcast}=\\text{red}\\ \\vee\\ \\lnot\\text{máscara}$$

Con prefijo $/p$ quedan $32-p$ bits de equipo: $2^{32-p}$ direcciones y $2^{32-p}-2$ utilizables (se reservan la de red y la de broadcast; en $/31$ y $/32$ no).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $192.168.10.77/26$ la máscara es $255.255.255.192$. Como $77=01\\,001101_2$, los dos primeros bits son de red:

- Red: $192.168.10.64$.
- Broadcast: $192.168.10.127$.
- Equipos: de $.65$ a $.126$, 62 en total.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Redes, para planificar direccionamiento. Con VLSM asigna siempre primero las subredes **más grandes**: así cada bloque queda alineado a su tamaño y no se desperdician huecos.`,
  },
]

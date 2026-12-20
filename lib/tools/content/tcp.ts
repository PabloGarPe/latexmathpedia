import type { ToolSection } from "../registry.ts"

export const tcpContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula el diálogo de una conexión **TCP**: apertura en tres pasos (SYN, SYN+ACK, ACK), intercambio de datos con sus confirmaciones y cierre con FIN en cada sentido, mostrando números de secuencia y de confirmación. El segundo modo reparte un envío en segmentos con **ventana deslizante** y retransmite lo que se pierde.`,
  },
  {
    title: "Fórmulas",
    body: `Los números de secuencia cuentan **bytes**, módulo $2^{32}$. SYN y FIN consumen un número aunque no lleven datos. La confirmación es el **siguiente byte que se espera**:

$$\\text{ACK}=\\text{seq}+\\text{longitud de los datos recibidos}\\quad(+1\\text{ si el segmento lleva SYN o FIN})$$

Con ventana $W$ y segmento de tamaño MSS caben $\\lfloor W/\\text{MSS}\\rfloor$ segmentos sin confirmar. Si falta uno, el receptor solo confirma hasta él, descarta los siguientes y el emisor reenvía desde el perdido.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $X=1000$ e $Y=5000$: A manda SYN con $\\text{seq}=1000$; B responde SYN+ACK con $\\text{seq}=5000$ y $\\text{ACK}=1001$; A confirma con $\\text{seq}=1001$ y $\\text{ACK}=5001$. Si A envía 300 bytes, B confirma con $\\text{ACK}=1301$.

Ventana: 1000 bytes con MSS 200 y ventana 600 son 5 segmentos. Si se pierde el 3.º, en la primera ronda llegan el 1.º y el 2.º (ACK = 400); en la segunda se reenvía el 3.º junto al 4.º y el 5.º y el ACK final es 1000.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de la capa de transporte: rellenar la secuencia de segmentos de una conexión, calcular el ACK que corresponde o contar rondas de una transferencia con pérdidas. Es un modelo sencillo (retroceso a N, sin control de congestión): sirve para el razonamiento de los apuntes, no para predecir el tráfico real.`,
  },
]

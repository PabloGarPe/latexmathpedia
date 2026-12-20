// Programas de ejemplo del simulador del CT (en el lenguaje ensamblador de los apuntes).

export type CtExample = { id: string; label: string; keys: string; source: string }

export const CT_EXAMPLES: CtExample[] = [
  {
    id: "resta",
    label: "Resta de 16 bits (ejercicio del tema V)",
    keys: "",
    source: `; 0AB65h - 072CCh: el resultado es 3899h y los indicadores quedan ZCOS = 0010
ORIGEN 0100h
INICIO inicio
.PILA 10h
.CODIGO
inicio: MOVL r1, 65h
MOVH r1, 0ABh
MOVL r2, 0CCh
MOVH r2, 72h
SUB r0, r1, r2
FIN`,
  },
  {
    id: "maximo",
    label: "Máximo de dos números en memoria",
    keys: "",
    source: `; Guarda en «mayor» el mayor de a y b
ORIGEN 0100h
INICIO inicio
.PILA 10h
.DATOS
a VALOR 5
b VALOR 9
mayor VALOR 0
.CODIGO
inicio: MOVL r3, BYTEBAJO DIRECCION a
MOVH r3, BYTEALTO DIRECCION a
MOV r0, [r3]
MOVL r3, BYTEBAJO DIRECCION b
MOVH r3, BYTEALTO DIRECCION b
MOV r1, [r3]
CMP r0, r1
BRNC guardar        ; sin préstamo: a >= b
MOV r0, r1
guardar: MOVL r3, BYTEBAJO DIRECCION mayor
MOVH r3, BYTEALTO DIRECCION mayor
MOV [r3], r0
FIN`,
  },
  {
    id: "bucle",
    label: "Bucle: suma 5 + 4 + 3 + 2 + 1",
    keys: "",
    source: `; r0 acumula la suma y r1 cuenta hacia atrás
ORIGEN 0100h
INICIO inicio
.PILA 10h
.CODIGO
inicio: MOVL r1, 5
MOVL r0, 0
bucle: ADD r0, r0, r1
DEC r1
BRNZ bucle
FIN`,
  },
  {
    id: "pila",
    label: "Pila y procedimientos (PUSH, POP, CALL, RET)",
    keys: "",
    source: `ORIGEN 0100h
INICIO inicio
.PILA 8
.CODIGO
inicio: MOVL r0, 7
PUSH r0
MOVL r0, 0
CALL doble
POP r2
JMP salir
PROCEDIMIENTO doble
MOVL r3, 2
ADD r3, r3, r3
RET
FINP
salir: NOP
FIN`,
  },
  {
    id: "pantalla",
    label: "Texto en pantalla (rojo sobre verde)",
    keys: "",
    source: `; La pantalla es memoria desde F100h: 15 columnas × 8 filas. Byte alto: fondo (bits 13-11) y color (bits 10-8)
ORIGEN 0100h
INICIO inicio
.PILA 10h
.DATOS
msg VALOR "Hola CT", 0
.CODIGO
inicio: MOVL r6, BYTEBAJO DIRECCION msg
MOVH r6, BYTEALTO DIRECCION msg
MOVL r5, 00h
MOVH r5, 0F1h
MOVH r4, 14h            ; fondo verde (010), letra roja (100)
bucle: MOV r1, [r6]
CMP r1, r0
BRZ salir
OR r1, r1, r4
MOV [r5], r1
INC r5
INC r6
JMP bucle
salir: NOP
FIN`,
  },
  {
    id: "teclado",
    label: "Teclado con interrupciones",
    keys: "Hi",
    source: `; La rutina del vector 5 lee la tecla de F000h y la escribe en pantalla; la espera la ocupa el bucle de r4
ORIGEN 0100h
INICIO inicio
.PILA 10h
.CODIGO
inicio: MOVL r0, BYTEBAJO DIRECCION rutina
MOVH r0, BYTEALTO DIRECCION rutina
MOVL r1, 05h
MOVH r1, 00h
MOV [r1], r0            ; vector de interrupción 5
MOVL r5, 00h
MOVH r5, 0F1h
MOVH r6, 14h
MOVL r4, 20h
STI
espera: DEC r4
BRNZ espera
JMP salir
rutina: MOVL r2, 00h
MOVH r2, 0F0h
MOV r3, [r2]            ; leer la tecla la saca del buffer
OR r3, r3, r6
MOV [r5], r3
INC r5
IRET
salir: NOP
FIN`,
  },
]

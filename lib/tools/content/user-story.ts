import type { ToolSection } from "../registry.ts"

export const userStoryContent: ToolSection[] = [
  {
    title: "Qué comprueba",
    body: `Revisa una **historia de usuario** y sus criterios de aceptación: si tiene el formato «Como <rol>, quiero <acción> para <beneficio>», si hay **conjunciones** (y, o, también, pero) o **palabras genéricas** (información, gestionar, rápido…) que delatan una historia demasiado grande, y qué **patrones de división** conviene probar.`,
  },
  {
    title: "Cómo dividir",
    body: `Una historia debe cumplir **INVEST** (independiente, negociable, valiosa, estimable, pequeña y comprobable). Los patrones de división se prueban en orden: pasos de un *workflow*, operaciones (alta, baja, modificación), variaciones en las reglas de negocio, en los datos o en la interfaz, esfuerzo importante, simple/compleja, retrasar el rendimiento y, como último recurso, un *spike* de investigación. Después se evalúa la división: historias de tamaño parecido, ninguna de más de $\\tfrac16$ de la velocidad, alguna con valor temprano y sin desperdicio.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `«Como tesorero, quiero gestionar la información de los recibos y enviarlos al banco» tiene la palabra genérica *gestionar*, otra imprecisa (*información*) y una conjunción (*y*) que junta dos acciones. Se divide por **operaciones** (crear, modificar, eliminar recibo) y se separa el envío al banco como historia propia.`,
  },
]

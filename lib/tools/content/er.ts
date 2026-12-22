import type { ToolSection } from "../registry.ts"

export const erContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Traduce un modelo **entidad-relación** que escribes (entidades, entidades débiles y relaciones con su cardinalidad) a un **esquema relacional**: tablas, claves primarias y foráneas y el \`CREATE TABLE\` en SQL, explicando la regla aplicada a cada relación.`,
  },
  {
    title: "Reglas de paso a tablas",
    body: `Cada **entidad** es una tabla con su clave primaria. Una **entidad débil** es una tabla cuya clave primaria es la de su propietaria más su clave parcial, con una clave foránea a la propietaria. Una relación **N:M** (o de grado 3 o más) es una tabla cuya clave primaria reúne las claves de los participantes y que lleva sus atributos. Una relación **1:N** no necesita tabla: la clave foránea va en la entidad del lado N, y es NOT NULL si la participación es total. En una **1:1** la clave foránea (con UNIQUE) va en la entidad con participación total, o en cualquiera si ninguna lo es.

La cardinalidad se escribe junto a cada entidad como el **máximo**: \`relacion Adscrita(Asignatura N, Departamento 1)\` significa que muchas asignaturas pertenecen a un departamento.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`Matricula(Alumno N, Asignatura N; nota)\` es N:M y da la tabla \`Matricula(dni, codigo, nota)\` con clave primaria \`(dni, codigo)\` y dos claves foráneas. \`Adscrita(Asignatura N!, Departamento 1)\` añade a \`Asignatura\` la columna \`id\` (clave foránea a \`Departamento\`, NOT NULL por el \`!\`).`,
  },
]

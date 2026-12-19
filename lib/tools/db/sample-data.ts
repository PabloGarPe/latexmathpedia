// Bases de ejemplo que comparten la zona de pruebas SQL y el evaluador de álgebra relacional. Son las
// clásicas de los libros de texto (empleados y departamentos, alumnos y matrículas, proveedores y piezas).

export type Cell = string | number | null
export type Relation = { name: string; columns: string[]; rows: Cell[][] }
export type SampleDb = { id: string; label: string; description: string; relations: Relation[] }

export const SAMPLE_DBS: SampleDb[] = [
  {
    id: "empresa",
    label: "Empresa: empleados y departamentos",
    description: "Empleado(dni, nombre, salario, cod_dep, jefe) y Departamento(cod, nombre, ciudad).",
    relations: [
      {
        name: "Departamento",
        columns: ["cod", "nombre", "ciudad"],
        rows: [
          [1, "Ventas", "Madrid"],
          [2, "Informática", "Oviedo"],
          [3, "Personal", "Madrid"],
          [4, "I+D", "Gijón"],
        ],
      },
      {
        name: "Empleado",
        columns: ["dni", "nombre", "salario", "cod_dep", "jefe"],
        rows: [
          ["111A", "Ana", 3200, 2, null],
          ["222B", "Luis", 2100, 2, "111A"],
          ["333C", "Marta", 2800, 1, null],
          ["444D", "Pablo", 1900, 1, "333C"],
          ["555E", "Sara", 2500, 3, null],
          ["666F", "Iván", 2100, 2, "111A"],
          ["777G", "Elena", 3500, 4, null],
        ],
      },
    ],
  },
  {
    id: "universidad",
    label: "Universidad: alumnos, asignaturas y matrículas",
    description: "Alumno(id, nombre, curso), Asignatura(cod, nombre, creditos) y Matricula(id_alumno, cod_asig, nota).",
    relations: [
      {
        name: "Alumno",
        columns: ["id", "nombre", "curso"],
        rows: [
          [1, "Carlos", 2],
          [2, "Lucía", 1],
          [3, "Diego", 2],
          [4, "Noa", 3],
          [5, "Hugo", 1],
        ],
      },
      {
        name: "Asignatura",
        columns: ["cod", "nombre", "creditos"],
        rows: [
          ["BD", "Bases de Datos", 6],
          ["SO", "Sistemas Operativos", 6],
          ["AL", "Álgebra", 9],
          ["PR", "Programación", 6],
        ],
      },
      {
        name: "Matricula",
        columns: ["id_alumno", "cod_asig", "nota"],
        rows: [
          [1, "BD", 7.5],
          [1, "SO", 5],
          [2, "AL", 8],
          [2, "PR", 9.5],
          [3, "BD", 4],
          [3, "AL", 6.5],
          [4, "SO", 8.5],
          [4, "BD", 9],
          [5, "PR", null],
        ],
      },
    ],
  },
  {
    id: "proveedores",
    label: "Proveedores y piezas (Date)",
    description: "S(sn, nombre, estado, ciudad), P(pn, nombre, color, peso, ciudad) y SP(sn, pn, cantidad).",
    relations: [
      {
        name: "S",
        columns: ["sn", "nombre", "estado", "ciudad"],
        rows: [
          ["S1", "Smith", 20, "Londres"],
          ["S2", "Jones", 10, "París"],
          ["S3", "Blake", 30, "París"],
          ["S4", "Clark", 20, "Londres"],
          ["S5", "Adams", 30, "Atenas"],
        ],
      },
      {
        name: "P",
        columns: ["pn", "nombre", "color", "peso", "ciudad"],
        rows: [
          ["P1", "Tuerca", "Rojo", 12, "Londres"],
          ["P2", "Perno", "Verde", 17, "París"],
          ["P3", "Tornillo", "Azul", 17, "Roma"],
          ["P4", "Tornillo", "Rojo", 14, "Londres"],
          ["P5", "Leva", "Azul", 12, "París"],
          ["P6", "Engranaje", "Rojo", 19, "Londres"],
        ],
      },
      {
        name: "SP",
        columns: ["sn", "pn", "cantidad"],
        rows: [
          ["S1", "P1", 300],
          ["S1", "P2", 200],
          ["S1", "P3", 400],
          ["S1", "P4", 200],
          ["S1", "P5", 100],
          ["S1", "P6", 100],
          ["S2", "P1", 300],
          ["S2", "P2", 400],
          ["S3", "P2", 200],
          ["S4", "P2", 200],
          ["S4", "P4", 300],
          ["S4", "P5", 400],
        ],
      },
    ],
  },
]

export const DEFAULT_DB = "empresa"
export const getSampleDb = (id: string): SampleDb => SAMPLE_DBS.find((db) => db.id === id) ?? SAMPLE_DBS[0]

const quote = (value: Cell) => (value == null ? "NULL" : typeof value === "number" ? String(value) : `'${value.replace(/'/g, "''")}'`)
const columnType = (relation: Relation, index: number) => {
  const values = relation.rows.map((row) => row[index]).filter((v) => v != null)
  return values.length > 0 && values.every((v) => typeof v === "number") ? (values.every((v) => Number.isInteger(v)) ? "INTEGER" : "REAL") : "TEXT"
}

// Guion SQL que crea y rellena las relaciones de una base de ejemplo.
export function sampleScript(db: SampleDb): string {
  return db.relations
    .map((relation) => {
      const columns = relation.columns.map((name, i) => `"${name}" ${columnType(relation, i)}`).join(", ")
      const rows = relation.rows.map((row) => `(${row.map(quote).join(", ")})`).join(",\n  ")
      return `CREATE TABLE "${relation.name}" (${columns});\nINSERT INTO "${relation.name}" VALUES\n  ${rows};`
    })
    .join("\n")
}

// Consulta con la que arranca la zona de pruebas SQL en cada base.
export const DEFAULT_QUERIES: Record<string, string> = {
  empresa:
    "SELECT d.nombre AS departamento, COUNT(*) AS empleados, ROUND(AVG(e.salario), 1) AS salario_medio\nFROM Empleado e JOIN Departamento d ON e.cod_dep = d.cod\nGROUP BY d.nombre\nORDER BY empleados DESC;",
  universidad:
    "SELECT a.nombre, ROUND(AVG(m.nota), 2) AS nota_media, COUNT(*) AS asignaturas\nFROM Alumno a JOIN Matricula m ON m.id_alumno = a.id\nGROUP BY a.id\nHAVING COUNT(*) > 1\nORDER BY nota_media DESC;",
  proveedores:
    "SELECT s.nombre, SUM(sp.cantidad) AS piezas\nFROM S s JOIN SP sp ON sp.sn = s.sn\nGROUP BY s.sn\nORDER BY piezas DESC;",
}
export const defaultQuery = (id: string) => DEFAULT_QUERIES[getSampleDb(id).id]

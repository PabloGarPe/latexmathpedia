import type { ToolSection } from "../registry.ts"

export const sqlPlaygroundContent: ToolSection[] = [
  {
    title: "Qué es",
    body: `Una **zona de pruebas de SQL** con **SQLite ejecutándose en tu navegador** (WebAssembly): eliges una base de ejemplo (empleados y departamentos, alumnos y matrículas, proveedores y piezas), escribes consultas y ves el resultado al momento. No se envía nada a ningún servidor: lo que modifiques no se guarda y desaparece al recargar.`,
  },
  {
    title: "Qué puedes probar",
    body: `- Consultas con \`SELECT\`, \`WHERE\`, \`ORDER BY\`, \`GROUP BY\` y \`HAVING\`.
- Reuniones (\`JOIN\`, \`LEFT JOIN\`, \`NATURAL JOIN\`), subconsultas y operaciones de conjuntos (\`UNION\`, \`INTERSECT\`, \`EXCEPT\`).
- Funciones de agregación (\`COUNT\`, \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\`) y de ventana.
- Sentencias que cambian datos (\`INSERT\`, \`UPDATE\`, \`DELETE\`, \`CREATE TABLE\`) y vistas: la base se recupera con **Restablecer la base**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con la base de la empresa, «número de empleados y salario medio por departamento»:

\`SELECT d.nombre, COUNT(*) AS empleados, AVG(e.salario) FROM Empleado e JOIN Departamento d ON e.cod_dep = d.cod GROUP BY d.nombre;\`

Los resultados de la herramienta de **álgebra relacional** se pueden abrir aquí con el enlace «Probarla en la zona de pruebas SQL».`,
  },
  {
    title: "Límites",
    body: `- Es **SQLite**, no otro gestor: los tipos son flexibles y algunas funciones y la sintaxis de \`RIGHT JOIN\`/\`FULL JOIN\` o \`ALTER TABLE\` varían respecto a MySQL, PostgreSQL u Oracle.
- Si una consulta tarda más de 5 segundos (por ejemplo, una consulta recursiva sin fin) se cancela y la base vuelve a su estado inicial.
- Se muestran las primeras 500 filas de cada resultado.`,
  },
]

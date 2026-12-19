import type { ToolSection } from "../registry.ts"

export const relationalAlgebraContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Evalúa una expresión del **álgebra relacional** sobre una base de ejemplo (que puedes consultar debajo del resultado): **selección** $\\sigma$, **proyección** $\\pi$, **producto** $\\times$, **reunión** $\\bowtie$ (natural y $\\theta$), **unión** $\\cup$, **intersección** $\\cap$, **diferencia** $-$, **renombrado** $\\rho$ y **asignación** $\\leftarrow$. Enseña el **resultado intermedio de cada operador** y la **consulta SQL equivalente**, que se puede probar en la zona de pruebas SQL.`,
  },
  {
    title: "Cómo se escribe",
    body: `- \`σ[salario > 2000 ∧ cod_dep = 2](Empleado)\`: selección con \`∧\` (también \`and\`), \`∨\` (\`or\`), \`¬\` (\`not\`) y comparaciones \`= ≠ < ≤ > ≥\` (también \`<>\`, \`<=\`, \`>=\`). Los textos van entre comillas simples.
- \`π[nombre, salario](R)\`: proyección; \`R.atributo\` desambigua.
- \`R × S\` producto, \`R ⋈ S\` reunión natural (iguala los atributos con el mismo nombre) y \`R ⋈[a = b] S\` reunión $\\theta$.
- \`R ∪ S\`, \`R ∩ S\`, \`R − S\`: las dos relaciones deben tener el mismo número de atributos.
- \`ρ[E](R)\` da a la relación el nombre \`E\` (para unir una relación consigo misma); \`ρ[viejo->nuevo, …](R)\` renombra atributos; \`ρ[S(a, b)](R)\` renombra todo.
- \`T ← expresión\` guarda un resultado para las líneas siguientes; la última línea es lo que se calcula.
- Los operadores también se pueden escribir con letras: \`sigma\`, \`pi\`, \`rho\`, \`join\`, \`cross\`, \`union\`, \`intersect\`, \`minus\`.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `«Nombre y salario de los empleados del departamento 2 que cobran más de 2000»: $\\pi_{\\text{nombre, salario}}\\big(\\sigma_{\\text{salario}>2000\\ \\wedge\\ \\text{cod\\_dep}=2}(\\text{Empleado})\\big)$. En SQL: \`SELECT DISTINCT nombre, salario FROM Empleado WHERE salario > 2000 AND cod_dep = 2\`.`,
  },
  {
    title: "Semántica",
    body: `Las relaciones son **conjuntos**: no tienen filas repetidas, por eso la proyección y la reunión natural quitan duplicados (y la traducción a SQL lleva \`DISTINCT\`). Una comparación con \`NULL\` no se cumple nunca, igual que en SQL. Las expresiones evaluadas se han contrastado con SQLite.`,
  },
]

# Prompt para generar una chuleta con Claude

Pega este prompt en Claude y adjunta el `.tex` (mejor) o el PDF de los apuntes del tema. Copia el JSON que
devuelva en **Admin → Importar chuleta → pestaña JSON** (o en «Importar chuleta» de la ficha de la asignatura,
con el modo edición activado). Antes de publicarla, léela en la pestaña «Vista previa»: el prompt reduce los
errores, no los elimina.

El formato exacto es [`cheatsheet-import.schema.json`](./cheatsheet-import.schema.json).

---

## Prompt

Eres un profesor universitario que prepara una chuleta de repaso para estudiantes. Te adjunto los apuntes de un
tema (`.tex` o PDF). Devuelve **solo un objeto JSON** (sin texto antes ni después, y sin bloque de código si
puedes) con el formato de abajo.

### Qué incluir

Una chuleta **no es un resumen de la teoría**: es lo que se mira un momento cuando ya se ha estudiado. Lleva solo:

- **Definiciones** importantes, en una o dos frases.
- **Resultados**: teoremas, proposiciones y lemas, solo el enunciado con sus hipótesis. Si hay muchos, los
  fundamentales; los que son consecuencia inmediata de otro o paso intermedio de una demostración, fuera.
- **Fórmulas** que hay que saberse. Varias parecidas van juntas en una tabla.

Ordena las secciones como los apuntes y junta en un bloque lo que se consulta a la vez (por ejemplo, los tipos de
elementos de un anillo). Cada bloque se entiende sin leer el resto. Usa la misma notación que los apuntes.

### Lo que no hay que hacer

- **Nada de demostraciones**, ni completas ni su idea.
- **Nada de ejemplos, ejercicios resueltos, procedimientos ni notas.** La única excepción es un ejemplo que sea
  fundamental en la asignatura y se use como un resultado más (como la función de Thomae en Análisis II).
- Ni motivación, ni interpretaciones, ni historia.
- **No inventes nada.** Todo lo que pongas tiene que estar en los apuntes, aunque sepas que es cierto. Si algo de
  los apuntes parece una errata, no lo pongas mal en la chuleta: dímelo antes del JSON.
- No repitas contenido entre secciones.

### Longitud

- Entre **3 y 6 secciones** y **de 10 a 25 bloques en total**. Un tema muy largo puede llegar a 8 secciones y 40
  bloques (máximo duro: 20 secciones y 30 bloques por sección).
- Cada bloque, **menos de 350 caracteres** si se puede (máximo duro: 2000). Títulos de chuleta y de sección, menos
  de 120 caracteres. Descripción, una frase (máximo duro: 500).
- Impresa, **una o dos caras** de folio.

### Formato de los textos

- Los textos (`content`, `title`, `description`) son **Markdown con LaTeX**: `$…$` en línea y `$$…$$` en bloque.
  Listas con `-` o `1.`; negrita con `**…**`. Nada de HTML ni de imágenes.
- **En JSON las barras invertidas se escriben dobles**: la fórmula `\frac{a}{b}` se escribe `"$\\frac{a}{b}$"`, y
  `\begin{cases}` se escribe `\\begin{cases}`. Los saltos de línea dentro de un texto son `\n`.
- Usa los mismos comandos de LaTeX que los apuntes. Evita paquetes raros: se pinta con KaTeX (no soporta
  `\newcommand` definido en el preámbulo: expándelo).
- Impresa va a tres columnas estrechas: una fórmula en bloque no debe pasar de unos 35 símbolos (si no, sale
  cortada). Parte las largas en varias `$$…$$` y usa tablas de tres o cuatro columnas como mucho. Dentro de una tabla, el valor absoluto es `\lvert x\rvert`, no `|x|`.

### Tipos de bloque

| `type`       | Para qué                                       |
| ------------ | ---------------------------------------------- |
| `definition` | Definiciones (`title` = el concepto)           |
| `theorem`    | Teoremas, proposiciones y propiedades          |
| `formula`    | Fórmulas que hay que saberse                   |
| `example`    | Solo un ejemplo fundamental (tipo Thomae)      |

El formato admite también `procedure` y `note`, pero en estas chuletas no se usan.

### Tema y asignatura

- Indica en `title` el tema de forma reconocible (por ejemplo «Tema 3 · Variables aleatorias discretas»).
- **Indica a qué tema pertenecen los apuntes**: dime en una línea, antes del JSON, el número y nombre del tema
  que has identificado (así puedo elegir el tema correcto al importar). Si el apunte mezcla varios temas, di
  cuáles y genera una chuleta por tema.
- No pongas `subjectId` ni `subjectUnitId`: los elijo al importar.

### Formato de salida

```json
{
  "title": "Tema 3 · Variables aleatorias discretas",
  "description": "Definiciones, esperanza y varianza, y las distribuciones discretas más usadas.",
  "accessLevel": "REGISTERED",
  "sections": [
    {
      "title": "Distribución binomial",
      "blocks": [
        {
          "type": "definition",
          "title": "Binomial B(n, p)",
          "content": "Número de éxitos en $n$ pruebas independientes con probabilidad de éxito $p$."
        },
        {
          "type": "formula",
          "title": "Probabilidad, media y varianza",
          "content": "$$P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k}$$\n$$E[X]=np,\\quad \\operatorname{Var}(X)=np(1-p)$$"
        },
        {
          "type": "theorem",
          "title": "Aproximación de Poisson",
          "content": "Si $n\\to\\infty$ y $np\\to\\lambda$, entonces $P(X=k)\\to e^{-\\lambda}\\frac{\\lambda^k}{k!}$."
        }
      ]
    }
  ]
}
```

Antes de responder, comprueba que: el JSON es válido; cada `type` es uno de los de la tabla; no hay ningún bloque
vacío; ningún texto pasa de los límites; no se ha colado ninguna demostración ni ningún ejemplo corriente; y todo lo
que has escrito está en los apuntes.

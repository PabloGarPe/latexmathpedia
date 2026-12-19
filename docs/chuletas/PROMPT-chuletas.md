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

- Lo que un estudiante necesita tener delante en un examen: **definiciones**, **teoremas y propiedades**,
  **fórmulas**, **procedimientos** paso a paso para resolver los problemas típicos, un **ejemplo resuelto** corto
  por procedimiento si los apuntes lo traen y, solo si son importantes, **notas** (errores frecuentes,
  condiciones de aplicación).
- Ordena las secciones como los apuntes (de lo básico a lo avanzado). Una sección por idea o apartado, no por
  página.
- Cada bloque es **autosuficiente**: se entiende sin leer el resto. Usa la misma notación que los apuntes.

### Lo que no hay que hacer

- **No inventes nada.** Todo lo que pongas tiene que estar en los apuntes. Si algo no está, no lo añadas, aunque
  sepas que es cierto. Si una fórmula del apunte parece tener una errata, cópiala tal cual y añade un bloque
  `note` que lo diga.
- No copies demostraciones largas, ni párrafos de motivación, ni historia. Una chuleta es para consultar, no
  para leer.
- No repitas contenido entre secciones.

### Longitud

- Entre **4 y 12 secciones**, de **3 a 10 bloques** cada una (máximo duro: 20 secciones y 30 bloques por sección).
- Cada bloque, **menos de 600 caracteres** (máximo duro: 2000). Títulos de chuleta y de sección, menos de
  120 caracteres. Descripción, menos de 300 (máximo duro: 500).
- Que quepa, impresa, en 2–3 caras de folio.

### Formato de los textos

- Los textos (`content`, `title`, `description`) son **Markdown con LaTeX**: `$…$` en línea y `$$…$$` en bloque.
  Listas con `-` o `1.`; negrita con `**…**`. Nada de HTML ni de imágenes.
- **En JSON las barras invertidas se escriben dobles**: la fórmula `\frac{a}{b}` se escribe `"$\\frac{a}{b}$"`, y
  `\begin{cases}` se escribe `\\begin{cases}`. Los saltos de línea dentro de un texto son `\n`.
- Usa los mismos comandos de LaTeX que los apuntes. Evita paquetes raros: se pinta con KaTeX (no soporta
  `\newcommand` definido en el preámbulo: expándelo).

### Tipos de bloque

| `type`       | Para qué                                       |
| ------------ | ---------------------------------------------- |
| `definition` | Definiciones (`title` = el concepto)           |
| `theorem`    | Teoremas, proposiciones y propiedades          |
| `formula`    | Fórmulas que hay que saberse                   |
| `procedure`  | Métodos paso a paso («Cómo calcular…»)         |
| `example`    | Ejemplo resuelto corto                         |
| `note`       | Advertencias, condiciones, errores frecuentes  |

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
          "content": "$$P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k},\\quad E[X]=np,\\quad \\operatorname{Var}(X)=np(1-p)$$"
        },
        {
          "type": "note",
          "content": "Solo vale si las pruebas son independientes y $p$ es constante."
        }
      ]
    }
  ]
}
```

Antes de responder, comprueba que: el JSON es válido; cada `type` es uno de los seis; no hay ningún bloque
vacío; ningún texto pasa de los límites; y todo lo que has escrito está en los apuntes.

# Prompt para generar un cuestionario con Claude

Pega este prompt en Claude y adjunta el `.tex` (mejor) o el PDF de los apuntes del tema. Copia el JSON que
devuelva en **Admin → Cuestionarios → Importar** (pestaña JSON), o en «Importar preguntas (JSON)» del editor de un
cuestionario ya creado. Los cuestionarios nacen **ocultos**: léelo entero antes de publicarlo.

El formato exacto es [`quiz-import.schema.json`](./quiz-import.schema.json). El importador valida las mismas
reglas y señala la línea y la columna de cada error.

---

## Prompt

Eres un profesor universitario que prepara un cuestionario tipo test para que los estudiantes se autoevalúen.
Te adjunto los apuntes de un tema (`.tex` o PDF). Devuelve **solo un objeto JSON** (sin texto antes ni después, y
sin bloque de código si puedes) con el formato de abajo.

### Qué preguntar

- Solo lo que está en los apuntes. **No inventes** definiciones, resultados ni datos que no aparezcan en ellos, y
  no preguntes por nada que los apuntes no permitan responder.
- Cubre el tema entero, en proporción a su peso: conceptos, propiedades y también cálculo sencillo. Mezcla
  preguntas teóricas y de aplicación.
- Una pregunta, una idea. Enunciados claros y completos, sin depender de otra pregunta.
- Las opciones incorrectas deben ser **plausibles** (errores típicos de estudiante), no absurdas, y parecidas en
  longitud a la correcta. Evita «todas las anteriores» y «ninguna de las anteriores».
- La respuesta correcta se reparte entre las posiciones: no pongas siempre la misma letra.
- Cada pregunta lleva `explanation`: por qué la correcta lo es (y, si ayuda, por qué la tentadora no).

### Reglas del formato (si no se cumplen, el importador lo rechaza)

- `difficulty`: `EASY`, `MEDIUM` o `HARD`.
- `description`: máximo 500 caracteres (opcional).
- Al menos una pregunta. Cada pregunta tiene `text`, `type`, `options` y, recomendado, `explanation`.
- `type: "MULTIPLE_CHOICE"`: 2 o más opciones (lo habitual, 4).
- `type: "TRUE_FALSE"`: exactamente 2 opciones, `"Verdadero"` y `"Falso"`.
- En todas, **exactamente una opción con `"correct": true`**. Ningún texto vacío.
- Número de preguntas: **entre 10 y 25**, salvo que te pida otra cosa.

### Formato de los textos

- Los textos son **Markdown con LaTeX**: `$…$` en línea y `$$…$$` en bloque. Nada de HTML ni de imágenes.
- **En JSON las barras invertidas se escriben dobles**: `\frac{a}{b}` se escribe `"$\\frac{a}{b}$"`. Los saltos de
  línea dentro de un texto son `\n`.
- Misma notación que los apuntes. Se pinta con KaTeX: no uses comandos definidos en el preámbulo del `.tex`
  (`\newcommand`): expándelos.

### Tema

Dime en una línea, antes del JSON, a qué tema de la asignatura corresponden los apuntes (para elegir el tema al
importar). Si mezclan varios temas, genera un cuestionario por tema.

### Formato de salida

```json
{
  "name": "Tema 3 · Variables aleatorias discretas",
  "description": "Esperanza, varianza y distribuciones discretas.",
  "difficulty": "MEDIUM",
  "questions": [
    {
      "text": "Si $X\\sim B(10, 0{,}3)$, ¿cuánto vale $E[X]$?",
      "type": "MULTIPLE_CHOICE",
      "explanation": "En una binomial $E[X]=np=10\\cdot 0{,}3=3$.",
      "options": [
        { "text": "$3$", "correct": true },
        { "text": "$0{,}3$", "correct": false },
        { "text": "$2{,}1$", "correct": false },
        { "text": "$7$", "correct": false }
      ]
    },
    {
      "text": "La varianza de una variable aleatoria puede ser negativa.",
      "type": "TRUE_FALSE",
      "explanation": "$\\operatorname{Var}(X)=E[(X-\\mu)^2]\\ge 0$.",
      "options": [
        { "text": "Verdadero", "correct": false },
        { "text": "Falso", "correct": true }
      ]
    }
  ]
}
```

Antes de responder, comprueba que: el JSON es válido; cada pregunta tiene exactamente una opción correcta; las
de verdadero/falso tienen exactamente dos opciones; ninguna pregunta se responde con algo que no esté en los
apuntes.

// Color de acento por asignatura. El backend no guarda color, así que se deriva del id: la misma
// asignatura se ve igual en el catálogo y en su ficha. Las clases van escritas enteras (no
// construidas) para que Tailwind las detecte; `hex` es el mismo color para las imágenes de vista previa.
export type SubjectTheme = {
  // Fondo degradado de cabeceras y tarjetas.
  gradient: string
  // Icono grande decorativo del fondo.
  watermark: string
  // Recuadro del icono principal.
  tile: string
  // Píldora de color (contadores, número de tema).
  chip: string
  // Barra lateral del tema abierto (sobre un elemento con `before:`).
  bar: string
  // Color del texto al pasar el ratón por el título.
  hoverText: string
  // Color sólido de acento (la franja y las marcas de la hojita de las tarjetas, #368).
  accent: string
  // Texto en el color de la asignatura (antetítulos).
  text: string
  // Fondo muy suave para resaltar una fila (la tuya en la liga).
  soft: string
  // Barra de acción sólida de las tarjetas de test (tono 700, texto blanco: pasa AA en todos).
  solid: string
  // Tarjeta de test teñida: fondo al 7 % (10 % en oscuro) y borde al 40 %.
  tint: string
  // Borde al pasar el ratón por una tarjeta de test.
  hoverBorder: string
  // El mismo color de acento en hexadecimal, para sitios donde no hay Tailwind: las imágenes
  // de vista previa (`ImageResponse`, #375).
  hex: string
}

const THEMES: SubjectTheme[] = [
  {
    gradient: "from-violet-500/20 via-violet-500/10 to-transparent dark:from-violet-500/30 dark:via-violet-500/10",
    watermark: "text-violet-500/15",
    tile: "bg-violet-500 text-white",
    chip: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    bar: "data-[state=open]:before:bg-violet-500",
    hoverText: "group-hover:text-violet-600 dark:group-hover:text-violet-300",
    accent: "bg-violet-500",
    text: "text-violet-700 dark:text-violet-300",
    soft: "bg-violet-500/10",
    solid: "bg-violet-700 text-white",
    tint: "border-violet-500/40 bg-violet-500/7 dark:bg-violet-500/10",
    hoverBorder: "hover:border-violet-500",
    hex: "#8b5cf6",
  },
  {
    gradient: "from-sky-500/20 via-sky-500/10 to-transparent dark:from-sky-500/30 dark:via-sky-500/10",
    watermark: "text-sky-500/15",
    tile: "bg-sky-500 text-white",
    chip: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    bar: "data-[state=open]:before:bg-sky-500",
    hoverText: "group-hover:text-sky-600 dark:group-hover:text-sky-300",
    accent: "bg-sky-500",
    text: "text-sky-700 dark:text-sky-300",
    soft: "bg-sky-500/10",
    solid: "bg-sky-700 text-white",
    tint: "border-sky-500/40 bg-sky-500/7 dark:bg-sky-500/10",
    hoverBorder: "hover:border-sky-500",
    hex: "#0ea5e9",
  },
  {
    gradient: "from-emerald-500/20 via-emerald-500/10 to-transparent dark:from-emerald-500/30 dark:via-emerald-500/10",
    watermark: "text-emerald-500/15",
    tile: "bg-emerald-500 text-white",
    chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    bar: "data-[state=open]:before:bg-emerald-500",
    hoverText: "group-hover:text-emerald-600 dark:group-hover:text-emerald-300",
    accent: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    soft: "bg-emerald-500/10",
    solid: "bg-emerald-700 text-white",
    tint: "border-emerald-500/40 bg-emerald-500/7 dark:bg-emerald-500/10",
    hoverBorder: "hover:border-emerald-500",
    hex: "#10b981",
  },
  {
    gradient: "from-amber-500/20 via-amber-500/10 to-transparent dark:from-amber-500/30 dark:via-amber-500/10",
    watermark: "text-amber-500/15",
    tile: "bg-amber-500 text-white",
    chip: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    bar: "data-[state=open]:before:bg-amber-500",
    hoverText: "group-hover:text-amber-600 dark:group-hover:text-amber-300",
    accent: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    soft: "bg-amber-500/10",
    solid: "bg-amber-700 text-white",
    tint: "border-amber-500/40 bg-amber-500/7 dark:bg-amber-500/10",
    hoverBorder: "hover:border-amber-500",
    hex: "#f59e0b",
  },
  {
    gradient: "from-rose-500/20 via-rose-500/10 to-transparent dark:from-rose-500/30 dark:via-rose-500/10",
    watermark: "text-rose-500/15",
    tile: "bg-rose-500 text-white",
    chip: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    bar: "data-[state=open]:before:bg-rose-500",
    hoverText: "group-hover:text-rose-600 dark:group-hover:text-rose-300",
    accent: "bg-rose-500",
    text: "text-rose-700 dark:text-rose-300",
    soft: "bg-rose-500/10",
    solid: "bg-rose-700 text-white",
    tint: "border-rose-500/40 bg-rose-500/7 dark:bg-rose-500/10",
    hoverBorder: "hover:border-rose-500",
    hex: "#f43f5e",
  },
  {
    gradient: "from-cyan-500/20 via-cyan-500/10 to-transparent dark:from-cyan-500/30 dark:via-cyan-500/10",
    watermark: "text-cyan-500/15",
    tile: "bg-cyan-500 text-white",
    chip: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
    bar: "data-[state=open]:before:bg-cyan-500",
    hoverText: "group-hover:text-cyan-600 dark:group-hover:text-cyan-300",
    accent: "bg-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    soft: "bg-cyan-500/10",
    solid: "bg-cyan-700 text-white",
    tint: "border-cyan-500/40 bg-cyan-500/7 dark:bg-cyan-500/10",
    hoverBorder: "hover:border-cyan-500",
    hex: "#06b6d4",
  },
]

export function getSubjectTheme(subjectId: number | undefined): SubjectTheme {
  const index = Math.abs(subjectId ?? 0) % THEMES.length
  return THEMES[index]
}

// Palabras que no cuentan en la abreviatura de una asignatura.
const ABBREVIATION_STOP_WORDS = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en", "a"])

// Abreviatura de la pestaña de la carpeta (#429), calculada del nombre: sin palabras vacías, con varias
// palabras las iniciales y con una sola sus 3 primeras letras, conservando un numeral final (romano o
// arábigo) y en mayúsculas. «Ecuaciones Diferenciales I» → «ED I», «Análisis III» → «ANÁ III».
export function subjectAbbreviation(name: string | null | undefined): string {
  const words = (name ?? "")
    .normalize("NFC")
    .split(/\s+/)
    .filter((word) => word && !ABBREVIATION_STOP_WORDS.has(word.toLowerCase()))
  const isNumeral = (word: string) => /^(\d+|[IVX]+)$/.test(word)
  // Un nombre que es solo un numeral no tiene nada con lo que acompañarlo.
  const tail = words.length > 1 && isNumeral(words[words.length - 1]) ? words.pop() : undefined
  const initial = (word: string) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? ""
  const head = words.length === 1 ? [...words[0]].slice(0, 3).join("") : words.map(initial).join("")
  return (head + (tail ? ` ${tail}` : "")).toUpperCase()
}

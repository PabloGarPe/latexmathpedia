import type { Metadata } from "next";

// Metadatos por página (#371). Next sustituye los objetos anidados (`openGraph`, `twitter`,
// `robots`) por completo cuando una página los define, no los fusiona con los del layout raíz:
// por eso cada página los construye aquí con `siteName`, `locale` e imagen incluidos.
// El canonical es relativo a `metadataBase` (layout raíz), así que se pasa solo la ruta.

const OG_IMAGE = { url: "/icon-meta.png", width: 1200, height: 630, alt: "MathTexpedia Logo" };

type PageMetadataInput = {
  // Sin el sufijo «| MathTexpedia»: lo añade `title.template` del layout raíz.
  title: string;
  description: string;
  // Ruta canónica de la página (`/asignaturas/3`), sin dominio ni query.
  path: string;
  type?: "website" | "article";
  // Solo para `type: "article"` (ISO 8601).
  publishedTime?: string;
  modifiedTime?: string;
  // La ruta tiene un `opengraph-image.tsx` propio (#375): no se pone imagen aquí, porque un
  // `images` explícito tiene prioridad sobre el fichero y la tarjeta saldría con la genérica.
  generatedImage?: boolean;
};

export function pageMetadata({ title, description, path, type = "website", publishedTime, modifiedTime, generatedImage = false }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "MathTexpedia",
      locale: "es_ES",
      ...(!generatedImage && { images: [OG_IMAGE] }),
      ...(type === "article" ? { type: "article", ...(publishedTime && { publishedTime }), ...(modifiedTime && { modifiedTime }) } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description, ...(!generatedImage && { images: [OG_IMAGE.url] }) },
  };
}

// Páginas privadas o sin contenido propio (perfil, admin, avisos, login…): fuera del índice.
// Las que cuelgan de un layout o de una página con otros metadatos no lo heredan, hay que ponerlo en ellas.
export const NO_INDEX_METADATA: Metadata = {
  robots: { index: false, follow: false },
};

// Recorta a una frase de buscador (~155 caracteres) sin cortar palabras.
export function truncateDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

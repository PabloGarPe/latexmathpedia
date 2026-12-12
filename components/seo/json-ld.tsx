import type { JsonLdData } from "@/lib/seo/json-ld";

// Pinta datos estructurados (JSON-LD) en el HTML del servidor. Escapa `<` para que un texto con
// `</script>` (un título o una descripción de usuario) no cierre la etiqueta ni inyecte HTML.
export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

// Lo privado o sin contenido propio queda fuera del rastreo (además lleva `noindex` en sus
// metadatos, #371). Cloudflare antepone su propio bloque gestionado a este fichero: tras
// desplegar, comprobar con `curl https://mathtexpedia.es/robots.txt` que el conjunto es coherente.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/perfil",
        "/notificaciones",
        "/auth",
        "/facturacion",
        "/cuestionarios/*/intento",
        "/buscar",
        "/api/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

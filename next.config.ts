import type { NextConfig } from "next";

// Páginas públicas cuyo HTML no cambia según quién lo pide (sin `cookies()`/`headers()` en el servidor).
// `/asignaturas/:id/examenes` (#378) es pública y solo depende de la URL, como la ficha.
// Fuera, a propósito: lo privado (`/perfil`, `/admin`, `/notificaciones`, `/facturacion`, `/auth`), lo que
// lleva estado de usuario (`/cuestionarios/:id/intento`, `/cuestionarios/repaso`, `/asignaturas/:id/liga`, `/asignaturas/:id/simulacro`)
// y `/buscar`. Los ids van restringidos a dígitos (`(\d+)`) para no alcanzar a `/cuestionarios/repaso` ni a las subrutas de arriba.
const PUBLIC_HTML_PATHS = [
  '/',
  '/asignaturas',
  '/asignaturas/:subjectId(\\d+)',
  '/asignaturas/:subjectId(\\d+)/examenes',
  '/grados',
  '/grados/:degreeId(\\d+)',
  '/apuntes',
  '/apuntes/:pdfId(\\d+)',
  '/chuletas/:cheatsheetId(\\d+)',
  '/cuestionarios',
  '/cuestionarios/:quizId(\\d+)',
  '/herramientas',
  '/herramientas/:slug',
  '/blog',
  '/blog/:slug',
  '/animacion/:source/:id',
  '/sobre-nosotros',
  '/preguntas-frecuentes',
  '/contacto',
  '/legal/:page',
]

const nextConfig: NextConfig = {
  /* config options here */

  // Genera un servidor autocontenido (.next/standalone) para la imagen Docker
  output: 'standalone',

  // Deshabilitar X-Powered-By para seguridad
  poweredByHeader: false,

  // Cabeceras de seguridad. Pendiente: CSP completa con nonces para los scripts
  // (obliga a renderizar todo dinámicamente) y HSTS con includeSubDomains/preload
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Imágenes, vídeos y fuentes de /public (logo, imágenes de los posts…): no cambian de nombre sin cambiar
      // de contenido salvo retoques puntuales, así que una semana de caché (Lighthouse pedía más que
      // las 4 h por defecto de Cloudflare; en Cloudflare, «Browser Cache TTL» = «Respect Existing Headers»).
      {
        source: '/:all*(png|jpg|jpeg|webp|svg|ttf|mp4)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      // HTML de las páginas públicas para la caché de Cloudflare: el servidor nunca lee cookies ni
      // cabeceras (lo personal lo pone el cliente), así que el HTML solo depende de la URL y es el mismo
      // para todos. Las páginas son `force-dynamic` (render por petición) y Next les pone `no-store`, que
      // Cloudflare respeta; aquí se sustituye por 60 s en el borde (+30 s sirviendo la copia vieja mientras
      // se renueva). Es corto a propósito: tras un despliegue, el HTML guardado apunta a los JS de la versión
      // anterior, que ya no existen, y esa ventana (~90 s) es lo máximo que puede durar el desajuste. El
      // navegador no la guarda (`max-age=0`): vuelve a preguntar y Cloudflare contesta.
      // Solo si hay una regla de caché en Cloudflare que respete la cabecera del origen (ver CLAUDE.md).
      ...PUBLIC_HTML_PATHS.map((source) => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=30' }],
      })),
    ]
  },

  // Rutas antiguas bajo /dashboard (#392). Permanentes (308) para que Google traspase lo indexado
  // y no se rompan enlaces compartidos, marcadores ni avisos con enlace. La query se conserva.
  async redirects() {
    const moved: [string, string][] = [
      ['/dashboard/subjects/:path*', '/asignaturas/:path*'],
      ['/dashboard/pdfs/:path*', '/apuntes/:path*'],
      ['/dashboard/quizzes/:quizId/attempt', '/cuestionarios/:quizId/intento'],
      ['/dashboard/quizzes/:path*', '/cuestionarios/:path*'],
      ['/dashboard/blog/:path*', '/blog/:path*'],
      ['/dashboard/degrees/:path*', '/grados/:path*'],
      ['/dashboard/search', '/buscar'],
      ['/dashboard/contact/about-us', '/sobre-nosotros'],
      ['/dashboard/contact/contact-us', '/contacto'],
      ['/dashboard/contact/faq', '/preguntas-frecuentes'],
      ['/dashboard/legal/cookies-policy', '/legal/cookies'],
      ['/dashboard/legal/privacy-policy', '/legal/privacidad'],
      ['/dashboard/legal/terms-of-service', '/legal/terminos'],
      ['/dashboard/profile/notifications', '/perfil/notificaciones'],
      ['/dashboard/profile/subjects', '/perfil/asignaturas'],
      ['/dashboard/profile/activity', '/perfil/actividad'],
      ['/dashboard/profile/account', '/perfil/cuenta'],
      ['/dashboard/profile', '/perfil'],
      ['/dashboard/notifications', '/notificaciones'],
      ['/dashboard/billing', '/facturacion'],
      ['/dashboard/admin/announcements', '/admin/avisos'],
      ['/dashboard/admin/comments', '/admin/comentarios'],
      ['/dashboard/admin/degrees', '/admin/grados'],
      ['/dashboard/admin/pdfs', '/admin/apuntes'],
      ['/dashboard/admin/quizzes/import', '/admin/cuestionarios/importar'],
      ['/dashboard/admin/quizzes/:path*', '/admin/cuestionarios/:path*'],
      ['/dashboard/admin', '/admin'],
      ['/dashboard', '/'],
    ]
    return moved.map(([source, destination]) => ({ source, destination, permanent: true }))
  },

  // Configuración para componentes externos
  serverExternalPackages: [],
};

export default nextConfig;
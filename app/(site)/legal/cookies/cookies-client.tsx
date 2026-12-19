"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Cookie, Info, Settings, Shield, CheckCircle, XCircle, Mail } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { CookieSettingsButton } from "@/components/cookie-settings-button"

type CookieRow = {
  name: string
  provider: string
  purpose: string
  duration: string
}

// Revisar al añadir o quitar cualquier cookie, `localStorage` o `sessionStorage` (#293).
const TECHNICAL_COOKIES: CookieRow[] = [
  {
    name: "authjs.session-token (en HTTPS, __Secure-authjs.session-token)",
    provider: "MathTexpedia",
    purpose: "Mantiene tu sesión iniciada. Solo existe si inicias sesión.",
    duration: "Hasta 30 días",
  },
  {
    name: "authjs.csrf-token, authjs.callback-url, authjs.state, authjs.pkce.code_verifier",
    provider: "MathTexpedia",
    purpose: "Protegen el inicio y el cierre de sesión (anti-CSRF y flujo de autenticación).",
    duration: "Sesión o hasta 15 minutos",
  },
  {
    name: "sidebar_state",
    provider: "MathTexpedia",
    purpose: "Recuerda si el menú lateral está abierto o cerrado.",
    duration: "7 días",
  },
]

const ADVERTISING_COOKIES: CookieRow[] = [
  {
    name: "FCCDCF, FCNEC",
    provider: "Google (mensaje de consentimiento)",
    purpose: "Guardan tu elección sobre las cookies para no volver a preguntarte. Se instalan al responder.",
    duration: "Hasta 13 meses",
  },
  {
    name: "__gads, __gpi, __eoi",
    provider: "Google (mathtexpedia.es)",
    purpose: "Mostrar anuncios y limitar su frecuencia. Solo con tu consentimiento.",
    duration: "Hasta 13 meses",
  },
  {
    name: "IDE, test_cookie",
    provider: "Google (doubleclick.net)",
    purpose: "Publicidad personalizada y medición de anuncios. Solo con tu consentimiento.",
    duration: "Hasta 13 meses (test_cookie, 15 minutos)",
  },
]

const LOCAL_STORAGE_ITEMS: CookieRow[] = [
  {
    name: "theme",
    provider: "MathTexpedia",
    purpose: "Tema claro, oscuro o del sistema.",
    duration: "Hasta que lo borres",
  },
  {
    name: "mathtexpedia-pdf-panel, mathtexpedia-rating-nudged, mathtexpedia-pdf-feedback-snooze",
    provider: "MathTexpedia",
    purpose: "Panel del visor de apuntes y avisos de valoración que ya has visto o pospuesto.",
    duration: "Hasta que lo borres",
  },
  {
    name: "mathtexpedia:latex-draft",
    provider: "MathTexpedia",
    purpose: "Borrador del editor de LaTeX, para que no lo pierdas al recargar.",
    duration: "Hasta que lo borres",
  },
  {
    name: "chat-rate-limit, chat-messages",
    provider: "MathTexpedia",
    purpose: "Límite de uso y conversación del chatbot (esta última se borra al cerrar la pestaña).",
    duration: "Hasta que lo borres / sesión",
  },
]

function CookieTable({ rows }: { rows: CookieRow[] }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-left text-xs md:text-sm">
        <thead className="bg-muted/50 text-foreground">
          <tr>
            <th className="px-3 py-2 font-semibold">Nombre</th>
            <th className="px-3 py-2 font-semibold">Proveedor</th>
            <th className="px-3 py-2 font-semibold">Finalidad</th>
            <th className="px-3 py-2 font-semibold">Duración</th>
          </tr>
        </thead>
        <tbody className="text-muted-foreground">
          {rows.map((row) => (
            <tr key={row.name} className="border-t align-top">
              <td className="px-3 py-2 font-mono break-all">{row.name}</td>
              <td className="px-3 py-2">{row.provider}</td>
              <td className="px-3 py-2">{row.purpose}</td>
              <td className="px-3 py-2">{row.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function CookiesPolicyPage() {
  const lastUpdated = "19 de diciembre de 2026"

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="bg-gradient-to-b from-primary/10 to-background border-b">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Cookie className="w-12 h-12 mx-auto text-primary" />
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Política de Cookies
            </h1>
            <p className="text-base md:text-lg text-muted-foreground">
              Información sobre el uso de cookies en MathTexpedia
            </p>
            <p className="text-sm text-muted-foreground">
              Última actualización: {lastUpdated}
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Introduction */}
        <section className="mb-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                Esta Política de Cookies explica qué son las cookies, cómo las utilizamos en MathTexpedia, 
                qué tipos de cookies empleamos y cómo puedes controlarlas. Te recomendamos leer esta política 
                para comprender mejor nuestra práctica con respecto a las cookies.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Quick Overview */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Resumen Rápido</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <Info className="w-6 h-6 mb-2 text-primary" />
                <CardTitle className="text-base">Transparencia</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Te informamos claramente sobre todas las cookies que utilizamos
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Settings className="w-6 h-6 mb-2 text-primary" />
                <CardTitle className="text-base">Control Total</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Aceptas o rechazas la publicidad cuando quieras desde «Configurar cookies»
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Shield className="w-6 h-6 mb-2 text-primary" />
                <CardTitle className="text-base">Tu Privacidad</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Sin tu consentimiento, solo las cookies imprescindibles
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Detailed Sections */}
        <div className="space-y-8">
          {/* Qué son las Cookies */}
          <Card>
            <CardHeader>
              <Cookie className="w-6 h-6 mb-2 text-primary" />
              <CardTitle className="text-xl">1. ¿Qué son las Cookies?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm md:text-base">
              <p className="text-muted-foreground">
                Las cookies son pequeños archivos de texto que se almacenan en tu dispositivo (ordenador, tablet 
                o móvil) cuando visitas un sitio web. Estas cookies permiten que el sitio web recuerde tus acciones 
                y preferencias durante un período de tiempo.
              </p>
              <p className="text-muted-foreground">
                Las cookies pueden ser de "sesión" (se eliminan al cerrar el navegador) o "persistentes" 
                (permanecen en tu dispositivo durante un tiempo determinado o hasta que las elimines).
              </p>
            </CardContent>
          </Card>

          {/* Cómo Usamos las Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">2. ¿Cómo Usamos las Cookies?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm md:text-base">
              <p className="text-muted-foreground">
                En MathTexpedia utilizamos cookies y almacenamiento local del navegador para:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li>Mantener tu sesión activa cuando inicias sesión y proteger tu cuenta</li>
                <li>Recordar tus preferencias (tema claro u oscuro, barra lateral, panel del visor de apuntes)</li>
                <li>Mostrar publicidad, solo si lo aceptas (ver más abajo)</li>
              </ul>
              <p className="text-muted-foreground">
                No usamos cookies analíticas ni de perfilado propias. Las cookies que no son necesarias para
                prestarte el servicio, es decir, las de publicidad, <strong>solo se activan si las aceptas</strong>.
              </p>
            </CardContent>
          </Card>

          {/* Tipos de Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">3. Tipos de Cookies que Utilizamos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 text-sm md:text-base">
              {/* Cookies Esenciales */}
              <div className="border-l-4 border-green-500 pl-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <h3 className="font-semibold">Cookies Técnicas y de Preferencias</h3>
                  <Badge variant="secondary">Sin consentimiento</Badge>
                </div>
                <p className="text-muted-foreground mb-3">
                  Son imprescindibles para el funcionamiento del sitio o para recordar una elección que has
                  hecho tú (art. 22.2 de la LSSI), así que no necesitan tu consentimiento. Sin las de sesión
                  no podrías iniciar sesión.
                </p>
                <CookieTable rows={TECHNICAL_COOKIES} />
              </div>

              {/* Cookies Analíticas */}
              <div className="border-l-4 border-purple-500 pl-4">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-5 h-5 text-purple-500" />
                  <h3 className="font-semibold">Cookies Analíticas</h3>
                  <Badge variant="outline">No se usan</Badge>
                </div>
                <p className="text-muted-foreground">
                  No usamos cookies analíticas. Para saber qué contenido se visita usamos Cloudflare Web
                  Analytics, que no emplea cookies ni guarda nada en tu navegador, no te identifica entre
                  visitas y solo ofrece estadísticas agregadas (páginas vistas, país y tipo de dispositivo
                  y navegador).
                </p>
              </div>

              {/* Cookies de Publicidad */}
              <div className="border-l-4 border-orange-500 pl-4">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-5 h-5 text-orange-500" />
                  <h3 className="font-semibold">Cookies de Publicidad</h3>
                  <Badge variant="outline">Solo con tu consentimiento</Badge>
                </div>
                <p className="text-muted-foreground mb-3">
                  Mostramos anuncios con Google AdSense. En el Espacio Económico Europeo, el Reino Unido y
                  Suiza, Google te muestra un mensaje de consentimiento (con una plataforma de gestión del
                  consentimiento certificada, basada en el IAB TCF) en tu primera visita, con las opciones
                  «Consentir», «No consentir» y «Gestionar opciones» al mismo nivel. Si no consientes, no
                  se instalan cookies de publicidad personalizada y solo se muestran anuncios no
                  personalizados, basados en el contenido de la página y no en tu perfil.
                </p>
                <CookieTable rows={ADVERTISING_COOKIES} />
                <p className="text-xs text-muted-foreground mt-3">
                  Google puede cambiar los nombres y la duración de sus cookies; la información vigente
                  está en{" "}
                  <a
                    href="https://policies.google.com/technologies/cookies"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    cómo usa Google las cookies
                  </a>
                  . Puedes gestionar la publicidad personalizada en{" "}
                  <a
                    href="https://www.google.com/settings/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Google Ads Settings
                  </a>
                  .
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Almacenamiento local */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">4. Almacenamiento Local y Terceros</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm md:text-base">
              <p className="text-muted-foreground">
                Además de cookies, guardamos algunos datos en el almacenamiento local de tu navegador
                (<code>localStorage</code> y <code>sessionStorage</code>). Se quedan en tu dispositivo, no se
                envían a ningún servidor y sirven solo para que el sitio funcione como esperas:
              </p>
              <CookieTable rows={LOCAL_STORAGE_ITEMS} />
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="font-semibold mb-2">Google AdSense</p>
                <p className="text-sm text-muted-foreground mb-2">
                  Proveedor de la publicidad y del mensaje de consentimiento. Es el único tercero que
                  puede instalar cookies en tu navegador desde MathTexpedia.
                </p>
                <a
                  href="https://policies.google.com/technologies/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  Ver política de publicidad de Google →
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Cómo Gestionar las Cookies */}
          <Card>
            <CardHeader>
              <Settings className="w-6 h-6 mb-2 text-primary" />
              <CardTitle className="text-xl">5. Cómo Gestionar y Eliminar Cookies</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm md:text-base">
              <div>
                <h3 className="font-semibold mb-2">Desde tu Navegador</h3>
                <p className="text-muted-foreground mb-2">
                  Puedes configurar tu navegador para rechazar todas las cookies o para indicar cuándo se 
                  envía una cookie. Sin embargo, si no aceptas cookies, es posible que no puedas utilizar 
                  todas las funciones de nuestro sitio.
                </p>
                <div className="space-y-2 mt-3">
                  <p className="text-sm font-medium">Guías para gestionar cookies:</p>
                  <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                    <li>
                      • <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Google Chrome
                      </a>
                    </li>
                    <li>
                      • <a href="https://support.mozilla.org/es/kb/habilitar-y-deshabilitar-cookies-sitios-web-rastrear-preferencias" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Mozilla Firefox
                      </a>
                    </li>
                    <li>
                      • <a href="https://support.apple.com/es-es/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Safari
                      </a>
                    </li>
                    <li>
                      • <a href="https://support.microsoft.com/es-es/microsoft-edge/eliminar-cookies-en-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Microsoft Edge
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Navegación Privada</h3>
                <p className="text-muted-foreground">
                  La mayoría de los navegadores ofrecen un modo de navegación privada que no guarda cookies 
                  persistentes. Ten en cuenta que algunas funcionalidades pueden no estar disponibles en este modo.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actualizaciones */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">6. Actualizaciones de esta Política</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm md:text-base">
              <p className="text-muted-foreground">
                Podemos actualizar esta Política de Cookies ocasionalmente para reflejar cambios en las 
                tecnologías que utilizamos o por requisitos legales. Te notificaremos de cualquier cambio 
                significativo publicando la nueva política en esta página con una fecha de actualización revisada.
              </p>
              <p className="text-muted-foreground">
                Te recomendamos revisar esta página periódicamente para estar informado sobre cómo protegemos 
                tu información.
              </p>
            </CardContent>
          </Card>

          {/* Consentimiento */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">7. Tu Consentimiento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm md:text-base">
              <p className="text-muted-foreground">
                Seguir navegando no equivale a aceptar las cookies de publicidad: solo las instalamos si
                las aceptas de forma expresa en el mensaje de consentimiento. Rechazarlas es tan fácil como
                aceptarlas, y no pierdes ninguna función del sitio.
              </p>
              <p className="text-muted-foreground">
                Puedes cambiar o retirar tu elección cuando quieras, y tan fácilmente como la diste, desde
                el enlace «Configurar cookies» del pie de página o desde aquí:
              </p>
              <CookieSettingsButton className="inline-flex items-center rounded-md border bg-background px-4 py-2 text-sm font-medium hover:bg-accent transition-colors" />
              <p className="text-xs text-muted-foreground">
                Si no ves el mensaje, es posible que tu navegador o una extensión bloquee los scripts de
                anuncios; en ese caso tampoco se instala ninguna cookie de publicidad.
              </p>
            </CardContent>
          </Card>

          {/* Contacto */}
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <Mail className="w-6 h-6 mb-2 text-primary" />
              <CardTitle className="text-xl">8. Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm md:text-base">
              <p className="text-muted-foreground">
                Si tienes preguntas sobre nuestra Política de Cookies, puedes <Link href="/contacto" className="text-primary hover:underline">contactarnos</Link>:
              </p>
              <div className="bg-background p-4 rounded-lg border space-y-2">
                <p className="font-semibold">MathTexpedia</p>
                <p className="text-muted-foreground">
                  Email:{" "}
                  <a href="mailto:mathtexpedia@mathtexpedia.es" className="text-primary hover:underline">
                    mathtexpedia@mathtexpedia.es
                  </a>
                </p>
                <p className="text-muted-foreground">
                  Universidad de Oviedo, Asturias, España
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

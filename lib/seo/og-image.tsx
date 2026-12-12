import "server-only";

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { getSubjectTheme } from "@/lib/subject-theme";

// Imágenes de vista previa (Open Graph / Twitter) generadas por página (#375). Cada
// `opengraph-image.tsx` de una ruta pública carga sus datos y llama a `ogImage`. Los enlaces se
// comparten mucho por WhatsApp, Telegram y Discord: la tarjeta lleva el tipo de recurso, el
// título y la asignatura, con el color de la asignatura (el mismo de la web).
//
// `ImageResponse` no entiende clases de Tailwind (solo un subconjunto de CSS con flexbox y estilos en
// línea), de ahí `hex` en lib/subject-theme.ts y los estilos de aquí.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export type OgCard = {
  // «Apuntes», «Test», «Blog», «Grado»…
  kind: string;
  title: string;
  // Asignatura, grado, tema…
  subtitle?: string;
  // Color de acento (`getSubjectTheme(id).hex`). Sin él, el de la marca.
  hex?: string;
};

const BRAND_HEX = getSubjectTheme(0).hex;
const BACKGROUND = "#09090b";
const FOREGROUND = "#fafafa";
const MUTED = "#a1a1aa";

// Geist, la fuente del sitio (OFL), en TTF porque `ImageResponse` no lee woff2. Va en `public/` para que
// la imagen Docker (que copia `public/`) la lleve.
let assets: Promise<{ bold: Buffer; regular: Buffer; logo: string }> | undefined;
function loadAssets() {
  assets ??= Promise.all([
    readFile(join(process.cwd(), "public/fonts/Geist-Bold.ttf")),
    readFile(join(process.cwd(), "public/fonts/Geist-Regular.ttf")),
    readFile(join(process.cwd(), "public/icon-apple.png")),
  ])
    .then(([bold, regular, logo]) => ({ bold, regular, logo: `data:image/png;base64,${logo.toString("base64")}` }))
    .catch((error) => {
      assets = undefined; // no recordar un fallo de lectura
      throw error;
    });
  return assets;
}

// Cuanto más largo el título, menos cuerpo, para que quepa en 3 líneas sin cortarse.
function titleSize(title: string) {
  if (title.length <= 36) return 80;
  if (title.length <= 64) return 66;
  if (title.length <= 100) return 54;
  return 44;
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

async function render({ kind, title, subtitle, hex = BRAND_HEX }: OgCard, cacheControl: string) {
  const { bold, regular, logo } = await loadAssets();
  const text = clip(title, 140);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `radial-gradient(circle at 100% 0%, ${hex}55 0%, ${BACKGROUND} 55%)`,
          backgroundColor: BACKGROUND,
          color: FOREGROUND,
          fontFamily: "Geist",
        }}
      >
        <div style={{ width: 20, height: "100%", background: hex, display: "flex" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "56px 72px 56px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} width={64} height={64} alt="" />
              <div style={{ fontSize: 36, fontWeight: 700 }}>MathTexpedia</div>
            </div>
            <div
              style={{
                display: "flex",
                background: hex,
                color: BACKGROUND,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: 2,
                textTransform: "uppercase",
                padding: "10px 28px",
                borderRadius: 999,
              }}
            >
              {kind}
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 24 }}>
            <div style={{ fontSize: titleSize(text), fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.5, display: "flex" }}>
              {text}
            </div>
            {subtitle && (
              <div style={{ fontSize: 38, color: MUTED, fontWeight: 400, display: "flex" }}>{clip(subtitle, 90)}</div>
            )}
          </div>

          <div style={{ display: "flex", fontSize: 28, color: MUTED }}>mathtexpedia.es</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      headers: { "Cache-Control": cacheControl },
      fonts: [
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}

// 1 h en navegador y CDN: un cambio de título se ve pronto y los rastreadores no regeneran la imagen
// en cada visita (renderizarla cuesta CPU).
const CACHE_OK = "public, max-age=3600, s-maxage=3600";
// Tarjeta genérica de emergencia (backend caído): que no se quede cacheada.
const CACHE_FALLBACK = "no-store";

const GENERIC_CARD: OgCard = {
  kind: "Apuntes",
  title: "Apuntes universitarios de matemáticas e informática",
  subtitle: "Universidad de Oviedo",
};

// `load` devuelve la tarjeta, `null` si el recurso no existe (404, como su página) y lanza si el
// backend falla: entonces se sirve la tarjeta genérica de la marca en vez de un 500 sin imagen.
export async function ogImage(load: () => Promise<OgCard | null>, fallback: Partial<OgCard> = {}) {
  let card: OgCard | null;
  try {
    card = await load();
  } catch {
    return render({ ...GENERIC_CARD, ...fallback }, CACHE_FALLBACK);
  }
  if (!card) notFound();
  return render(card, CACHE_OK);
}

import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "react-hot-toast";
import { AdsenseScript } from "@/components/adsense-script";
import { SITE_URL } from "@/lib/env";
import { SESSION_MARK_SCRIPT } from "@/lib/session-mark";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Cada página pone su título; «%s | MathTexpedia» lo completa. La portada usa el `default`.
  title: {
    default: "MathTexpedia | Apuntes de Informática y Matemáticas - UniOvi",
    template: "%s | MathTexpedia",
  },
  description:
    "Repositorio de apuntes de carrera universitaria en informática y matemáticas en la Universidad de Oviedo. Recursos claros, organizados y actualizados para estudiantes.",
  keywords: [
    "MathTexpedia",
    "apuntes universidad",
    "informática",
    "matemáticas",
    "Universidad de Oviedo",
    "recursos académicos",
    "ingeniería informática",
    "ciencia de datos",
    "álgebra",
    "cálculo",
    "estadística",
    "machine learning",
    "teoría de la computación",
    "uniovi",
    "Oviedo",
    "apuntes LaTeX",
    "apuntes PDF",
    "estudios universitarios",
    "recursos para estudiantes",
    "apuntes gratuitos",
    "material de estudio",
  ],
  authors: [
    { name: "Diego Díaz Mendaña", url: "https://diego-diaz-mendana.web.app/" },
    {
      name: "Pablo García Pernas",
      url: "https://www.linkedin.com/in/pablo-garc%C3%ADa-pernas-873630352/",
    },
  ],
  metadataBase: new URL(SITE_URL),
  creator: "MathTexpedia",
  publisher: "MathTexpedia",
  openGraph: {
    title: "MathTexpedia | Apuntes de Informática y Matemáticas - UniOvi",
    description:
      "Repositorio de apuntes de carrera universitaria en informática y matemáticas en la Universidad de Oviedo. Recursos claros, organizados y actualizados para estudiantes.",
    siteName: "MathTexpedia",
    locale: "es_ES",
    type: "website",
    images: [
      {
        url: "/icon-meta.png",
        width: 1200,
        height: 630,
        alt: "MathTexpedia Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MathTexpedia | Apuntes de Informática y Matemáticas - UniOvi",
    description:
      "Repositorio de apuntes de carrera universitaria en informática y matemáticas en la Universidad de Oviedo. Recursos claros, organizados y actualizados para estudiantes.",
    images: ["/icon-meta.png"],
    creator: "@MathsTexpedia",
    site: "@MathsTexpedia",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/icon-meta.png",
    apple: "/icon-apple.png",
    other: {
      rel: "apple-touch-icon-precomposed",
      url: "/icon-apple.png",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "education",
  applicationName: "MathTexpedia",
  formatDetection: {
    email: true,
    address: false,
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Antes de pintar: si la última vez había sesión, `data-session` en <html> hace que la portada
            enseñe ya el esqueleto de la versión con sesión (#526; ver lib/session-mark.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SESSION_MARK_SCRIPT }} />
        <meta
          name="google-adsense-account"
          content="ca-pub-6477110291995241"
        ></meta>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/icon-apple.png" />
        <link rel="icon" href="/icon.png" type="image/png" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <AuthProvider>
              <AdsenseScript />
              {children}
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 5000,
            className:
              "!bg-popover !text-popover-foreground border border-border shadow-lg rounded-lg",
            success: {
              className:
                "!bg-popover !text-popover-foreground border-l-4 !border-l-green-500 border border-border shadow-lg rounded-lg",
              iconTheme: {
                primary: "hsl(var(--chart-2))",
                secondary: "hsl(var(--background))",
              },
            },
            error: {
              className:
                "!bg-popover !text-popover-foreground border-l-4 !border-l-destructive border border-border shadow-lg rounded-lg",
              iconTheme: {
                primary: "hsl(var(--destructive))",
                secondary: "hsl(var(--background))",
              },
            },
            loading: {
              className:
                "!bg-popover !text-popover-foreground border-l-4 !border-l-muted-foreground border border-border shadow-lg rounded-lg",
              iconTheme: {
                primary: "hsl(var(--muted-foreground))",
                secondary: "hsl(var(--background))",
              },
            },
          }}
        />
      </body>
    </html>
  );
}

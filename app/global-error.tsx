"use client"

// Último recurso: se pinta cuando falla el propio layout raíz, así que tiene que llevar su
// <html> (con `lang="es"`, también en la página de error) y no puede usar los proveedores ni los estilos.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center" }}>
        <main>
          <h1 style={{ fontSize: "1.25rem" }}>Algo ha ido mal</h1>
          <p style={{ color: "#666" }}>Ha ocurrido un error inesperado. Inténtalo de nuevo en unos segundos.</p>
          <button type="button" onClick={reset} style={{ cursor: "pointer", padding: "0.5rem 1rem" }}>
            Reintentar
          </button>
        </main>
      </body>
    </html>
  )
}

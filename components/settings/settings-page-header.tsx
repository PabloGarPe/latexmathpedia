import type { ReactNode } from "react"

// Cabecera de cada sección del perfil: el `<h1>` de la página y una línea que explica para qué
// sirve. Las tarjetas de debajo llevan `<h2>`.
export function SettingsPageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">{title}</h1>
      {description && <p className="text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  )
}

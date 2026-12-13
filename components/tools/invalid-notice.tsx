// Hueco de los resultados mientras falta o está mal algún dato.
export function InvalidNotice({ children = "Corrige los campos marcados para ver el resultado." }: { children?: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">{children}</p>
}

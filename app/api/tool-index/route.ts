import { toolIndex } from "@/lib/tools/search-index"

// Índice de herramientas para el buscador global (#582): así el navegador no carga el registro, con el texto
// de todas. Se genera al compilar.
export const dynamic = "force-static"

export function GET() {
  return Response.json(toolIndex())
}

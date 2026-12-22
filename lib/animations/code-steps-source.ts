// Los `<CodeSteps>` de un texto MDX, para poder abrir cada uno en su propia página (`/animacion/<texto>/<id>`).

export type CodeStepsBlock = { id: string; title: string; mdx: string }

// Identificador de una animación a partir de su título.
export const animationId = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export function findCodeSteps(source: string): CodeStepsBlock[] {
  const blocks = [...source.matchAll(/^<CodeSteps\s[^>]*?title="([^"]+)"[^>]*>[\s\S]*?^<\/CodeSteps>/gm)].map((match) => ({ id: animationId(match[1]), title: match[1], mdx: match[0] }))
  const repeated = blocks.find((block, index) => blocks.findIndex(({ id }) => id === block.id) !== index)
  if (repeated) throw new Error(`Hay dos animaciones con el título «${repeated.title}» en el mismo texto`)
  return blocks
}

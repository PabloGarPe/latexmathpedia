// Minutos de lectura de un artículo MDX. El ritmo es de 80 palabras por minuto porque son apuntes, con fórmulas y
// código. En una animación `<CodeSteps>` cada paso repite el código entero: se cuenta solo el del último.
export function readingMinutes(mdx: string): number {
  const text = mdx.replace(/^<CodeSteps\s[\s\S]*?^<\/CodeSteps>/gm, (block) => {
    const code = [...block.matchAll(/^```(\w*)\n[\s\S]*?^```$/gm)].filter((match) => match[1] !== "uml").at(-1)?.[0] ?? ""
    return `${block.replace(/^```[\s\S]*?^```$/gm, "")}\n${code}`
  })
  return Math.ceil(text.split(/\s+/).filter(Boolean).length / 80)
}

// «14 min», «1 h», «1 h 28 min».
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(" ")
}

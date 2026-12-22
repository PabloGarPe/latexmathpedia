import type { ToolSection } from "../registry.ts"

export const affineVarietiesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dadas dos **variedades afines** $V=p+\\langle v_1,\\dots\\rangle$ y $W=q+\\langle w_1,\\dots\\rangle$ de $\\mathbb{R}^n$ (puntos, rectas, planos…), decide su **posición relativa** —coincidentes, una contenida en la otra, secantes, paralelas o que se cruzan— y calcula la intersección: un punto y su dirección.`,
  },
  {
    title: "Criterio",
    body: `Se estudia si $p+\\sum a_iv_i=q+\\sum b_jw_j$ tiene solución, es decir, si $q-p\\in\\vec V+\\vec W$. Si la tiene, la intersección es no vacía y su dirección es $\\vec V\\cap\\vec W$. Si no, las variedades son **paralelas** cuando una dirección está contenida en la otra ($\\vec V\\subseteq\\vec W$ o $\\vec W\\subseteq\\vec V$) y **se cruzan** en caso contrario (como dos rectas de $\\mathbb{R}^3$ que no son coplanarias).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La recta $(0,0,0)+\\langle(1,0,0)\\rangle$ y la recta $(0,1,0)+\\langle(0,0,1)\\rangle$ de $\\mathbb{R}^3$ no se cortan y ninguna dirección contiene a la otra: **se cruzan**. La recta $(0,0,0)+\\langle(1,0,0)\\rangle$ y $(2,0,0)+\\langle(0,1,0)\\rangle$ son **secantes** en el punto $(2,0,0)$.`,
  },
]

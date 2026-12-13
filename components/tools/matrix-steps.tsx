import { MathBlock } from "@/components/tools/math-block"
import { Steps } from "@/components/tools/steps"
import { matrixTex, type RowStep } from "@/lib/tools/algebra/matrix"
import type { Matrix } from "@/lib/tools/algebra/matrix"

// Las operaciones elementales una a una, con la matriz que queda después de cada paso.
export function MatrixSteps({ start, steps, augmentedAt, children }: { start: Matrix; steps: RowStep[]; augmentedAt?: number; children?: React.ReactNode }) {
  return (
    <Steps title="Ver las operaciones por filas">
      <MathBlock tex={matrixTex(start, augmentedAt)} />
      {steps.map((step, index) => (
        <MathBlock key={index} tex={`\\xrightarrow{${step.tex}}${matrixTex(step.matrix, augmentedAt)}`} />
      ))}
      {steps.length === 0 && <p className="text-muted-foreground">La matriz ya está en forma escalonada: no hace falta ninguna operación.</p>}
      {children}
    </Steps>
  )
}

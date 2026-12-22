import type { ComponentProps } from "react"
import { AnimationVideo } from "@/components/animations/animation-video"
import { CodeStep, CodeSteps } from "@/components/animations/code-steps"
import {
  DirectionField, FixedEnds, IntegralSteps, LipschitzCone, NoisyWeights, PendulumPhase, QuadratureNodes, SecantTangent, SolutionBranches,
} from "@/components/animations/lazy"
import { MessageFlow } from "@/components/animations/message-flow"
import { DemBox } from "./DemBox"
import { Diagram } from "./Diagram"
import { EjBox } from "./EjBox"
import { EjemBox } from "./EjemBox"

// Componentes que se pueden usar dentro de un `.mdx`. `source` es el nombre del texto (el slug del post): con él,
// cada `<CodeSteps>` ofrece abrirse en su página; `large` es para esa página.
export const mdxComponents = ({ source, large }: { source?: string; large?: boolean } = {}) => ({
  DemBox,
  EjBox,
  EjemBox,
  Diagram,
  CodeSteps: (props: ComponentProps<typeof CodeSteps>) => <CodeSteps {...props} source={source} large={large} />,
  CodeStep,
  MessageFlow,
  SecantTangent,
  QuadratureNodes,
  FixedEnds,
  NoisyWeights,
  DirectionField,
  PendulumPhase,
  IntegralSteps,
  LipschitzCone,
  SolutionBranches,
  AnimationVideo,
})

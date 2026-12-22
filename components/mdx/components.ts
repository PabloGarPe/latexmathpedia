import { AnimationVideo } from "@/components/animations/animation-video"
import { CodeStep, CodeSteps } from "@/components/animations/code-steps"
import { SecantTangent } from "@/components/animations/lazy"
import { MessageFlow } from "@/components/animations/message-flow"
import { DemBox } from "./DemBox"
import { Diagram } from "./Diagram"
import { EjBox } from "./EjBox"
import { EjemBox } from "./EjemBox"

// Componentes que se pueden usar dentro de un `.mdx`.
export const MDX_COMPONENTS = { DemBox, EjBox, EjemBox, Diagram, CodeSteps, CodeStep, MessageFlow, SecantTangent, AnimationVideo }

"use client"

import dynamic from "next/dynamic"

// Cada animación en su propio trozo de JavaScript: un post sin animaciones no descarga nada de esto. Se pintan
// también en el servidor, con su primer paso.
export const CodeStepsPlayer = dynamic(() => import("./code-steps-player"))
export const MessageFlowPlayer = dynamic(() => import("./message-flow-player"))
export const SecantTangent = dynamic(() => import("./secant-tangent"))
export const QuadratureNodes = dynamic(() => import("./quadrature-nodes"))
export const FixedEnds = dynamic(() => import("./fixed-ends"))
export const NoisyWeights = dynamic(() => import("./noisy-weights"))
export const DirectionField = dynamic(() => import("./direction-field"))
export const PendulumPhase = dynamic(() => import("./pendulum-phase"))
export const IntegralSteps = dynamic(() => import("./integral-steps"))
export const LipschitzCone = dynamic(() => import("./lipschitz-cone"))
export const SolutionBranches = dynamic(() => import("./solution-branches"))

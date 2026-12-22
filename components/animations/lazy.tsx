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
export const BlowUpTime = dynamic(() => import("./ode-maximal").then((file) => file.BlowUpTime))
export const LeavingCompacts = dynamic(() => import("./ode-maximal").then((file) => file.LeavingCompacts))
export const ExtendSolution = dynamic(() => import("./ode-maximal").then((file) => file.ExtendSolution))
export const FundamentalFunnel = dynamic(() => import("./ode-dependence").then((file) => file.FundamentalFunnel))
export const FlowBlob = dynamic(() => import("./ode-dependence").then((file) => file.FlowBlob))
export const TraceDeterminantMap = dynamic(() => import("./ode-planar").then((file) => file.TraceDeterminantMap))
export const TwoRails = dynamic(() => import("./ode-planar").then((file) => file.TwoRails))
export const ExponentialGrid = dynamic(() => import("./ode-planar").then((file) => file.ExponentialGrid))
export const StraightenFlow = dynamic(() => import("./ode-conjugation").then((file) => file.StraightenFlow))
export const ConjugatePortraits = dynamic(() => import("./ode-conjugation").then((file) => file.ConjugatePortraits))
export const SpringRoots = dynamic(() => import("./ode-oscillators").then((file) => file.SpringRoots))
export const ForcedSpring = dynamic(() => import("./ode-oscillators").then((file) => file.ForcedSpring))
export const SturmZeros = dynamic(() => import("./ode-oscillators").then((file) => file.SturmZeros))
export const EnergyLevels = dynamic(() => import("./ode-invariants").then((file) => file.EnergyLevels))
export const GrowingParallelogram = dynamic(() => import("./ode-invariants").then((file) => file.GrowingParallelogram))
export const LagrangeConstant = dynamic(() => import("./ode-invariants").then((file) => file.LagrangeConstant))

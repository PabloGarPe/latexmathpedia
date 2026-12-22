import type { ComponentProps } from "react"
import { AnimationVideo } from "@/components/animations/animation-video"
import { CodeStep, CodeSteps } from "@/components/animations/code-steps"
import {
  AnovaGroups, BlowUpTime, ConfidenceIntervals, ConjugatePortraits, DirectionField, EmpiricalCdf, EnergyLevels,
  EntityLifecycle, ExponentialGrid, ExtendSolution, FSimulation, FixedEnds, FlowBlob, ForcedSpring,
  FundamentalFunnel, GrowingParallelogram, InheritanceTables, IntegralSteps, InverseTransform, LagrangeConstant,
  LazyLoading, LeavingCompacts, LikelihoodDrag, LikelihoodPeak, LipschitzCone, NetworkCut, NeymanPearson,
  NoisyWeights, PValueArea, PendulumPhase, QuadratureNodes, ReplicaLag, SecantTangent, ShardedDocuments,
  SnapshotIsolation, SolutionBranches, SpringRoots, StraightenFlow, SturmZeros, TraceDeterminantMap,
  TransactionAnomalies, TwoBells, TwoRails, YourInterval,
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
  BlowUpTime,
  LeavingCompacts,
  ExtendSolution,
  FundamentalFunnel,
  FlowBlob,
  TraceDeterminantMap,
  TwoRails,
  ExponentialGrid,
  StraightenFlow,
  ConjugatePortraits,
  SpringRoots,
  ForcedSpring,
  SturmZeros,
  EnergyLevels,
  GrowingParallelogram,
  LagrangeConstant,
  TransactionAnomalies,
  SnapshotIsolation,
  EntityLifecycle,
  InheritanceTables,
  LazyLoading,
  ShardedDocuments,
  ReplicaLag,
  NetworkCut,
  ConfidenceIntervals,
  YourInterval,
  LikelihoodDrag,
  LikelihoodPeak,
  TwoBells,
  PValueArea,
  NeymanPearson,
  EmpiricalCdf,
  InverseTransform,
  AnovaGroups,
  FSimulation,
  AnimationVideo,
})

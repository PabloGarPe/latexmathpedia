"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  FileJson,
  FileText,
  GripVertical,
  Layers,
  Lightbulb,
  Wrench,
  PencilRuler,
  ScrollText,
  ListChecks,
  Newspaper,
  Pencil,
  Plus,
  Route,
  Timer,
  Trash,
  Trophy,
  Upload,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { PageContainer } from "@/components/page-shell"
import { AdminMenu } from "@/components/admin/admin-menu"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { EditModeToggle } from "@/components/admin/edit-mode-toggle"
import { NameDialog } from "@/components/admin/name-dialog"
import { PdfSheet, type PdfSheetTarget } from "@/components/admin/pdf-sheet"
import { QuizFormDialog } from "@/components/admin/quiz-form-dialog"
import { ReviewButton } from "@/components/quizzes/review-button"
import { SimulationHistory } from "@/components/simulation/simulation-history"
import { SubjectFormDialog } from "@/components/admin/subject-form-dialog"
import { StudyPathEditor, type StudyPathTarget } from "@/components/admin/study-path-editor"
import { AdminKeywordChips } from "@/components/admin/keyword-chips"
import { StudyPathClosing, StudyPathHero, UnitPathSection, UnitRouteBadge } from "@/components/subjects/study-path"
import { CheatsheetEditSheet } from "@/components/admin/cheatsheet/cheatsheet-edit-sheet"
import { ExamSection } from "@/components/subjects/exam-section"
import { UnitContent, UnitIdeas } from "@/components/subjects/unit-content"
import { postsOfUnit, type UnitPost, type UnitPosts } from "@/lib/content/unit-posts"
import type { UnitToolsTarget } from "@/components/admin/unit-tools-dialog"
import { PlacementBadges } from "@/components/subjects/placement-badges"
import { SubjectFolder } from "@/components/subjects/subject-folder"
import { SubscribeButton } from "@/components/subscriptions/subscribe-button"
import { Button } from "@/components/ui/button"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { useAuth } from "@/contexts/auth-context"
import { useEditMode } from "@/contexts/edit-mode-context"
import { useDeletePdf } from "@/hooks/api/use-pdfs"
import { useAdminSubjectCheatsheets, useDeleteCheatsheet, useSetCheatsheetVisibility, useSubjectCheatsheets } from "@/hooks/api/use-cheatsheets"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import { cheatsheetImportHref, cheatsheetsOfUnit } from "@/lib/cheatsheet"
import { useDeleteQuiz, useQuizStatus, type QuizStatus } from "@/hooks/api/use-quizzes"
import { useToast } from "@/hooks/use-toast"
import {
  useCreateSubjectUnit,
  useDeleteSubject,
  useDeleteSubjectUnit,
  useReorderSubjectUnits,
  usePublicSubjectQuizzes,
  useSubject,
  useSubjectPdfs,
  useSubjectQuizzes,
  useSubjectUnits,
  useUpdateSubjectUnit,
} from "@/hooks/api/use-subjects"
import { useAdminStudyPath, useStudyPath, useStudyPathProgress } from "@/hooks/api/use-study-path"
import { toDisplayPdf, type DisplayPdf } from "@/lib/content/types"
import {
  countsForProgress,
  findNextStep,
  hasPath,
  pathTotals,
  progressByStep,
  resolveSteps,
  splitMaterial,
  type PathCatalog,
  type ResolvedStep,
  type StepProgress,
  type ToolInfo,
} from "@/lib/study-path"
import { quizImportHref } from "@/lib/quiz-import"
import { simulationHref } from "@/lib/simulation"
import { resolveUnitTools, type UnitToolInfo } from "@/lib/unit-tools"
import { ApiError } from "@/lib/api/errors"
import type { QuizDto } from "@/lib/api/quizzes"
import type { SubjectUnitDto } from "@/lib/api/subjects"
import { getSubjectTheme, type SubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// El diálogo de herramientas del tema importa el registro (el texto de todas): solo se baja al abrirlo.
const UnitToolsDialog = dynamic(() => import("@/components/admin/unit-tools-dialog").then((module) => module.UnitToolsDialog), { ssr: false })

// Clave usada para agrupar el contenido que no cuelga de ningún tema (subjectUnitId/
// subjectUnit null): se muestra en la sección "General", como primer elemento del panel.
const GENERAL_KEY = "general"

function Counter({
  icon: Icon,
  count,
  singular,
  plural,
  className,
}: {
  icon: LucideIcon
  count: number
  singular: string
  plural: string
  className?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", className)}>
      <Icon className="h-3.5 w-3.5" />
      <span className="tabular-nums">{count}</span>
      <span>{count === 1 ? singular : plural}</span>
    </span>
  )
}

// Controles de gestión de un tema en modo edición.
type UnitEditing = {
  onAddPdf: () => void
  onAddQuiz: () => void
  // Página de importación desde JSON con la asignatura/tema ya elegidos.
  importQuizHref: string
  // Lo mismo para una chuleta (#379).
  importCheatsheetHref: string
  // "General" no es un tema real: no se renombra, ni se borra, ni se reordena.
  onRename?: () => void
  onDelete?: () => void
  dragHandle?: React.ReactNode
  // Ruta de estudio del tema (#391): solo en temas reales y cuando ya se ha cargado la ruta del admin.
  onEditPath?: () => void
  hasPath?: boolean
  // Herramientas vinculadas al tema (#441): solo en temas reales.
  onEditTools?: () => void
}

// Ruta de estudio de un tema ya resuelta contra el catálogo (#391).
type UnitRoute = {
  steps: ResolvedStep[]
  // Con sesión y con el progreso cargado: pasos hechos de los que cuentan.
  done?: number
  total: number
  nextStepId?: number
}

type UnitItemProps = {
  value: string
  title: string
  index?: number
  pdfs: DisplayPdf[]
  // Ejercicios resueltos del tema (#378).
  exercises: DisplayPdf[]
  // Chuletas del tema (#379).
  cheatsheets: CheatsheetDto[]
  quizzes: QuizDto[]
  // Herramientas vinculadas al tema por el admin (#441), ya resueltas contra el registro.
  tools: UnitToolInfo[]
  // Entradas del blog del tema (#698) y las portadas de sus ideas, pintadas en el servidor.
  posts: UnitPosts
  covers: Record<string, React.ReactNode>
  // Estado personal de los tests (solo con sesión y con el historial ya cargado).
  status?: Map<number, QuizStatus>
  loading: boolean
  theme: SubjectTheme
  subjectId: number
  route?: UnitRoute
  routeProgress?: ReadonlyMap<number, StepProgress>
  authenticated: boolean
  general?: boolean
  editing?: UnitEditing
  pdfActions?: (pdf: DisplayPdf) => React.ReactNode
  quizActions?: (quiz: QuizDto) => React.ReactNode
  cheatsheetActions?: (cheatsheet: CheatsheetDto) => React.ReactNode
  // Menú del admin de cada paso de la ruta (editar/eliminar el PDF o el test).
  stepActions?: (item: ResolvedStep) => React.ReactNode
  // Para dnd-kit (temas reordenables).
  innerRef?: React.Ref<HTMLDivElement>
  style?: React.CSSProperties
  dragging?: boolean
}

function UnitItem({
  value,
  title,
  index,
  pdfs,
  exercises,
  cheatsheets,
  quizzes,
  tools,
  posts,
  covers,
  status,
  loading,
  theme,
  subjectId,
  route,
  routeProgress,
  authenticated,
  general = false,
  editing,
  pdfActions,
  quizActions,
  cheatsheetActions,
  stepActions,
  innerRef,
  style,
  dragging,
}: UnitItemProps) {
  const routeSteps = route?.steps ?? []
  const hasRoute = routeSteps.length > 0
  // Con ruta, lo que ya es un paso no se repite en «Más material del tema» (tampoco las herramientas).
  const routeToolSlugs = new Set(routeSteps.flatMap((item) => (item.step.toolSlug ? [item.step.toolSlug] : [])))
  const unitTools = hasRoute ? tools.filter((tool) => !routeToolSlugs.has(tool.slug)) : tools
  const hasItems = pdfs.length > 0 || exercises.length > 0 || cheatsheets.length > 0 || quizzes.length > 0 || tools.length > 0 || hasRoute || Object.values(posts).some((list) => list.length > 0)
  const material = hasRoute ? splitMaterial(pdfs, quizzes, routeSteps.map((item) => item.step), cheatsheets) : { pdfs, quizzes, cheatsheets }
  const materialExercises = hasRoute ? splitMaterial(exercises, [], routeSteps.map((item) => item.step)).pdfs : exercises
  // Con sesión, «3/16 hechos» (tests con algún intento / tests del tema); sin ella, los recuentos.
  const doneCount = status ? quizzes.filter((quiz) => quiz.id != null && (status.get(quiz.id)?.count ?? 0) > 0).length : 0

  return (
    <AccordionItem
      ref={innerRef}
      style={style}
      value={value}
      className={cn(
        "relative border-b bg-card transition-colors data-[state=open]:bg-muted/40",
        // Barra de color a la izquierda del tema abierto.
        "before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-transparent before:transition-colors",
        theme.bar,
        dragging && "z-20 rounded-lg border shadow-lg",
      )}
    >
      <AccordionTrigger className="min-w-0 cursor-pointer items-center rounded-none px-5 py-4 text-base font-semibold hover:bg-muted/60 hover:no-underline focus-visible:ring-inset [&>svg]:transition-colors hover:[&>svg]:text-foreground">
        <span className={cn("flex min-w-0 flex-1 items-center gap-4", editing && !general && "pr-12 sm:pr-32")}>
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums",
              theme.chip,
            )}
          >
            {general ? <Layers className="h-4 w-4" /> : String(index ?? 0).padStart(2, "0")}
          </span>
          <span className="min-w-0 truncate">{title}</span>
        </span>
        {!editing && !loading && hasItems && (
          <span className="mr-1 hidden shrink-0 items-center gap-4 font-normal text-muted-foreground sm:flex">
            {posts.ideas.length > 0 && <Counter icon={Lightbulb} count={posts.ideas.length} singular="idea" plural="ideas" />}
            {hasRoute && route ? (
              <UnitRouteBadge subjectId={subjectId} done={route.done} total={route.total} authenticated={authenticated} stepCount={routeSteps.length} />
            ) : status && quizzes.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs tabular-nums">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                {doneCount}/{quizzes.length} hechos
              </span>
            ) : (
              <>
                {pdfs.length > 0 && (
                  <Counter icon={FileText} count={pdfs.length} singular="PDF" plural="PDFs" />
                )}
                {posts.notes.length > 0 && <Counter icon={Newspaper} count={posts.notes.length} singular="apunte web" plural="apuntes web" />}
                {exercises.length + posts.exercises.length > 0 && (
                  <Counter icon={PencilRuler} count={exercises.length + posts.exercises.length} singular="ejercicio" plural="ejercicios" />
                )}
                {cheatsheets.length > 0 && (
                  <Counter icon={ScrollText} count={cheatsheets.length} singular="chuleta" plural="chuletas" />
                )}
                {quizzes.length > 0 && (
                  <Counter
                    icon={ListChecks}
                    count={quizzes.length}
                    singular="cuestionario"
                    plural="cuestionarios"
                  />
                )}
                {tools.length > 0 && <Counter icon={Wrench} count={tools.length} singular="herramienta" plural="herramientas" />}
              </>
            )}
          </span>
        )}
      </AccordionTrigger>

      {/* Fuera del botón del trigger (no se puede anidar un botón en otro), superpuesto sobre su
          extremo derecho, justo antes del chevron. */}
      {editing && !general && (
        <div className="absolute right-12 top-0 flex h-17 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-8 w-8 cursor-pointer sm:inline-flex"
            aria-label={`Renombrar ${title}`}
            onClick={editing.onRename}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-8 w-8 cursor-pointer hover:text-destructive sm:inline-flex"
            aria-label={`Eliminar ${title}`}
            onClick={editing.onDelete}
          >
            <Trash className="h-4 w-4" />
          </Button>
          {editing.dragHandle}
        </div>
      )}

      {/* forceMount: los PDFs de un tema cerrado también van en el HTML del servidor, para que el
          rastreador llegue a ellos (asignatura → tema → PDF) sin abrir el acordeón. */}
      <AccordionContent forceMount className="px-5 pb-5 pt-1 sm:pl-18">
        {editing && (
          <div className="mb-4 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={editing.onAddPdf}>
              <Upload className="h-4 w-4" />
              Añadir PDF
            </Button>
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={editing.onAddQuiz}>
              <ListChecks className="h-4 w-4" />
              Añadir cuestionario
            </Button>
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" asChild>
              <Link href={editing.importQuizHref} title="Importar un cuestionario desde un archivo JSON">
                <FileJson className="h-4 w-4" />
                Importar JSON
              </Link>
            </Button>
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" asChild>
              <Link href={editing.importCheatsheetHref} title="Crear una chuleta importándola desde un JSON">
                <ScrollText className="h-4 w-4" />
                Importar chuleta
              </Link>
            </Button>
            {editing.onEditTools && (
              <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={editing.onEditTools}>
                <Wrench className="h-4 w-4" />
                Herramientas
              </Button>
            )}
            {editing.onEditPath && hasRoute && (
              <Button type="button" size="sm" className="cursor-pointer" onClick={editing.onEditPath}>
                <Route className="h-4 w-4" />
                Editar ruta
              </Button>
            )}
            {/* En pantallas estrechas no caben en la fila del tema (ahí solo queda el asa). */}
            {editing.onRename && (
              <Button type="button" size="sm" variant="outline" className="cursor-pointer sm:hidden" onClick={editing.onRename}>
                <Pencil className="h-4 w-4" />
                Renombrar
              </Button>
            )}
            {editing.onDelete && (
              <Button type="button" size="sm" variant="outline" className="cursor-pointer text-destructive hover:text-destructive sm:hidden" onClick={editing.onDelete}>
                <Trash className="h-4 w-4" />
                Eliminar tema
              </Button>
            )}
          </div>
        )}
        {editing?.onEditPath && !hasRoute && !loading && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-dashed px-3.5 py-3 text-[13px] text-foreground/80">
            <Route className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1 basis-56">Este tema no tiene ruta: los alumnos ven el contenido por secciones. Crea una para decirles por dónde empezar.</span>
            <Button type="button" size="sm" className="cursor-pointer" onClick={editing.onEditPath}>
              Crear ruta
            </Button>
          </div>
        )}
        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando contenido...</p>
        ) : hasItems ? (
          <div className="space-y-6">
            <UnitIdeas ideas={posts.ideas} covers={covers} />
            {hasRoute && route && (
              <UnitPathSection
                id={`ruta-${value}`}
                steps={routeSteps}
                progress={routeProgress}
                subjectId={subjectId}
                nextStepId={route.nextStepId}
                authenticated={authenticated}
                done={route.done}
                total={route.total}
                stepActions={stepActions}
              />
            )}
            <UnitContent
              pdfs={material.pdfs}
              exercises={materialExercises}
              cheatsheets={material.cheatsheets}
              quizzes={material.quizzes}
              tools={unitTools}
              webNotes={posts.notes}
              webExercises={posts.exercises}
              subjectId={subjectId}
              status={status}
              pdfActions={pdfActions}
              quizActions={quizActions}
              cheatsheetActions={cheatsheetActions}
              materialHeading={hasRoute ? "Más material del tema" : undefined}
            />
          </div>
        ) : (
          // Puede tener contenido que el usuario anónimo no ve (cuestionarios), así que el
          // tema se muestra igual en vez de ocultarse.
          <p className="text-sm text-muted-foreground">No hay contenido disponible.</p>
        )}
      </AccordionContent>
    </AccordionItem>
  )
}

// Tema arrastrable: el asa (⠿) es lo único que inicia el arrastre, para que el resto de la fila
// siga abriendo y cerrando el desplegable.
function SortableUnitItem({ editing, ...props }: UnitItemProps & { editing: UnitEditing }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: props.value })

  return (
    <UnitItem
      {...props}
      innerRef={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      dragging={isDragging}
      editing={{
        ...editing,
        dragHandle: (
          <Button
            ref={setActivatorNodeRef}
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Reordenar ${props.title}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </Button>
        ),
      }}
    />
  )
}

// Los errores del back no traen cuerpo útil; solo el estado HTTP distingue los casos.
function conflict(error: unknown) {
  return error instanceof ApiError && error.status === 409
}

export default function SubjectDetailPage({ tools, posts, covers }: { tools: ToolInfo[]; posts: UnitPost[]; covers: Record<string, React.ReactNode> }) {
  const params = useParams<{ subjectId: string }>()
  const subjectId = Number(params.subjectId)
  const searchParams = useSearchParams()
  const router = useRouter()
  const toast = useToast()
  const requestedUnit = searchParams.get("unit")

  const { isAuthenticated } = useAuth()
  const { editing: editMode } = useEditMode()

  const { data: subject, isLoading: subjectLoading } = useSubject(subjectId)
  const { data: units, isLoading: unitsLoading } = useSubjectUnits(subjectId)
  // Pública, sin gating por auth (trae todos los PDFs de la asignatura de una vez).
  const { data: rawPdfs, isLoading: pdfsLoading } = useSubjectPdfs(subjectId)
  // Ejercicios resueltos y exámenes (#378): cada tipo es su propia consulta (el back sin `kind` da solo apuntes).
  // Llegan precargados del servidor; si el back aún no los distingue salen vacíos y la ficha queda como antes.
  const { data: rawExercises } = useSubjectPdfs(subjectId, "EXERCISES")
  const { data: rawExams } = useSubjectPdfs(subjectId, "EXAM")
  // Chuletas (#379): llegan precargadas las visibles; en modo edición el admin pide también las ocultas.
  const { data: publicCheatsheets } = useSubjectCheatsheets(subjectId)
  const { data: adminCheatsheets } = useAdminSubjectCheatsheets(subjectId, editMode)
  const cheatsheets = useMemo(() => (editMode && adminCheatsheets ? adminCheatsheets : (publicCheatsheets ?? [])), [editMode, adminCheatsheets, publicCheatsheets])
  // Requiere sesión (incluye los ocultos al admin); en modo mock, sin JWT real, da 401.
  const { data: authQuizzes, isLoading: authQuizzesLoading } = useSubjectQuizzes(
    subjectId,
    isAuthenticated,
  )
  // Sin sesión, los cuestionarios públicos de la asignatura (el catálogo es público, como /cuestionarios).
  const { data: publicQuizzes, isLoading: publicQuizzesLoading } = usePublicSubjectQuizzes(subjectId, !isAuthenticated)
  // Con sesión, los públicos que pintó el servidor se quedan hasta que llegan los suyos (#526).
  const rawQuizzes = (isAuthenticated ? authQuizzes : undefined) ?? publicQuizzes
  const quizzesLoading = rawQuizzes === undefined && (isAuthenticated ? authQuizzesLoading : publicQuizzesLoading)
  // Estado personal (✓, mejor nota, «N/M hechos»): solo con sesión y cuando ya se conoce.
  const { status: quizStatus, isLoading: statusLoading, isError: statusError } = useQuizStatus(isAuthenticated)
  const status = isAuthenticated && !statusLoading && !statusError ? quizStatus : undefined

  const setCheatsheetVisibility = useSetCheatsheetVisibility()
  const deleteCheatsheet = useDeleteCheatsheet()
  const [cheatsheetEdit, setCheatsheetEdit] = useState<CheatsheetDto | null>(null)
  const deleteSubject = useDeleteSubject()
  const createUnit = useCreateSubjectUnit()
  const updateUnit = useUpdateSubjectUnit()
  const deleteUnit = useDeleteSubjectUnit()
  const reorderUnits = useReorderSubjectUnits()
  const deletePdf = useDeletePdf()
  const deleteQuiz = useDeleteQuiz()

  // Diálogos del modo edición.
  const [pdfSheet, setPdfSheet] = useState<PdfSheetTarget | null>(null)
  const [quizDialog, setQuizDialog] = useState<{ unitId: number | null } | null>(null)
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false)
  const [deletingSubject, setDeletingSubject] = useState(false)
  const [unitDialog, setUnitDialog] = useState<{ unit?: SubjectUnitDto } | null>(null)
  const [unitToDelete, setUnitToDelete] = useState<SubjectUnitDto | null>(null)
  const [toolsTarget, setToolsTarget] = useState<UnitToolsTarget | null>(null)
  // Herramientas que el admin acaba de vincular: el servidor no las conocía al pintar la página.
  const [addedTools, setAddedTools] = useState<UnitToolInfo[]>([])

  const pdfs = useMemo(
    () => (rawPdfs ?? []).map((pdf, index) => toDisplayPdf(pdf, index)),
    [rawPdfs],
  )
  const exercises = useMemo(() => (rawExercises ?? []).map((pdf, index) => toDisplayPdf(pdf, index)), [rawExercises])
  const exams = useMemo(() => (rawExams ?? []).map((pdf, index) => toDisplayPdf(pdf, index)), [rawExams])
  // Un paso de la ruta o el editor pueden apuntar a un documento de cualquier tipo.
  const allPdfs = useMemo(() => [...pdfs, ...exercises, ...exams], [pdfs, exercises, exams])
  const quizzes: QuizDto[] = useMemo(() => rawQuizzes ?? [], [rawQuizzes])

  // Slug → título y resumen de las herramientas que el servidor ha dejado en la página.
  const knownTools = useMemo(() => new Map<string, UnitToolInfo>([...tools, ...addedTools].map((tool) => [tool.slug, tool])), [tools, addedTools])

  const groupByUnit = (list: DisplayPdf[]) => {
    const map = new Map<string, DisplayPdf[]>()
    for (const pdf of list) {
      const key = pdf.subjectUnitId != null ? String(pdf.subjectUnitId) : GENERAL_KEY
      map.set(key, [...(map.get(key) ?? []), pdf])
    }
    return map
  }
  const pdfsByUnit = useMemo(() => groupByUnit(pdfs), [pdfs])
  const exercisesByUnit = useMemo(() => groupByUnit(exercises), [exercises])

  const quizzesByUnit = useMemo(() => {
    const map = new Map<string, QuizDto[]>()
    for (const quiz of quizzes) {
      const key = quiz.subjectUnit?.id != null ? String(quiz.subjectUnit.id) : GENERAL_KEY
      map.set(key, [...(map.get(key) ?? []), quiz])
    }
    return map
  }, [quizzes])

  // Ruta de estudio (#391). La pública llega precargada del servidor; el admin en modo edición pide la suya,
  // con los tests ocultos. El progreso es del usuario (solo con sesión, y si el back no responde, se ignora).
  const { data: publicPath } = useStudyPath(subjectId)
  const { data: adminPath } = useAdminStudyPath(subjectId, editMode)
  const path = editMode && adminPath ? adminPath : publicPath
  const { data: progress, isError: progressError } = useStudyPathProgress(subjectId, isAuthenticated)
  const progressSteps = useMemo(() => (isAuthenticated && !progressError ? progressByStep(progress) : undefined), [isAuthenticated, progressError, progress])
  const catalog: PathCatalog = useMemo(() => {
    const pdfById = new Map(allPdfs.map((pdf) => [pdf.id, pdf]))
    const quizById = new Map(quizzes.flatMap((quiz) => (quiz.id != null ? [[quiz.id, quiz] as const] : [])))
    const unitNames = new Map((units ?? []).map((unit) => [unit.id, unit.name]))
    const cheatsheetById = new Map(
      cheatsheets.flatMap((cheatsheet) =>
        cheatsheet.id != null
          ? [[cheatsheet.id, { id: cheatsheet.id, title: cheatsheet.title ?? "", subjectUnitId: cheatsheet.subjectUnit?.id ?? null, visible: cheatsheet.visible !== false, accessLevel: cheatsheet.accessLevel }] as const]
          : [],
      ),
    )
    return {
      subjectId,
      cheatsheet: (id) => cheatsheetById.get(id),
      pdf: (id) => pdfById.get(id),
      quiz: (id) => quizById.get(id),
      tool: (slug) => tools.find((tool) => tool.slug === slug),
      unitName: (unitId) => (unitId == null ? "General" : (unitNames.get(unitId) ?? undefined)),
    }
  }, [allPdfs, quizzes, units, tools, cheatsheets, subjectId])
  const resolvedByUnit = useMemo(() => {
    const map = new Map<number, ResolvedStep[]>()
    for (const unit of path?.units ?? []) {
      if (unit.subjectUnitId != null) map.set(unit.subjectUnitId, resolveSteps(unit.steps ?? [], catalog, unit.subjectUnitId))
    }
    return map
  }, [path, catalog])
  const closingSteps = useMemo(() => resolveSteps(path?.closing ?? [], catalog, null), [path, catalog])
  const next = findNextStep(path, isAuthenticated && !progressError ? progress : undefined)
  const nextItem = next ? resolveSteps([next.step], catalog, next.unitId)[0] : undefined
  const routeFor = (unitId: number): UnitRoute | undefined => {
    const steps = resolvedByUnit.get(unitId)
    if (!steps || steps.length === 0) return undefined
    const counted = steps.filter((item) => countsForProgress(item.step)).length
    const mine = isAuthenticated && !progressError ? progress?.units?.find((unit) => unit.subjectUnitId === unitId) : undefined
    return {
      steps,
      done: mine && (mine.total ?? 0) > 0 ? mine.done : undefined,
      total: mine && (mine.total ?? 0) > 0 ? (mine.total ?? 0) : counted,
      nextStepId: next?.unitId === unitId ? next.step.id : undefined,
    }
  }
  const [pathEditor, setPathEditor] = useState<StudyPathTarget | null>(null)
  const editorSteps = pathEditor
    ? pathEditor.unitId == null
      ? (adminPath?.closing ?? [])
      : ((adminPath?.units ?? []).find((unit) => unit.subjectUnitId === pathEditor.unitId)?.steps ?? [])
    : []
  const firstUnit = (units ?? []).find((unit) => (resolvedByUnit.get(unit.id ?? -1) ?? []).length > 0)
  const firstStep = firstUnit?.id != null ? resolvedByUnit.get(firstUnit.id)?.[0] : undefined

  const generalCheatsheets = cheatsheetsOfUnit(cheatsheets, null)
  const generalPdfs = pdfsByUnit.get(GENERAL_KEY) ?? []
  const generalExercises = exercisesByUnit.get(GENERAL_KEY) ?? []
  const generalQuizzes = quizzesByUnit.get(GENERAL_KEY) ?? []
  // En modo edición "General" se muestra siempre, para poder añadirle contenido aunque esté vacío.
  const showGeneral = generalPdfs.length > 0 || generalExercises.length > 0 || generalCheatsheets.length > 0 || generalQuizzes.length > 0 || editMode

  // Temas abiertos. Si se llega desde el clic en un tema de la sidebar (?unit=X) ese panel
  // arranca abierto, y si ya se está en la ficha y se pulsa otro tema en la sidebar, se abre
  // también (el acordeón no se remonta al cambiar solo el query param).
  const [openUnits, setOpenUnits] = useState<string[]>(requestedUnit ? [requestedUnit] : [])
  useEffect(() => {
    if (requestedUnit) {
      setOpenUnits((prev) => (prev.includes(requestedUnit) ? prev : [...prev, requestedUnit]))
    }
  }, [requestedUnit])

  // Arrastrar un tema abierto es incómodo (es muy alto): al empezar se pliegan todos y al
  // soltar se restauran.
  const openBeforeDrag = useRef<string[] | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = (event: DragEndEvent) => {
    if (openBeforeDrag.current) {
      setOpenUnits(openBeforeDrag.current)
      openBeforeDrag.current = null
    }
    const { active, over } = event
    if (!units || !over || active.id === over.id) return
    const from = units.findIndex((unit) => String(unit.id) === active.id)
    const to = units.findIndex((unit) => String(unit.id) === over.id)
    if (from < 0 || to < 0) return
    reorderUnits.mutate(
      { subjectId, units: arrayMove(units, from, to) },
      { onError: () => toast.error("No se pudo guardar el nuevo orden de los temas.") },
    )
  }

  const handleCreateUnit = async (name: string) => {
    const nextPosition = Math.max(0, ...(units ?? []).map((unit) => unit.position ?? 0)) + 1
    try {
      await createUnit.mutateAsync({ subjectId, body: { name, position: nextPosition } })
      toast.success("Tema creado.")
    } catch (error) {
      toast.error(conflict(error) ? "Ya existe un tema con ese nombre en esta asignatura." : "No se pudo crear el tema.")
      throw error
    }
  }

  const handleRenameUnit = async (unit: SubjectUnitDto, name: string) => {
    if (unit.id == null) return
    try {
      // El back toma `position` como obligatoria (sin ella la pondría a 0), así que se reenvía.
      await updateUnit.mutateAsync({ id: unit.id, subjectId, body: { name, position: unit.position ?? 0 } })
      toast.success("Tema renombrado.")
    } catch (error) {
      toast.error(conflict(error) ? "Ya existe un tema con ese nombre en esta asignatura." : "No se pudo renombrar el tema.")
      throw error
    }
  }

  const handleDeleteUnit = async (unit: SubjectUnitDto) => {
    if (unit.id == null) return
    try {
      await deleteUnit.mutateAsync({ id: unit.id, subjectId })
      toast.success("Tema eliminado.")
    } catch (error) {
      toast.error(
        conflict(error)
          ? "No se puede eliminar: el tema todavía tiene PDFs. Muévelos o elimínalos antes."
          : "No se pudo eliminar el tema.",
      )
    }
  }

  const handleDeletePdf = async (pdf: DisplayPdf) => {
    try {
      await deletePdf.mutateAsync(pdf.id)
      toast.success("PDF eliminado.")
    } catch {
      toast.error("No se pudo eliminar el PDF.")
    }
  }

  const handleDeleteQuiz = async (quiz: QuizDto) => {
    if (quiz.id == null) return
    try {
      await deleteQuiz.mutateAsync(quiz.id)
      toast.success("Cuestionario eliminado.")
    } catch {
      toast.error("No se pudo eliminar el cuestionario.")
    }
  }

  const handleDeleteSubject = async () => {
    try {
      await deleteSubject.mutateAsync(subjectId)
      toast.success("Asignatura eliminada.")
      router.push("/asignaturas")
    } catch (error) {
      toast.error(
        conflict(error)
          ? "No se puede eliminar: la asignatura todavía tiene temas, PDFs o cuestionarios. Elimínalos antes."
          : "No se pudo eliminar la asignatura.",
      )
    }
  }

  const pdfActions = editMode
    ? (pdf: DisplayPdf) => (
        <AdminMenu
          label={pdf.title}
          onEdit={() => {
            const dto = [...(rawPdfs ?? []), ...(rawExercises ?? []), ...(rawExams ?? [])].find((candidate) => candidate.id === pdf.id)
            if (dto) setPdfSheet({ mode: "edit", pdf: dto })
          }}
          onDelete={() => handleDeletePdf(pdf)}
          deleteTitle="¿Eliminar este PDF?"
          deleteDescription="Se borrará el documento y no se podrá recuperar."
        />
      )
    : undefined

  const quizActions = editMode
    ? (quiz: QuizDto) => (
        <AdminMenu
          label={quiz.name ?? "cuestionario"}
          onEdit={() => router.push(`/admin/cuestionarios/${quiz.id}`)}
          onDelete={() => handleDeleteQuiz(quiz)}
          deleteTitle="¿Eliminar este cuestionario?"
          deleteDescription="Se borrará también con sus preguntas y opciones, y no se podrá recuperar."
        />
      )
    : undefined

  // Chuletas (#379): publicar u ocultar, editar (abre el panel) y eliminar.
  const toggleCheatsheet = async (cheatsheet: CheatsheetDto) => {
    if (cheatsheet.id == null) return
    const visible = cheatsheet.visible === false
    try {
      await setCheatsheetVisibility.mutateAsync({ id: cheatsheet.id, visible })
      toast.success(visible ? "Chuleta publicada." : "Chuleta oculta.")
    } catch {
      toast.error("No se pudo cambiar la visibilidad de la chuleta.")
    }
  }
  const handleDeleteCheatsheet = async (cheatsheet: CheatsheetDto) => {
    if (cheatsheet.id == null) return
    try {
      await deleteCheatsheet.mutateAsync(cheatsheet.id)
      toast.success("Chuleta eliminada.")
    } catch {
      toast.error("No se pudo eliminar la chuleta.")
    }
  }
  const cheatsheetActions = editMode
    ? (cheatsheet: CheatsheetDto) => (
        <AdminMenu
          label={cheatsheet.title ?? "chuleta"}
          onEdit={() => setCheatsheetEdit(cheatsheet)}
          onDelete={() => handleDeleteCheatsheet(cheatsheet)}
          deleteTitle="¿Eliminar esta chuleta?"
          deleteDescription="Se borrará con todas sus secciones y no se podrá recuperar."
          visibility={{ visible: cheatsheet.visible !== false, onToggle: () => toggleCheatsheet(cheatsheet) }}
        />
      )
    : undefined

  // Los pasos de la ruta son enlaces a un PDF, test o chuleta: en modo edición llevan el mismo menú que sus filas (#488, #459).
  const stepActions =
    pdfActions || quizActions || cheatsheetActions
      ? (item: ResolvedStep) => {
          const { pdfId, quizId, cheatSheetId } = item.step
          if (item.kind === "PDF" && pdfActions) {
            const pdf = allPdfs.find((candidate) => candidate.id === pdfId)
            return pdf ? pdfActions(pdf) : null
          }
          if (item.kind === "QUIZ" && quizActions) {
            const quiz = quizzes.find((candidate) => candidate.id === quizId)
            return quiz ? quizActions(quiz) : null
          }
          if (item.kind === "CHEATSHEET" && cheatsheetActions) {
            const cheatsheet = cheatsheets.find((candidate) => candidate.id === cheatSheetId)
            return cheatsheet ? cheatsheetActions(cheatsheet) : null
          }
          return null
        }
      : undefined

  const editingFor = (unit: SubjectUnitDto | null): UnitEditing | undefined =>
    editMode
      ? {
          onAddPdf: () =>
            setPdfSheet({ mode: "create", subjectId, subjectUnitId: unit?.id ?? null }),
          onAddQuiz: () => setQuizDialog({ unitId: unit?.id ?? null }),
          importCheatsheetHref: cheatsheetImportHref({
            subjectId,
            subjectUnitId: unit?.id ?? null,
            returnTo: `/asignaturas/${subjectId}${unit?.id != null ? `?unit=${unit.id}` : ""}`,
          }),
          importQuizHref: quizImportHref({
            subjectId,
            subjectUnitId: unit?.id ?? null,
            // Al volver se reabre el tema desde el que se importó (?unit=).
            returnTo: `/asignaturas/${subjectId}${unit?.id != null ? `?unit=${unit.id}` : ""}`,
          }),
          ...(unit && {
            onRename: () => setUnitDialog({ unit }),
            onDelete: () => setUnitToDelete(unit),
            ...(unit.id != null && {
              onEditTools: () => setToolsTarget({ id: unit.id as number, name: unit.name ?? "el tema", tools: unit.tools ?? [] }),
            }),
            // Hace falta la ruta del admin cargada: guardar reemplaza la ruta entera.
            ...(unit.id != null && adminPath && {
              onEditPath: () => setPathEditor({ unitId: unit.id ?? null, title: unit.name ?? "el tema" }),
              hasPath: (resolvedByUnit.get(unit.id) ?? []).length > 0,
            }),
          }),
        }
      : undefined

  const contentLoading = pdfsLoading || quizzesLoading
  const isLoading = subjectLoading || unitsLoading

  if (isLoading) {
    return (
      <PageContainer className="space-y-6">
        <div className="animate-pulse pt-[30px]">
          <div className="h-[31px] w-24 rounded-t-[10px] bg-muted" />
          <div className="h-44 rounded-[0_16px_16px_16px] bg-muted" />
        </div>
        <div className="animate-pulse h-72 rounded-2xl bg-muted" />
      </PageContainer>
    )
  }

  if (!subject) {
    return <p className="p-8 text-muted-foreground">No se encontró la asignatura.</p>
  }

  const theme = getSubjectTheme(subject.id)
  const unitCount = units?.length ?? 0
  // «8 apuntes · 7 tests · 7 temas»; los recuentos de contenido salen cuando ha cargado.
  const heroCounts = [
    ...(contentLoading
      ? []
      : [
          `${pdfs.length} ${pdfs.length === 1 ? "apunte" : "apuntes"}`,
          ...(exercises.length > 0 ? [`${exercises.length} ${exercises.length === 1 ? "ejercicio" : "ejercicios"}`] : []),
          ...(exams.length > 0 ? [`${exams.length} ${exams.length === 1 ? "examen" : "exámenes"}`] : []),
          `${quizzes.length} ${quizzes.length === 1 ? "test" : "tests"}`,
        ]),
    `${unitCount} ${unitCount === 1 ? "tema" : "temas"}`,
  ].join(" · ")

  return (
    <PageContainer className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/asignaturas"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Asignaturas
        </Link>
        <EditModeToggle />
      </div>

      <SubjectFolder subjectId={subject.id} name={subject.name} size="hero" bodyClassName="relative gap-2 p-5 sm:px-6">
        {editMode && (
          <div className="absolute right-4 top-4 z-10 flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="cursor-pointer bg-background/80 backdrop-blur"
              onClick={() => setSubjectDialogOpen(true)}
            >
              <Pencil className="h-4 w-4" />
              Editar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="cursor-pointer bg-background/80 text-destructive backdrop-blur hover:text-destructive"
              onClick={() => setDeletingSubject(true)}
            >
              <Trash className="h-4 w-4" />
              <span className="sr-only">Eliminar asignatura</span>
            </Button>
          </div>
        )}
        <h1 className={cn("text-3xl font-bold tracking-tight", editMode && "sm:pr-52")}>{subject.name}</h1>
        {subject.description && <p className="max-w-prose text-muted-foreground wrap-anywhere">{subject.description}</p>}
        {/* Enlazadas al plan de estudios del grado, ancladas al curso. */}
        <PlacementBadges placements={subject.placements} variant="full" linked />
        <AdminKeywordChips keywords={subject.keywords} wrap />
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <SubscribeButton subjectId={subject.id} subjectName={subject.name} />
          {isAuthenticated && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/asignaturas/${subject.id}/liga`}>
                <Trophy className="h-4 w-4" />
                Liga del mes
              </Link>
            </Button>
          )}
          {/* Sin cuestionarios en la asignatura no hay fallos que repasar. */}
          {isAuthenticated && quizzes.length > 0 && <ReviewButton subjectId={subject.id} subjectName={subject.name} />}
          {/* El simulacro saca las preguntas de los cuestionarios: sin ellos no hay nada que simular (#390). */}
          {isAuthenticated && quizzes.length > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link href={simulationHref(subjectId)}>
                <Timer className="h-4 w-4" />
                Hacer un simulacro
              </Link>
            </Button>
          )}
          <span className="text-[13px] text-muted-foreground sm:ml-auto">{heroCounts}</span>
        </div>
        {hasPath(path) && (
          <StudyPathHero
            subjectId={subjectId}
            authenticated={isAuthenticated}
            progress={isAuthenticated && !progressError && progress && (progress.total ?? 0) > 0 ? { done: progress.done ?? 0, total: progress.total ?? 0 } : undefined}
            totals={pathTotals(path)}
            next={
              nextItem && next
                ? { href: nextItem.href, label: `${next.unitId == null ? "Cierre" : (catalog.unitName(next.unitId) ?? "Tema")} · ${nextItem.title}`, kind: nextItem.kind, started: progressSteps?.get(next.step.id)?.state === "STARTED" }
                : undefined
            }
            first={firstStep && firstUnit ? { href: firstStep.href, unitName: firstUnit.name ?? "el primer tema" } : undefined}
          />
        )}
      </SubjectFolder>

      {/* Últimos simulacros de la asignatura (solo con sesión; no pinta nada si no hay). */}
      {isAuthenticated && <SimulationHistory subjectId={subject.id} limit={3} title="Tus últimos simulacros" />}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Temas</h2>
          {editMode && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="cursor-pointer"
              onClick={() => setUnitDialog({})}
            >
              <Plus className="h-4 w-4" />
              Añadir tema
            </Button>
          )}
        </div>
        {unitCount > 0 || showGeneral ? (
          // Los temas forman un único panel: filas separadas por líneas finas, la abierta se
          // tiñe y lleva una barra de color, y su contenido cuelga debajo en el mismo fondo.
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            {/* -mb-px: oculta el borde inferior del último tema bajo el recorte del panel (no vale
                last:border-b-0, dnd-kit añade un nodo oculto detrás del último tema). */}
            <Accordion type="multiple" value={openUnits} onValueChange={setOpenUnits} className="-mb-px">
              {showGeneral && (
                <UnitItem
                  value={GENERAL_KEY}
                  title="General"
                  general
                  pdfs={generalPdfs}
                  exercises={generalExercises}
                  cheatsheets={generalCheatsheets}
                  quizzes={generalQuizzes}
                  tools={[]}
                  posts={postsOfUnit(posts, null)}
                  covers={covers}
                  status={status}
                  loading={contentLoading}
                  theme={theme}
                  subjectId={subjectId}
                  authenticated={isAuthenticated}
                  editing={editingFor(null)}
                  pdfActions={pdfActions}
                  quizActions={quizActions}
                  cheatsheetActions={cheatsheetActions}
                />
              )}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={() => {
                  openBeforeDrag.current = openUnits
                  setOpenUnits([])
                }}
                onDragCancel={() => {
                  if (openBeforeDrag.current) setOpenUnits(openBeforeDrag.current)
                  openBeforeDrag.current = null
                }}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={(units ?? []).map((unit) => String(unit.id))}
                  strategy={verticalListSortingStrategy}
                  disabled={!editMode}
                >
                  {units?.map((unit, index) => {
                    const key = unit.id != null ? String(unit.id) : ""
                    const common = {
                      value: key,
                      title: unit.name ?? "",
                      index: index + 1,
                      pdfs: pdfsByUnit.get(key) ?? [],
                      exercises: exercisesByUnit.get(key) ?? [],
                      cheatsheets: unit.id != null ? cheatsheetsOfUnit(cheatsheets, unit.id) : [],
                      quizzes: quizzesByUnit.get(key) ?? [],
                      tools: resolveUnitTools(unit.tools, knownTools),
                      posts: postsOfUnit(posts, unit.id),
                      covers,
                      status,
                      loading: contentLoading,
                      theme,
                      subjectId,
                      authenticated: isAuthenticated,
                      route: unit.id != null ? routeFor(unit.id) : undefined,
                      routeProgress: progressSteps,
                      pdfActions,
                      quizActions,
                      cheatsheetActions,
                      stepActions,
                    }
                    const editing = editingFor(unit)
                    return editing ? (
                      <SortableUnitItem key={unit.id} {...common} editing={editing} />
                    ) : (
                      <UnitItem key={unit.id} {...common} />
                    )
                  })}
                </SortableContext>
              </DndContext>
            </Accordion>
          </div>
        ) : (
          <p className="text-muted-foreground">Esta asignatura todavía no tiene temas.</p>
        )}
      </section>

      {/* Cierre de la asignatura (#391): pasos después del último tema. El admin lo crea o lo edita aquí. */}
      <StudyPathClosing
        steps={closingSteps}
        progress={progressSteps}
        subjectId={subjectId}
        nextStepId={next?.unitId == null ? next?.step.id : undefined}
        authenticated={isAuthenticated}
        stepActions={stepActions}
        actions={
          editMode && adminPath ? (
            <Button type="button" size="sm" className="cursor-pointer" onClick={() => setPathEditor({ unitId: null, title: "el cierre" })}>
              <Route className="h-4 w-4" />
              Editar cierre
            </Button>
          ) : undefined
        }
      />
      {editMode && adminPath && closingSteps.length === 0 && (
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setPathEditor({ unitId: null, title: "el cierre" })}>
          <Route className="h-4 w-4" />
          Crear el cierre de la asignatura
        </Button>
      )}

      {/* Exámenes (#378): de toda la asignatura, por curso y convocatoria, no por tema. */}
      <ExamSection
        exams={exams}
        subjectId={subjectId}
        pdfActions={pdfActions}
        onAdd={editMode ? () => setPdfSheet({ mode: "create", subjectId, subjectUnitId: null, kind: "EXAM" }) : undefined}
      />

      <StudyPathEditor
        open={pathEditor != null && adminPath != null}
        onOpenChange={(open) => !open && setPathEditor(null)}
        subjectId={subjectId}
        target={pathEditor}
        steps={editorSteps}
        pdfs={allPdfs}
        quizzes={quizzes}
        tools={tools}
        cheatsheets={cheatsheets}
      />

      {toolsTarget && (
        <UnitToolsDialog
          target={toolsTarget}
          subjectId={subjectId}
          onOpenChange={(open) => !open && setToolsTarget(null)}
          onSaved={(saved) => setAddedTools((current) => [...current, ...saved])}
        />
      )}

      <CheatsheetEditSheet cheatsheet={cheatsheetEdit} onOpenChange={(open) => !open && setCheatsheetEdit(null)} />

      <PdfSheet target={pdfSheet} onOpenChange={(open) => !open && setPdfSheet(null)} />

      <QuizFormDialog
        open={quizDialog != null}
        onOpenChange={(open) => !open && setQuizDialog(null)}
        subjectId={subjectId}
        subjectUnitId={quizDialog?.unitId ?? null}
      />

      <SubjectFormDialog open={subjectDialogOpen} onOpenChange={setSubjectDialogOpen} subject={subject} />

      <NameDialog
        open={unitDialog != null}
        onOpenChange={(open) => !open && setUnitDialog(null)}
        title={unitDialog?.unit ? "Renombrar tema" : "Añadir tema"}
        nameLabel="Nombre del tema"
        namePlaceholder="Ej: Tema 1: Límites y continuidad"
        initial={{ name: unitDialog?.unit?.name ?? "", description: "" }}
        submitLabel={unitDialog?.unit ? "Guardar" : "Añadir"}
        onSubmit={async (values) => {
          if (unitDialog?.unit) await handleRenameUnit(unitDialog.unit, values.name)
          else await handleCreateUnit(values.name)
        }}
      />

      <ConfirmDialog
        open={unitToDelete != null}
        onOpenChange={(open) => !open && setUnitToDelete(null)}
        title={`¿Eliminar "${unitToDelete?.name ?? "el tema"}"?`}
        description="Esta acción no se puede deshacer. Si el tema todavía tiene PDFs no se podrá eliminar: muévelos o elimínalos antes."
        onConfirm={async () => {
          if (unitToDelete) await handleDeleteUnit(unitToDelete)
        }}
      />

      <ConfirmDialog
        open={deletingSubject}
        onOpenChange={setDeletingSubject}
        title={`¿Eliminar "${subject.name}"?`}
        description="Esta acción no se puede deshacer. Si la asignatura todavía tiene temas, PDFs o cuestionarios no se podrá eliminar: elimínalos antes."
        onConfirm={handleDeleteSubject}
      />
    </PageContainer>
  )
}

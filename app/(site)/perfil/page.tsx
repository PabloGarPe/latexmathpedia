"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Sparkles } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { AvatarSection } from "@/components/profile/avatar-section"
import { readProfileNext } from "@/components/profile/profile-completion-guard"
import { SettingsPageHeader } from "@/components/settings/settings-page-header"
import { SettingsSection } from "@/components/settings/settings-section"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CourseSubscribeButton } from "@/components/subscriptions/course-subscribe-button"
import { Textarea } from "@/components/ui/textarea"
import { UserAvatar } from "@/components/user-avatar"
import { useAuth } from "@/contexts/auth-context"
import { useCurriculum, useDegrees } from "@/hooks/api/use-degrees"
import { useMe, useUpdateMe } from "@/hooks/api/use-profile"
import { useToast } from "@/hooks/use-toast"
import type { DegreeDto } from "@/lib/api/degrees"
import { ApiError } from "@/lib/api/errors"
import { PROFILE_LIMITS, USERNAME_PATTERN } from "@/lib/api/profile"
import { degreeYears, formatYearLong } from "@/lib/degrees"
import { degreeShortName } from "@/lib/profile"

const USERNAME_RULES =
  "De 3 a 30 caracteres: letras sin tilde, números, punto, guion y guion bajo (sin espacios)."

const optionalText = (max: number) =>
  z.string().trim().max(max, `Máximo ${max} caracteres`)

// Mismas reglas que el back (UpdateUserAccountDto).
const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "El nombre de usuario es obligatorio")
    .regex(USERNAME_PATTERN, USERNAME_RULES),
  firstName: optionalText(PROFILE_LIMITS.name),
  lastName: optionalText(PROFILE_LIMITS.name),
  bio: optionalText(PROFILE_LIMITS.bio),
  university: optionalText(PROFILE_LIMITS.university),
  studies: optionalText(PROFILE_LIMITS.studies),
  // Ids como string porque los Select de shadcn trabajan con strings; "" = sin grado / sin curso.
  // Se convierten a number | null al enviar.
  degreeId: z.string(),
  currentYear: z.string(),
})

type ProfileFormValues = z.infer<typeof profileSchema>

// PUT /me es un reemplazo completo: se envía todo y lo vacío va como null (el back lo borra).
const emptyToNull = (value: string) => value.trim() || null

// Radix no admite "" como valor de un SelectItem: este centinela representa "sin grado" / "sin indicar".
const NONE = "none"

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null
}

// Etiqueta + control + ayuda/error de un campo del formulario.
function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError message={error} />
    </div>
  )
}

// Recuadro bajo grado y curso: cuántas asignaturas tiene el curso y el botón para suscribirse (o
// "Suscrito ✓"). Usa el grado y el curso del formulario, no los guardados: se actualiza al cambiar
// el selector.
function CourseBox({ degree, year }: { degree: DegreeDto; year: number }) {
  const curriculum = useCurriculum(degree.id, { year })
  const count = curriculum.data?.years?.[0]?.subjects?.length
  const course = `${formatYearLong(year)} de ${degreeShortName(degree.name ?? "")}`

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-3.5 py-3 text-sm">
      <p className="min-w-60 flex-1 leading-snug">
        {count === 0 ? (
          <>
            {course} todavía no tiene asignaturas. Suscríbete y te avisaremos cuando se añadan.
          </>
        ) : count != null ? (
          <>
            {course} tiene{" "}
            <b>
              {count} {count === 1 ? "asignatura" : "asignaturas"}
            </b>
            . Suscríbete y te avisaremos de lo nuevo, también de las que se añadan más adelante.
          </>
        ) : (
          <>Suscríbete a {course} y te avisaremos de lo nuevo, también de las asignaturas que se añadan más adelante.</>
        )}
      </p>
      {degree.id != null && (
        <CourseSubscribeButton
          degreeId={degree.id}
          year={year}
          size="default"
          label="Suscribirme al curso"
          subscribedLabel="Suscrito"
          subscribedIcon={<Check className="h-4 w-4" />}
        />
      )}
    </div>
  )
}

// Datos personales y foto. El perfil se considera completo cuando hay username guardado
// (profileCompletedAt lo fija el back en el primer PUT correcto).
export default function ProfilePage() {
  const { isAuthenticated, givenName, familyName } = useAuth()
  const toast = useToast()
  const { data: me, isLoading } = useMe(isAuthenticated)
  const updateMe = useUpdateMe()
  const degreesQuery = useDegrees(isAuthenticated)
  // Universidad y Estudios van tras un enlace; se abren solos si ya tienen valor.
  const [otherOpen, setOtherOpen] = useState(false)
  const router = useRouter()
  // Página de la que venía quien entra a completar el perfil (?next=). Se lee de window para no
  // obligar a envolver la página en Suspense por useSearchParams.
  const [next, setNext] = useState<string | null>(null)
  useEffect(() => setNext(readProfileNext(window.location.search)), [])
  // Solo con /me cargado: si falla (modo mock, 401) no se da el perfil por incompleto.
  const isIncomplete = me != null && me.profileCompletedAt == null

  // Valores iniciales desde /me. Si el perfil aún no está completo y no tiene nombre, se
  // precarga el de Keycloak, pero solo en el formulario: no se guarda hasta que el usuario pulse Guardar.
  const values = useMemo<ProfileFormValues>(() => {
    const prefill = me != null && isIncomplete && !me.firstName && !me.lastName
    return {
      username: me?.username ?? "",
      firstName: me?.firstName || (prefill && givenName) || "",
      lastName: me?.lastName || (prefill && familyName) || "",
      bio: me?.bio ?? "",
      university: me?.university ?? "",
      studies: me?.studies ?? "",
      degreeId: me?.degree?.id != null ? String(me.degree.id) : "",
      currentYear: me?.currentYear != null ? String(me.currentYear) : "",
    }
  }, [me, isIncomplete, givenName, familyName])

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values,
  })

  const bioLength = watch("bio").length
  const degreeIdValue = watch("degreeId")
  const currentYearValue = watch("currentYear")

  // Si el grado del perfil no viniera en el catálogo (p. ej. aún cargando), se añade igualmente
  // para que el Select pueda mostrarlo.
  const degrees = useMemo<DegreeDto[]>(() => {
    const list = degreesQuery.data ?? []
    return me?.degree?.id != null && !list.some((degree) => degree.id === me.degree?.id)
      ? [...list, me.degree]
      : list
  }, [degreesQuery.data, me?.degree])
  const selectedDegree = degrees.find((degree) => String(degree.id) === degreeIdValue)
  const years = degreeYears(selectedDegree)

  // Al cambiar de grado se reinicia el curso: el anterior puede no existir en el nuevo.
  const handleDegreeChange = (value: string) => {
    setValue("degreeId", value === NONE ? "" : value, { shouldDirty: true })
    setValue("currentYear", "", { shouldDirty: true })
    // "Mi grado no está en la lista": se abren Universidad y Estudios para escribirlo.
    if (value === NONE) setOtherOpen(true)
  }

  const onSubmit = async (formValues: ProfileFormValues) => {
    const degreeId = formValues.degreeId ? Number(formValues.degreeId) : null
    // El curso no se guarda sin grado (el back da 400).
    const currentYear = degreeId != null && formValues.currentYear ? Number(formValues.currentYear) : null
    try {
      await updateMe.mutateAsync({
        username: formValues.username.trim(),
        firstName: emptyToNull(formValues.firstName),
        lastName: emptyToNull(formValues.lastName),
        bio: emptyToNull(formValues.bio),
        university: emptyToNull(formValues.university),
        studies: emptyToNull(formValues.studies),
        degreeId,
        currentYear,
      })
      toast.success("Perfil actualizado correctamente.")
      reset(formValues)
      // Quien venía a completar el perfil desde otra página vuelve a ella (?next=). La suscripción
      // al curso ya no se ofrece aquí: tiene su recuadro en el propio formulario.
      if (next) router.push(next)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("username", { type: "server", message: "Ese nombre de usuario ya está en uso" })
      } else if (error instanceof ApiError && error.status === 404) {
        // El grado se borró mientras el formulario estaba abierto: se refresca el catálogo.
        setError("degreeId", { type: "server", message: "El grado elegido ya no existe." })
        void degreesQuery.refetch()
      } else if (error instanceof ApiError && error.status === 400 && currentYear != null) {
        setError("currentYear", { type: "server", message: "El curso elegido no existe en ese grado." })
      } else {
        toast.error("No se pudo actualizar el perfil. Revisa los campos e inténtalo de nuevo.")
      }
    }
  }

  const usernameValue = watch("username")
  const hasSavedOther = Boolean(me?.university || me?.studies)
  const courseYear = currentYearValue ? Number(currentYearValue) : null
  const needsSave = isDirty || isIncomplete

  // Universidad y Estudios se abren solos si ya tienen valor guardado; una vez abiertos no se
  // cierran aunque se vacíen, para no quitar el campo mientras se escribe.
  useEffect(() => {
    if (hasSavedOther) setOtherOpen(true)
  }, [hasSavedOther])

  // Con cambios sin guardar, el navegador avisa antes de cerrar o recargar la pestaña.
  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isDirty])

  return (
    <>
      <SettingsPageHeader
        title="Perfil"
        description="Tu grado y tu curso personalizan la portada y los avisos. Tu nombre y tu foto salen en tus comentarios y en los apuntes que firmas."
      />

      {!isLoading && isIncomplete && (
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertTitle>Completa tu perfil</AlertTitle>
          <AlertDescription>
            Elige tu nombre de usuario: es el que verán los demás en tus apuntes y en la plataforma. El resto de
            campos son opcionales.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <SettingsSection
          title="Tus estudios"
          description="Lo usamos para enseñarte primero lo de tu curso."
          className="gap-4"
        >
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="degreeId" label="Grado" error={errors.degreeId?.message}>
                <Select
                  value={degreeIdValue}
                  onValueChange={handleDegreeChange}
                  disabled={!me || (degreesQuery.isPending && me?.degree == null)}
                >
                  <SelectTrigger id="degreeId" className="w-full min-w-0 *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:overflow-hidden" aria-invalid={Boolean(errors.degreeId)}>
                    <SelectValue placeholder="Elige tu grado" />
                  </SelectTrigger>
                  <SelectContent>
                    {degrees.map((degree) => (
                      <SelectItem key={degree.id} value={String(degree.id)}>
                        <span>{degree.name}</span>
                        {degree.university && <span className="text-muted-foreground">· {degree.university}</span>}
                      </SelectItem>
                    ))}
                    <SelectItem value={NONE}>Mi grado no está en la lista</SelectItem>
                  </SelectContent>
                </Select>
                {degreesQuery.isError && (
                  <p className="text-sm text-muted-foreground">
                    No se pudo cargar la lista de grados. Puedes indicar tus estudios en los campos de texto.
                  </p>
                )}
              </Field>

              <Field id="currentYear" label="Curso" error={errors.currentYear?.message}>
                <Select
                  value={currentYearValue}
                  onValueChange={(value) =>
                    setValue("currentYear", value === NONE ? "" : value, { shouldDirty: true })
                  }
                  disabled={!selectedDegree}
                >
                  <SelectTrigger id="currentYear" className="w-full min-w-0" aria-invalid={Boolean(errors.currentYear)}>
                    <SelectValue placeholder="Elige tu curso" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {formatYearLong(year)}
                      </SelectItem>
                    ))}
                    <SelectItem value={NONE}>Sin indicar</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {selectedDegree && courseYear != null && <CourseBox degree={selectedDegree} year={courseYear} />}

            {!otherOpen && (
              <button
                type="button"
                aria-expanded={false}
                onClick={() => setOtherOpen(true)}
                className="min-h-8 cursor-pointer text-[13px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                ¿Estudias en otra universidad o en otro grado?
              </button>
            )}
            {otherOpen && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="university" label="Universidad" error={errors.university?.message}>
                  <Input
                    id="university"
                    autoComplete="organization"
                    placeholder="Universidad de Oviedo"
                    aria-invalid={Boolean(errors.university)}
                    {...register("university")}
                  />
                </Field>
                <Field id="studies" label="Estudios" error={errors.studies?.message}>
                  <Input
                    id="studies"
                    placeholder="Doble grado en…"
                    aria-invalid={Boolean(errors.studies)}
                    {...register("studies")}
                  />
                </Field>
              </div>
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          title="Cómo te ven los demás"
          description="En comentarios, autorías de apuntes y clasificaciones de cuestionarios."
        >
          <div className="space-y-5">
            <AvatarSection />

            <Field id="username" label="Nombre de usuario" hint={USERNAME_RULES} error={errors.username?.message}>
              <Input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.username)}
                {...register("username")}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="firstName" label="Nombre" error={errors.firstName?.message}>
                <Input
                  id="firstName"
                  autoComplete="given-name"
                  placeholder="Opcional"
                  aria-invalid={Boolean(errors.firstName)}
                  {...register("firstName")}
                />
              </Field>
              <Field id="lastName" label="Apellidos" error={errors.lastName?.message}>
                <Input
                  id="lastName"
                  autoComplete="family-name"
                  placeholder="Opcional"
                  aria-invalid={Boolean(errors.lastName)}
                  {...register("lastName")}
                />
              </Field>
            </div>

            <Field id="bio" label="Biografía" error={errors.bio?.message}>
              <Textarea
                id="bio"
                rows={3}
                placeholder="Qué estudias, qué te gusta…"
                aria-invalid={Boolean(errors.bio)}
                {...register("bio")}
              />
              <p
                className={`text-right text-xs ${
                  bioLength > PROFILE_LIMITS.bio ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {bioLength}/{PROFILE_LIMITS.bio}
              </p>
            </Field>

            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-medium text-muted-foreground">Así se ve en un comentario</p>
              <div className="flex items-start gap-2.5">
                <UserAvatar
                  user={{ ...(me ?? {}), username: usernameValue.trim() || me?.username }}
                  initialsLength={2}
                  className="size-8 shrink-0 text-xs"
                />
                <div className="min-w-0 space-y-0.5 text-sm">
                  <p>
                    <b>{usernameValue.trim() || me?.username || "tu nombre"}</b>{" "}
                    <span className="text-xs text-muted-foreground">· hace 2 horas</span>
                  </p>
                  <p className="text-muted-foreground">¿Alguien sabe en qué tema entra el lema de Gronwall?</p>
                </div>
              </div>
            </div>
          </div>
        </SettingsSection>

        {needsSave && (
          <div
            role="region"
            aria-label="Cambios sin guardar"
            className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl bg-foreground px-4 py-3 text-background shadow-lg"
          >
            <p className="min-w-48 flex-1 text-sm">
              {isDirty ? "Tienes cambios sin guardar" : "Guarda tu perfil para completarlo"}
            </p>
            {isDirty && (
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
                onClick={() => reset(values)}
              >
                Descartar
              </Button>
            )}
            <Button
              type="submit"
              className="cursor-pointer bg-background font-semibold text-foreground hover:bg-background/90"
              disabled={!me || isSubmitting}
            >
              Guardar
            </Button>
          </div>
        )}
      </form>
    </>
  )
}

"use client"

import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { searchByName } from "@/components/ui/subject-unit-picker"
import { cn } from "@/lib/utils"

export const ALL_SUBJECTS = "__all__"
export const MY_SUBJECTS = "__mine__"

type SubjectOption = { id?: number; name?: string }

// Filtro por asignatura con buscador. Valores: ALL_SUBJECTS, MY_SUBJECTS (solo con
// `showMine`, es decir, con sesión) o el id de la asignatura como texto.
export function QuizSubjectFilter({
  value,
  onChange,
  subjects,
  showMine,
}: {
  value: string
  onChange: (value: string) => void
  subjects: SubjectOption[] | undefined
  showMine: boolean
}) {
  const [open, setOpen] = useState(false)

  const label =
    value === ALL_SUBJECTS
      ? "Todas las asignaturas"
      : value === MY_SUBJECTS
        ? "Mis asignaturas"
        : (subjects?.find((subject) => String(subject.id) === value)?.name ?? "Filtrar por asignatura")

  const select = (next: string) => {
    onChange(next)
    setOpen(false)
  }

  const check = (selected: boolean) => (
    <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[240px] cursor-pointer justify-between"
        >
          <span className="truncate">{label}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-56 p-0">
        <Command filter={searchByName}>
          <CommandInput placeholder="Buscar asignatura..." />
          <CommandList className="max-h-[min(18rem,var(--radix-popover-content-available-height))]">
            <CommandEmpty>No se encontraron asignaturas.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value={ALL_SUBJECTS}
                keywords={["Todas las asignaturas"]}
                onSelect={() => select(ALL_SUBJECTS)}
              >
                {check(value === ALL_SUBJECTS)}
                Todas las asignaturas
              </CommandItem>
              {showMine && (
                <CommandItem
                  value={MY_SUBJECTS}
                  keywords={["Mis asignaturas"]}
                  onSelect={() => select(MY_SUBJECTS)}
                >
                  {check(value === MY_SUBJECTS)}
                  Mis asignaturas
                </CommandItem>
              )}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              {subjects?.map((subject) => (
                <CommandItem
                  key={subject.id}
                  value={String(subject.id)}
                  keywords={[subject.name ?? ""]}
                  onSelect={() => select(String(subject.id))}
                >
                  {check(value === String(subject.id))}
                  {subject.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

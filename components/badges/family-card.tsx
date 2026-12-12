import { BadgeIcon } from "@/components/badges/badge-icon"
import {
  DONE_BAR,
  LOCKED_CHIP,
  formatThreshold,
  nextPhrase,
  nextPointsText,
  progressPercent,
  progressText,
  tierStyle,
  tierText,
  type BadgeFamily,
} from "@/lib/badges"
import { cn } from "@/lib/utils"

// Una familia de insignias: icono en el color del nivel más alto conseguido, los umbrales como
// píldoras (en color las conseguidas), la frase de la siguiente y la barra de progreso.
export function FamilyCard({ family }: { family: BadgeFamily }) {
  const text = progressText(family)
  const barColor = family.done ? DONE_BAR : tierStyle(family.next?.index ?? 0).bar

  return (
    <article className="flex flex-col gap-2.5 rounded-xl border p-3.5">
      <div className="flex items-center gap-2.5">
        <BadgeIcon icon={family.icon} tierIndex={family.top ? (family.single ? 1 : family.top.index) : null} />
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-tight">{family.name}</h3>
          <p className="text-xs text-muted-foreground">{tierText(family)}</p>
        </div>
      </div>

      {!family.single && (
        <ol aria-label="Niveles de la insignia" className="flex flex-wrap gap-1.5">
          {family.tiers.map((tier) => (
            <li
              key={tier.badge.code}
              title={`${tier.name}: ${formatThreshold(tier.badge.threshold ?? 0)} ${family.unit} (+${tier.badge.points ?? 0} pts)`}
              className={cn(
                "min-w-8.5 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums",
                tier.unlocked ? tierStyle(tier.index).chip : LOCKED_CHIP,
              )}
            >
              {formatThreshold(tier.badge.threshold ?? 0)}
              <span className="sr-only"> ({tier.name}, {tier.unlocked ? "conseguida" : "por conseguir"})</span>
            </li>
          ))}
        </ol>
      )}

      <p className="text-[13px] leading-snug">{nextPhrase(family)}</p>
      <span
        role="img"
        aria-label={text}
        className="block h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <span className={cn("block h-full rounded-full", barColor)} style={{ width: `${progressPercent(family)}%` }} />
      </span>
      <p className="mt-auto flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        <span>{text}</span>
        <span className="shrink-0">{nextPointsText(family)}</span>
      </p>
    </article>
  )
}

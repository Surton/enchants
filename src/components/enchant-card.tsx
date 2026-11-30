import { ExternalLinkIcon, SparklesIcon } from "lucide-react"

import { GameIcon } from "@/components/game-icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ITEMS } from "@/lib/data"
import type { Strings } from "@/lib/i18n"
import type { Enchant, Lang } from "@/lib/types"
import { cn } from "@/lib/utils"
import { wowheadUrl } from "@/lib/wowhead"

// Item names in the game's quality colours (index.css: --q0 … --q5).
const QUALITY_TEXT = [
  "text-q0",
  "text-q1",
  "text-q2",
  "text-q3",
  "text-q4",
  "text-q5",
]

/** One enchant: its names in both languages, what it gives, the reagents, links to Wowhead. */
export function EnchantCard({
  enchant,
  lang,
  t,
}: {
  enchant: Enchant
  lang: Lang
  t: Strings
}) {
  const other: Lang = lang === "ru" ? "en" : "ru"
  const otherName =
    enchant.name[other] !== enchant.name[lang] ? enchant.name[other] : null
  return (
    <article className="flex flex-col">
      <div className="flex items-start gap-4">
        <GameIcon icon={enchant.icon} size={48} />
        <div className="min-w-0 pt-0.5">
          <h2 className="font-heading text-lg leading-snug font-semibold text-balance">
            {enchant.name[lang]}
          </h2>
          {otherName && (
            <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
              <Badge
                variant="outline"
                className="mt-px h-[18px] px-1.5 text-[10px] tracking-wide"
              >
                {other.toUpperCase()}
              </Badge>
              <span className="min-w-0 select-all">{otherName}</span>
            </p>
          )}
        </div>
      </div>

      {enchant.desc[lang] !== "" && (
        <p className="mt-5 text-sm leading-relaxed text-pretty">
          {enchant.desc[lang]}
        </p>
      )}

      <h3 className="mt-6 mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {t.reagents}
      </h3>
      {enchant.reagents.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.noReagents}</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {enchant.reagents.map(({ item, qty }) => {
            const info = ITEMS[item]
            return (
              <li key={item}>
                <a
                  href={wowheadUrl("item", item, lang)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors outline-none hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <GameIcon icon={info?.icon ?? null} size={32} />
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-sm font-medium",
                      QUALITY_TEXT[info?.quality ?? 1]
                    )}
                  >
                    {info?.name[lang] ?? `#${item}`}
                  </span>
                  <span className="text-sm font-medium tabular-nums">
                    ×{qty}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      )}

      <Button asChild variant="outline" className="mt-6 self-start">
        <a
          href={wowheadUrl("spell", enchant.id, lang)}
          target="_blank"
          rel="noreferrer"
        >
          {t.openOnWowhead}
          <ExternalLinkIcon data-icon="inline-end" />
        </a>
      </Button>
    </article>
  )
}

/** The card's place before an enchant is picked. */
export function CardPlaceholder({ t }: { t: Strings }) {
  return (
    <Empty className="min-h-72 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SparklesIcon />
        </EmptyMedia>
        <EmptyTitle>{t.pickTitle}</EmptyTitle>
        <EmptyDescription>{t.pickText}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

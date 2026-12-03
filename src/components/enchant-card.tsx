import { ExternalLinkIcon, SparklesIcon } from "lucide-react"

import { CopyButton } from "@/components/copy-button"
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
import { CHARACTER, ITEMS } from "@/lib/data"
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
          {!enchant.learned && (
            <Badge
              variant="secondary"
              className="mt-2"
              title={t.notLearnedHint(CHARACTER)}
            >
              {t.notLearned}
            </Badge>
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
        <ul className="flex flex-col gap-1">
          {enchant.reagents.map(({ item, qty }) => {
            const info = ITEMS[item]
            const name = info?.name[lang] ?? `#${item}`
            const url = wowheadUrl("item", item, lang)
            // The name is plain text to select and copy (for the auction house search); the icon
            // and the arrow lead to Wowhead and show its tooltip.
            return (
              <li key={item} className="flex items-center gap-3">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <GameIcon icon={info?.icon ?? null} size={32} />
                </a>
                <span
                  data-vaul-no-drag
                  className={cn(
                    "min-w-0 flex-1 text-sm font-medium break-words select-all",
                    QUALITY_TEXT[info?.quality ?? 1]
                  )}
                >
                  {name}
                </span>
                <span className="text-sm font-medium tabular-nums">×{qty}</span>
                <span className="-mr-1.5 flex shrink-0 items-center">
                  <CopyButton
                    text={name}
                    label={t.copyName(name)}
                    done={t.copied}
                  />
                  <Button
                    asChild
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                  >
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t.itemOnWowhead(name)}
                    >
                      <ExternalLinkIcon />
                    </a>
                  </Button>
                </span>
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

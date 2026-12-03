import { SearchXIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { SLOT_LABELS, type Strings } from "@/lib/i18n"
import type { Enchant, Lang, Slot } from "@/lib/types"
import { cn } from "@/lib/utils"

export function enchantRowId(id: number): string {
  return `enchant-${id}`
}

/** Where the search did find enchants when the list has none: in other slots or the other view. */
export interface Elsewhere {
  text: string
  /** The button that shows them. */
  action: string
  onAction: () => void
}

/** The enchants under slot headings, in the order the import gave them. */
export function EnchantList({
  lang,
  t,
  enchants,
  selected,
  onSelect,
  elsewhere,
}: {
  lang: Lang
  t: Strings
  /** Already filtered and in order. */
  enchants: readonly Enchant[]
  selected: number | null
  onSelect: (id: number) => void
  elsewhere: Elsewhere | null
}) {
  if (enchants.length === 0) {
    return (
      <Empty className="mt-6 border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>{t.noneTitle}</EmptyTitle>
          <EmptyDescription>{elsewhere?.text ?? t.noneText}</EmptyDescription>
        </EmptyHeader>
        {elsewhere && (
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={elsewhere.onAction}>
              {elsewhere.action}
            </Button>
          </EmptyContent>
        )}
      </Empty>
    )
  }

  const sections: { slot: Slot; items: Enchant[] }[] = []
  for (const e of enchants) {
    const last = sections.at(-1)
    if (last?.slot === e.slot) last.items.push(e)
    else sections.push({ slot: e.slot, items: [e] })
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      {sections.map(({ slot, items }) => (
        <section key={slot} aria-labelledby={`slot-${slot}`}>
          <h2
            id={`slot-${slot}`}
            className="flex items-baseline gap-2 px-3 pb-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase"
          >
            {SLOT_LABELS[slot][lang]}
            <span className="tabular-nums opacity-70">{items.length}</span>
          </h2>
          <ul className="flex flex-col">
            {items.map((e) => {
              const active = e.id === selected
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    id={enchantRowId(e.id)}
                    onClick={() => onSelect(e.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full min-w-0 flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-colors outline-none hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50",
                      active && "bg-muted hover:bg-muted"
                    )}
                  >
                    <span className="max-w-full truncate text-sm font-medium">
                      {e.short[lang]}
                    </span>
                    {e.effect[lang] !== "" && (
                      <span className="max-w-full truncate text-xs text-muted-foreground">
                        {e.effect[lang]}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

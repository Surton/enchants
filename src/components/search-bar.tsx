import { useEffect, useRef } from "react"
import { SearchIcon, XIcon } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SLOT_LABELS, type Strings } from "@/lib/i18n"
import type { Lang, Slot } from "@/lib/types"

export type SlotFilter = Slot | "ALL"

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select") !== null)
  )
}

/** The search field and the slot chips: they stay at the top while the list scrolls. */
export function SearchBar({
  lang,
  t,
  query,
  onQuery,
  slot,
  onSlot,
  slots,
  counts,
}: {
  lang: Lang
  t: Strings
  query: string
  onQuery: (query: string) => void
  slot: SlotFilter
  onSlot: (slot: SlotFilter) => void
  /** The slots that have enchants, in the list's order. */
  slots: readonly Slot[]
  /** How many enchants the search leaves in each slot, and in all. */
  counts: Record<SlotFilter, number>
}) {
  const input = useRef<HTMLInputElement>(null)

  // "/" puts the cursor in the search, as on many sites.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTyping(event.target)
      )
        return
      event.preventDefault()
      input.current?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="flex flex-col gap-3">
      <InputGroup className="h-10 bg-background">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return
            if (query !== "") onQuery("")
            else event.currentTarget.blur()
          }}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchLabel}
          autoComplete="off"
          spellCheck={false}
          className="text-base sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        <InputGroupAddon align="inline-end">
          {query !== "" ? (
            <InputGroupButton
              size="icon-xs"
              onClick={() => onQuery("")}
              aria-label={t.clearSearch}
              title={t.clearSearch}
            >
              <XIcon />
            </InputGroupButton>
          ) : (
            <Kbd className="hidden sm:inline-flex">/</Kbd>
          )}
        </InputGroupAddon>
      </InputGroup>

      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        spacing={1}
        value={slot}
        onValueChange={(value) => {
          if (value !== "") onSlot(value as SlotFilter)
        }}
        aria-label={t.slotsLabel}
        className="-mx-4 w-auto max-w-none [scrollbar-width:none] flex-nowrap justify-start overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {(["ALL", ...slots] as const).map((s) => (
          <ToggleGroupItem
            key={s}
            value={s}
            disabled={counts[s] === 0 && s !== slot}
            className="gap-1.5"
          >
            {s === "ALL" ? t.all : SLOT_LABELS[s][lang]}
            <span className="text-muted-foreground tabular-nums">
              {counts[s]}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

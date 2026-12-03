import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

import { CardPlaceholder, EnchantCard } from "@/components/enchant-card"
import {
  EnchantList,
  enchantRowId,
  type Elsewhere,
} from "@/components/enchant-list"
import { SearchBar, type SlotFilter } from "@/components/search-bar"
import { SiteHeader } from "@/components/site-header"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useHashSelection } from "@/hooks/use-hash-selection"
import { useMediaQuery } from "@/hooks/use-media-query"
import {
  CHARACTER,
  ENCHANTS,
  VIEW_COUNTS,
  enchantById,
  isKnownEnchant,
  viewOf,
  type View,
} from "@/lib/data"
import { STRINGS, useLang } from "@/lib/i18n"
import { buildIndex, search } from "@/lib/search"
import { SLOTS, type Enchant, type Slot } from "@/lib/types"
import { loadWowheadTooltips } from "@/lib/wowhead"

const INDEX = buildIndex(ENCHANTS)
const slotsOf = (view: View) =>
  SLOTS.filter((s) => ENCHANTS.some((e) => e.slot === s && viewOf(e) === view))
const PRESENT_SLOTS: Record<View, readonly Slot[]> = {
  learned: slotsOf("learned"),
  missing: slotsOf("missing"),
}

export function App() {
  const [lang, setLang] = useLang()
  const t = STRINGS[lang]
  const [query, setQuery] = useState("")
  const { selected, select, clear } = useHashSelection(isKnownEnchant)
  const enchant = enchantById(selected)
  // An enchant opened by a link or the browser's Back shows in its own view.
  const [view, setView] = useState<View>(() =>
    enchant ? viewOf(enchant) : "learned"
  )
  const [openEnchant, setOpenEnchant] = useState(enchant)
  if (enchant !== openEnchant) {
    setOpenEnchant(enchant)
    if (enchant !== null && viewOf(enchant) !== view) setView(viewOf(enchant))
  }
  const otherView: View = view === "learned" ? "missing" : "learned"
  // A slot the other view has and this one not shows all; switching back brings it back.
  const [chosenSlot, setSlot] = useState<SlotFilter>("ALL")
  const slots = PRESENT_SLOTS[view]
  const slot: SlotFilter =
    chosenSlot === "ALL" || slots.includes(chosenSlot) ? chosenSlot : "ALL"
  const desktop = useMediaQuery("(min-width: 1024px)")

  useEffect(() => {
    document.title = t.title(CHARACTER)
  }, [t])

  useEffect(() => loadWowheadTooltips(), [])

  // A shared link opens with its enchant in view.
  const linked = useRef(selected)
  useEffect(() => {
    if (linked.current !== null)
      document
        .getElementById(enchantRowId(linked.current))
        ?.scrollIntoView({ block: "center" })
  }, [])

  const ordered = useMemo(
    () =>
      ENCHANTS.filter((e) => viewOf(e) === view).sort(
        (a, b) => a.order[lang] - b.order[lang]
      ),
    [lang, view]
  )
  const result = useMemo(() => search(INDEX, query), [query])
  const found = useMemo(() => {
    const ids = result.ids
    return ids === null ? ordered : ordered.filter((e) => ids.has(e.id))
  }, [ordered, result])
  const foundInOtherView = useMemo(() => {
    const ids = result.ids
    return ENCHANTS.filter(
      (e) => viewOf(e) === otherView && (ids === null || ids.has(e.id))
    ).length
  }, [otherView, result])
  const counts = useMemo(() => {
    const c = Object.fromEntries([
      ["ALL", found.length],
      ...SLOTS.map((s) => [s, 0]),
    ]) as Record<SlotFilter, number>
    for (const e of found) c[e.slot]++
    return c
  }, [found])
  const shown = slot === "ALL" ? found : found.filter((e) => e.slot === slot)
  const elsewhere: Elsewhere | null =
    shown.length > 0
      ? null
      : found.length > 0
        ? {
            text: t.noneInSlot(found.length),
            action: t.searchEverywhere,
            onAction: () => setSlot("ALL"),
          }
        : foundInOtherView > 0
          ? {
              text: t.noneInView(t.views[otherView], foundInOtherView),
              action: t.showView(t.views[otherView]),
              onAction: () => setView(otherView),
            }
          : null

  // The card sits right under the sticky search bar, whatever height the chips wrap to.
  const bar = useRef<HTMLDivElement>(null)
  const [barHeight, setBarHeight] = useState(0)
  useLayoutEffect(() => {
    const el = bar.current
    if (!el) return
    const observer = new ResizeObserver(() => setBarHeight(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // New results start from the top of the list, not wherever it was scrolled to.
  const list = useRef<HTMLDivElement>(null)
  const filters = `${query}\u0000${slot}\u0000${view}`
  const lastFilters = useRef(filters)
  useEffect(() => {
    if (lastFilters.current === filters) return
    lastFilters.current = filters
    const el = list.current
    if (!el) return
    const top =
      el.getBoundingClientRect().top +
      window.scrollY -
      (bar.current?.offsetHeight ?? 0)
    if (window.scrollY > top) window.scrollTo({ top })
  }, [filters])

  // The drawer keeps showing the enchant while it slides away.
  const [drawerEnchant, setDrawerEnchant] = useState<Enchant | null>(enchant)
  if (enchant !== null && enchant !== drawerEnchant) setDrawerEnchant(enchant)

  return (
    <div className="min-h-svh">
      <SiteHeader
        name={CHARACTER}
        lang={lang}
        t={t}
        onLang={setLang}
        view={view}
        onView={setView}
        counts={VIEW_COUNTS}
      />

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div
          ref={bar}
          className="sticky top-0 z-20 -mx-4 bg-background/85 px-4 pt-3 pb-3 backdrop-blur-md after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-background/85 after:to-transparent sm:-mx-6 sm:px-6"
        >
          <SearchBar
            lang={lang}
            t={t}
            query={query}
            onQuery={setQuery}
            slot={slot}
            onSlot={setSlot}
            slots={slots}
            counts={counts}
          />
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <div ref={list} className="-mx-3 min-w-0 lg:mx-0">
            {view === "missing" && (
              <p className="px-3 pt-3 text-xs text-muted-foreground">
                {t.missingHint(CHARACTER)}
              </p>
            )}
            {result.switched !== null && (
              <p className="px-3 pt-3 text-xs text-muted-foreground">
                {t.layoutHint(result.switched)}
              </p>
            )}
            <EnchantList
              lang={lang}
              t={t}
              enchants={shown}
              selected={selected}
              onSelect={select}
              elsewhere={elsewhere}
            />
          </div>

          {desktop && (
            <aside
              className="sticky self-start pt-4"
              style={{ top: barHeight }}
            >
              {enchant ? (
                <div className="rounded-xl border bg-card p-6 text-card-foreground">
                  <EnchantCard enchant={enchant} lang={lang} t={t} />
                </div>
              ) : (
                <CardPlaceholder t={t} />
              )}
            </aside>
          )}
        </div>
      </main>

      {!desktop && (
        <Drawer
          open={enchant !== null}
          onOpenChange={(open) => {
            if (!open) clear()
          }}
        >
          <DrawerContent>
            {drawerEnchant && (
              <>
                <DrawerTitle className="sr-only">
                  {drawerEnchant.name[lang]}
                </DrawerTitle>
                <DrawerDescription className="sr-only">
                  {drawerEnchant.effect[lang]}
                </DrawerDescription>
                <div className="overflow-y-auto px-5 pt-5 pb-8">
                  <EnchantCard enchant={drawerEnchant} lang={lang} t={t} />
                </div>
              </>
            )}
          </DrawerContent>
        </Drawer>
      )}
    </div>
  )
}

export default App

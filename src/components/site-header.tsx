import { MoonIcon, SunIcon } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { VIEWS, type View } from "@/lib/data"
import type { Strings } from "@/lib/i18n"
import { LANGS, type Lang } from "@/lib/types"

export function SiteHeader({
  name,
  lang,
  t,
  onLang,
  view,
  onView,
  counts,
}: {
  name: string
  lang: Lang
  t: Strings
  onLang: (lang: Lang) => void
  view: View
  onView: (view: View) => void
  /** Enchants in each view. Without any in "missing" there is nothing to switch. */
  counts: Readonly<Record<View, number>>
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  return (
    // On a phone the switch takes a row of its own under the name.
    <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-6 pb-2 sm:flex-nowrap sm:px-6 sm:pt-8">
      <h1 className="min-w-0 flex-1 truncate font-heading text-xl font-semibold tracking-tight sm:flex-initial sm:text-2xl">
        {name}
      </h1>
      {counts.missing > 0 && (
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          spacing={0}
          value={view}
          onValueChange={(value) => {
            if (value === "learned" || value === "missing") onView(value)
          }}
          aria-label={t.viewLabel}
          className="order-last w-full sm:order-none sm:w-fit"
        >
          {VIEWS.map((v) => (
            <ToggleGroupItem
              key={v}
              value={v}
              title={v === "missing" ? t.missingHint(name) : undefined}
              className="flex-1 gap-1.5 sm:flex-initial"
            >
              {t.views[v]}
              <span className="text-muted-foreground tabular-nums">
                {counts[v]}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <ToggleGroup
          type="single"
          size="sm"
          spacing={0}
          value={lang}
          onValueChange={(value) => {
            if (value === "ru" || value === "en") onLang(value)
          }}
          aria-label={t.language}
        >
          {LANGS.map((l) => (
            <ToggleGroupItem
              key={l}
              value={l}
              className="px-2.5 text-xs font-semibold tracking-wide"
            >
              {l.toUpperCase()}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setTheme(dark ? "light" : "dark")}
          aria-label={dark ? t.toLight : t.toDark}
          title={dark ? t.toLight : t.toDark}
        >
          {dark ? <SunIcon /> : <MoonIcon />}
        </Button>
      </div>
    </header>
  )
}

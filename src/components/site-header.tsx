import { MoonIcon, SunIcon } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Strings } from "@/lib/i18n"
import { LANGS, type Lang } from "@/lib/types"

export function SiteHeader({
  name,
  lang,
  t,
  onLang,
}: {
  name: string
  lang: Lang
  t: Strings
  onLang: (lang: Lang) => void
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pt-6 pb-2 sm:px-6 sm:pt-8">
      <h1 className="truncate font-heading text-xl font-semibold tracking-tight sm:text-2xl">
        {name}
      </h1>
      <div className="flex shrink-0 items-center gap-1">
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

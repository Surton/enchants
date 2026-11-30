import type { Lang } from "./types"

const SITE = "https://www.wowhead.com/forever"

/** The page of a spell or an item in Wowhead's WoW Forever database, in the page's language. */
export function wowheadUrl(
  kind: "spell" | "item",
  id: number,
  lang: Lang
): string {
  return `${SITE}${lang === "ru" ? "/ru" : ""}/${kind}=${id}`
}

declare global {
  interface Window {
    whTooltips?: {
      colorLinks: boolean
      iconizeLinks: boolean
      renameLinks: boolean
    }
  }
}

let requested = false

/** Wowhead's own tooltips on links to it, only where there is a mouse to hover with: on a touch
 *  screen the script would catch the first tap. It reads the language from the link. */
export function loadWowheadTooltips(): void {
  if (
    requested ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  )
    return
  requested = true
  window.whTooltips = {
    colorLinks: false,
    iconizeLinks: false,
    renameLinks: false,
  }
  const script = document.createElement("script")
  script.src = "https://wow.zamimg.com/js/tooltips.js"
  script.async = true
  document.head.append(script)
}

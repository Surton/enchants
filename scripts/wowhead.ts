// Names, effect texts, icons and item quality from Wowhead's WoW Forever database, through the
// tooltip API its own tooltip script uses. Answers are cached in data/wowhead.json, so an import
// asks only for what is new.

import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname } from "node:path"

export type Locale = "en" | "ru"
export type Kind = "spell" | "item"

export const LOCALES: readonly Locale[] = ["en", "ru"]

/** What one tooltip tells about a spell or an item in one language. */
export interface Tooltip {
  name: string
  icon: string | null
  /** Item quality, 0 (poor) … 5 (legendary); null for spells. */
  quality: number | null
  /** A spell's effect text ("Permanently enchant gloves to grant +10 Agility."); null for items. */
  desc: string | null
}

export type CacheEntry = Partial<Record<Locale, Tooltip>>
export type Cache = Record<Kind, Record<string, CacheEntry>>

const LOCALE_ID: Record<Locale, number> = { en: 0, ru: 7 }
const API = "https://nether.wowhead.com/forever/tooltip"
const ICONS = "https://wow.zamimg.com/images/wow/icons/large"
const HEADERS = { "User-Agent": "enchants-site-import/1.0" }

/** The entry is not on Wowhead (as opposed to Wowhead being unreachable). */
export class NotOnWowhead extends Error {}

const ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
}

/** Plain text of a piece of tooltip HTML. */
export function htmlText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] === "#") {
        const n =
          code[1] === "x" || code[1] === "X"
            ? parseInt(code.slice(2), 16)
            : Number(code.slice(1))
        return Number.isFinite(n) ? String.fromCodePoint(n) : whole
      }
      return ENTITIES[code.toLowerCase()] ?? whole
    })
    .replace(/\s+/g, " ")
    .trim()
}

/** The effect text of a spell tooltip: its last `<div class="q">`. */
export function spellDesc(tooltipHtml: string): string | null {
  const blocks = [...tooltipHtml.matchAll(/<div class="q">([\s\S]*?)<\/div>/g)]
  const last = blocks.at(-1)
  const text = last ? htmlText(last[1]) : ""
  return text === "" ? null : text
}

/** One tooltip from Wowhead. Throws NotOnWowhead for an unknown ID, Error when unreachable. */
export async function fetchTooltip(
  kind: Kind,
  id: number,
  locale: Locale
): Promise<Tooltip> {
  const url = `${API}/${kind}/${id}?locale=${LOCALE_ID[locale]}`
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(1000 * attempt)
    let res: Response
    try {
      res = await fetch(url, { headers: HEADERS })
    } catch (error) {
      lastError = error
      continue
    }
    if (res.status === 404) throw new NotOnWowhead(`${kind} ${id}`)
    if (!res.ok) {
      lastError = new Error(`${url}: HTTP ${res.status}`)
      continue
    }
    const body = (await res.json()) as {
      name?: unknown
      icon?: unknown
      quality?: unknown
      tooltip?: unknown
      error?: unknown
    }
    if (typeof body.name !== "string" || body.name === "")
      throw new NotOnWowhead(`${kind} ${id}`)
    return {
      name: body.name,
      icon:
        typeof body.icon === "string" && body.icon !== "" ? body.icon : null,
      quality:
        kind === "item" && typeof body.quality === "number"
          ? body.quality
          : null,
      desc:
        kind === "spell" && typeof body.tooltip === "string"
          ? spellDesc(body.tooltip)
          : null,
    }
  }
  throw new Error(`Wowhead is unreachable (${url}): ${String(lastError)}`)
}

export async function readCache(path: string): Promise<Cache> {
  if (!existsSync(path)) return { spell: {}, item: {} }
  const cache = JSON.parse(await readFile(path, "utf8")) as Partial<Cache>
  return { spell: cache.spell ?? {}, item: cache.item ?? {} }
}

/** The cache as JSON, keys in a stable order, so its diff shows only what changed. */
export function cacheJson(cache: Cache): string {
  const sorted = (rec: Record<string, CacheEntry>) =>
    Object.fromEntries(
      Object.entries(rec).sort(([a], [b]) => Number(a) - Number(b))
    )
  return (
    JSON.stringify(
      { spell: sorted(cache.spell), item: sorted(cache.item) },
      null,
      2
    ) + "\n"
  )
}

export interface FillResult {
  fetched: number
  /** "spell 123 (ru)": not on Wowhead; the site falls back to the other language or the game. */
  missing: string[]
}

/** Asks Wowhead for every spell and item the cache lacks, a few at a time. */
export async function fillCache(
  cache: Cache,
  wanted: Record<Kind, number[]>,
  onProgress?: (done: number, total: number) => void
): Promise<FillResult> {
  const jobs: { kind: Kind; id: number; locale: Locale }[] = []
  for (const kind of ["spell", "item"] as const) {
    for (const id of wanted[kind]) {
      for (const locale of LOCALES) {
        if (!cache[kind][id]?.[locale]) jobs.push({ kind, id, locale })
      }
    }
  }
  const result: FillResult = { fetched: 0, missing: [] }
  let next = 0
  let done = 0
  // When Wowhead is unreachable, the other workers stop too instead of asking on.
  let failed = false
  async function worker() {
    while (!failed && next < jobs.length) {
      const job = jobs[next++]
      try {
        const tip = await fetchTooltip(job.kind, job.id, job.locale)
        cache[job.kind][job.id] = {
          ...cache[job.kind][job.id],
          [job.locale]: tip,
        }
        result.fetched++
      } catch (error) {
        if (!(error instanceof NotOnWowhead)) {
          failed = true
          throw error
        }
        result.missing.push(`${job.kind} ${job.id} (${job.locale})`)
      }
      onProgress?.(++done, jobs.length)
      await sleep(150)
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return result
}

/** Downloads the icons public/icons lacks; returns how many were new. */
export async function fetchIcons(
  icons: Iterable<string>,
  dir: string
): Promise<number> {
  let added = 0
  for (const icon of new Set(icons)) {
    const file = `${dir}/${icon}.jpg`
    if (existsSync(file)) continue
    const res = await fetch(`${ICONS}/${icon}.jpg`, { headers: HEADERS })
    if (!res.ok) throw new Error(`icon ${icon}: HTTP ${res.status}`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, new Uint8Array(await res.arrayBuffer()))
    added++
  }
  return added
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// npm run import [-- <path to Enchantoo.lua>] [-- --refresh]
// Reads the enchanter's catalog from the game's SavedVariables and the Wowhead pages saved by hand
// in wowhead-pages/, adds names in both languages, effects and icons from Wowhead's tooltip API,
// and writes src/data/enchants.json: the learned enchants and those Forever characters already
// have that the enchanter does not. The path comes from the argument or from
// ENCHANTOO_SAVED_VARIABLES in .env.local. --refresh asks the tooltip API again for all.

import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import type { SiteData } from "../src/lib/types.ts"
import { buildSiteData, iconsOf } from "./build.ts"
import { changes } from "./changes.ts"
import {
  foreverJson,
  linksHtml,
  missingEnchants,
  readForever,
  withPages,
  type ForeverData,
  type Missing,
} from "./forever.ts"
import { LINKS_FILE, readSavedPages } from "./pages.ts"
import { readCatalog } from "./savedvars.ts"
import {
  cacheJson,
  fetchIcons,
  fillCache,
  readCache,
  type Cache,
} from "./wowhead.ts"

const root = (path: string) =>
  fileURLToPath(new URL(`../${path}`, import.meta.url))
const DATA_FILE = root("src/data/enchants.json")
const CACHE_FILE = root("data/wowhead.json")
const FOREVER_FILE = root("data/forever.json")
const PAGES_DIR = root("wowhead-pages")
const ICON_DIR = root("public/icons")
const ENV_FILE = root(".env.local")

function savedVariablesPath(): string {
  const arg = process.argv.slice(2).find((a) => !a.startsWith("--"))
  if (arg) return arg
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
  const fromEnv = process.env.ENCHANTOO_SAVED_VARIABLES
  if (fromEnv) return fromEnv
  throw new Error(
    "Не знаю, где Enchantoo.lua. Пропиши путь в .env.local (образец в .env.example) " +
      'или передай его: npm run import -- "…/SavedVariables/Enchantoo.lua"'
  )
}

async function readOld(): Promise<SiteData | null> {
  if (!existsSync(DATA_FILE)) return null
  return JSON.parse(await readFile(DATA_FILE, "utf8")) as SiteData
}

/** "2026-12-03" → "03.12". */
const shortDay = (day: string) => day.split("-").reverse().slice(0, 2).join(".")

/** Where "Нет" stands: what the saved pages told and what is left to save. */
function foreverSummary(forever: ForeverData, missing: Missing): string[] {
  const links = join(PAGES_DIR, LINKS_FILE)
  if (forever.list === null)
    return [
      `«Нет» пуст: нет списка чантов Forever. Сохрани страницы по ссылкам из ${links} и снова запусти импорт.`,
    ]
  const total =
    missing.available.length + missing.nobody.length + missing.unchecked.length
  const lines = [
    `Не выучено ${total} из ${forever.list.enchants.length} чантов Forever (список от ${shortDay(forever.list.at)}): ` +
      `у игроков есть ${missing.available.length} — они в «Нет», ни у кого ${missing.nobody.length}, без страницы ${missing.unchecked.length}.`,
  ]
  if (missing.unchecked.length > 0)
    lines.push(
      `Сохрани страницы без проверки по ссылкам из ${links} и снова запусти импорт.`
    )
  return lines
}

async function main() {
  const file = savedVariablesPath()
  if (!existsSync(file)) throw new Error(`Нет файла ${file}`)
  const recipes = readCatalog(await readFile(file))
  console.log(`Каталог: ${recipes.length} чантов.`)

  const pages = await readSavedPages(PAGES_DIR)
  if (pages.unread.length > 0)
    console.log(
      `Не разобрал в wowhead-pages: ${pages.unread.join(", ")}. Сохрани их заново как «Веб-страница, только HTML».`
    )
  const forever = withPages(await readForever(FOREVER_FILE), pages)
  const missing = missingEnchants(forever, new Set(recipes.map((r) => r.id)))
  const others = missing.available

  const cache: Cache = process.argv.includes("--refresh")
    ? { spell: {}, item: {} }
    : await readCache(CACHE_FILE)
  const all = [...recipes, ...others]
  const items = [...new Set(all.flatMap((r) => r.reagents.map((g) => g.item)))]
  const filled = await fillCache(
    cache,
    { spell: all.map((r) => r.id), item: items },
    (done, total) => {
      if (done === total || done % 25 === 0)
        console.log(`Wowhead: ${done}/${total}`)
    }
  )
  if (filled.missing.length > 0) {
    console.log(
      `Нет на Wowhead (будет английское название или из игры): ${filled.missing.join(", ")}`
    )
  }

  const data = buildSiteData(recipes, cache, others)
  const newIcons = await fetchIcons(iconsOf(data), ICON_DIR)
  const lines = changes(await readOld(), data)

  await mkdir(dirname(CACHE_FILE), { recursive: true })
  await writeFile(CACHE_FILE, cacheJson(cache))
  await writeFile(FOREVER_FILE, foreverJson(forever))
  await mkdir(PAGES_DIR, { recursive: true })
  await writeFile(
    join(PAGES_DIR, LINKS_FILE),
    linksHtml(forever, missing, PAGES_DIR)
  )
  await mkdir(dirname(DATA_FILE), { recursive: true })
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2) + "\n")

  console.log(
    lines.length > 0 ? lines.join("\n") : "Список чантов не изменился."
  )
  for (const line of foreverSummary(forever, missing)) console.log(line)
  if (newIcons > 0) console.log(`Новых иконок: ${newIcons}.`)
  console.log(
    "Готово: src/data/enchants.json. Посмотреть — npm run dev; выложить — commit и push."
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})

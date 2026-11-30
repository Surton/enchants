// npm run import [-- <path to Enchantoo.lua>] [-- --refresh]
// Reads the enchanter's catalog from the game's SavedVariables, adds names in both languages,
// effects and icons from Wowhead, and writes src/data/enchants.json. The path comes from the
// argument or from ENCHANTOO_SAVED_VARIABLES in .env.local. --refresh asks Wowhead again for all.

import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"

import type { SiteData } from "../src/lib/types.ts"
import { buildSiteData, iconsOf } from "./build.ts"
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

/** What changed for a visitor: learned and forgotten enchants, changed reagents. */
function changes(old: SiteData | null, next: SiteData): string[] {
  if (!old) return [`Первый импорт: ${next.enchants.length} чантов.`]
  const before = new Map(old.enchants.map((e) => [e.id, e]))
  const after = new Map(next.enchants.map((e) => [e.id, e]))
  const lines: string[] = []
  for (const e of next.enchants) {
    const was = before.get(e.id)
    if (!was) lines.push(`+ ${e.name.en}`)
    else if (JSON.stringify(was.reagents) !== JSON.stringify(e.reagents))
      lines.push(`~ ${e.name.en}: другие реагенты`)
  }
  for (const e of old.enchants) {
    if (!after.has(e.id)) lines.push(`− ${e.name.en}`)
  }
  return lines
}

async function main() {
  const file = savedVariablesPath()
  if (!existsSync(file)) throw new Error(`Нет файла ${file}`)
  const recipes = readCatalog(await readFile(file))
  console.log(`Каталог: ${recipes.length} чантов.`)

  const cache: Cache = process.argv.includes("--refresh")
    ? { spell: {}, item: {} }
    : await readCache(CACHE_FILE)
  const items = [
    ...new Set(recipes.flatMap((r) => r.reagents.map((g) => g.item))),
  ]
  const filled = await fillCache(
    cache,
    { spell: recipes.map((r) => r.id), item: items },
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

  const data = buildSiteData(recipes, cache)
  const newIcons = await fetchIcons(iconsOf(data), ICON_DIR)
  const lines = changes(await readOld(), data)

  await mkdir(dirname(CACHE_FILE), { recursive: true })
  await writeFile(CACHE_FILE, cacheJson(cache))
  await mkdir(dirname(DATA_FILE), { recursive: true })
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2) + "\n")

  console.log(
    lines.length > 0 ? lines.join("\n") : "Список чантов не изменился."
  )
  if (newIcons > 0) console.log(`Новых иконок: ${newIcons}.`)
  console.log(
    "Готово: src/data/enchants.json. Посмотреть — npm run dev; выложить — commit и push."
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})

// Wowhead pages saved by hand (Ctrl+S, "Webpage, HTML Only") into wowhead-pages/: the list of
// WoW Forever's Enchanting recipes and the pages of the enchants the enchanter has not learned.
// A page tells what Wowhead's API does not: its "Crafters" tab, the Forever characters who know the
// recipe. The import only reads what was saved. Wowhead closes its pages to programs, and getting
// round that is not allowed; its tooltip API (wowhead.ts) is the only part open to them.

import { existsSync } from "node:fs"
import { readFile, readdir, stat } from "node:fs/promises"
import { join } from "node:path"

import type { Reagent } from "../src/lib/types.ts"

/** An enchant on the list page. */
export interface ListedEnchant {
  id: number
  /** The name as the list gives it: "Enchant Cloak - Minor Agility". */
  name: string
  reagents: Reagent[]
}

export type SavedPage =
  | { kind: "list"; enchants: ListedEnchant[] }
  /** crafters: the Forever characters Wowhead knows with the recipe (it shows at most 500). */
  | { kind: "spell"; id: number; crafters: number }

/** The page that lists every recipe of Enchanting in Wowhead's WoW Forever database. */
export const LIST_URL =
  "https://www.wowhead.com/forever/spells/professions/enchanting"

export const LINKS_FILE = "links.html"

// Wowhead writes a listview's options as JSON on some pages and as a script on others:
//   new Listview({"template":"forever-crafter","id":"crafters", …, "data":[…]})
//   var listviewspells = [{"id":7411, …, popularity:191}, …];
//   new Listview({template: 'spell', id: 'spells', note: "<small>" + "…", …, data: listviewspells})
// The script is only read, never run: strings in either quotes, keys with or without them.

/** The end of the object or array that starts at `start`, past its closing bracket; -1 when it
 *  does not close. Brackets inside strings do not count. */
function valueEnd(text: string, start: number): number {
  let depth = 0
  let quote = ""
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (quote !== "") {
      if (c === "\\") i++
      else if (c === quote) quote = ""
    } else if (c === '"' || c === "'") quote = c
    else if (c === "{" || c === "[") depth++
    else if ((c === "}" || c === "]") && --depth === 0) return i + 1
  }
  return -1
}

const KEY =
  /(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([A-Za-z_$][\w$]*))\s*:\s*/y
const STRING = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/y
const NAME = /[A-Za-z_$][\w$]*/y
const BARE_KEY = /[A-Za-z_$][\w$]*(?=\s*:)/y

/** Where the value of `key` starts in the object `text` (its own key, not one of an object inside
 *  it); -1 when there is none. */
function valueAt(text: string, key: string): number {
  let depth = 0
  let quote = ""
  let prev = ""
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote !== "") {
      if (c === "\\") i++
      else if (c === quote) quote = ""
      continue
    }
    if (depth === 1 && (prev === "{" || prev === ",")) {
      KEY.lastIndex = i
      const m = KEY.exec(text)
      if (m) {
        if ((m[1] ?? m[2] ?? m[3]) === key) return KEY.lastIndex
        i = KEY.lastIndex - 1
        prev = ":"
        continue
      }
    }
    if (c === '"' || c === "'") quote = c
    else if (c === "{" || c === "[") depth++
    else if (c === "}" || c === "]") depth--
    if (c.trim() !== "") prev = c
  }
  return -1
}

/** The string at `at` (in either quotes, escapes as written); null when there is none. */
function stringAt(text: string, at: number): string | null {
  STRING.lastIndex = at
  const m = STRING.exec(text)
  return m ? (m[1] ?? m[2]) : null
}

/** A script's array as JSON: Wowhead leaves some keys without quotes. */
function parseScript(text: string): unknown {
  let json = ""
  let quote = ""
  let prev = ""
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote !== "") {
      json += c
      if (c === "\\") json += text[++i] ?? ""
      else if (c === quote) quote = ""
      continue
    }
    if (prev === "{" || prev === ",") {
      BARE_KEY.lastIndex = i
      const key = BARE_KEY.exec(text)?.[0]
      if (key !== undefined) {
        json += `"${key}"`
        i += key.length - 1
        prev = '"'
        continue
      }
    }
    if (c === '"') quote = c
    json += c
    if (c.trim() !== "") prev = c
  }
  return JSON.parse(json)
}

/** The rows the options give: inline or in the variable they name. null when unreadable. */
function dataRows(html: string, options: string): unknown[] | null {
  const at = valueAt(options, "data")
  if (at < 0) return null
  let text = options
  let from = at
  if (options[at] !== "[") {
    NAME.lastIndex = at
    const name = NAME.exec(options)?.[0]
    if (name === undefined) return null
    const escaped = name.replaceAll("$", "\\$")
    const def = new RegExp(`(?<![\\w$])${escaped}\\s*=\\s*\\[`).exec(html)
    if (!def) return null
    text = html
    from = def.index + def[0].length - 1
  }
  const to = valueEnd(text, from)
  if (to < 0) return null
  try {
    const rows = parseScript(text.slice(from, to))
    return Array.isArray(rows) ? rows : null
  } catch {
    return null
  }
}

/** The rows of the listview with this id: [] when the page has none, as Wowhead leaves out a tab
 *  without rows; null when the page has it but its rows cannot be read. */
export function listviewRows(html: string, id: string): unknown[] | null {
  const marker = "new Listview("
  for (
    let at = html.indexOf(marker);
    at >= 0;
    at = html.indexOf(marker, at + 1)
  ) {
    const start = at + marker.length
    if (html[start] !== "{") continue
    const end = valueEnd(html, start)
    if (end < 0) continue
    const options = html.slice(start, end)
    const idAt = valueAt(options, "id")
    if (idAt >= 0 && stringAt(options, idAt) === id)
      return dataRows(html, options)
  }
  return []
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** "Enchant …" rows of the list: an enchant on an item, not a rod, an oil or a rank of the skill.
 *  The list in Russian names them "Чары …". */
function listedEnchants(rows: unknown[]): ListedEnchant[] {
  const out: ListedEnchant[] = []
  for (const row of rows) {
    if (!isRecord(row)) continue
    const { id, name, reagents } = row
    if (typeof id !== "number" || typeof name !== "string") continue
    if (!/^(?:Enchant |Чары )/.test(name)) continue
    out.push({
      id,
      name,
      reagents: Array.isArray(reagents)
        ? reagents.flatMap((r) =>
            Array.isArray(r) &&
            typeof r[0] === "number" &&
            typeof r[1] === "number"
              ? [{ item: r[0], qty: r[1] }]
              : []
          )
        : [],
    })
  }
  return out.sort((a, b) => a.id - b.id)
}

/** What a saved page is, by its address (`<link rel="canonical">`): the list of Enchanting, the
 *  page of a spell, or null for anything else (another page, a check that you are human) and for
 *  a page whose rows cannot be read. */
export function readPage(html: string): SavedPage | null {
  const canonical =
    /<link rel="canonical" href="https:\/\/www\.wowhead\.com\/forever(?:\/[a-z]{2})?\/([^"?#]+)/.exec(
      html
    )?.[1]
  if (canonical === undefined) return null
  const spell = /^spell=(\d+)/.exec(canonical)
  if (spell) {
    const crafters = listviewRows(html, "crafters")
    return crafters === null
      ? null
      : { kind: "spell", id: Number(spell[1]), crafters: crafters.length }
  }
  if (/^spells\/professions\/enchanting\/?$/.test(canonical)) {
    const enchants = listedEnchants(listviewRows(html, "spells") ?? [])
    return enchants.length > 0 ? { kind: "list", enchants } : null
  }
  return null
}

export interface SavedPages {
  /** The newest list page. at: when it was saved, "YYYY-MM-DD". */
  list: { at: string; enchants: ListedEnchant[] } | null
  /** The newest page of each spell, by ID. */
  spells: Map<number, { crafters: number; at: string }>
  /** Files that are no page of ours (saved another way, or a check that you are human). */
  unread: string[]
}

/** The day a file was saved, in local time: "2026-12-03". */
function dayOf(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Every page saved in the folder; the newest wins when one is saved twice. */
export async function readSavedPages(dir: string): Promise<SavedPages> {
  const pages: SavedPages = { list: null, spells: new Map(), unread: [] }
  if (!existsSync(dir)) return pages
  const newest = new Map<string, number>()
  const isNewer = (key: string, time: number) => {
    if ((newest.get(key) ?? -1) > time) return false
    newest.set(key, time)
    return true
  }
  for (const name of (await readdir(dir)).sort()) {
    if (!/\.html?$/i.test(name) || name === LINKS_FILE) continue
    const file = join(dir, name)
    const [html, info] = await Promise.all([readFile(file, "utf8"), stat(file)])
    const page = readPage(html)
    if (page === null) {
      pages.unread.push(name)
      continue
    }
    const time = info.mtimeMs
    const at = dayOf(info.mtime)
    if (page.kind === "list") {
      if (isNewer("list", time)) pages.list = { at, enchants: page.enchants }
    } else if (isNewer(`spell ${page.id}`, time)) {
      pages.spells.set(page.id, { crafters: page.crafters, at })
    }
  }
  return pages
}

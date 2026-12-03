// What the saved Wowhead pages told, kept in data/forever.json, so the pages can be deleted: the
// enchants of WoW Forever and, for each one the enchanter lacks, whether Forever characters know it.
// The site lists an enchant the enchanter lacks only when someone already has it: that one is
// there for the taking now. Wowhead's list has more: recipes of raids not open yet, future and cut
// ones. The import also writes wowhead-pages/links.html: the pages still to save.

import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"

import { LIST_URL, type ListedEnchant, type SavedPages } from "./pages.ts"

export interface CrafterCheck {
  /** The Forever characters with the recipe on the day its page was saved (500 at most). */
  crafters: number
  /** The day the page was saved: "2026-12-03". */
  at: string
}

export interface ForeverData {
  /** The enchants of WoW Forever as of the newest list page. */
  list: { at: string; enchants: ListedEnchant[] } | null
  /** The newest page of each enchant, by spell ID. */
  checks: Record<string, CrafterCheck>
}

export async function readForever(path: string): Promise<ForeverData> {
  if (!existsSync(path)) return { list: null, checks: {} }
  const data = JSON.parse(await readFile(path, "utf8")) as Partial<ForeverData>
  return { list: data.list ?? null, checks: data.checks ?? {} }
}

/** The data as JSON, IDs in order, one enchant a line, so a diff shows what changed. */
export function foreverJson(data: ForeverData): string {
  const lines = ["{"]
  if (data.list === null) lines.push('  "list": null,')
  else {
    lines.push(`  "list": {`, `    "at": ${JSON.stringify(data.list.at)},`)
    lines.push(`    "enchants": [`)
    data.list.enchants.forEach((e, i, all) =>
      lines.push(`      ${JSON.stringify(e)}${i < all.length - 1 ? "," : ""}`)
    )
    lines.push("    ]", "  },")
  }
  const checks = Object.entries(data.checks).sort(
    ([a], [b]) => Number(a) - Number(b)
  )
  lines.push(`  "checks": {`)
  checks.forEach(([id, check], i) =>
    lines.push(
      `    ${JSON.stringify(id)}: ${JSON.stringify(check)}${i < checks.length - 1 ? "," : ""}`
    )
  )
  lines.push("  }", "}")
  return lines.join("\n") + "\n"
}

/** The data with what the saved pages tell: a page saved the same day as the stored check or
 *  later replaces it. */
export function withPages(data: ForeverData, pages: SavedPages): ForeverData {
  const list =
    pages.list !== null && (data.list === null || pages.list.at >= data.list.at)
      ? pages.list
      : data.list
  const checks = { ...data.checks }
  for (const [id, page] of pages.spells) {
    const stored = checks[id]
    if (stored === undefined || page.at >= stored.at) checks[id] = page
  }
  return { list, checks }
}

export interface Missing {
  /** Known to Forever characters: the site lists these. */
  available: ListedEnchant[]
  /** Nobody knew them when their page was saved. */
  nobody: (ListedEnchant & { at: string })[]
  /** No page saved yet. */
  unchecked: ListedEnchant[]
}

/** The enchants of the list the enchanter has not learned, by what their pages said. */
export function missingEnchants(
  data: ForeverData,
  learned: ReadonlySet<number>
): Missing {
  const out: Missing = { available: [], nobody: [], unchecked: [] }
  for (const e of data.list?.enchants ?? []) {
    if (learned.has(e.id)) continue
    const check = data.checks[e.id]
    if (check === undefined) out.unchecked.push(e)
    else if (check.crafters > 0) out.available.push(e)
    else out.nobody.push({ ...e, at: check.at })
  }
  return out
}

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** "2026-12-03" → "03.12.2026". */
const shownDay = (day: string) => day.split("-").reverse().join(".")

function linkItems(enchants: readonly ListedEnchant[], note?: string): string {
  return [...enchants]
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map(
      (e) =>
        `  <li><a href="https://www.wowhead.com/forever/spell=${e.id}" target="_blank" rel="noreferrer">${escape(e.name)}</a>${note ? ` <span class="note">${note}</span>` : ""}</li>`
    )
    .join("\n")
}

/** wowhead-pages/links.html: the pages to save, with how to save them. */
export function linksHtml(
  data: ForeverData,
  missing: Missing,
  folder: string
): string {
  const sections: string[] = [
    `<h2>1. Список чантов Forever</h2>`,
    `<p>${data.list === null ? "Ещё не сохранён." : `Сохранён ${shownDay(data.list.at)}. Пересохрани после обновления игры: появятся новые чанты.`}</p>`,
    `<ol>\n  <li><a href="${LIST_URL}" target="_blank" rel="noreferrer">Enchanting: все рецепты Forever</a></li>\n</ol>`,
  ]
  sections.push(
    `<h2>2. Чанты без страницы (${missing.unchecked.length})</h2>`,
    missing.unchecked.length > 0
      ? `<p>Пока их страница не сохранена, импорт не знает, есть ли они у игроков.</p>\n<ol>\n${linkItems(missing.unchecked)}\n</ol>`
      : `<p>Таких нет.</p>`
  )
  if (missing.nobody.length > 0) {
    const nobody = [...missing.nobody].sort((a, b) =>
      a.name.localeCompare(b.name, "en")
    )
    sections.push(
      `<h2>3. Ни у кого из игроков нет (${nobody.length})</h2>`,
      `<p>Их можно пересохранить после обновления игры, например когда откроются новые рейды.</p>`,
      `<ol>\n${nobody
        .map(
          (e) =>
            `  <li><a href="https://www.wowhead.com/forever/spell=${e.id}" target="_blank" rel="noreferrer">${escape(e.name)}</a> <span class="note">проверено ${shownDay(e.at)}</span></li>`
        )
        .join("\n")}\n</ol>`
    )
  }
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Страницы Wowhead для сохранения</title>
<style>
  body { font: 15px/1.5 system-ui, sans-serif; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; color: #222; }
  h1 { font-size: 1.4rem; }
  h2 { font-size: 1.05rem; margin-top: 1.8rem; }
  code { background: #eee; padding: 0 .3em; border-radius: 4px; }
  a { color: #0b57d0; }
  a:visited { color: #999; }
  li { margin: .15rem 0; }
  .note { color: #888; font-size: .9em; }
</style>
</head>
<body>
<h1>Страницы Wowhead для сохранения</h1>
<p>Открой ссылку, нажми <b>Ctrl+S</b>, выбери тип <b>«Веб-страница, только HTML»</b> и сохрани в эту папку:
<code>${escape(folder)}</code>. Имя файла не важно, Chrome запомнит папку после первого раза.
Открытые ссылки становятся серыми. Потом запусти <code>npm run import</code>.</p>

${sections.join("\n\n")}
</body>
</html>
`
}

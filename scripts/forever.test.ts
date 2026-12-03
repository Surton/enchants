import { describe, expect, it } from "vitest"

import {
  foreverJson,
  linksHtml,
  missingEnchants,
  withPages,
  type ForeverData,
} from "./forever.ts"
import type { ListedEnchant, SavedPages } from "./pages.ts"

const listed = (id: number, name: string): ListedEnchant => ({
  id,
  name,
  reagents: [{ item: 11083, qty: 1 }],
})

const AGILITY = listed(13935, "Enchant Boots - Agility")
const HEALTH = listed(7418, "Enchant Bracer - Minor Health")
const CRUSADER = listed(20034, "Enchant Weapon - Crusader")
const FIERY = listed(13898, "Enchant Weapon - Fiery Weapon")

const DATA: ForeverData = {
  list: { at: "2026-12-02", enchants: [HEALTH, AGILITY, FIERY, CRUSADER] },
  checks: {
    "13935": { crafters: 12, at: "2026-12-02" },
    "20034": { crafters: 0, at: "2026-12-01" },
  },
}

const pages = (
  list: SavedPages["list"],
  spells: [number, { crafters: number; at: string }][]
): SavedPages => ({ list, spells: new Map(spells), unread: [] })

describe("withPages", () => {
  it("takes a page saved the same day as the stored check or later", () => {
    const next = withPages(
      DATA,
      pages(null, [
        [20034, { crafters: 3, at: "2026-12-03" }],
        [13935, { crafters: 0, at: "2026-12-01" }],
        [13898, { crafters: 1, at: "2026-12-03" }],
      ])
    )
    expect(next.checks).toEqual({
      "13935": { crafters: 12, at: "2026-12-02" },
      "20034": { crafters: 3, at: "2026-12-03" },
      "13898": { crafters: 1, at: "2026-12-03" },
    })
    expect(next.list).toBe(DATA.list)
  })

  it("takes the newer list", () => {
    const older = { at: "2026-12-01", enchants: [AGILITY] }
    const newer = { at: "2026-12-03", enchants: [AGILITY] }
    expect(withPages(DATA, pages(older, [])).list).toBe(DATA.list)
    expect(withPages(DATA, pages(newer, [])).list).toBe(newer)
    expect(withPages({ list: null, checks: {} }, pages(older, [])).list).toBe(
      older
    )
  })

  it("leaves the stored data as it was", () => {
    const before = JSON.stringify(DATA)
    withPages(DATA, pages(null, [[20034, { crafters: 3, at: "2026-12-03" }]]))
    expect(JSON.stringify(DATA)).toBe(before)
  })
})

describe("missingEnchants", () => {
  it("sorts what the enchanter lacks by what its page said", () => {
    expect(missingEnchants(DATA, new Set([7418]))).toEqual({
      available: [AGILITY],
      nobody: [{ ...CRUSADER, at: "2026-12-01" }],
      unchecked: [FIERY],
    })
  })

  it("has nothing without the list", () => {
    expect(
      missingEnchants({ list: null, checks: DATA.checks }, new Set())
    ).toEqual({ available: [], nobody: [], unchecked: [] })
  })
})

describe("foreverJson", () => {
  it("writes one enchant a line and the checks by ID", () => {
    expect(foreverJson(DATA)).toBe(
      `{
  "list": {
    "at": "2026-12-02",
    "enchants": [
      {"id":7418,"name":"Enchant Bracer - Minor Health","reagents":[{"item":11083,"qty":1}]},
      {"id":13935,"name":"Enchant Boots - Agility","reagents":[{"item":11083,"qty":1}]},
      {"id":13898,"name":"Enchant Weapon - Fiery Weapon","reagents":[{"item":11083,"qty":1}]},
      {"id":20034,"name":"Enchant Weapon - Crusader","reagents":[{"item":11083,"qty":1}]}
    ]
  },
  "checks": {
    "13935": {"crafters":12,"at":"2026-12-02"},
    "20034": {"crafters":0,"at":"2026-12-01"}
  }
}
`
    )
    expect(JSON.parse(foreverJson(DATA))).toEqual(DATA)
  })

  it("writes empty data", () => {
    const empty: ForeverData = { list: null, checks: {} }
    expect(JSON.parse(foreverJson(empty))).toEqual(empty)
  })
})

describe("linksHtml", () => {
  it("links the pages to save and those nobody had", () => {
    const html = linksHtml(
      DATA,
      missingEnchants(DATA, new Set([7418])),
      "D:\\site\\wowhead-pages"
    )
    expect(html).toContain("Сохранён 02.12.2026")
    expect(html).toContain(
      'href="https://www.wowhead.com/forever/spells/professions/enchanting"'
    )
    expect(html).toContain("Чанты без страницы (1)")
    expect(html).toContain('href="https://www.wowhead.com/forever/spell=13898"')
    expect(html).toContain("Ни у кого из игроков нет (1)")
    expect(html).toMatch(/spell=20034".*проверено 01\.12\.2026/)
    expect(html).not.toContain("spell=13935")
    expect(html).toContain("<code>D:\\site\\wowhead-pages</code>")
  })

  it("asks for the list first", () => {
    const empty: ForeverData = { list: null, checks: {} }
    const html = linksHtml(empty, missingEnchants(empty, new Set()), "pages")
    expect(html).toContain("Ещё не сохранён.")
    expect(html).toContain("Чанты без страницы (0)")
    expect(html).not.toContain("Ни у кого")
  })
})

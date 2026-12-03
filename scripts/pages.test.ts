import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { listviewRows, readPage, readSavedPages } from "./pages.ts"

const canonical = (path: string) =>
  `<link rel="canonical" href="https://www.wowhead.com/forever/${path}">`

const listview = (options: object) =>
  `<script>new Listview(${JSON.stringify(options)});</script>`

const spellPage = (id: number, crafters: number) =>
  `<html><head>${canonical(`spell=${id}/enchant-boots-agility`)}</head><body>` +
  listview({ template: "spell", id: "taught-by-item", data: [{ id: 1 }] }) +
  (crafters > 0
    ? listview({
        template: "forever-crafter",
        id: "crafters",
        data: Array.from({ length: crafters }, (_, i) => ({ name: `C${i}` })),
      })
    : "") +
  "</body></html>"

const LIST_ROWS = [
  {
    id: 13935,
    name: "Enchant Boots - Agility",
    reagents: [[11175, 2]],
    popularity: 191,
  },
  { id: 7421, name: "Runed Copper Rod", reagents: [[6217, 1]], popularity: 3 },
  {
    id: 21931,
    name: "Enchant Weapon - Winter's Might",
    reagents: [[3819, 1]],
    popularity: 5,
  },
  { id: 7418, name: "Enchant Bracer - Minor Health", reagents: [[10940, 1]] },
  { id: 13628, name: "Enchant Bracer - Junk", reagents: "none" },
]

// As Wowhead writes the list: the rows in a variable, some keys without quotes, the options a
// script with strings in both quotes.
const listScript = (rows: object[]) =>
  `<script>//<![CDATA[
var listviewspells = ${JSON.stringify(rows).replaceAll('"popularity":', "popularity:")};
new Listview({template: 'spell', id: 'spells', sort: ['skill', 'name'], note: "<small>" + "Show <a href=\\"\\/forever\\/items\\">items<\\/a> {[" + "</small>", data: listviewspells});
//]]></script>`

const listPage = (path = "spells/professions/enchanting") =>
  `<html><head>${canonical(path)}</head><body>${listScript(LIST_ROWS)}</body></html>`

describe("listviewRows", () => {
  it("finds the listview by its id, whatever brackets its strings hold", () => {
    const html =
      listview({ id: "other", data: [{ name: "a ] }" }] }) +
      listview({
        id: "crafters",
        note: 'say "[hi]" {',
        data: [{ name: 'Pie\\"rre ]' }, { name: "Dunn" }],
      })
    expect(listviewRows(html, "crafters")).toEqual([
      { name: 'Pie\\"rre ]' },
      { name: "Dunn" },
    ])
  })

  it("reads rows a script keeps in a variable, keys without quotes too", () => {
    expect(listviewRows(listPage(), "spells")).toEqual(LIST_ROWS)
  })

  it("gives no rows when the page has no such listview", () => {
    expect(
      listviewRows(listview({ id: "other", data: [1] }), "crafters")
    ).toEqual([])
    expect(listviewRows("new Listview({broken", "crafters")).toEqual([])
  })

  it("tells when the listview is there but its rows cannot be read", () => {
    expect(
      listviewRows(
        "<script>new Listview({template: 'spell', id: 'spells', data: nowhere});</script>",
        "spells"
      )
    ).toBeNull()
    expect(
      listviewRows(
        `<script>new Listview({"id":"crafters","data":[{name:'x'}]});</script>`,
        "crafters"
      )
    ).toBeNull()
  })
})

describe("readPage", () => {
  it("counts the crafters on the page of a spell", () => {
    expect(readPage(spellPage(13935, 3))).toEqual({
      kind: "spell",
      id: 13935,
      crafters: 3,
    })
    expect(readPage(spellPage(13935, 0))).toEqual({
      kind: "spell",
      id: 13935,
      crafters: 0,
    })
  })

  it("reads the page of a spell in Russian too", () => {
    const html = spellPage(13935, 2).replace("/forever/", "/forever/ru/")
    expect(readPage(html)).toEqual({ kind: "spell", id: 13935, crafters: 2 })
  })

  it("does not count crafters it cannot read as none", () => {
    expect(
      readPage(
        `<html><head>${canonical("spell=13935/x")}</head><body><script>new Listview({"template":"forever-crafter","id":"crafters","data":broken});</script></body></html>`
      )
    ).toBeNull()
  })

  it("takes the enchants of the list, not rods and rows it cannot read", () => {
    expect(readPage(listPage())).toEqual({
      kind: "list",
      enchants: [
        {
          id: 7418,
          name: "Enchant Bracer - Minor Health",
          reagents: [{ item: 10940, qty: 1 }],
        },
        {
          id: 13628,
          name: "Enchant Bracer - Junk",
          reagents: [],
        },
        {
          id: 13935,
          name: "Enchant Boots - Agility",
          reagents: [{ item: 11175, qty: 2 }],
        },
        {
          id: 21931,
          name: "Enchant Weapon - Winter's Might",
          reagents: [{ item: 3819, qty: 1 }],
        },
      ],
    })
  })

  it("knows no other page", () => {
    expect(readPage(listPage("spells/professions/tailoring"))).toBeNull()
    expect(
      readPage("<html><body>Checking your browser…</body></html>")
    ).toBeNull()
    expect(
      readPage(
        `<html><head>${canonical("spells/professions/enchanting")}</head></html>`
      )
    ).toBeNull()
  })
})

describe("readSavedPages", () => {
  let dir = ""
  afterEach(async () => {
    if (dir !== "") await rm(dir, { recursive: true, force: true })
  })

  async function save(name: string, html: string, day: string) {
    const file = join(dir, name)
    await writeFile(file, html)
    const time = new Date(`${day}T12:00:00`)
    await utimes(file, time, time)
  }

  it("keeps the newest page of each spell and tells which files it could not read", async () => {
    dir = await mkdtemp(join(tmpdir(), "pages-"))
    await save("a.html", spellPage(13935, 0), "2026-12-01")
    await save("b.html", spellPage(13935, 5), "2026-12-03")
    await save("list.htm", listPage(), "2026-12-02")
    await save(
      "captcha.html",
      "<html>Verify you are human</html>",
      "2026-12-03"
    )
    await save("links.html", spellPage(1, 1), "2026-12-03")
    await save("notes.txt", spellPage(2, 1), "2026-12-03")

    const pages = await readSavedPages(dir)
    expect(pages.spells).toEqual(
      new Map([[13935, { crafters: 5, at: "2026-12-03" }]])
    )
    expect(pages.list?.at).toBe("2026-12-02")
    expect(pages.list?.enchants.map((e) => e.id)).toEqual([
      7418, 13628, 13935, 21931,
    ])
    expect(pages.unread).toEqual(["captcha.html"])
  })

  it("finds nothing in a folder that is not there", async () => {
    expect(await readSavedPages(join(tmpdir(), "no-such-folder-0"))).toEqual({
      list: null,
      spells: new Map(),
      unread: [],
    })
  })
})

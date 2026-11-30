import { describe, expect, it } from "vitest"

import { cacheJson, htmlText, spellDesc } from "./wowhead.ts"

describe("spellDesc", () => {
  it("takes the effect text, the last q block of a spell tooltip", () => {
    const html =
      '<table><tr><td><a class="whtt-name" href="/forever/spell=20012"><b class="whtt-name">Enchant Gloves - Greater Agility</b></a><br />5 sec cast</td></tr></table>' +
      '<table><tr><td>Reagents:<br /><div class="indent q1"><a href="/forever/item=16202">Lesser Eternal Essence</a>&nbsp;(2)</div>' +
      '<div class="q">Permanently enchant gloves to grant +10 Agility.</div></td></tr></table>'
    expect(spellDesc(html)).toBe(
      "Permanently enchant gloves to grant +10 Agility."
    )
  })

  it("returns null when there is none", () => {
    expect(spellDesc("<table><tr><td>No text</td></tr></table>")).toBeNull()
    expect(spellDesc('<div class="q">  </div>')).toBeNull()
  })
})

describe("htmlText", () => {
  it("drops tags, decodes entities, folds spaces", () => {
    expect(
      htmlText("A<br />B &amp; C&nbsp;(2) &#8211; &#x41; <b>x</b>\n  y")
    ).toBe("A B & C (2) – A x y")
  })
})

describe("cacheJson", () => {
  it("sorts IDs numerically so the diff stays small", () => {
    const json = cacheJson({
      spell: { "20012": {}, "7426": {} },
      item: { "16204": {}, "11083": {} },
    })
    expect(json.indexOf('"7426"')).toBeLessThan(json.indexOf('"20012"'))
    expect(json.indexOf('"11083"')).toBeLessThan(json.indexOf('"16204"'))
    expect(json.endsWith("\n")).toBe(true)
  })
})

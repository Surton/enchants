import { describe, expect, it } from "vitest"

import { luaList, parseSavedVariables } from "./lua.ts"

describe("parseSavedVariables", () => {
  it("reads the tables the game writes, with list items and their index comments", () => {
    const g = parseSavedVariables(`
EnchantooCharDB = {
["catalog"] = {
["at"] = 1796006301,
["recipes"] = {
[13644] = {
["name"] = "Enchant Boots - Lesser Stamina",
["value"] = 4,
["reagents"] = {
{
["item"] = 11083,
["qty"] = 2,
}, -- [1]
},
},
},
},
["debug"] = false,
}
EnchantooOther = nil
`)
    expect(g).toEqual({
      EnchantooCharDB: {
        catalog: {
          at: 1796006301,
          recipes: {
            "13644": {
              name: "Enchant Boots - Lesser Stamina",
              value: 4,
              reagents: { "1": { item: 11083, qty: 2 } },
            },
          },
        },
        debug: false,
      },
      EnchantooOther: null,
    })
  })

  it("decodes escapes and UTF-8 bytes in strings", () => {
    const g = parseSavedVariables(
      'A = "say \\"hi\\"\\n\\\\ \\208\\159\\209\\128\\208\\184 привет"'
    )
    expect(g.A).toBe('say "hi"\n\\ При привет')
  })

  it("reads numbers: negative, fractional, exponent, hex", () => {
    const g = parseSavedVariables(
      "N = { -5, 0.25, 1e+15, -1.5e-05, 0x1F, [-1] = 7 }"
    )
    expect(g.N).toEqual({
      "1": -5,
      "2": 0.25,
      "3": 1e15,
      "4": -1.5e-5,
      "5": 31,
      "-1": 7,
    })
  })

  it("reads name keys, semicolons and long comments", () => {
    const g = parseSavedVariables(
      "--[[ header ]] T = { a = 1; b = true, c = 'x' }"
    )
    expect(g.T).toEqual({ a: 1, b: true, c: "x" })
  })

  it("skips a UTF-8 byte order mark", () => {
    const bytes = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode("X = 1"),
    ])
    expect(parseSavedVariables(bytes)).toEqual({ X: 1 })
  })

  it("names the line of a broken file", () => {
    expect(() => parseSavedVariables('A = {\n["x"] = 1\n["y"] = 2\n}')).toThrow(
      /line 3/
    )
    expect(() => parseSavedVariables('A = "open')).toThrow(/unfinished string/)
    expect(() => parseSavedVariables("A = print(1)")).toThrow(
      /unexpected word "print"/
    )
  })
})

describe("luaList", () => {
  it("takes the list part up to the first gap", () => {
    expect(luaList({ "1": "a", "2": "b", "4": "d", x: 1 })).toEqual(["a", "b"])
  })
})

import { describe, expect, it } from "vitest"

import type { Enchant, SiteData } from "../src/lib/types.ts"
import { changes } from "./changes.ts"

const enchant = (
  id: number,
  en: string,
  learned: boolean,
  qty = 1
): Enchant => ({
  id,
  slot: "BOOTS",
  name: { en, ru: en },
  short: { en, ru: en },
  effect: { en: "", ru: "" },
  desc: { en: "", ru: "" },
  icon: null,
  order: { en: 0, ru: 0 },
  reagents: [{ item: 11083, qty }],
  learned,
})

const data = (...enchants: Enchant[]): SiteData => ({ enchants, items: {} })

describe("changes", () => {
  it("counts both views on the first import", () => {
    expect(
      changes(null, data(enchant(1, "A", true), enchant(2, "B", false)))
    ).toEqual(["Первый импорт: 1 чантов, в «Нет» 1."])
  })

  it("tells what was learned, what came to «Нет» and what left", () => {
    const old = data(
      enchant(1, "Stays", true),
      enchant(2, "Learned now", false),
      enchant(3, "Forgotten", true),
      enchant(4, "Left Нет", false),
      enchant(5, "New reagents", true)
    )
    const next = data(
      enchant(1, "Stays", true),
      enchant(2, "Learned now", true),
      enchant(5, "New reagents", true, 2),
      enchant(6, "Learned", true),
      enchant(7, "Came to Нет", false)
    )
    expect(changes(old, next)).toEqual([
      "+ Learned now (был в «Нет»)",
      "~ New reagents: другие реагенты",
      "+ Learned",
      "+ в «Нет»: Came to Нет",
      "− Forgotten",
      "− из «Нет»: Left Нет",
    ])
  })

  it("reads data from before «Нет» as all learned", () => {
    const old: Partial<Enchant> = enchant(1, "Old", true)
    delete old.learned
    expect(
      changes(data(old as Enchant), data(enchant(1, "Old", true)))
    ).toEqual([])
  })
})

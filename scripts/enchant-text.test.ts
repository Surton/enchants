import { describe, expect, it } from "vitest"

import { effectOf, placementOf, shortName, slotOfName } from "./enchant-text.ts"

describe("slotOfName", () => {
  it("tells the slot by the English name, a two-handed weapon apart", () => {
    expect(slotOfName("Enchant 2H Weapon - Lesser Spirit")).toBe("WEAPON2H")
    expect(slotOfName("Enchant Weapon - Crusader")).toBe("WEAPON")
    expect(slotOfName("Enchant Bracer - Minor Health")).toBe("BRACER")
    expect(slotOfName("Enchant Necklace - Minor Stamina")).toBe("NECK")
    expect(slotOfName("Enchant Off-Hand - Wisdom")).toBe("OFFHAND")
  })

  it("puts a name of no slot under OTHER", () => {
    expect(slotOfName("Runed Arcanite Rod")).toBe("OTHER")
    expect(slotOfName("Чары для оружия: рыцарь")).toBe("OTHER")
  })
})

describe("shortName", () => {
  it("drops the slot part of English and Russian names", () => {
    expect(shortName("Enchant Gloves - Greater Agility")).toBe(
      "Greater Agility"
    )
    expect(shortName("Enchant Off-Hand - Wisdom")).toBe("Wisdom")
    expect(shortName("Чары для перчаток: ловкость III")).toBe("Ловкость III")
    expect(shortName("Чары для предмета в левой руке - мудрость")).toBe(
      "Мудрость"
    )
  })

  it("drops the recipe's prefix Wowhead gives one Russian name", () => {
    expect(shortName("Формула: зачаровывание щита: малый блок")).toBe(
      "Малый блок"
    )
  })

  it("keeps a name it does not know", () => {
    expect(shortName("Runed Arcanite Rod")).toBe("Runed Arcanite Rod")
  })
})

describe("effectOf, English", () => {
  const en = (desc: string) => effectOf(desc, "en")

  it("folds every wording of a plain stat to +N Stat", () => {
    expect(en("Permanently enchant gloves to grant +10 Agility.")).toEqual({
      text: "+10 Agility",
      stat: "Agility",
      amount: 10,
    })
    expect(
      en(
        "Permanently enchant a piece of chest armor so that it increases the Stamina of the wearer by 2."
      ).text
    ).toBe("+2 Stamina")
    expect(
      en(
        "Permanently enchant bracers so they increase the wearer's Agility by 3."
      ).text
    ).toBe("+3 Agility")
    expect(
      en("Permanently enchant a shield to increase its armor by 30.").text
    ).toBe("+30 Armor")
    expect(
      en("Permanently enchant a cloak to give 30 additional armor.").text
    ).toBe("+30 Armor")
    expect(
      en("Permanently enchant a piece of chest armor to grant +2 to all stats.")
        .text
    ).toBe("+2 All stats")
    expect(
      en("Permanently enchant boots to increase movement speed by 4%.").text
    ).toBe("+4% Movement speed")
    expect(
      en("Permanently enchant gloves to increase holy damage by up to 20.").text
    ).toBe("+20 Holy damage")
    expect(
      en(
        "Permanently enchant gloves to grant a +1% attack and casting speed bonus."
      ).text
    ).toBe("+1% Attack and casting speed")
  })

  it("names one stat one way: resistances and defense", () => {
    expect(
      en(
        "Permanently enchant a cloak so that it increases the resistance to all schools of magic by 2."
      ).text
    ).toBe("+2 All resistances")
    expect(
      en(
        "Permanently enchant a cloak so that it increases resistance to fire by 10."
      ).text
    ).toBe("+10 Fire Resistance")
    expect(
      en(
        "Permanently enchant bracers so that the defense skill of the wearer is increased by 3."
      ).text
    ).toBe("+3 Defense")
  })

  it("reads two stats, damage and mana", () => {
    expect(
      en(
        "Permanently enchant an Off-Hand to add 6 to intellect and 5 to spirit."
      ).text
    ).toBe("+6 Intellect, +5 Spirit")
    expect(
      en(
        "Permanently enchant a necklace to increase healing by up to 11 and spell damage by up to 4."
      ).text
    ).toBe("+11 Healing, +4 Spell damage")
    expect(
      en(
        "Permanently enchant bracers so they increase the wearer's healing spells by up to 8 and damage spells by up to 3."
      ).text
    ).toBe("+8 Healing, +3 Damage")
    expect(
      en(
        "Permanently enchant bracers to increase the effects of your healing spells by up to 24 and the effects of your damage spells by up to 8."
      ).text
    ).toBe("+24 Healing, +8 Damage")
    expect(
      en(
        "Permanently enchant a Melee Weapon to do 6 additional damage against Elementals."
      ).text
    ).toBe("+6 Damage against Elementals")
    expect(
      en("Permanently enchant bracers to restore 4 mana every 5 seconds.").text
    ).toBe("+4 Mana every 5 sec")
  })

  it("keeps the gist of anything else", () => {
    expect(
      en(
        "Permanently enchant a melee weapon to often strike for 40 additional fire damage."
      )
    ).toEqual({
      text: "Often strike for 40 additional fire damage.",
      stat: null,
      amount: null,
    })
    expect(en("Something new.").text).toBe("Something new.")
    expect(en("  ").text).toBe("")
  })
})

describe("effectOf, Russian", () => {
  const ru = (desc: string) => effectOf(desc, "ru")

  it("folds a plain stat to Stat +N, in the nominative", () => {
    expect(
      ru("Применяет к перчаткам чары, повышающие ловкость на 10.")
    ).toEqual({
      text: "Ловкость +10",
      stat: "Ловкость",
      amount: 10,
    })
    expect(ru("Наложение на щит чар, усиливающих броню на 30 ед.").text).toBe(
      "Броня +30"
    )
    expect(
      ru("Применяет к плащу постоянные чары, укрепляющие броню на 60.").text
    ).toBe("Броня +60")
    expect(
      ru(
        "Применяет к обуви постоянные чары, повышающие скорость передвижения на 4%."
      ).text
    ).toBe("Скорость передвижения +4%")
    expect(
      ru('Наложение на перчатки чар, повышающих навык "Рыбная ловля" на 2 ед.')
        .text
    ).toBe("Навык «Рыбная ловля» +2")
    expect(
      ru("Применяет к ожерелью постоянные чары, повышающие силу на 5.").text
    ).toBe("Сила +5")
  })

  it("calls weapon damage just damage", () => {
    expect(
      ru(
        "Наложение на оружие ближнего боя чар, увеличивающих наносимый урон на 3 ед."
      ).text
    ).toBe("Урон +3")
    expect(
      ru(
        "Наложение на оружие ближнего боя чар, увеличивающих наносимый элементалям урон на 6 ед."
      ).text
    ).toBe("Урон по элементалям +6")
    // Wowhead's text is broken here ("нР" for "на "): the lead is still found.
    expect(
      ru(
        "Наложение нРдвуручное оружие ближнего боя чар, увеличивающих наносимый урон на 9 ед."
      ).text
    ).toBe("Урон +9")
  })

  it("reads two stats and mana", () => {
    expect(
      ru(
        "Применяет к предмету в левой руке постоянные чары, повышающие интеллект на 6, а дух – на 5."
      ).text
    ).toBe("Интеллект +6, дух +5")
    expect(
      ru(
        "Применяет к ожерелью постоянные чары, увеличивающие силу исцеления максимум на 11, а урон от заклинаний – максимум на 4 ед."
      ).text
    ).toBe("Сила исцеления +11, урон от заклинаний +4")
    expect(
      ru("Наложение на наручи чар, восполняющих 4 ед. маны раз в 5 сек.").text
    ).toBe("Мана +4 раз в 5 сек")
  })

  it("turns the participles of anything else into verbs", () => {
    expect(
      ru(
        "Наложение на оружие ближнего боя чар, периодически восполняющих 75 в 125 ед. здоровья и повышающих силу на 100 ед. на 15 сек после совершения атаки."
      ).text
    ).toBe(
      "Периодически восполняют 75 в 125 ед. здоровья и повышают силу на 100 ед. на 15 сек после совершения атаки."
    )
    expect(
      ru(
        'Применяет к оружию ближнего боя постоянные чары, которые при парировании вашей атаки дают вам эффект "Восстановление", восполняющий 5% здоровья.'
      ).text
    ).toBe(
      "При парировании вашей атаки дают вам эффект «Восстановление», восполняющий 5% здоровья."
    )
  })
})

describe("placementOf", () => {
  const place = (
    shortEn: string,
    descEn: string,
    shortRu = shortEn,
    descRu = ""
  ) =>
    placementOf(
      { en: shortEn, ru: shortRu },
      { en: effectOf(descEn, "en"), ru: effectOf(descRu, "ru") }
    )

  it("puts versions of one stat together, ranked by the amount", () => {
    const deflect = place(
      "Minor Deflect",
      "Permanently enchant bracers so that the defense skill of the wearer is increased by 3."
    )
    const deflection = place(
      "Deflection",
      "Permanently enchant bracers to give +7 Defense."
    )
    expect(deflect.group).toBe(deflection.group)
    expect(deflection.rank).toBeGreaterThan(deflect.rank)
  })

  it("groups the rest by name without the version word, ranked by that word", () => {
    const lesser = place(
      "Lesser Absorption",
      "Enchant a piece of chest armor so it has a 5% chance per hit."
    )
    const minor = place(
      "Minor Absorption",
      "Enchant a piece of chest armor so it has a 2% chance per hit."
    )
    expect(lesser.group).toBe("name:absorption")
    expect(minor.group).toBe(lesser.group)
    expect(lesser.rank).toBeGreaterThan(minor.rank)
  })

  it("labels the group by the stat, else by the short name", () => {
    const p = place(
      "Greater Agility",
      "Permanently enchant gloves to grant +10 Agility.",
      "Ловкость III",
      "Применяет к перчаткам чары, повышающие ловкость на 10."
    )
    expect(p.label).toEqual({ en: "Agility", ru: "Ловкость" })
    expect(
      place(
        "Crusader",
        "Permanently enchant a melee weapon so that often it heals.",
        "Рыцарь"
      ).label
    ).toEqual({
      en: "Crusader",
      ru: "Рыцарь",
    })
  })
})

import { useCallback, useEffect, useState } from "react"

import type { Lang, Slot } from "./types"

/** Slot names as Enchantoo writes them. */
export const SLOT_LABELS: Record<Slot, Record<Lang, string>> = {
  NECK: { ru: "Шея", en: "Neck" },
  CLOAK: { ru: "Плащ", en: "Cloak" },
  CHEST: { ru: "Грудь", en: "Chest" },
  BRACER: { ru: "Наручи", en: "Bracers" },
  GLOVES: { ru: "Перчатки", en: "Gloves" },
  BOOTS: { ru: "Сапоги", en: "Boots" },
  WEAPON: { ru: "Оружие", en: "Weapon" },
  WEAPON2H: { ru: "Двуручное", en: "Two-hand" },
  SHIELD: { ru: "Щит", en: "Shield" },
  OFFHAND: { ru: "Левая рука", en: "Off-hand" },
  OTHER: { ru: "Другое", en: "Other" },
}

const RU = {
  title: (name: string) => `${name} — чары`,
  searchPlaceholder: "Поиск: ловкость, перчи, crusader…",
  searchLabel: "Поиск чантов",
  clearSearch: "Очистить поиск",
  slotsLabel: "Слоты",
  all: "Все",
  reagents: "Реагенты",
  noReagents: "Реагенты не нужны",
  openOnWowhead: "Открыть на Wowhead",
  itemOnWowhead: (name: string) => `${name} на Wowhead`,
  copyName: (name: string) => `Скопировать «${name}»`,
  copied: "Скопировано",
  pickTitle: "Выберите чант",
  pickText: "Здесь появятся реагенты и ссылки на Wowhead.",
  noneTitle: "Ничего не нашлось",
  noneText: "Попробуйте иначе: «ловкость», «agility», «сапоги».",
  noneInSlot: (n: number) => `В этом слоте ничего, в других — ${n}.`,
  searchEverywhere: "Искать во всех слотах",
  noneInView: (view: string, n: number) => `Здесь ничего, в «${view}» — ${n}.`,
  showView: (view: string) => `Показать «${view}»`,
  layoutHint: (q: string) => `Показаны результаты для «${q}»`,
  viewLabel: "Какие чанты показать",
  views: { learned: "Выучено", missing: "Нет" },
  missingHint: (name: string) => `Есть у игроков WoW Forever, но не у ${name}`,
  notLearned: "Не выучен",
  notLearnedHint: (name: string) =>
    `Есть у игроков WoW Forever, но не у ${name}`,
  language: "Язык",
  toLight: "Светлая тема",
  toDark: "Тёмная тема",
}

export type Strings = typeof RU

const EN: Strings = {
  title: (name) => `${name} — Enchants`,
  searchPlaceholder: "Search: agility, gloves, crusader…",
  searchLabel: "Search enchants",
  clearSearch: "Clear the search",
  slotsLabel: "Slots",
  all: "All",
  reagents: "Reagents",
  noReagents: "No reagents needed",
  openOnWowhead: "Open on Wowhead",
  itemOnWowhead: (name) => `${name} on Wowhead`,
  copyName: (name) => `Copy “${name}”`,
  copied: "Copied",
  pickTitle: "Pick an enchant",
  pickText: "Its reagents and Wowhead links will show here.",
  noneTitle: "Nothing found",
  noneText: "Try another word: “agility”, “boots”, “+10”.",
  noneInSlot: (n) => `Nothing in this slot, ${n} in others.`,
  searchEverywhere: "Search all slots",
  noneInView: (view, n) => `Nothing here, ${n} in “${view}”.`,
  showView: (view) => `Show “${view}”`,
  layoutHint: (q) => `Showing results for “${q}”`,
  viewLabel: "Which enchants to show",
  views: { learned: "Learned", missing: "Missing" },
  missingHint: (name) => `WoW Forever players have these, but ${name} does not`,
  notLearned: "Not learned",
  notLearnedHint: (name) => `WoW Forever players have it, but ${name} does not`,
  language: "Language",
  toLight: "Light theme",
  toDark: "Dark theme",
}

export const STRINGS: Record<Lang, Strings> = { ru: RU, en: EN }

const STORAGE_KEY = "lang"

function initialLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "ru" || stored === "en") return stored
  } catch {
    // Storage can be blocked (private mode): the browser's language decides.
  }
  const langs = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  return langs.some((l) => l.toLowerCase().startsWith("ru")) ? "ru" : "en"
}

/** The page's language: the visitor's choice, else the browser's (Russian or English). */
export function useLang(): [Lang, (lang: Lang) => void] {
  const [lang, setLangState] = useState<Lang>(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not remembered; the choice holds until the page closes.
    }
  }, [])
  return [lang, setLang]
}

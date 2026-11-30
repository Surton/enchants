# Чары Pierre Dunn

Сайт со всеми чантами, которые знает Pierre Dunn в WoW Forever: поиск на русском и английском, реагенты и ссылки на Wowhead. Список берётся из каталога аддона Enchantoo.

## Как обновить список

1. В игре открой окно зачарования и сделай `/reload`. Enchantoo сохранит каталог на диск.
2. Запусти `npm run import`. Скрипт прочитает каталог, доберёт с Wowhead названия на двух языках и иконки и напишет, что изменилось: `+ Enchant Weapon - Crusader`.
3. Посмотри результат (`npm run dev`), закоммить и сделай `git push`. GitHub сам проверит, соберёт и выложит сайт за минуту-две.

Путь к `Enchantoo.lua` персонажа лежит в `.env.local`. В git этот файл не попадает, образец — `.env.example`. Wowhead спрашивается только про новое: его ответы хранятся в `data/wowhead.json`. Команда `npm run import -- --refresh` спросит заново про всё.

## Разработка

- `npm run dev` — сайт на http://localhost:5173.
- `npm run check` — типы, линтер и тесты. GitHub гоняет их перед каждой выкладкой.
- `npm run build` — сборка в `dist/`.

## Где что

- `site.config.json` — имя персонажа в шапке и заголовке страницы.
- `scripts/` — импорт:
  - разбор SavedVariables: `lua.ts`, `savedvars.ts`;
  - запросы к Wowhead: `wowhead.ts`;
  - короткие названия, эффекты и порядок списка: `enchant-text.ts`, `build.ts`.
- `src/data/enchants.json` и `public/icons/` — данные и иконки сайта. Их пишет только импорт.
- `src/` — сам сайт на React, shadcn/ui и Tailwind.
- `.github/workflows/deploy.yml` — выкладка на GitHub Pages.

Формат каталога задаёт аддон (`EnchantooCharDB.catalog` в `Catalog.lua`). Если он изменится, надо поправить и `scripts/savedvars.ts`.

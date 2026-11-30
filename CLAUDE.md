# GTA 6 Wiki — гайды из коротких видео

Фанатская вики по GTA 6 (аналог Fandom). Конвейер собирает короткие видео-гайды (YouTube Shorts, позже TikTok), Claude превращает их в структурированные посты (пошаговая инструкция + картинки + источник), админ одобряет — пост публикуется на сайте на трёх языках.

Примеры постов: «Как получить Bugatti», «Как навсегда прокачать выносливость», «Где найти все коллекционные предметы в Vice City».

## Ключевые решения (не менять без обсуждения)

- **Модерация обязательна.** Ни один сгенерированный пост не публикуется автоматически. Статусы: `draft → approved → published` или `rejected`. Позже возможен автопостинг — закладывать флаг в конфиг, а не хардкод.
- **Языки сайта:** `ru`, `en`, `pl`. Украинского нет. Каждый пост хранится в трёх переводах, Claude генерирует все три сразу.
- **Без регистрации пользователей.** Единственная авторизация — вход админа в `/admin` (Supabase Auth, один или несколько email из allowlist). Регистрацию можно рассмотреть **после релиза** (например, синхронизация отметок «найдено» между устройствами, рейтинг авторов точек) — не закладывать раньше.
- **Источники:** MVP — только YouTube (официальный YouTube Data API v3). TikTok — фаза 2, только через официальный oEmbed по ссылке, без скрейпинга.
- **Медиа и авторство:** видео не скачиваем и кадры из чужих видео не вырезаем. На странице поста — официальный embed плеера, превью из API, имя и ссылка на автора. Текст гайда пишется своими словами, а не копирует описание видео. Собственные скриншоты админ может загрузить вручную.
- **Монетизации пока нет,** но в layout есть два боковых слота (`<AdSlot position="left|right" />`), которые сейчас рендерят пустые плейсхолдеры. Слоты скрываются на мобильных.
- **Disclaimer в футере:** «Фанатский сайт, не связан с Rockstar Games и Take-Two Interactive».

## Стек

| Слой | Технология |
|---|---|
| Монорепо | pnpm workspaces + Turborepo |
| Web | Next.js 15 (App Router, RSC), React 19, TypeScript strict |
| Стили | Tailwind CSS v4, CSS-переменные для неоновой темы, shadcn/ui как база компонентов |
| i18n | next-intl, маршруты `/[locale]/...` |
| БД | Supabase (Postgres + Storage + Auth) |
| ORM / миграции | Drizzle ORM + drizzle-kit |
| Валидация | Zod (общие схемы в `packages/shared`) |
| Поиск | Postgres full-text search (`tsvector` по каждому языку), позже pg_trgm |
| Ingestion worker | Node 22 + TypeScript, запускается по cron (GitHub Actions; на будущее n8n как альтернатива) |
| LLM | Claude API (`@anthropic-ai/sdk`) — пишет гайды на 3 языках; Gemini API (`@google/genai`) — разбор видео по YouTube-ссылке. Structured output + Zod |
| Анимации (фаза 4) | Framer Motion, GSAP ScrollTrigger / Lenis для плавного скролла |
| Карта (фаза 3) | Leaflet + `CRS.Simple` с тайлами карты игры, маркеры из БД |
| Тесты | Vitest (unit), Playwright (e2e), MSW для моков внешних API |
| Деплой | Vercel (web), Supabase cloud, GitHub Actions (worker cron) |

## Структура

```
gta6-wiki/
├── apps/
│   ├── web/                 # Next.js: публичный сайт + /admin
│   │   ├── app/[locale]/    # главная, /category/[slug], /guide/[slug], /search, /map (фаза 3)
│   │   ├── app/admin/       # очередь модерации, редактор поста
│   │   ├── components/      # ui/, layout/, guide/, ads/
│   │   └── messages/        # ru.json, en.json, pl.json (строки интерфейса)
│   └── worker/              # конвейер ingestion
│       ├── sources/         # youtube.ts, tiktok-oembed.ts (фаза 2)
│       ├── pipeline/        # fetch → dedupe → enrich → generate → save draft
│       └── prompts/         # промпты для Claude (версионируются)
├── packages/
│   ├── db/                  # Drizzle-схема, миграции, клиент
│   └── shared/              # Zod-схемы, типы, константы категорий
└── .claude/agents/          # субагенты: designer, frontend-dev, backend-dev, qa-tester
```

## Навигация (утверждено для макета)

Карта · Сюжет ▾ (главы 1…N) · Гайды ▾ (9 категорий) · Транспорт · Персонажи · Музыка · Чек-лист 100% · поиск · переключатель RU/EN/PL.
Рабочее название сайта — **Leonida Guide** (можно сменить). Макет на моковых данных лежит в `apps/web`, данные — `apps/web/lib/data.ts` (повторяют схему БД).
Превью для хостинга: `scripts/make-preview.sh` (static export).

## Медиа и карта

- Видео: `VideoFacade` — превью (YouTube: `i.ytimg.com/vi/{id}/hqdefault.jpg`, TikTok: `thumbnail` из oEmbed), iframe грузится только по клику (`youtube-nocookie.com`, `tiktok.com/player/v1`).
- Фото машин: `Vehicle.photo` (свои скриншоты → Supabase Storage). Пока фото нет, рисуется неоновый силуэт `VehicleArt`.
- Внешние картинки рендерятся через `SafeImg`: если не загрузились, под ними видна сгенерированная обложка.
- Карта: Leaflet, `CRS.Simple`. Подложка — тайлы слоя «day» карты GTA VI от **GTADB.ORG and contributors, CC BY 4.0** (`apps/web/public/map/tiles/day/{z}/{z},{y},{x}.jpg`, зум 0–4, ~12 МБ; глубже — апскейл, при необходимости уровни 5–6 из репозитория `rolux/gtadb.org` в Storage). Авторство обязательно и выводится в углу карты и на превью главной.
- Координаты везде — **игровые метры** как у gtadb (x на восток, y на север). Перевод в Leaflet — `gameToLatLng()` в `apps/web/lib/map-config.ts`. `/map?debug=1` показывает координаты по клику и позволяет нарисовать полигон (для правки границ).
- Районы (`apps/web/lib/regions.ts` + `regions-geo.json`): Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, Mount Kalaga. Границы приблизительные: обратный геокодер gtadb по сетке 800 м (округ + населённый пункт) + береговая линия из тайлов. Пересборка — `scripts/regions/`. Клик по району/чипу → приближение, фильтр точек, `?region=slug`.
- Точки: `L.marker` с `divIcon` + `leaflet.markercluster` (группировка при отдалении — обязательно, точек будут тысячи). Фильтры по типу с кнопкой «Только», «Скрыть найденное».
- «Найдено» — отметки в `localStorage` (`apps/web/lib/found.ts`, хук `useFound`), счётчики «X из N» по типу и району. Без аккаунтов.
- **Принцип карты: по умолчанию показываем только то, чего нет на карте в самой игре** — точки из гайдов и места-прототипы (ориентиры и отели с реальным прототипом). **Базовые объекты** (сервисы, магазины, транспорт, интерьеры, природа — их игра и так показывает) импортируются, но скрыты, пока посетитель их не включит (группа `basic` в `mapPointTypes`).
- **Места gtadb** (GTA VI Landmarks Data, CC BY 4.0): `scripts/gtadb/import_landmarks.py <gtadb>/map/data/6/landmarks.json` → `apps/web/lib/places.json` (≈820 мест; реальный прототип и ссылка `map.gtadb.org/#VI,L123`). Подключаются только картой (`lib/places.ts`). На этапе бэкенда — переезд в `map_locations` и периодическое обновление. Фото из gtadb не берём: кадры из трейлеров (Rockstar) и уличные фото с неясными правами.
- **Находки** (`apps/web/lib/finds.json`, собирается `scripts/finds/build_finds.py`): секреты, редкие машины, уникальное оружие, ограбления, метеориты — факты из нескольких публичных гайдов, описание своими словами, у каждой точки список источников, статус `confirmed|reported` и радиус неточности `r` (м, рисуется пунктирным кругом при открытии попапа). Координаты — по названиям мест из gtadb. После запуска бэкенда — переезд в `map_locations`, точность правит админ через `/map?debug=1`.
- **Страницы точек:** `/[locale]/<section>/<slug>` — разделы `vehicles`, `secrets`, `weapons`, `robberies`, `meteorites`, `gangs`, `collectibles`, `places`, `workshops`. Тонкие роуты в `app/[locale]/<section>/[slug]/page.tsx`, вся логика — `components/point/PointPage.tsx`; правила (какой точке нужна страница, slug из английского названия, «рядом») — `lib/points.ts`. Ключ точки — постоянный `id` (отметки «найдено», `/map?point=`), slug только для URL; при переименовании в БД — 301 со старого slug. Базовые места (заправки, остановки, магазины) страниц не имеют — в попапе однострочное описание по `kind` из gtadb. Специализированные мастерские (`#modshop`) — страница с блоком «Модификации» (`lib/workshops.ts`). Страницы без своего текста — `noindex`, пока не появится описание.
- Иконки точек — свои (`apps/web/lib/map-icons.ts`, линейные 24×24), не игровые блипы. Точки гайдов — круглые значки 30 px, места — квадратные 24 px.
- Официальный арт и карту Rockstar не перерисовываем. Настоящая карта подключается только из источника, который нам разрешено использовать.

## Модель данных (черновик)

- `sources`: id, platform (`youtube` | `tiktok`), external_id (unique с platform), url, author_name, author_url, title, description, thumbnail_url, duration_sec, published_at, raw (jsonb), fetched_at, processed_at
- `posts`: id, slug, category_id, status (`draft` | `approved` | `published` | `rejected`), cover_image_url, source_id, game_version, created_at, published_at, reviewed_by
- `post_translations`: post_id, locale (`ru` | `en` | `pl`), title, summary, steps (jsonb: массив шагов `{text, image_url?}`), body_md, search_vector
- `categories`: id, slug, icon, sort_order + `category_translations`
- `tags`, `post_tags`
- `map_locations` (фаза 3): id, post_id?, type, x, y, title_i18n (jsonb)

## Категории

`money` (деньги), `vehicles` (машины), `clubs` (клубы), `business` (нелегальный бизнес), `weapons` (оружие), `character` (прокачка персонажа), `missions` (миссии), `easter-eggs` (пасхалки), `collectibles` (коллекционные предметы). Список хранится в БД, а константы-слаги лежат в `packages/shared`.

## Конвейер (worker)

0. **Topics (поиск тем):** таблица `topics` (title, category, aliases ru/en/pl, status `new|searching|covered|no_video`, source_hint). Темы берём из публичных списков находок (вики, обзоры, Reddit) — копируем только **название факта** («Бигфут в Grassrivers»), никогда текст чужой статьи; ссылку на список храним в `source_hint` для себя, на сайте её не показываем. Плюс темы из поисковых подсказок и из кнопки «Сообщить, чего не хватает». Для каждой темы со статусом `new` воркер ищет видео (шаг 1) по названию на en/ru/pl; если подходящего видео нет — `no_video`, тема ждёт следующего прогона.
1. **Fetch:** YouTube Data API `search.list` по набору запросов/хештегов (`gta 6 how to get`, `#gta6tips`, `gta 6 money glitch`...), фильтр `videoDuration=short`, свежие видео. Беречь квоту (search = 100 единиц), кэшировать.
2. **Dedupe:** пропускать уже известные `external_id`, а похожие гайды на одну тему (тот же автомобиль, тот же метод) склеивать в один пост с несколькими источниками.
3. **Enrich:** `videos.list` для метаданных (описание, теги, главы). **Решение (2026-11-26): видео «смотрит» Gemini API** — ссылка на публичное YouTube-видео передаётся модели напрямую (видео и звук), без скачивания. Gemini возвращает по Zod-схеме: что показано, шаги с таймкодами, названия машин/мест/предметов, текст с экрана. Лимиты: только публичные видео, одно видео на запрос, ~8 часов видео в день на бесплатном уровне — для Shorts это сотни роликов. yt-dlp, скачивание видео и неофициальные эндпоинты субтитров не используем. TikTok (фаза 2): Gemini по ссылке TikTok не работает — там гайд строится по oEmbed-метаданным + описанию от админа.
4. **Generate:** Claude получает метаданные и разбор от Gemini и возвращает строго по Zod-схеме: категорию, теги, `relevance` (гайд это или мусор), переводы ru/en/pl (title, summary, steps). Нерелевантное отбрасывается.
5. **Save:** пост со статусом `draft` и ссылкой на источник появляется в очереди `/admin`.

## Дизайн

- Тёмный неон в духе Vice City: фон почти чёрный (`#0a0a12`), акценты — неоновый розовый (`#ff2a6d`), бирюзовый (`#05d9e8`), закатный оранжевый/фиолетовый градиент. Контраст текста не ниже WCAG AA.
- Заголовки — выразительный display-шрифт, основной текст — читаемый sans. Шрифты должны поддерживать кириллицу и польские диакритики.
- Фаза 1 — чистый, быстрый, адаптивный UI с минимальными анимациями. Фаза 4 — scroll-driven анимации и параллакс картинок с учётом `prefers-reduced-motion`.

## Дорожная карта

0. **Setup:** монорепо, Supabase, Drizzle-схема, CI (lint, typecheck, test).
1. **MVP:** главная, страницы категорий и гайдов, поиск, i18n, AdSlot-плейсхолдеры, админка (очередь, редактирование, approve/reject), YouTube-конвейер, SEO (metadata, sitemap, hreflang, JSON-LD `HowTo`).
2. **TikTok:** админ вставляет ссылку, oEmbed подтягивает автора и превью, дальше та же генерация. Пост может иметь несколько источников.
3. **Карта:** Leaflet на изображении карты, маркеры коллекционных предметов и локаций, связь маркер ↔ гайд. Анонимная форма **«Предложить точку»** (клик по карте → координаты, тип, описание, скриншот, необязательный контакт) → заявка в очередь `/admin`, без регистрации; капча/rate-limit против спама. Импорт мест gtadb.
4. **Анимации:** scroll-эффекты, плавные переходы картинок.
5. **Монетизация:** реальные рекламные сети в AdSlot, согласие на cookies.

## Соглашения

- TypeScript strict, без `any`. Все внешние данные (API, LLM, формы) проходят через Zod.
- Server Components по умолчанию, `"use client"` только там, где нужна интерактивность.
- Секреты только в `.env.local` / GitHub Secrets: `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Service role ключ никогда не попадает в клиентский бандл.
- RLS в Supabase: аноним читает только `published`, писать может только service role и админ.
- Строки интерфейса только через next-intl, без хардкода текста в компонентах.
- Каждая фича идёт с тестами. Промпты лежат в файлах и версионируются, LLM-вызовы в тестах мокаются.
- Коммиты в формате Conventional Commits.

## Команды (после setup)

```
pnpm dev            # web + worker в dev-режиме
pnpm build
pnpm lint && pnpm typecheck
pnpm test           # vitest
pnpm test:e2e       # playwright
pnpm db:generate    # drizzle-kit generate
pnpm db:migrate
pnpm worker:run     # один прогон конвейера локально
```

## Субагенты

- `designer`: дизайн-система, макеты, неоновая тема, доступность.
- `frontend-dev`: Next.js, компоненты, i18n, SEO, анимации.
- `backend-dev`: БД, Supabase, worker, интеграции с YouTube/TikTok/Claude.
- `qa-tester`: тест-планы, Vitest/Playwright, ревью на баги и регрессии.

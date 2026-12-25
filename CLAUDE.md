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
│   ├── db/                  # @leonida/db: Drizzle-схема, миграции (+RLS), клиент, сид
│   └── shared/              # @leonida/shared: Zod-схемы (разбор Gemini, ответ Claude), локали, категории
└── .claude/agents/          # субагенты: designer, frontend-dev, backend-dev, qa-tester
```

## Навигация (утверждено для макета)

Карта · Сюжет ▾ (главы 1…N) · Гайды ▾ (9 категорий) · Транспорт · Персонажи · Музыка · Чек-лист 100% · поиск · переключатель RU/EN/PL.
Рабочее название сайта — **Leonida Guide** (можно сменить). Макет на моковых данных лежит в `apps/web`, данные — `apps/web/lib/data.ts` (повторяют схему БД).
Превью для хостинга: `scripts/make-preview.sh` (static export).

## Медиа и карта

- **«Смотреть с момента»:** Gemini отдаёт `bestFrameSec` (секунда, где объект гайда виден лучше всего) и секунды шагов (`videoSec`). На странице гайда плеер стартует с `bestFrameSec`, у шагов кнопки «▶ 0:12» — перезапускают embed с `start=` (`components/VideoMoment.tsx`, контекст между видео и шагами). Кадры не вырезаем — показываем сам ролик автора с нужной секунды. В админке те же переходы в превью видео.
- Видео: `VideoFacade` — превью (YouTube: `i.ytimg.com/vi/{id}/hqdefault.jpg`, TikTok: `thumbnail` из oEmbed), iframe грузится только по клику (`youtube-nocookie.com`, `tiktok.com/player/v1`).
- Фото машин: `Vehicle.photo` (свои скриншоты → Supabase Storage). Пока фото нет, рисуется неоновый силуэт `VehicleArt`.
- Внешние картинки рендерятся через `SafeImg`: если не загрузились, под ними видна сгенерированная обложка.
- Карта: Leaflet, `CRS.Simple`. Подложка — тайлы слоя «day» карты GTA VI от **GTADB.ORG and contributors, CC BY 4.0** (`apps/web/public/map/tiles/day/{z}/{z},{y},{x}.jpg`, зум 0–4, ~12 МБ; глубже — апскейл, при необходимости уровни 5–6 из репозитория `rolux/gtadb.org` в Storage). Авторство обязательно и выводится в углу карты и на превью главной.
- Координаты везде — **игровые метры** как у gtadb (x на восток, y на север). Перевод в Leaflet — `gameToLatLng()` в `apps/web/lib/map-config.ts`. `/map?debug=1` показывает координаты по клику и позволяет нарисовать полигон (для правки границ).
- Районы (`apps/web/lib/regions.ts` + `regions-geo.json`): Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, Mount Kalaga. Границы приблизительные: обратный геокодер gtadb по сетке 800 м (округ + населённый пункт) + береговая линия из тайлов. Пересборка — `scripts/regions/`. Клик по району/чипу → приближение, фильтр точек, `?region=slug`.
- Точки: `L.marker` с `divIcon` + `leaflet.markercluster` (группировка при отдалении — обязательно, точек будут тысячи). Фильтры по типу с кнопкой «Только», «Скрыть найденное».
- «Найдено» — отметки в `localStorage` (`apps/web/lib/found.ts`, хук `useFound`), счётчики «X из N» по типу и району. Без аккаунтов.
- **Принцип карты: по умолчанию показываем только то, чего нет на карте в самой игре** — точки из гайдов и находки (группа `guides`). Места-прототипы и отели (группа `places`) включаются вручную. Попап — краткое описание + кнопка «Подробнее» на страницу точки; источники и ссылка на gtadb показываются только на странице, не в попапе. **Базовые объекты** (сервисы, магазины, транспорт, интерьеры, природа — их игра и так показывает) импортируются, но скрыты, пока посетитель их не включит (группа `basic` в `mapPointTypes`).
- **Места gtadb** (GTA VI Landmarks Data, CC BY 4.0): `scripts/gtadb/import_landmarks.py <gtadb>/map/data/6/landmarks.json` → `apps/web/lib/places.json` (≈820 мест; реальный прототип и ссылка `map.gtadb.org/#VI,L123`). Подключаются только картой (`lib/places.ts`). На этапе бэкенда — переезд в `map_locations` и периодическое обновление. Фото из gtadb не берём: кадры из трейлеров (Rockstar) и уличные фото с неясными правами.
- **Находки** (`apps/web/lib/finds.json`, собирается `scripts/finds/build_finds.py`): секреты, редкие машины, уникальное оружие, ограбления, метеориты — факты из нескольких публичных гайдов, описание своими словами, у каждой точки список источников, статус `confirmed|reported` и радиус неточности `r` (м, рисуется пунктирным кругом при открытии попапа). Координаты — по названиям мест из gtadb. После запуска бэкенда — переезд в `map_locations`, точность правит админ через `/map?debug=1`.
- **Страницы точек:** `/[locale]/<section>/<slug>` — разделы `vehicles`, `secrets`, `weapons`, `robberies`, `meteorites`, `gangs`, `collectibles`, `places`, `workshops`. Тонкие роуты в `app/[locale]/<section>/[slug]/page.tsx`, вся логика — `components/point/PointPage.tsx`; правила (какой точке нужна страница, slug из английского названия, «рядом») — `lib/points.ts`. Ключ точки — постоянный `id` (отметки «найдено», `/map?point=`), slug только для URL; при переименовании в БД — 301 со старого slug. Базовые места (заправки, остановки, магазины) страниц не имеют — в попапе однострочное описание по `kind` из gtadb. Специализированные мастерские (`#modshop`) — страница с блоком «Модификации» (`lib/workshops.ts`). Страницы без своего текста — `noindex`, пока не появится описание.
- Иконки точек — свои (`apps/web/lib/map-icons.ts`, линейные 24×24), не игровые блипы. Точки гайдов — круглые значки 30 px, места — квадратные 24 px.
- Официальный арт и карту Rockstar не перерисовываем. Настоящая карта подключается только из источника, который нам разрешено использовать.

## Админка (`/admin`)

Реализовано (2026-12-02). Клиентские страницы `apps/web/app/admin/` (вне `[locale]`, UI на русском, `noindex`, работают и в static export): `/admin/` — очередь по статусам со счётчиками, `/admin/post/?id=<uuid>` — редактор (slug, категория, заголовок/кратко/шаги на ru/en/pl, порядок шагов, видео-embed и отчёт Gemini) и кнопки статусов (`draft → approved → published`, `rejected`, вернуть в черновики; ставятся `reviewed_by/at`, `published_at`). Ходит в Supabase из браузера через `supabase-js` с **publishable key** — права даёт только RLS (`is_admin()`), секретов в вебе нет. Вход — magic link (`signInWithOtp`, `shouldCreateUser: false`: пользователя создают в Supabase → Authentication → Users). `next.config.ts` читает корневой `.env.local` и отдаёт в браузер только `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Ответы БД проверяются Zod (`lib/admin/schema.ts`, тесты — `apps/web/test/admin-schema.test.ts`). **Точка на карте у поста** (2026-12-03): в редакторе — `components/admin/LocationPicker.tsx` (Leaflet: клик ставит точку, перетаскивание уточняет, тип из группы `guides`, радиус неточности). Сохраняется в `map_locations` (id `p-<postId>`, `post_id`, title/text = заголовки/кратко поста, `region` по `regionAt()`), статус точки следует за постом (`published` / `draft` / `hidden` для отклонённых).

**Сайт читает Supabase** (2026-12-03): `lib/content.ts` (server-only, publishable key → RLS отдаёт только опубликованное; кэш `revalidate = 60` с) — `getGuides()`, `getGuide()`, `getMapLocations()`; маппинг строк — `lib/content-map.ts` (тесты `apps/web/test/content-map.test.ts`). Страницы гайдов, категорий, главная, поиск и карта берут данные оттуда; гайды, опубликованные после сборки, рендерятся при первом заходе (ISR). Точки из БД попадают на карту с `href` на гайд. Демо-гайды из `data.ts` показываются, пока `DEMO_CONTENT` не равен `0`. Моками остаются сюжет, персонажи, транспорт, музыка, чек-лист, находки и места gtadb (файлы в репо).

## AI-чат на сайте

Реализовано (2026-12-03). Плавающая кнопка «Спросить AI» на всех страницах `[locale]` (`components/ChatWidget.tsx`; на мобильных — шторка на весь экран; переписка хранится в `sessionStorage` вкладки). `POST /api/chat` (`app/api/chat/route.ts`, Node runtime) → `lib/chat/run.ts`: Claude (`CHAT_MODEL`, по умолчанию `claude-haiku-5-5`) с инструментом `search_site` — поиск по опубликованным гайдам, находкам и местам со страницами (`lib/chat/search.ts`, индекс в `lib/chat/server.ts`, пересобирается раз в 5 мин). Рекомендует только то, что вернул поиск, ссылки — только внутренние (`onlyInternalLinks`), отвечает на языке страницы. Промпт — `lib/chat/prompt.ts` (`CHAT_PROMPT_VERSION`). Лимиты — `lib/chat/limit.ts` + таблица `chat_usage` (миграция `0002`): на посетителя в день (`CHAT_PER_VISITOR_DAILY`, 30; ключ — sha256(IP+день+соль), сам IP не хранится) и на весь сайт (`CHAT_DAILY_LIMIT`, 1000). Без `DATABASE_URL` счётчик в памяти (dev). Без `ANTHROPIC_API_KEY` чат отвечает 503. Выключить — `CHAT_ENABLED=0`. В static export (`make-preview.sh`) `app/api` временно убирается, кнопка скрыта. Тесты — `apps/web/test/chat.test.ts`.

## Модель данных

Схема — `packages/db/src/schema.ts` (Drizzle), миграции — `packages/db/migrations/` (SQL, проверяются глазами перед `db:migrate`). RLS — отдельная миграция `0001_rls.sql`.

- `sources`: видео — platform + external_id (unique), автор, метаданные, `raw` (ответ API), `analysis` (разбор Gemini), `stage` (`fetched → analyzed → generated | skipped | failed`), `error`, `prompt_version`, `topic_id`.
- `posts`: slug, category_id, status (`draft | approved | published | rejected`), `topic_key` (склейка дублей), cover, game_version, reviewed_by/at. Источники — через `post_sources` (у поста может быть несколько видео, одно `is_primary`).
- `post_translations`: post_id + locale (PK), title, summary, steps (jsonb `{text, videoSec?, imageUrl?}`), body_md, `search_vector` (generated: ru → `russian`, en → `english`, pl → `simple` — польского словаря в Postgres нет).
- `categories` + `category_translations` (сид из `packages/shared`), `tags` (name jsonb по языкам) + `post_tags`.
- `topics`: темы для поиска видео (aliases по языкам, status, source_hint — только для нас).
- `map_locations`: id — постоянный (как в `lib/points.ts`), slug, type, region, x/y (игровые метры), radius_m, title/text (jsonb по языкам), sources, post_id?, status (`draft | published | hidden`), `auto_placed` (по какому названию точку поставил воркер; null после проверки админом).
- `chat_usage` — счётчики сообщений AI-чата по дням (посетитель = хеш, `global`); только сервер, RLS без политик.
- `admin_emails` — allowlist для `/admin` (заполняется `pnpm db:seed` из `ADMIN_EMAILS`, через API не меняется). `api_usage` — расход квот по дням (youtube/gemini/claude).
- **RLS:** аноним и обычный вошедший пользователь читают только опубликованное (посты, их переводы/теги/источники, точки) и справочники; `public.is_admin()` (email из JWT есть в `admin_emails`) — читает и пишет всё, кроме `admin_emails`. Воркер ходит с secret key / `DATABASE_URL` — RLS не действует. Тесты RLS — `packages/db/test/db.test.ts` (PGlite + заглушка схемы `auth`).

## Категории

`money` (деньги), `vehicles` (машины), `clubs` (клубы), `business` (нелегальный бизнес), `weapons` (оружие), `character` (прокачка персонажа), `missions` (миссии), `easter-eggs` (пасхалки), `collectibles` (коллекционные предметы). Список хранится в БД, а константы-слаги лежат в `packages/shared`.

## Конвейер (worker)

0. **Topics (поиск тем):** таблица `topics` (title, category, aliases ru/en/pl, status `new|searching|covered|no_video`, source_hint). Темы берём из публичных списков находок (вики, обзоры, Reddit) — копируем только **название факта** («Бигфут в Grassrivers»), никогда текст чужой статьи; ссылку на список храним в `source_hint` для себя, на сайте её не показываем. Плюс темы из поисковых подсказок и из кнопки «Сообщить, чего не хватает». Для каждой темы со статусом `new` воркер ищет видео (шаг 1) по названию на en/ru/pl; если подходящего видео нет — `no_video`, тема ждёт следующего прогона.
1. **Fetch:** YouTube Data API `search.list` по набору запросов/хештегов (`gta 6 how to get`, `#gta6tips`, `gta 6 money glitch`...), фильтр `videoDuration=short`, свежие видео. Беречь квоту (search = 100 единиц), кэшировать.
2. **Dedupe:** пропускать уже известные `external_id`, а похожие гайды на одну тему (тот же автомобиль, тот же метод) склеивать в один пост с несколькими источниками.
3. **Enrich:** `videos.list` для метаданных (описание, теги, главы). **Решение (2026-11-26): видео «смотрит» Gemini API** — ссылка на публичное YouTube-видео передаётся модели напрямую (видео и звук), без скачивания. Gemini возвращает по Zod-схеме: что показано, шаги с таймкодами, названия машин/мест/предметов, текст с экрана. Лимиты: только публичные видео, одно видео на запрос, ~8 часов видео в день на бесплатном уровне — для Shorts это сотни роликов. yt-dlp, скачивание видео и неофициальные эндпоинты субтитров не используем. TikTok (фаза 2): Gemini по ссылке TikTok не работает — там гайд строится по oEmbed-метаданным + описанию от админа.
4. **Generate:** Claude получает метаданные и разбор от Gemini и возвращает строго по Zod-схеме: категорию, теги, `relevance` (гайд это или мусор), переводы ru/en/pl (title, summary, steps). Нерелевантное отбрасывается.
5. **Save:** пост со статусом `draft` и ссылкой на источник появляется в очереди `/admin`.

**Реализовано (2026-11-30):** обработка одного ролика — `pnpm worker:run --video <ссылка|id> [--force]` (`apps/worker/src/pipeline/process-video.ts`). Шаги: `videos.list` (1 ед. квоты; отсекаются непубличные, без embed, длиннее 8 мин) → Gemini по URL (`analyze.ts`, ответ — JSON по `videoAnalysisSchema`) → не гайд — `skipped` без вызова Claude; Gemini сомневается, что это GTA VI (`gameEvidence` объясняет почему), но в title/description/tags есть «GTA 6/VI» (`mentionsGta6`) — решает Claude, иначе `skipped` → Claude (`generate.ts`, structured outputs через `messages.parse` + `zodOutputFormat(generatedGuideSchema)`) → `save.ts` в одной транзакции: тот же `topicKey` у неотклонённого поста → видео добавляется вторым источником, иначе новый `draft` (slug из en-заголовка, уникальный), 3 перевода, теги. Ошибка → `sources.stage = failed` + текст ошибки, разбор Gemini сохраняется. Расход — `api_usage` (YouTube — единицы квоты, LLM — токены). Модели — `GEMINI_MODEL` / `CLAUDE_MODEL` (по умолчанию `gemini-3.8-flash` — `gemini-2.5-flash` новым пользователям уже недоступна, `claude-sonnet-5-5`). Промпты — `apps/worker/prompts/*.vN.md`, версия пишется в `sources.prompt_version`; метаданные видео передаются Claude как данные в тегах (защита от инструкций в описании). Тесты — `apps/worker/test/pipeline.test.ts` (PGlite + фейковые YouTube/Gemini/Claude).

**Пакетный режим (2026-12-24):** `pnpm worker:run --discover [--dry-run] [--queue-only] [--max N]` (`apps/worker/src/pipeline/discover.ts`). Поиск: несколько общих запросов из `src/search-queries.ts` (окно сдвигается каждые 12 ч, `order=date`, загрузки за `WORKER_SEARCH_DAYS`=7 дней) + темы из `topics` (`new` или `no_video` старше недели, `order=relevance`, по `aliases.en[0]`), `videoDuration=short`. Дедуп по `sources`. Дешёвый фильтр без LLM (`prefilter`): публичное, embed, ≤ 8 мин, помечено GTA 6, заголовок не про трейлер/слив/реакцию/новости; `videos.list` пачками по 50 (1 ед.). Отсеянное → `skipped` с `error = "prefilter: …"` (больше не проверяется), прошедшее → очередь `fetched` (с `topic_id`). Обработка — старые в очереди первыми, через `processVideo`. Лимиты: `WORKER_MAX_VIDEOS` (10 за прогон), `WORKER_DAILY_VIDEOS` (30 в сутки UTC), `WORKER_QUERIES_PER_RUN` (4), `WORKER_TOPICS_PER_RUN` (3), `YOUTUBE_DAILY_BUDGET` (8000 из 10 000 ед.); 3 ошибки подряд — стоп. Статус темы после прогона: есть `generated` → `covered`, есть очередь → `searching`, иначе `no_video`. Темы: `--import-topics` (названия находок из `apps/web/lib/finds.json`, идемпотентно), `--add-topic "…" [--query "…"]`, `--topics`. Отчёт — markdown в консоль и в `$GITHUB_STEP_SUMMARY`. Cron — `.github/workflows/worker.yml` (07:17 и 19:17 UTC + ручной запуск с режимом full/queue-only/dry-run); секреты `DATABASE_URL` (pooler Supabase: у раннеров GitHub нет IPv6), `YOUTUBE_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`; лимиты и модели — в Variables. Тесты — `apps/worker/test/discover.test.ts`.

**Автоточка на карте (2026-12-24):** воркер сам ставит точку гайда по названиям мест из разбора Gemini. Газеттир — `apps/worker/src/places.ts`: именованные места gtadb (`places.json`, радиус 120 м), районы и улицы из их `area` (центр по местам района, радиус по разбросу; слишком размытые, больше 1,5 км, отброшены) и находки (`finds.json`, их `r`). Совпадение — по нормализованному названию (регистр, диакритика, сокращения `St/Dr/Pkwy…`): из списков Gemini (`entities.*`, `onScreenText`) засчитывается любое, из шагов и summary — только многословное; общие слова («fence», «parking lot», «Vice City») не считаются. До 10 кандидатов уходят Claude в `<place_candidates>` (промпт `generate.v3`), он возвращает `placeId` — где объект гайда, или null; чужие id игнорируются. `save.ts` создаёт `map_locations` `p-<postId>` со статусом `draft` (тип — `guidePointTypeByCategory` из `@leonida/shared`, тот же, что в админке) и `auto_placed = "<название> (<kind>)"`; у поста, к которому видео приклеилось, точка добавляется, только если её ещё нет — существующую не двигаем. В админке над картой пометка «поставлено автоматически», «Сохранить» подтверждает точку и очищает `auto_placed` (миграция `0003_map_auto_placed`). Публикуется вместе с постом, как раньше. Тесты — `apps/worker/test/places.test.ts`.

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
- Секреты только в `.env.local` (корень репо, шаблон — `.env.example`) / GitHub Secrets: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (новый формат вместо anon key), `SUPABASE_SECRET_KEY` (вместо service_role; legacy-ключи Supabase отключает в 2027), `DATABASE_URL`, `ADMIN_EMAILS`, `YOUTUBE_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`. Secret key и `DATABASE_URL` никогда не попадают в клиентский бандл и в переменные `NEXT_PUBLIC_*`. `.gitignore` игнорирует все `.env*`, кроме `.env.example`.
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
pnpm db:generate    # drizzle-kit generate → новая SQL-миграция в packages/db/migrations
pnpm db:migrate     # применить миграции к DATABASE_URL
pnpm db:seed        # категории + ADMIN_EMAILS (идемпотентно)
pnpm db:studio      # drizzle studio
pnpm worker:run --video <id>   # один ролик
pnpm worker:run --discover     # пакетный прогон: поиск → фильтр → очередь (как в cron)
pnpm worker:run --import-topics # темы из находок карты
```

## Субагенты

- `designer`: дизайн-система, макеты, неоновая тема, доступность.
- `frontend-dev`: Next.js, компоненты, i18n, SEO, анимации.
- `backend-dev`: БД, Supabase, worker, интеграции с YouTube/TikTok/Claude.
- `qa-tester`: тест-планы, Vitest/Playwright, ревью на баги и регрессии.

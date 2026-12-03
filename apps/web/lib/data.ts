// DEMO DATA. Everything here is placeholder content for the mock-up.
// The shapes mirror the planned DB schema (see CLAUDE.md) so pages can later switch to Supabase queries.
import type { Locale } from "@/i18n/routing";
import type { RegionSlug } from "./regions";

export type L = Record<Locale, string>;
export const t = (v: L, locale: string) => v[locale as Locale] ?? v.ru;

export type CategorySlug =
  | "money" | "vehicles" | "clubs" | "business" | "weapons" | "character" | "missions" | "easter-eggs" | "collectibles";

export type Category = { slug: CategorySlug; name: L; blurb: L; hue: [string, string] };

export const categories: Category[] = [
  { slug: "money", hue: ["#5cf29a", "#1f8a5b"],
    name: { ru: "Деньги", en: "Money", pl: "Pieniądze" },
    blurb: { ru: "Заработок, бизнесы, биржа", en: "Earning, businesses, stocks", pl: "Zarobek, biznesy, giełda" } },
  { slug: "vehicles", hue: ["#ff8a3d", "#c2365a"],
    name: { ru: "Транспорт", en: "Vehicles", pl: "Pojazdy" },
    blurb: { ru: "Редкие машины, лодки, тюнинг", en: "Rare cars, boats, tuning", pl: "Rzadkie auta, łodzie, tuning" } },
  { slug: "clubs", hue: ["#ff6ad5", "#6b2399"],
    name: { ru: "Клубы", en: "Clubs", pl: "Kluby" },
    blurb: { ru: "Ночные клубы и недвижимость", en: "Nightclubs and properties", pl: "Kluby nocne i nieruchomości" } },
  { slug: "business", hue: ["#c6ff4d", "#3f6b12"],
    name: { ru: "Нелегальный бизнес", en: "Illegal business", pl: "Nielegalny biznes" },
    blurb: { ru: "Контрабанда и тёмные схемы", en: "Smuggling and shady deals", pl: "Przemyt i ciemne interesy" } },
  { slug: "weapons", hue: ["#ff3f8e", "#7a1f6b"],
    name: { ru: "Оружие", en: "Weapons", pl: "Broń" },
    blurb: { ru: "Где найти и как улучшить", en: "Where to find and upgrade", pl: "Gdzie znaleźć i ulepszyć" } },
  { slug: "character", hue: ["#2fe3e0", "#2b5fd1"],
    name: { ru: "Прокачка", en: "Character", pl: "Rozwój postaci" },
    blurb: { ru: "Навыки Джейсона и Лусии", en: "Jason and Lucia's skills", pl: "Umiejętności Jasona i Lucii" } },
  { slug: "missions", hue: ["#ffd166", "#d9480f"],
    name: { ru: "Миссии", en: "Missions", pl: "Misje" },
    blurb: { ru: "Прохождение и золотые медали", en: "Walkthroughs and gold medals", pl: "Przejścia i złote medale" } },
  { slug: "easter-eggs", hue: ["#b48cff", "#4b2a9b"],
    name: { ru: "Пасхалки", en: "Easter eggs", pl: "Easter eggi" },
    blurb: { ru: "Секреты, отсылки, тайны", en: "Secrets, references, mysteries", pl: "Sekrety, nawiązania, tajemnice" } },
  { slug: "collectibles", hue: ["#7ee8fa", "#1b8a9a"],
    name: { ru: "Коллекции", en: "Collectibles", pl: "Znajdźki" },
    blurb: { ru: "Всё для 100% прохождения", en: "Everything for 100%", pl: "Wszystko do 100%" } },
];

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);

export type Source = {
  platform: "youtube" | "tiktok";
  author: string;
  handle: string;
  /** Unknown for videos from the pipeline (we don't fetch statistics). */
  views?: number;
  url: string;
  /** YouTube video id or TikTok video id. Thumbnails/embeds are built from it. */
  videoId?: string;
  /** TikTok has no predictable thumbnail URL — the worker stores the one from oEmbed here. */
  thumbnail?: string;
};

export type GuideImage = { src: string; alt: L; credit?: string };

/** Preview image for cards: YouTube thumbnail if the guide has one. */
export const sourceThumb = (s: Source) =>
  s.thumbnail ?? (s.platform === "youtube" && s.videoId ? `https://i.ytimg.com/vi/${s.videoId}/hqdefault.jpg` : undefined);

export type Guide = {
  slug: string;
  category: CategorySlug;
  title: L;
  summary: L;
  steps: L[];
  /** Second in the main video where each step is shown (same order as `steps`); null = not shown. From Gemini's report. */
  stepSec?: (number | null)[];
  /** Second where the object of the guide (car, place, item) is seen best; the player starts there. From Gemini's report. */
  bestFrameSec?: number;
  /** Editorial fields — demo guides have them, pipeline guides not yet. */
  difficulty?: 1 | 2 | 3;
  minutes?: number;
  chapter?: number;
  mapPoint?: string;
  /** Vehicle featured in the guide — its photo and specs are shown in the article. */
  vehicle?: string;
  images?: GuideImage[];
  publishedAt: string;
  sources: Source[];
};

const yt = (author: string, handle: string, views: number, videoId?: string): Source =>
  ({ platform: "youtube", author, handle, views, videoId, url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "https://www.youtube.com/" });
// Demo only: the official trailers stand in for real guide videos until the pipeline fills real ones.
const TRAILER_1 = "QdBZY2fkU-0";
const TRAILER_2 = "VQRLujxTm3c";
const tt = (author: string, handle: string, views: number): Source =>
  ({ platform: "tiktok", author, handle, views, url: "https://www.tiktok.com/" });

export const guides: Guide[] = [
  {
    slug: "truffade-adder", category: "vehicles", difficulty: 3, minutes: 25, chapter: 2, mapPoint: "v1", vehicle: "truffade-adder",
    bestFrameSec: 42, stepSec: [5, 42, 61, null], // demo values on the trailer
    publishedAt: "2026-11-25", sources: [yt("Rockstar Games", "@RockstarGames", 412000, TRAILER_1), tt("leonida.lab", "@leonida.lab", 1200000)],
    title: { ru: "Как получить Truffade Adder (аналог Bugatti)", en: "How to get the Truffade Adder (the Bugatti)", pl: "Jak zdobyć Truffade Adder (odpowiednik Bugatti)" },
    summary: { ru: "Самый быстрый гиперкар в игре можно забрать бесплатно после второй главы — если знать, где стоит фура.", en: "The fastest hypercar in the game is free after chapter 2 — if you know where the truck parks.", pl: "Najszybszy hipersamochód w grze możesz zdobyć za darmo po 2. rozdziale — jeśli wiesz, gdzie stoi ciężarówka." },
    steps: [
      { ru: "Пройдите вторую главу, чтобы открыть порт Vice City.", en: "Finish chapter 2 to unlock the Vice City port.", pl: "Ukończ rozdział 2, aby odblokować port Vice City." },
      { ru: "Ночью (с 22:00 до 4:00) у ворот 7 появляется фура-автовоз.", en: "At night (22:00–04:00) a car carrier appears at gate 7.", pl: "W nocy (22:00–04:00) przy bramie 7 pojawia się laweta." },
      { ru: "Отвлеките охрану звонком с телефона Лусии и заберите машину с верхней платформы.", en: "Distract the guards with a call from Lucia's phone and take the car from the top deck.", pl: "Odwróć uwagę strażników telefonem Lucii i zabierz auto z górnej platformy." },
      { ru: "Отгоните машину в гараж без розыска — тогда она сохранится навсегда.", en: "Drive it to your garage with no wanted level so it saves permanently.", pl: "Odstaw auto do garażu bez poszukiwania, wtedy zostanie na zawsze." },
    ],
  },
  {
    slug: "max-stamina", category: "character", difficulty: 1, minutes: 15, mapPoint: "c2",
    publishedAt: "2026-11-24", sources: [tt("jasonmains", "@jasonmains", 860000)],
    title: { ru: "Как навсегда прокачать выносливость", en: "How to max out stamina permanently", pl: "Jak na stałe zmaksymalizować wytrzymałość" },
    summary: { ru: "Пробежка по пляжу Ocean Drive даёт в три раза больше опыта, чем обычный бег.", en: "Jogging on the Ocean Drive beach gives three times more XP than regular running.", pl: "Bieganie po plaży Ocean Drive daje trzy razy więcej doświadczenia niż zwykły bieg." },
    steps: [
      { ru: "Переключитесь на Джейсона и наденьте спортивную одежду.", en: "Switch to Jason and put on sportswear.", pl: "Przełącz się na Jasona i załóż strój sportowy." },
      { ru: "Бегите вдоль кромки воды от спасательной вышки 3 до пирса.", en: "Run along the waterline from lifeguard tower 3 to the pier.", pl: "Biegnij wzdłuż brzegu od wieży ratowniczej 3 do mola." },
      { ru: "Повторите круг 6 раз — шкала заполнится до максимума.", en: "Repeat the loop 6 times to fill the bar.", pl: "Powtórz pętlę 6 razy, aby wypełnić pasek." },
    ],
  },
  {
    slug: "boat-deliveries", category: "money", difficulty: 2, minutes: 40, chapter: 3, mapPoint: "m1",
    publishedAt: "2026-11-23", sources: [yt("Rockstar Games", "@RockstarGames", 233000, TRAILER_2)],
    title: { ru: "Быстрые деньги: доставка лодок на Leonida Keys", en: "Fast money: boat deliveries in Leonida Keys", pl: "Szybka kasa: dostawy łodzi na Leonida Keys" },
    summary: { ru: "Около $60 000 в час без риска — работа на пристани открывается после третьей главы.", en: "About $60,000 an hour with no risk — the marina job unlocks after chapter 3.", pl: "Około 60 000 $ na godzinę bez ryzyka — praca w przystani odblokowuje się po 3. rozdziale." },
    steps: [
      { ru: "Поговорите с владельцем пристани на острове Duck Key.", en: "Talk to the marina owner on Duck Key.", pl: "Porozmawiaj z właścicielem przystani na Duck Key." },
      { ru: "Берите только заказы со звездой — за них платят двойную ставку.", en: "Take only starred jobs — they pay double.", pl: "Bierz tylko zlecenia z gwiazdką — płacą podwójnie." },
      { ru: "Не задевайте буйки: каждое касание снижает награду на 5%.", en: "Avoid the buoys: each hit cuts the payout by 5%.", pl: "Omijaj boje: każde uderzenie obniża nagrodę o 5%." },
      { ru: "После 10 доставок откроется покупка собственной пристани.", en: "After 10 deliveries you can buy the marina.", pl: "Po 10 dostawach możesz kupić przystań." },
    ],
  },
  {
    slug: "quiet-heist", category: "missions", difficulty: 3, minutes: 35, chapter: 3,
    publishedAt: "2026-11-22", sources: [yt("Gold Medal Runs", "@goldmedalruns", 98000)],
    title: { ru: "Ограбление в главе 3: тихое прохождение", en: "Chapter 3 heist: the quiet approach", pl: "Napad w 3. rozdziale: cichy wariant" },
    summary: { ru: "Как пройти ограбление без единого выстрела и получить золотую медаль.", en: "How to finish the heist without firing a shot and earn gold.", pl: "Jak przejść napad bez jednego strzału i zdobyć złoty medal." },
    steps: [
      { ru: "На подготовке выберите вариант с униформой доставщиков.", en: "In the setup, choose the delivery uniform option.", pl: "W przygotowaniach wybierz opcję z mundurami dostawców." },
      { ru: "Лусия отключает камеры, пока Джейсон отвлекает менеджера.", en: "Lucia disables the cameras while Jason distracts the manager.", pl: "Lucia wyłącza kamery, a Jason zagaduje kierownika." },
      { ru: "Уходите через служебный гараж, а не через главный вход.", en: "Leave through the service garage, not the main door.", pl: "Wyjdź przez garaż serwisowy, nie głównym wejściem." },
    ],
  },
  {
    slug: "ufo-kalaga", category: "easter-eggs", difficulty: 2, minutes: 20, mapPoint: "e1",
    publishedAt: "2026-11-21", sources: [tt("secretsofvi", "@secretsofvi", 2400000)],
    title: { ru: "НЛО над горой Калага", en: "The UFO over Mount Kalaga", pl: "UFO nad górą Kalaga" },
    summary: { ru: "В полнолуние в 3:00 над вершиной зависают огни. Вот как их увидеть.", en: "At 3:00 on a full moon, lights hover over the peak. Here's how to see them.", pl: "O 3:00 przy pełni nad szczytem unoszą się światła. Oto jak je zobaczyć." },
    steps: [
      { ru: "Дождитесь полнолуния — фазу видно в приложении погоды в телефоне.", en: "Wait for a full moon — check the phase in the phone's weather app.", pl: "Poczekaj na pełnię — fazę sprawdzisz w aplikacji pogody w telefonie." },
      { ru: "Поднимитесь на смотровую площадку к 2:50 по игровому времени.", en: "Reach the lookout by 2:50 game time.", pl: "Dotrzyj na punkt widokowy przed 2:50 czasu gry." },
      { ru: "Сфотографируйте огни камерой телефона — это откроет достижение.", en: "Photograph the lights with the phone camera to unlock an achievement.", pl: "Zrób zdjęcie świateł aparatem telefonu, aby odblokować osiągnięcie." },
    ],
  },
  {
    slug: "beach-shells", category: "collectibles", difficulty: 1, minutes: 30, mapPoint: "k1",
    publishedAt: "2026-11-20", sources: [yt("100% Club", "@100club", 156000)],
    title: { ru: "Все ракушки на пляжах Vice City (часть 1)", en: "Every seashell on Vice City beaches (part 1)", pl: "Wszystkie muszle na plażach Vice City (część 1)" },
    summary: { ru: "Первые 25 из 100 ракушек — маршрут от South Beach до North Point.", en: "The first 25 of 100 shells — a route from South Beach to North Point.", pl: "Pierwsze 25 ze 100 muszli — trasa od South Beach do North Point." },
    steps: [
      { ru: "Начните у причала South Beach — первые три лежат под пирсом.", en: "Start at the South Beach dock — the first three are under the pier.", pl: "Zacznij przy przystani South Beach — trzy pierwsze leżą pod molem." },
      { ru: "Двигайтесь на север вдоль воды, проверяя каждую спасательную вышку.", en: "Head north along the water, checking every lifeguard tower.", pl: "Idź na północ wzdłuż wody, sprawdzając każdą wieżę ratowniczą." },
      { ru: "Ракушки блестят только днём — ночью их почти не видно.", en: "Shells only sparkle in daylight — they are nearly invisible at night.", pl: "Muszle błyszczą tylko za dnia — w nocy prawie ich nie widać." },
    ],
  },
  {
    slug: "free-shotgun", category: "weapons", difficulty: 1, minutes: 10, chapter: 1, mapPoint: "w1",
    publishedAt: "2026-11-20", sources: [tt("grassrivers.guy", "@grassrivers.guy", 540000)],
    title: { ru: "Бесплатный дробовик в Grassrivers", en: "Free shotgun in Grassrivers", pl: "Darmowa strzelba w Grassrivers" },
    summary: { ru: "Уже в первой главе можно найти дробовик в хижине на болотах.", en: "You can find a shotgun in a swamp shack as early as chapter 1.", pl: "Już w 1. rozdziale znajdziesz strzelbę w chacie na bagnach." },
    steps: [
      { ru: "Возьмите аэролодку у заправки на въезде в Grassrivers.", en: "Grab an airboat at the gas station at the Grassrivers entrance.", pl: "Weź poduszkowiec przy stacji na wjeździe do Grassrivers." },
      { ru: "Плывите на запад до хижины на сваях.", en: "Head west to the shack on stilts.", pl: "Płyń na zachód do chaty na palach." },
      { ru: "Дробовик лежит под кроватью — осторожно с аллигатором снаружи.", en: "The shotgun is under the bed — watch the alligator outside.", pl: "Strzelba leży pod łóżkiem — uważaj na aligatora na zewnątrz." },
    ],
  },
  {
    slug: "lucia-aim", category: "character", difficulty: 2, minutes: 20,
    publishedAt: "2026-11-19", sources: [yt("Aim Lab VI", "@aimlabvi", 77000)],
    title: { ru: "Быстро прокачать стрельбу Лусии", en: "Level up Lucia's shooting fast", pl: "Szybko podnieś celność Lucii" },
    summary: { ru: "Тир в Ambrosia даёт опыт за каждое попадание в голову, а не за раунд.", en: "The Ambrosia range gives XP per headshot, not per round.", pl: "Strzelnica w Ambrosii daje doświadczenie za każdy headshot, a nie za rundę." },
    steps: [
      { ru: "Откройте тир в Ambrosia (доступен после первой главы).", en: "Unlock the Ambrosia shooting range (after chapter 1).", pl: "Odblokuj strzelnicę w Ambrosii (po 1. rozdziale)." },
      { ru: "Выберите испытание с пистолетом и целями-силуэтами.", en: "Pick the pistol challenge with silhouette targets.", pl: "Wybierz wyzwanie z pistoletem i celami-sylwetkami." },
      { ru: "Цельтесь только в голову — 40 попаданий дают уровень.", en: "Aim for heads only — 40 hits give a level.", pl: "Celuj tylko w głowę — 40 trafień daje poziom." },
    ],
  },
  {
    slug: "free-banshee", category: "vehicles", difficulty: 1, minutes: 10, mapPoint: "v2", vehicle: "bravado-banshee",
    publishedAt: "2026-11-19", sources: [tt("carspotter.vi", "@carspotter.vi", 310000)],
    title: { ru: "Bravado Banshee бесплатно в Port Gellhorn", en: "Free Bravado Banshee in Port Gellhorn", pl: "Darmowe Bravado Banshee w Port Gellhorn" },
    summary: { ru: "Спорткар стоит у мотеля каждую субботу по игровому календарю.", en: "The sports car is parked at the motel every in-game Saturday.", pl: "Sportowe auto stoi przy motelu w każdą sobotę w kalendarzu gry." },
    steps: [
      { ru: "Проверьте день недели в телефоне — нужна суббота.", en: "Check the weekday on the phone — it must be Saturday.", pl: "Sprawdź dzień tygodnia w telefonie — musi być sobota." },
      { ru: "Езжайте к мотелю «Sunset Palms» на въезде в город.", en: "Drive to the Sunset Palms motel at the edge of town.", pl: "Jedź do motelu Sunset Palms na wjeździe do miasta." },
      { ru: "Машина не заперта: садитесь и уезжайте до приезда владельца.", en: "It's unlocked — drive off before the owner returns.", pl: "Auto jest otwarte — odjedź, zanim wróci właściciel." },
    ],
  },
  {
    slug: "stock-tips", category: "money", difficulty: 2, minutes: 15, chapter: 4,
    publishedAt: "2026-11-18", sources: [yt("Leonida Money", "@leonidamoney", 189000)],
    title: { ru: "Биржа: на каких миссиях покупать акции", en: "Stocks: which missions to invest before", pl: "Giełda: przed którymi misjami kupować akcje" },
    summary: { ru: "Три сюжетные миссии обрушивают акции конкурентов — вкладывайтесь заранее.", en: "Three story missions crash rival stocks — invest ahead of them.", pl: "Trzy misje fabularne zbijają akcje konkurencji — inwestuj wcześniej." },
    steps: [
      { ru: "Перед миссией «Высокий прилив» купите акции Bawsaq: VCM.", en: "Before the High Tide mission, buy Bawsaq: VCM shares.", pl: "Przed misją High Tide kup akcje Bawsaq: VCM." },
      { ru: "Пройдите миссию и подождите два игровых дня.", en: "Finish the mission and wait two in-game days.", pl: "Ukończ misję i odczekaj dwa dni w grze." },
      { ru: "Продавайте при росте от 60% — дальше курс падает.", en: "Sell once up 60% — the price drops after that.", pl: "Sprzedaj przy wzroście o 60% — potem kurs spada." },
    ],
  },
  {
    slug: "nightclub-buy", category: "clubs", difficulty: 2, minutes: 30, chapter: 4, mapPoint: "b1",
    publishedAt: "2026-11-25", sources: [tt("vicenights", "@vicenights", 680000)],
    title: { ru: "Как купить ночной клуб и выйти в плюс", en: "How to buy a nightclub and turn a profit", pl: "Jak kupić klub nocny i wyjść na plus" },
    summary: { ru: "Самый дешёвый клуб окупается за неделю игрового времени, если нанять правильного диджея.", en: "The cheapest club pays for itself in an in-game week if you hire the right DJ.", pl: "Najtańszy klub zwraca się w tydzień gry, jeśli zatrudnisz właściwego DJ-a." },
    steps: [
      { ru: "Откройте риелторское приложение в телефоне после четвёртой главы.", en: "Open the real estate app on your phone after chapter 4.", pl: "Otwórz aplikację nieruchomości w telefonie po 4. rozdziale." },
      { ru: "Купите клуб в районе Little Cuba — он дешевле остальных.", en: "Buy the club in Little Cuba — it's the cheapest.", pl: "Kup klub w Little Cuba — jest najtańszy." },
      { ru: "Наймите диджея с самым высоким рейтингом популярности.", en: "Hire the DJ with the highest popularity rating.", pl: "Zatrudnij DJ-a z najwyższą popularnością." },
      { ru: "Забирайте выручку из сейфа каждые 2 игровых дня, иначе она перестаёт копиться.", en: "Collect the safe every 2 in-game days or it stops filling.", pl: "Opróżniaj sejf co 2 dni gry, inaczej przestaje się zapełniać." },
    ],
  },
  {
    slug: "smuggling-run", category: "business", difficulty: 3, minutes: 45, chapter: 3, mapPoint: "b2",
    publishedAt: "2026-11-24", sources: [yt("Keys Runner", "@keysrunner", 145000)],
    title: { ru: "Контрабанда через Keys: маршрут без погонь", en: "Smuggling through the Keys: a chase-free route", pl: "Przemyt przez Keys: trasa bez pościgów" },
    summary: { ru: "Лодочный маршрут, на котором береговая охрана почти не патрулирует.", en: "A boat route the coast guard barely patrols.", pl: "Trasa łodzią, której straż przybrzeżna prawie nie patroluje." },
    steps: [
      { ru: "Возьмите заказ у Брайана на пристани после третьей главы.", en: "Take the job from Brian at the marina after chapter 3.", pl: "Weź zlecenie od Briana w przystani po 3. rozdziale." },
      { ru: "Плывите вдоль южных островов, а не через открытое море.", en: "Hug the southern islands instead of crossing open water.", pl: "Płyń wzdłuż południowych wysp, nie przez otwarte morze." },
      { ru: "Выключите фары лодки, когда видите прожектор на горизонте.", en: "Kill the boat lights when you see a searchlight on the horizon.", pl: "Zgaś światła łodzi, gdy widzisz reflektor na horyzoncie." },
    ],
  },
];

export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);

export type Chapter = { n: number; title: L; summary: L; missions: { title: L; guide?: string }[] };

export const chapters: Chapter[] = [
  { n: 1, title: { ru: "Новые знакомые", en: "New Acquaintances", pl: "Nowe znajomości" },
    summary: { ru: "Джейсон и Лусия впервые работают вместе.", en: "Jason and Lucia work together for the first time.", pl: "Jason i Lucia pierwszy raz pracują razem." },
    missions: [{ title: { ru: "Первый день", en: "Day One", pl: "Pierwszy dzień" } }, { title: { ru: "Болотная хижина", en: "Swamp Shack", pl: "Chata na bagnach" }, guide: "free-shotgun" }] },
  { n: 2, title: { ru: "Порт", en: "The Port", pl: "Port" },
    summary: { ru: "Первая крупная работа в порту Vice City.", en: "The first big job at the Vice City port.", pl: "Pierwsza duża robota w porcie Vice City." },
    missions: [{ title: { ru: "Ночная смена", en: "Night Shift", pl: "Nocna zmiana" }, guide: "truffade-adder" }, { title: { ru: "Груз", en: "Cargo", pl: "Ładunek" } }] },
  { n: 3, title: { ru: "Острова", en: "The Keys", pl: "Wyspy" },
    summary: { ru: "Переезд на Leonida Keys и подготовка к ограблению.", en: "A move to Leonida Keys and the heist setup.", pl: "Przeprowadzka na Leonida Keys i przygotowania do napadu." },
    missions: [{ title: { ru: "Пристань", en: "The Marina", pl: "Przystań" }, guide: "boat-deliveries" }, { title: { ru: "Тихо и чисто", en: "Clean and Quiet", pl: "Cicho i czysto" }, guide: "quiet-heist" }] },
  { n: 4, title: { ru: "Высокий прилив", en: "High Tide", pl: "Przypływ" },
    summary: { ru: "Ставки растут, а доверие падает.", en: "The stakes rise and trust falls.", pl: "Stawka rośnie, zaufanie spada." },
    missions: [{ title: { ru: "Высокий прилив", en: "High Tide", pl: "Przypływ" }, guide: "stock-tips" }] },
  { n: 5, title: { ru: "Финал", en: "Finale", pl: "Finał" },
    summary: { ru: "Всё решится этой ночью.", en: "It all comes down to tonight.", pl: "Wszystko rozstrzygnie się tej nocy." },
    missions: [{ title: { ru: "Последняя поездка", en: "Last Ride", pl: "Ostatnia jazda" } }] },
];

export type GuidePointType = "vehicles" | "easter-eggs" | "gangs" | "collectibles" | "weapons" | "money" | "meteorites";
/** Places imported from gtadb.org (CC BY 4.0) — see lib/places.ts. Groups: places (not on the in-game map) and basic (hidden by default). */
export type PlaceType = "sights" | "hotels" | "services" | "shops" | "transport" | "interiors" | "nature";
export type MapPointType = GuidePointType | PlaceType;
/** "basic" = objects the in-game map already shows: available, but hidden until the visitor turns them on. */
export type MapGroup = "guides" | "places" | "basic";
export const mapPointTypes: { type: MapPointType; group: MapGroup; color: string; name: L }[] = [
  { type: "vehicles", group: "guides", color: "#ff8a3d", name: { ru: "Машины", en: "Vehicles", pl: "Pojazdy" } },
  { type: "easter-eggs", group: "guides", color: "#b48cff", name: { ru: "Пасхалки", en: "Easter eggs", pl: "Easter eggi" } },
  { type: "gangs", group: "guides", color: "#ff3f8e", name: { ru: "Банды", en: "Gangs", pl: "Gangi" } },
  { type: "collectibles", group: "guides", color: "#7ee8fa", name: { ru: "Коллекции", en: "Collectibles", pl: "Znajdźki" } },
  { type: "weapons", group: "guides", color: "#ffd166", name: { ru: "Оружие", en: "Weapons", pl: "Broń" } },
  { type: "money", group: "guides", color: "#5cf29a", name: { ru: "Ограбления", en: "Robberies", pl: "Napady" } },
  { type: "meteorites", group: "guides", color: "#ff7ad9", name: { ru: "Метеориты", en: "Meteorites", pl: "Meteoryty" } },
  { type: "hotels", group: "places", color: "#ffe3a3", name: { ru: "Отели", en: "Hotels", pl: "Hotele" } },
  { type: "sights", group: "places", color: "#9be7ff", name: { ru: "Прототипы", en: "Real-world", pl: "Pierwowzory" } },
  { type: "services", group: "basic", color: "#ff6b6b", name: { ru: "Сервисы", en: "Services", pl: "Usługi" } },
  { type: "shops", group: "basic", color: "#f49cff", name: { ru: "Магазины", en: "Shops", pl: "Sklepy" } },
  { type: "transport", group: "basic", color: "#c9c3e6", name: { ru: "Транспорт", en: "Transport", pl: "Transport" } },
  { type: "interiors", group: "basic", color: "#7cf0c8", name: { ru: "Интерьеры", en: "Interiors", pl: "Wnętrza" } },
  { type: "nature", group: "basic", color: "#8fd694", name: { ru: "Природа", en: "Nature", pl: "Przyroda" } },
];

/** x/y are GTA VI game coordinates in meters (same system as gtadb.org; y grows north). */
export type MapPoint = {
  id: string; type: MapPointType; region: RegionSlug; x: number; y: number; title: L; guide?: string;
  /** Set for places imported from gtadb.org. */
  gtadb?: { id: string; area: string; real: string; interior: boolean; named: boolean; kind: string };
  /** Points that come from the database: page to open (a guide) and a short text for the popup. */
  href?: string;
  text?: L;
  /** Set for curated finds (lib/finds.ts): our own description, sources, and how sure we are of the spot. */
  find?: { text: L; status: "confirmed" | "reported"; sources: string[]; r: number };
};
export const mapPoints: MapPoint[] = [
  { id: "v1", type: "vehicles", region: "vice-city", x: -800, y: -800, title: { ru: "Truffade Adder", en: "Truffade Adder", pl: "Truffade Adder" }, guide: "truffade-adder" },
  { id: "v2", type: "vehicles", region: "port-gellhorn", x: -6400, y: 4000, title: { ru: "Bravado Banshee", en: "Bravado Banshee", pl: "Bravado Banshee" }, guide: "free-banshee" },
  { id: "e1", type: "easter-eggs", region: "mount-kalaga", x: -3200, y: 7200, title: { ru: "НЛО над Калагой", en: "UFO over Kalaga", pl: "UFO nad Kalagą" }, guide: "ufo-kalaga" },
  { id: "e2", type: "easter-eggs", region: "grassrivers", x: -3807, y: -3323, title: { ru: "Аллигатор в бассейне", en: "Alligator in a pool", pl: "Aligator w basenie" } },
  { id: "g1", type: "gangs", region: "vice-city", x: -1600, y: -1600, title: { ru: "Территория картеля", en: "Cartel turf", pl: "Teren kartelu" } },
  { id: "g2", type: "gangs", region: "port-gellhorn", x: -5600, y: 3200, title: { ru: "Байкерский клуб", en: "Biker club", pl: "Klub motocyklowy" } },
  { id: "k1", type: "collectibles", region: "vice-city", x: 1600, y: 800, title: { ru: "Ракушки South Beach", en: "South Beach shells", pl: "Muszle South Beach" }, guide: "beach-shells" },
  { id: "k2", type: "collectibles", region: "vice-city", x: -2400, y: -3200, title: { ru: "Фламинго-статуэтка", en: "Flamingo figurine", pl: "Figurka flaminga" } },
  { id: "w1", type: "weapons", region: "grassrivers", x: -3045, y: -3843, title: { ru: "Дробовик в хижине", en: "Shack shotgun", pl: "Strzelba w chacie" }, guide: "free-shotgun" },
  { id: "c2", type: "money", region: "vice-city", x: 1600, y: 0, title: { ru: "Пробежка Ocean Drive", en: "Ocean Drive jog", pl: "Bieg Ocean Drive" }, guide: "max-stamina" },
  { id: "b1", type: "money", region: "vice-city", x: -800, y: 0, title: { ru: "Клуб в Little Cuba", en: "Little Cuba club", pl: "Klub w Little Cuba" }, guide: "nightclub-buy" },
  { id: "b2", type: "gangs", region: "leonida-keys", x: -2585, y: -6190, title: { ru: "Пристань Брайана", en: "Brian's marina", pl: "Przystań Briana" }, guide: "smuggling-run" },
  { id: "m1", type: "money", region: "leonida-keys", x: -1996, y: -5403, title: { ru: "Пристань Duck Key", en: "Duck Key marina", pl: "Przystań Duck Key" }, guide: "boat-deliveries" },
];

export type Vehicle = {
  slug: string; name: string; like: string; klass: L; speed: number; price: number; guide?: string;
  kind: "car" | "bike" | "boat"; color: string;
  /** Path or URL of a real screenshot. Until it exists, a drawn silhouette is shown. */
  photo?: string; photoCredit?: string;
};
export const vehicles: Vehicle[] = [
  { slug: "truffade-adder", kind: "car", color: "#ff8a3d", name: "Truffade Adder", like: "Bugatti", klass: { ru: "Гиперкар", en: "Hypercar", pl: "Hipersamochód" }, speed: 402, price: 1000000, guide: "truffade-adder" },
  { slug: "bravado-banshee", kind: "car", color: "#ff3f8e", name: "Bravado Banshee", like: "Dodge Viper", klass: { ru: "Спорткар", en: "Sports", pl: "Sportowy" }, speed: 310, price: 105000, guide: "free-banshee" },
  { slug: "grotti-cheetah", kind: "car", color: "#ffd166", name: "Grotti Cheetah", like: "Ferrari", klass: { ru: "Суперкар", en: "Super", pl: "Supersamochód" }, speed: 335, price: 650000 },
  { slug: "declasse-vigero", kind: "car", color: "#2fe3e0", name: "Declasse Vigero", like: "Chevrolet Camaro", klass: { ru: "Маслкар", en: "Muscle", pl: "Muscle car" }, speed: 260, price: 21000 },
  { slug: "shitzu-pcj", kind: "bike", color: "#b48cff", name: "Shitzu PCJ-600", like: "Honda CBR", klass: { ru: "Мотоцикл", en: "Motorcycle", pl: "Motocykl" }, speed: 250, price: 9000 },
  { slug: "speedophile-seashark", kind: "boat", color: "#5cf29a", name: "Speedophile Seashark", like: "Sea-Doo", klass: { ru: "Гидроцикл", en: "Jet ski", pl: "Skuter wodny" }, speed: 110, price: 16000 },
];

export type Character = { slug: string; name: string; role: L; initials: string; hue: string };
export const characters: Character[] = [
  { slug: "lucia", name: "Lucia Caminos", initials: "LC", hue: "#ff3f8e", role: { ru: "Главная героиня", en: "Protagonist", pl: "Protagonistka" } },
  { slug: "jason", name: "Jason Duval", initials: "JD", hue: "#2fe3e0", role: { ru: "Главный герой", en: "Protagonist", pl: "Protagonista" } },
  { slug: "cal", name: "Cal Hampton", initials: "CH", hue: "#ffd166", role: { ru: "Друг Джейсона", en: "Jason's friend", pl: "Przyjaciel Jasona" } },
  { slug: "boobie", name: "Boobie Ike", initials: "BI", hue: "#ff8a3d", role: { ru: "Бизнесмен Vice City", en: "Vice City businessman", pl: "Biznesmen z Vice City" } },
  { slug: "raul", name: "Raul Bautista", initials: "RB", hue: "#b48cff", role: { ru: "Профессиональный грабитель", en: "Career robber", pl: "Zawodowy włamywacz" } },
  { slug: "brian", name: "Brian Heder", initials: "BH", hue: "#5cf29a", role: { ru: "Контрабандист из Keys", en: "Keys smuggler", pl: "Przemytnik z Keys" } },
];

export const vehicleBySlug = (slug: string) => vehicles.find((v) => v.slug === slug);

// Officially revealed stations (as of launch). Full list and tracklists are added after verification.
export type Station = { slug: string; name: string; genre: L; color: string; freq?: string };
export const stations: Station[] = [
  { slug: "cocoteo-fm", name: "Cocoteo FM", color: "#ff8a3d", genre: { ru: "Современная латина", en: "Modern Latin", pl: "Współczesna muzyka latynoska" } },
  { slug: "flash-fm", name: "Flash FM", color: "#ff3f8e", genre: { ru: "Поп", en: "Pop", pl: "Pop" } },
  { slug: "the-chamber", name: "The Chamber", freq: "106.6", color: "#b48cff", genre: { ru: "Метал", en: "Metal", pl: "Metal" } },
  { slug: "back-country-radio", name: "Back Country Radio", color: "#ffd166", genre: { ru: "Кантри", en: "Country", pl: "Country" } },
  { slug: "afrobank-fm", name: "AfroBank FM", color: "#5cf29a", genre: { ru: "Африканская музыка", en: "African music", pl: "Muzyka afrykańska" } },
  { slug: "dirty-south-classics", name: "Dirty South Classics", color: "#2fe3e0", genre: { ru: "Классический южный рэп", en: "Classic Southern rap", pl: "Klasyczny rap z Południa" } },
];

export type ChecklistGroup = { id: string; name: L; total: number };
export const checklist: ChecklistGroup[] = [
  { id: "shells", name: { ru: "Ракушки", en: "Seashells", pl: "Muszle" }, total: 100 },
  { id: "flamingos", name: { ru: "Фламинго-статуэтки", en: "Flamingo figurines", pl: "Figurki flamingów" }, total: 50 },
  { id: "stunts", name: { ru: "Трюковые прыжки", en: "Stunt jumps", pl: "Skoki kaskaderskie" }, total: 40 },
  { id: "story", name: { ru: "Сюжетные миссии", en: "Story missions", pl: "Misje fabularne" }, total: 72 },
];

export const formatViews = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}K` : String(n);

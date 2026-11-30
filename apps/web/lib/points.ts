// Every point on the map, plus the rules for which points get their own page and at which URL.
// Pages: /[locale]/<section>/<slug>. The slug comes from the English title; the point's `id` stays the
// stable key (used for "found" marks in localStorage and for /map?point=<id>), so a title can change freely.
import { mapPoints, type L, type MapPoint, type MapPointType } from "./data";
import { finds } from "./finds";
import { places } from "./places";

/** Curated finds first: on a slug clash the first point keeps the clean slug. */
export const allPoints: MapPoint[] = [...finds, ...mapPoints, ...places];

export const pointSections = ["vehicles", "secrets", "weapons", "robberies", "meteorites", "gangs", "collectibles", "places", "workshops"] as const;
export type PointSection = (typeof pointSections)[number];

const sectionOfType: Partial<Record<MapPointType, PointSection>> = {
  vehicles: "vehicles", "easter-eggs": "secrets", weapons: "weapons", money: "robberies", meteorites: "meteorites",
  gangs: "gangs", collectibles: "collectibles", hotels: "places", sights: "places",
};

/** Basic places (gas stations, bus stops…) get no page — the popup's one-line description is enough.
 *  Specialised workshops are the exception: they get a page with what they modify. */
export function sectionOf(p: MapPoint): PointSection | null {
  if (p.gtadb?.kind === "modshop") return "workshops";
  return sectionOfType[p.type] ?? null;
}

export function slugify(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const slugs = new Map<string, string>(); // point id -> slug
const bySection = new Map<string, MapPoint>(); // `${section}/${slug}` -> point
for (const p of allPoints) {
  const section = sectionOf(p);
  if (!section) continue;
  // Unnamed gtadb places are titled by their area alone; add a noun so the URL says what it is.
  const noun = section === "workshops" ? "workshop" : p.type === "hotels" ? "hotel" : p.type === "sights" ? "landmark" : "";
  const base = slugify(p.gtadb && !p.gtadb.named ? `${p.title.en} ${noun}` : p.title.en) || slugify(p.id);
  let slug = base;
  if (bySection.has(`${section}/${slug}`)) slug = `${base}-${slugify(p.gtadb?.id ?? p.id.replace(/^f-/, ""))}`;
  slugs.set(p.id, slug);
  bySection.set(`${section}/${slug}`, p);
}

/** Page URL (without locale) or null when the point has no page. */
export function pointHref(p: MapPoint): string | null {
  const section = sectionOf(p);
  const slug = slugs.get(p.id);
  return section && slug ? `/${section}/${slug}` : null;
}

export const pointBySlug = (section: PointSection, slug: string) => bySection.get(`${section}/${slug}`);

export const pointSlugs = (section: PointSection) =>
  [...bySection.keys()].filter((k) => k.startsWith(`${section}/`)).map((k) => k.slice(section.length + 1));

/** Our own text exists → worth indexing. Pages with only a name and an area stay out of search engines. */
export const hasOwnText = (p: MapPoint) => !!p.find || !!p.guide;

/** Nearest points that have pages (for the "Nearby" block). Unnamed places ("Salton, Vice City") are skipped:
 *  a list of identical area names tells the reader nothing. */
export function nearbyPoints(p: MapPoint, n = 5): MapPoint[] {
  return allPoints
    .filter((o) => o.id !== p.id && sectionOf(o) && !(o.gtadb && !o.gtadb.named))
    .map((o) => ({ o, d: Math.hypot(o.x - p.x, o.y - p.y) }))
    .sort((a, b) => a.d - b.d).slice(0, n).map(({ o }) => o);
}

/** One-line descriptions for basic places, by gtadb kind, falling back to the point type. */
const T = (ru: string, en: string, pl: string): L => ({ ru, en, pl });
export const placeKinds: Record<string, L> = {
  modshop: T("Тюнинг-ателье: внешний вид и доработки машин.", "Tuning shop: car looks and upgrades.", "Warsztat tuningowy: wygląd i ulepszenia aut."),
  paint: T("Покраска и ремонт машин.", "Car respray and repairs.", "Lakierowanie i naprawa aut."),
  guns: T("Оружейный магазин: оружие, патроны, улучшения.", "Gun store: weapons, ammo, upgrades.", "Sklep z bronią: broń, amunicja, ulepszenia."),
  hospital: T("Больница.", "Hospital.", "Szpital."),
  police: T("Полицейский участок.", "Police station.", "Komisariat policji."),
  safehouse: T("Убежище главных героев.", "The protagonists' safehouse.", "Kryjówka bohaterów."),
  fence: T("Скупщик: сюда сбывают краденое.", "Fence: sell stolen goods here.", "Paser: tu sprzedasz łupy."),
  clothes: T("Магазин одежды и обуви.", "Clothes and shoes.", "Sklep z ubraniami i butami."),
  hair: T("Парикмахерская: смена причёски.", "Barber: change your hairstyle.", "Fryzjer: zmiana fryzury."),
  tattoo: T("Тату-салон.", "Tattoo parlor.", "Salon tatuażu."),
  electronics: T("Магазин электроники.", "Electronics store.", "Sklep z elektroniką."),
  supermarket: T("Магазин: продукты и товары на каждый день.", "Store: food and everyday goods.", "Sklep: jedzenie i rzeczy codziennego użytku."),
  gas: T("Заправка.", "Gas station.", "Stacja benzynowa."),
  food: T("Еда и напитки.", "Food and drinks.", "Jedzenie i napoje."),
  bar: T("Бар или клуб.", "Bar or club.", "Bar lub klub."),
  bus: T("Автобусная остановка.", "Bus stop.", "Przystanek autobusowy."),
  train: T("Станция поезда или метро.", "Train or metro station.", "Stacja kolejowa lub metra."),
  airport: T("Аэропорт или аэродром.", "Airport or airfield.", "Lotnisko."),
  marina: T("Причал для лодок.", "Boat marina.", "Przystań dla łodzi."),
  // type fallbacks
  services: T("Сервис.", "Service.", "Usługa."),
  shops: T("Магазин или заведение.", "Shop or venue.", "Sklep lub lokal."),
  transport: T("Транспорт.", "Transport.", "Transport."),
  interiors: T("Здание, в которое можно зайти.", "A building you can enter.", "Budynek, do którego można wejść."),
  nature: T("Природное место.", "Natural spot.", "Miejsce przyrodnicze."),
};
export const placeKindText = (p: MapPoint): L | undefined =>
  (p.gtadb?.kind && placeKinds[p.gtadb.kind]) || (sectionOf(p) ? undefined : placeKinds[p.type]);

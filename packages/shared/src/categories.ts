/** Guide categories. The DB `categories` table is seeded from this list; slugs never change once published. */
export const categories = [
  { slug: "money", icon: "money", name: { ru: "Деньги", en: "Money", pl: "Pieniądze" } },
  { slug: "vehicles", icon: "car", name: { ru: "Машины", en: "Vehicles", pl: "Pojazdy" } },
  { slug: "clubs", icon: "clubs", name: { ru: "Клубы", en: "Clubs", pl: "Kluby" } },
  { slug: "business", icon: "business", name: { ru: "Нелегальный бизнес", en: "Illegal business", pl: "Nielegalny biznes" } },
  { slug: "weapons", icon: "weapon", name: { ru: "Оружие", en: "Weapons", pl: "Broń" } },
  { slug: "character", icon: "character", name: { ru: "Прокачка персонажа", en: "Character upgrades", pl: "Rozwój postaci" } },
  { slug: "missions", icon: "missions", name: { ru: "Миссии", en: "Missions", pl: "Misje" } },
  { slug: "easter-eggs", icon: "egg", name: { ru: "Пасхалки", en: "Easter eggs", pl: "Easter eggi" } },
  { slug: "collectibles", icon: "collectibles", name: { ru: "Коллекционные предметы", en: "Collectibles", pl: "Znajdźki" } },
] as const;
export const categorySlugs = categories.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];
export type CategorySlug = (typeof categories)[number]["slug"];

export const postStatuses = ["draft", "approved", "published", "rejected"] as const;
export type PostStatus = (typeof postStatuses)[number];

export const platforms = ["youtube", "tiktok"] as const;
export type Platform = (typeof platforms)[number];

export const topicStatuses = ["new", "searching", "covered", "no_video"] as const;
export type TopicStatus = (typeof topicStatuses)[number];

/** Map point type (the "guides" group of the public map) a guide of this category gets by default. */
export const guidePointTypeByCategory: Record<CategorySlug, string> = {
  money: "money", vehicles: "vehicles", clubs: "gangs", business: "money", weapons: "weapons",
  character: "easter-eggs", missions: "easter-eggs", "easter-eggs": "easter-eggs", collectibles: "collectibles",
};

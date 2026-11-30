/** URL slug from any title: ASCII, lowercase, words joined by "-". */
export function slugify(s: string): string {
  return s.replace(/[łŁ]/g, "l").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

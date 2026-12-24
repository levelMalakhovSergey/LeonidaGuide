// YouTube Data API v3 (official). videos.list costs 1 quota unit per call; search.list costs 100.
import { z } from "zod";

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Accepts a video id or any common YouTube URL (watch, shorts, youtu.be, embed). */
export function parseVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    if (host === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v) return v.slice(0, 11);
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/);
      return m?.[1] ?? null;
    }
  } catch { /* not a URL */ }
  return null;
}

/** ISO-8601 duration ("PT1M5S") → seconds. */
export function parseDuration(iso: string): number {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return 0;
  const [, d = "0", h = "0", min = "0", sec = "0"] = m;
  return +d * 86400 + +h * 3600 + +min * 60 + +sec;
}

const videosListSchema = z.object({
  items: z.array(z.object({
    id: z.string(),
    snippet: z.object({
      title: z.string(),
      description: z.string().default(""),
      channelId: z.string(),
      channelTitle: z.string(),
      publishedAt: z.string(),
      tags: z.array(z.string()).optional(),
      defaultAudioLanguage: z.string().optional(),
      thumbnails: z.record(z.string(), z.object({ url: z.string() })).default({}),
    }),
    contentDetails: z.object({ duration: z.string() }),
    status: z.object({ privacyStatus: z.string(), embeddable: z.boolean().optional() }),
  })).default([]),
});

export type VideoMeta = {
  platform: "youtube";
  externalId: string;
  url: string;
  authorName: string;
  authorUrl: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  durationSec: number;
  publishedAt: Date;
  tags: string[];
  isPublic: boolean;
  embeddable: boolean;
  raw: unknown;
};

function toMeta(item: z.infer<typeof videosListSchema>["items"][number], raw: unknown): VideoMeta {
  const s = item.snippet;
  const thumbs = s.thumbnails;
  return {
    platform: "youtube",
    externalId: item.id,
    url: `https://www.youtube.com/watch?v=${item.id}`,
    authorName: s.channelTitle,
    authorUrl: `https://www.youtube.com/channel/${s.channelId}`,
    title: s.title,
    description: s.description,
    thumbnailUrl: (thumbs.maxres ?? thumbs.high ?? thumbs.medium ?? thumbs.default)?.url ?? null,
    durationSec: parseDuration(item.contentDetails.duration),
    publishedAt: new Date(s.publishedAt),
    tags: s.tags ?? [],
    isPublic: item.status.privacyStatus === "public",
    embeddable: item.status.embeddable !== false,
    raw,
  };
}

/** videos.list for up to 50 ids in one call (1 quota unit). Missing ids (deleted videos) are simply absent. */
export async function fetchVideos(ids: string[], apiKey: string, fetchImpl: FetchLike = fetch): Promise<VideoMeta[]> {
  if (ids.length === 0) return [];
  if (ids.length > 50) throw new Error("videos.list accepts at most 50 ids per call");
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(ids.join(","))}&key=${encodeURIComponent(apiKey)}`;
  const res = await fetchImpl(url);
  const body = await res.json();
  if (!res.ok) throw new Error(`YouTube videos.list failed (${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  return videosListSchema.parse(body).items.map((item) => toMeta(item, { items: [item] }));
}

export async function fetchVideo(id: string, apiKey: string, fetchImpl: FetchLike = fetch): Promise<VideoMeta | null> {
  return (await fetchVideos([id], apiKey, fetchImpl))[0] ?? null;
}

const searchListSchema = z.object({
  items: z.array(z.object({
    id: z.object({ videoId: z.string().optional() }),
    snippet: z.object({ title: z.string() }).optional(),
  })).default([]),
});

export type SearchOptions = {
  /** ISO language code, nudges results towards that language. */
  language?: string;
  /** Only videos uploaded after this moment. */
  publishedAfter?: Date;
  order?: "date" | "relevance" | "viewCount";
  maxResults?: number;
};

/** search.list for short videos (100 quota units per call). Returns video ids, newest or most relevant first. */
export async function searchVideos(query: string, apiKey: string, opts: SearchOptions = {}, fetchImpl: FetchLike = fetch): Promise<string[]> {
  const p = new URLSearchParams({
    part: "snippet", type: "video", videoDuration: "short", videoEmbeddable: "true", safeSearch: "none",
    q: query, order: opts.order ?? "date", maxResults: String(Math.min(opts.maxResults ?? 25, 50)), key: apiKey,
  });
  if (opts.language) p.set("relevanceLanguage", opts.language);
  if (opts.publishedAfter) p.set("publishedAfter", opts.publishedAfter.toISOString().replace(/\.\d{3}Z$/, "Z"));
  const res = await fetchImpl(`https://www.googleapis.com/youtube/v3/search?${p}`);
  const body = await res.json();
  if (!res.ok) throw new Error(`YouTube search.list failed (${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  return [...new Set(searchListSchema.parse(body).items.flatMap((i) => (i.id.videoId ? [i.id.videoId] : [])))];
}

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

export async function fetchVideo(id: string, apiKey: string, fetchImpl: FetchLike = fetch): Promise<VideoMeta | null> {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(id)}&key=${encodeURIComponent(apiKey)}`;
  const res = await fetchImpl(url);
  const body = await res.json();
  if (!res.ok) throw new Error(`YouTube videos.list failed (${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  const item = videosListSchema.parse(body).items[0];
  if (!item) return null;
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
    raw: body,
  };
}

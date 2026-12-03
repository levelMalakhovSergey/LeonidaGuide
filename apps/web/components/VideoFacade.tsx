"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { sourceThumb, type CategorySlug, type Source } from "@/lib/data";
import { GuideCover } from "./GuideCover";
import { Icon } from "./Icon";
import { SafeImg } from "./SafeImg";
import { fmtSec } from "@/lib/time";
import { useVideoMoment } from "./VideoMoment";

// Lightweight preview: only the thumbnail loads with the page. The real player (YouTube/TikTok iframe)
// loads after a click — keeps pages fast and avoids third-party cookies until the user opts in.
// Inside a VideoMomentProvider (the guide's main video) the player starts at the best moment and can be
// sent to any step's second; elsewhere it simply plays from the start.
export function VideoFacade({ source, category, moment = false }: { source: Source; category: CategorySlug; moment?: boolean }) {
  const t = useTranslations("guide");
  const ctx = useVideoMoment();
  const shared = moment ? ctx : null;
  const [ownPlaying, setOwnPlaying] = useState(false);
  const playing = shared ? shared.playing : ownPlaying;
  const setPlaying = (v: boolean) => (shared ? v && shared.play() : setOwnPlaying(v));
  const start = shared?.start ?? 0;
  const thumb = sourceThumb(source);
  const vertical = source.platform === "tiktok";
  const platform = source.platform === "youtube" ? "YouTube" : "TikTok";
  const embed =
    source.videoId &&
    (source.platform === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${source.videoId}?autoplay=1&rel=0${start ? `&start=${start}` : ""}`
      : `https://www.tiktok.com/player/v1/${source.videoId}?autoplay=1`);

  const box = `relative block w-full overflow-hidden bg-night ${vertical ? "mx-auto aspect-[9/16] max-h-[520px] max-w-[300px]" : "aspect-video"}`;

  if (playing && embed) {
    return (
      <div className={box}>
        <iframe key={shared?.nonce ?? 0} src={embed} title={`${platform}: ${source.author}`} className="absolute inset-0 h-full w-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
    );
  }

  const inner = (
    <>
      <span className="absolute inset-0"><GuideCover category={category} seed={source.handle} className="h-full w-full" /></span>
      {thumb && <SafeImg src={thumb} className="absolute inset-0 h-full w-full object-cover" />}
      <span className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-transparent" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-night/70 text-sand ring-2 ring-sand/60 transition group-hover:bg-flamingo group-hover:text-night">
          <Icon name="play" size={28} />
        </span>
      </span>
      <span className="absolute bottom-3 left-3 rounded-md bg-night/80 px-2 py-1 text-xs font-bold">{platform}</span>
      {start > 0 && source.platform === "youtube" && (
        <span className="absolute bottom-3 right-3 rounded-md bg-aqua px-2 py-1 text-xs font-bold text-night">{t("fromMoment", { time: fmtSec(start) })}</span>
      )}
    </>
  );

  return embed ? (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`${t("play")}: ${source.author}`} className={`group ${box}`}>{inner}</button>
  ) : (
    <a href={source.url} target="_blank" rel="noopener noreferrer" aria-label={t("openOn", { platform })} className={`group ${box}`}>{inner}</a>
  );
}

"use client";
import { fmtSec } from "@/lib/time";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

// Shared state between the guide's video and its steps: clicking "▶ 0:12" next to a step starts
// the embedded player at that second. The player itself stays the author's official embed.
type Ctx = { playing: boolean; start: number; nonce: number; jump: (sec: number) => void; play: () => void };
const VideoMomentCtx = createContext<Ctx | null>(null);

export const useVideoMoment = () => useContext(VideoMomentCtx);

export function VideoMomentProvider({ startSec = 0, children }: { startSec?: number; children: ReactNode }) {
  const [state, setState] = useState({ playing: false, start: startSec, nonce: 0 });
  const play = useCallback(() => setState((s) => ({ ...s, playing: true })), []);
  const jump = useCallback((sec: number) => {
    setState((s) => ({ playing: true, start: Math.max(0, Math.floor(sec)), nonce: s.nonce + 1 }));
    document.getElementById("guide-video")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }, []);
  const value = useMemo(() => ({ ...state, jump, play }), [state, jump, play]);
  return <VideoMomentCtx.Provider value={value}>{children}</VideoMomentCtx.Provider>;
}


/** Small button next to a step: plays the video from the moment that shows this step. */
export function StepMoment({ sec, label }: { sec: number; label: string }) {
  const ctx = useVideoMoment();
  if (!ctx) return null;
  return (
    <button type="button" onClick={() => ctx.jump(sec)} aria-label={`${label} ${fmtSec(sec)}`}
      className="ml-2 inline-flex h-7 items-center gap-1 rounded-md border border-line px-2 align-middle text-xs font-semibold text-aqua hover:border-aqua hover:bg-aqua/10">
      <span aria-hidden="true">▶</span> {fmtSec(sec)}
    </button>
  );
}

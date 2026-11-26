"use client";

import { useState } from "react";

// Remote image that disappears if it fails to load, revealing whatever is rendered underneath (the generated cover).
export function SafeImg({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} />;
}

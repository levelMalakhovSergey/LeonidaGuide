"use client";

import { useCallback, useEffect, useState } from "react";

// "Found" marks for map points. Kept in the visitor's browser only (no accounts by design).
const KEY = "leonida-found-v1";
const EVENT = "leonida-found-change";

function read(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]); } catch { return new Set(); }
}

export function useFound() {
  const [found, setFound] = useState<Set<string>>(new Set());

  useEffect(() => {
    setFound(read());
    const sync = () => setFound(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // other tabs
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);

  const toggle = useCallback((id: string) => {
    const next = read();
    if (next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...next])); } catch { /* storage unavailable */ }
    setFound(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { found, toggle };
}

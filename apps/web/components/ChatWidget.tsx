"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

type Msg = { role: "user" | "assistant"; content: string };
const STORE = "leonida-chat-v1";

/** Renders the assistant's small Markdown subset: internal links, **bold**, "- " lists, line breaks. */
function renderReply(text: string): ReactNode {
  const inline = (s: string, key: string) =>
    s.split(/(\[[^\]]+\]\(\/[^)\s]+\)|\*\*[^*]+\*\*)/g).map((part, i) => {
      const link = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/);
      if (link) return <a key={`${key}-${i}`} href={link[2]} className="font-semibold text-aqua underline underline-offset-2 hover:text-sand">{link[1]}</a>;
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return <strong key={`${key}-${i}`}>{bold[1]}</strong>;
      return part;
    });
  const lines = text.split("\n").filter((l, i, a) => l.trim() || (i > 0 && a[i - 1]?.trim()));
  const out: ReactNode[] = [];
  let list: ReactNode[] = [];
  const flush = () => { if (list.length) { out.push(<ul key={`ul-${out.length}`} className="my-1 list-disc space-y-1 pl-5">{list}</ul>); list = []; } };
  lines.forEach((l, i) => {
    const item = l.match(/^\s*[-*•]\s+(.*)$/);
    if (item) list.push(<li key={i}>{inline(item[1]!, `l${i}`)}</li>);
    else { flush(); if (l.trim()) out.push(<p key={i} className="mb-1 last:mb-0">{inline(l, `p${i}`)}</p>); }
  });
  flush();
  return out;
}

/** Floating "Ask AI" helper: asks what the visitor is looking for and links matching guides and map points. */
export function ChatWidget() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Keep the conversation while the visitor moves between pages (this tab only).
  useEffect(() => {
    try { const saved = sessionStorage.getItem(STORE); if (saved) setMsgs(JSON.parse(saved) as Msg[]); } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-12))); } catch { /* storage unavailable */ }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); buttonRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (process.env.NEXT_PUBLIC_CHAT_ENABLED === "0") return null;

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...msgs, { role: "user" as const, content }].slice(-12);
    setMsgs(next);
    setInput("");
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale, messages: next }) });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string; reason?: string };
      if (res.ok && data.reply) setMsgs([...next, { role: "assistant", content: data.reply }]);
      else setError(res.status === 429 ? t(data.reason === "global" ? "limitGlobal" : "limitVisitor") : res.status === 503 ? t("unavailable") : t("failed"));
    } catch {
      setError(t("offline"));
    } finally {
      setBusy(false);
    }
  }

  const onSubmit = (e: FormEvent) => { e.preventDefault(); void send(input); };
  const suggestions = [t("s1"), t("s2"), t("s3")];

  return (
    <>
      {!open && (
        <button ref={buttonRef} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
          className="fixed bottom-4 right-4 z-[1200] flex h-12 items-center gap-2 rounded-full border border-aqua/60 bg-night/95 px-4 font-semibold text-sand shadow-[0_0_18px_rgba(47,227,224,0.35)] backdrop-blur hover:bg-aqua hover:text-night">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M9 11h.01M12 11h.01M15 11h.01" />
          </svg>
          {t("open")}
        </button>
      )}

      {open && (
        <section role="dialog" aria-modal="false" aria-label={t("title")}
          className="fixed inset-x-0 bottom-0 z-[1200] flex h-[85dvh] flex-col rounded-t-2xl border border-line bg-night shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[560px] sm:w-[380px] sm:rounded-2xl">
          <header className="flex items-center gap-2 border-b border-line px-4 py-3">
            <h2 className="font-bold">{t("title")}</h2>
            {msgs.length > 0 && (
              <button type="button" onClick={() => { setMsgs([]); setError(null); }} className="ml-auto text-xs text-mist hover:text-aqua">{t("reset")}</button>
            )}
            <button type="button" onClick={() => { setOpen(false); buttonRef.current?.focus(); }} aria-label={t("close")}
              className={`${msgs.length ? "" : "ml-auto"} inline-flex h-8 w-8 items-center justify-center rounded-lg text-mist hover:bg-panel hover:text-sand`}>✕</button>
          </header>

          <div ref={listRef} className="nice-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3 text-[15px]" aria-live="polite">
            <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-panel px-3 py-2">{t("greeting")}</div>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-line px-3 py-1.5 text-left text-sm hover:border-aqua hover:text-aqua">{s}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-aqua/15 px-3 py-2" : "max-w-[90%] rounded-2xl rounded-tl-sm bg-panel px-3 py-2"}>
                {m.role === "assistant" ? renderReply(m.content) : m.content}
              </div>
            ))}
            {busy && <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-panel px-3 py-2 text-mist" role="status">{t("thinking")}</div>}
            {error && <p role="alert" className="text-sm text-flamingo">{error}</p>}
          </div>

          <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-line p-3">
            <label className="sr-only" htmlFor="chat-input">{t("placeholder")}</label>
            <textarea id="chat-input" ref={inputRef} rows={1} maxLength={600} value={input} placeholder={t("placeholder")}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-panel px-3 py-2.5 text-sand outline-none focus:border-aqua" />
            <button type="submit" disabled={busy || !input.trim()} aria-label={t("send")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sand text-night hover:bg-aqua disabled:opacity-40">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-mist">{t("disclaimer")}</p>
        </section>
      )}
    </>
  );
}

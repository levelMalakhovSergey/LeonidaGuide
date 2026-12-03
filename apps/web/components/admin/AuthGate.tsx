"use client";
import type { Session } from "@supabase/supabase-js";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type State = { kind: "loading" } | { kind: "out" } | { kind: "denied"; email: string } | { kind: "in"; session: Session };

/** Shows the login form until the visitor is signed in AND on the admin list (public.is_admin()). */
export function AuthGate({ children }: { children: (session: Session) => ReactNode }) {
  const t = useTranslations("admin");
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const sb = supabase();
    const check = async (session: Session | null) => {
      if (!session) return setState({ kind: "out" });
      const { data, error } = await sb.rpc("is_admin");
      setState(!error && data === true ? { kind: "in", session } : { kind: "denied", email: session.user.email ?? "?" });
    };
    sb.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { void check(session); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured()) return <Centered><p className="text-flamingo">{t("notConfigured")}</p></Centered>;
  if (state.kind === "loading") return <Centered><p className="text-mist">{t("loading")}</p></Centered>;
  if (state.kind === "out") return <Centered><LoginForm /></Centered>;
  if (state.kind === "denied") {
    return (
      <Centered>
        <p className="mb-4">{t("notAdmin", { email: state.email })}</p>
        <button type="button" onClick={() => supabase().auth.signOut()} className="rounded-xl border border-line px-4 py-2 hover:border-aqua">{t("signOut")}</button>
      </Centered>
    );
  }
  return <>{children(state.session)}</>;
}

function Centered({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">{children}</main>;
}

function LoginForm() {
  const t = useTranslations("admin");
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPhase("sending");
    setError(null);
    const { error } = await supabase().auth.signInWithOtp({
      email: email.trim(),
      // Only existing users (added in the Supabase dashboard) can sign in — no open sign-ups.
      options: { emailRedirectTo: `${window.location.origin}/admin/`, shouldCreateUser: false },
    });
    if (error) {
      setPhase("idle");
      setError(/signups? not allowed|user not found/i.test(error.message) ? t("noUser") : t("loginError", { message: error.message }));
    } else setPhase("sent");
  }

  if (phase === "sent") return <p role="status" className="text-lg">{t("checkMail", { email })}</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("loginTitle")}</h1>
      <p className="text-mist">{t("loginHint")}</p>
      <label className="flex flex-col gap-1 text-sm">
        {t("email")}
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="h-11 rounded-xl border border-line bg-panel px-3 text-base text-sand outline-none focus:border-aqua" />
      </label>
      {error && <p role="alert" className="text-sm text-flamingo">{error}</p>}
      <button type="submit" disabled={phase === "sending"}
        className="h-11 rounded-xl bg-sand font-semibold text-night hover:bg-aqua disabled:opacity-60">
        {phase === "sending" ? t("sending") : t("sendLink")}
      </button>
    </form>
  );
}

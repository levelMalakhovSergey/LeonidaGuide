"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AdminBar } from "@/components/admin/AdminBar";
import { AuthGate } from "@/components/admin/AuthGate";
import { PostEditor } from "@/components/admin/PostEditor";

// /admin/post/?id=<uuid> — a query parameter (not a dynamic segment) so the admin also works in a static build.
function Editor() {
  const id = useSearchParams().get("id") ?? "";
  return (
    <AuthGate>
      {(s) => <><AdminBar email={s.user.email ?? ""} back /><PostEditor key={id} id={id} userId={s.user.id} /></>}
    </AuthGate>
  );
}

export default function AdminPostPage() {
  return <Suspense><Editor /></Suspense>;
}

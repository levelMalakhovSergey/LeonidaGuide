"use client";
import { AdminBar } from "@/components/admin/AdminBar";
import { AuthGate } from "@/components/admin/AuthGate";
import { Queue } from "@/components/admin/Queue";

export default function AdminPage() {
  return <AuthGate>{(s) => <><AdminBar email={s.user.email ?? ""} /><Queue /></>}</AuthGate>;
}

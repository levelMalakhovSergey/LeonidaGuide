-- Row-level security for the Supabase Data API (publishable key = role anon, signed-in admin = role authenticated).
-- The worker and migrations connect with the secret key / DATABASE_URL, which bypass RLS.
-- Rule of thumb: visitors read only what is published; only emails in admin_emails can read drafts and write.

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_emails
    WHERE email = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.is_admin() FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.post_is_public(p uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.posts WHERE id = p AND status = 'published')
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.post_is_public(uuid) FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.post_is_public(uuid) TO anon, authenticated;--> statement-breakpoint

ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "category_translations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "post_sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "post_translations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "post_tags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "topics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "map_locations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "admin_emails" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "api_usage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- Public taxonomy
CREATE POLICY "read categories" ON "categories" FOR SELECT TO anon, authenticated USING (true);--> statement-breakpoint
CREATE POLICY "read category names" ON "category_translations" FOR SELECT TO anon, authenticated USING (true);--> statement-breakpoint
CREATE POLICY "read tags" ON "tags" FOR SELECT TO anon, authenticated USING (true);--> statement-breakpoint

-- Posts and their parts: published for everyone, everything for admins
CREATE POLICY "read published posts" ON "posts" FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());--> statement-breakpoint
CREATE POLICY "read published translations" ON "post_translations" FOR SELECT TO anon, authenticated
  USING (public.post_is_public(post_id) OR public.is_admin());--> statement-breakpoint
CREATE POLICY "read published post tags" ON "post_tags" FOR SELECT TO anon, authenticated
  USING (public.post_is_public(post_id) OR public.is_admin());--> statement-breakpoint
CREATE POLICY "read published post sources" ON "post_sources" FOR SELECT TO anon, authenticated
  USING (public.post_is_public(post_id) OR public.is_admin());--> statement-breakpoint
-- Video credits (author, link) are shown on published guides
CREATE POLICY "read sources of published posts" ON "sources" FOR SELECT TO anon, authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.post_sources ps WHERE ps.source_id = sources.id AND public.post_is_public(ps.post_id)));--> statement-breakpoint

CREATE POLICY "read published locations" ON "map_locations" FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());--> statement-breakpoint

-- Admin-only tables (read)
CREATE POLICY "admins read topics" ON "topics" FOR SELECT TO authenticated USING (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins read usage" ON "api_usage" FOR SELECT TO authenticated USING (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins read admins" ON "admin_emails" FOR SELECT TO authenticated USING (public.is_admin());--> statement-breakpoint

-- Admin writes (moderation from /admin). Nobody else can insert/update/delete.
CREATE POLICY "admins write categories" ON "categories" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write category names" ON "category_translations" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write tags" ON "tags" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write sources" ON "sources" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write posts" ON "posts" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write translations" ON "post_translations" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write post tags" ON "post_tags" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write post sources" ON "post_sources" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write topics" ON "topics" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "admins write locations" ON "map_locations" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

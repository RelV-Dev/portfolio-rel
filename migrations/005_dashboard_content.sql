-- Lets the dashboard edit the whole site and keep its uploads. Run in Supabase SQL Editor after 001 and 002.
-- Safe to run again. It adds new tables and buckets and does not touch existing rows.
-- Until something is saved in the dashboard, the site keeps using the files in data/.
BEGIN;
DO $$ BEGIN
 IF to_regprocedure('public.is_portfolio_admin()') IS NULL THEN RAISE EXCEPTION 'Jalankan migrations/001_public_access.sql dulu'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.portfolio_admins) THEN RAISE EXCEPTION 'Belum ada admin. Jalankan migrations/002_enrol_admin.sql dulu'; END IF;
END $$;

-- One document per part of the site.
CREATE TABLE IF NOT EXISTS public.site_content (
 name text PRIMARY KEY CHECK (name IN ('projects','achievements','journey','skills','cv','site')),
 value jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CONSTRAINT site_content_shape CHECK (jsonb_typeof(value) = CASE WHEN name IN ('cv','site') THEN 'object' ELSE 'array' END),
 CONSTRAINT site_content_size CHECK (octet_length(value::text) < 1000000)
);
-- What each document said before a change, so a mistake can be undone.
CREATE TABLE IF NOT EXISTS public.site_content_history (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL, value jsonb NOT NULL, saved_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS site_content_history_name ON public.site_content_history (name, id DESC);
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS admin_site_content ON public.site_content;
CREATE POLICY admin_site_content ON public.site_content FOR ALL TO authenticated USING ((SELECT public.is_portfolio_admin())) WITH CHECK ((SELECT public.is_portfolio_admin()));
DROP POLICY IF EXISTS admin_site_content_history ON public.site_content_history;
CREATE POLICY admin_site_content_history ON public.site_content_history FOR SELECT TO authenticated USING ((SELECT public.is_portfolio_admin()));
REVOKE ALL ON public.site_content, public.site_content_history FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_content TO authenticated;
GRANT SELECT ON public.site_content_history TO authenticated;

CREATE OR REPLACE FUNCTION public.keep_site_content() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 INSERT INTO public.site_content_history (name, value, saved_at) VALUES (OLD.name, OLD.value, OLD.updated_at);
 DELETE FROM public.site_content_history WHERE name = OLD.name AND id NOT IN (SELECT id FROM public.site_content_history WHERE name = OLD.name ORDER BY id DESC LIMIT 30);
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.keep_site_content() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS keep_site_content ON public.site_content;
CREATE TRIGGER keep_site_content AFTER UPDATE OR DELETE ON public.site_content FOR EACH ROW EXECUTE FUNCTION public.keep_site_content();

-- Saves one document. p_seen is the time of the version being edited, so two open tabs cannot overwrite each other.
-- A null p_value goes back to the file in data/.
CREATE OR REPLACE FUNCTION public.save_site_content(p_name text, p_value jsonb, p_seen timestamptz DEFAULT NULL)
RETURNS timestamptz LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE current_stamp timestamptz; new_stamp timestamptz;
BEGIN
 IF NOT public.is_portfolio_admin() THEN RAISE EXCEPTION 'not_admin' USING ERRCODE = '42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('site_content:' || p_name));
 SELECT updated_at INTO current_stamp FROM public.site_content WHERE name = p_name;
 IF current_stamp IS DISTINCT FROM p_seen THEN RAISE EXCEPTION 'content_conflict'; END IF;
 IF p_value IS NULL THEN DELETE FROM public.site_content WHERE name = p_name; RETURN NULL; END IF;
 INSERT INTO public.site_content AS c (name, value) VALUES (p_name, p_value)
 ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value, updated_at = clock_timestamp() RETURNING c.updated_at INTO new_stamp;
 RETURN new_stamp;
END $$;
REVOKE ALL ON FUNCTION public.save_site_content(text, jsonb, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_site_content(text, jsonb, timestamptz) TO authenticated;

-- What visitors may read: hidden entries and hidden charts never leave the database.
CREATE OR REPLACE FUNCTION public.public_site_content() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT COALESCE(jsonb_object_agg(c.name, CASE WHEN jsonb_typeof(c.value) = 'array' THEN (
  SELECT COALESCE(jsonb_agg(CASE WHEN x.item #> '{case,chart,hidden}' = 'true'::jsonb THEN x.item #- '{case,chart}' ELSE x.item END ORDER BY x.n), '[]'::jsonb)
  FROM jsonb_array_elements(c.value) WITH ORDINALITY AS x(item, n) WHERE x.item -> 'hidden' IS DISTINCT FROM 'true'::jsonb
 ) ELSE c.value END), '{}'::jsonb) FROM public.site_content c;
$$;
REVOKE ALL ON FUNCTION public.public_site_content() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_site_content() TO anon, authenticated;

-- Uploads. "media" is shown on the site; "private" holds transfer proofs and chats, opened only through links that expire.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
 ('media', 'media', true, 15728640, ARRAY['image/webp','image/png','image/jpeg','application/pdf']),
 ('private', 'private', false, 15728640, ARRAY['image/webp','image/png','image/jpeg','application/pdf'])
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
DROP POLICY IF EXISTS portfolio_admin_files ON storage.objects;
CREATE POLICY portfolio_admin_files ON storage.objects FOR ALL TO authenticated
 USING (bucket_id IN ('media','private') AND (SELECT public.is_portfolio_admin()))
 WITH CHECK (bucket_id IN ('media','private') AND (SELECT public.is_portfolio_admin()));
COMMIT;
NOTIFY pgrst, 'reload schema';

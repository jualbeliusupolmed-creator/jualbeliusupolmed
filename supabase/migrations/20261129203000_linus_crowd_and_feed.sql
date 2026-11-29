-- LINUSKU: Crowdsourced GPS clustering pings & Global Campus Feed
-- Ordered migration for linus_feed_posts and linus_crowd_pings with RLS.

CREATE TABLE IF NOT EXISTS public.linus_feed_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,
  author_label text NOT NULL DEFAULT 'Mahasiswa USU',
  tag text NOT NULL,
  content text NOT NULL DEFAULT '',
  stop_id text,
  stop_name text,
  likes_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_linus_feed_posts_created_at
  ON public.linus_feed_posts (created_at DESC);

ALTER TABLE public.linus_feed_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read linus feed" ON public.linus_feed_posts;
CREATE POLICY "Public read linus feed"
  ON public.linus_feed_posts
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.linus_crowd_pings (
  session_id text PRIMARY KEY,
  cluster_id text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  speed_kmh double precision NOT NULL DEFAULT 0,
  capacity_status text NOT NULL DEFAULT 'medium',
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_linus_crowd_pings_updated_at
  ON public.linus_crowd_pings (updated_at DESC);

ALTER TABLE public.linus_crowd_pings ENABLE ROW LEVEL SECURITY;

-- Raw passenger GPS pings are only accessed via server-side service role APIs.
DROP POLICY IF EXISTS "No public access to raw crowd pings" ON public.linus_crowd_pings;
CREATE POLICY "No public access to raw crowd pings"
  ON public.linus_crowd_pings
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

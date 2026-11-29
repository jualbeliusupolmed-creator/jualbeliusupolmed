-- Student Personal Branding & Portfolio Websites (kampuskita.my.id/[username])
-- Ordered SQL migration with RLS policies.

CREATE TABLE IF NOT EXISTS public.student_portfolios (
  username text PRIMARY KEY,
  owner_wa text,
  theme text NOT NULL DEFAULT 'ituaku-dark',
  full_name text NOT NULL,
  headline text NOT NULL DEFAULT 'Mahasiswa & Kreator Digital',
  university text NOT NULL DEFAULT 'Universitas Sumatera Utara',
  faculty text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  cv_url text NOT NULL DEFAULT '',
  mosaic jsonb NOT NULL DEFAULT '{}'::jsonb,
  expertise jsonb NOT NULL DEFAULT '[]'::jsonb,
  experiences jsonb NOT NULL DEFAULT '[]'::jsonb,
  projects jsonb NOT NULL DEFAULT '[]'::jsonb,
  services jsonb NOT NULL DEFAULT '[]'::jsonb,
  gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  socials jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_portfolios_owner_wa
  ON public.student_portfolios (owner_wa);

ALTER TABLE public.student_portfolios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published student portfolios" ON public.student_portfolios;
CREATE POLICY "Public read published student portfolios"
  ON public.student_portfolios
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

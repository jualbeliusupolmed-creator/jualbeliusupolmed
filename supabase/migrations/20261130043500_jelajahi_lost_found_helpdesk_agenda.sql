-- Jelajahi Ecosystem: Lost & Found Reports, Helpdesk Tickets, and Agenda Registrations
-- Ordered SQL migration with RLS policies.

CREATE TABLE IF NOT EXISTS public.campus_lost_found_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('HILANG', 'DITEMUKAN')),
  title text NOT NULL,
  description text NOT NULL,
  location text NOT NULL,
  reporter_name text NOT NULL DEFAULT 'Mahasiswa USU',
  contact_info text NOT NULL,
  status text NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'selesai')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campus_lost_found_created_at
  ON public.campus_lost_found_reports (created_at DESC);

ALTER TABLE public.campus_lost_found_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read lost found reports" ON public.campus_lost_found_reports;
CREATE POLICY "Public read lost found reports"
  ON public.campus_lost_found_reports
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.campus_helpdesk_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'Umum',
  subject text NOT NULL,
  message text NOT NULL,
  reporter_name text NOT NULL DEFAULT 'Mahasiswa',
  reporter_contact text NOT NULL,
  status text NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'diproses', 'selesai')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campus_helpdesk_tickets_created_at
  ON public.campus_helpdesk_tickets (created_at DESC);

ALTER TABLE public.campus_helpdesk_tickets ENABLE ROW LEVEL SECURITY;

-- Tickets contain reporter contact info, so only server-side service role accesses raw rows.
DROP POLICY IF EXISTS "No public access to helpdesk tickets" ON public.campus_helpdesk_tickets;
CREATE POLICY "No public access to helpdesk tickets"
  ON public.campus_helpdesk_tickets
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE TABLE IF NOT EXISTS public.campus_agenda_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL,
  event_title text NOT NULL,
  participant_name text NOT NULL,
  participant_contact text NOT NULL,
  faculty_or_unit text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campus_agenda_reg_event
  ON public.campus_agenda_registrations (event_id, created_at DESC);

ALTER TABLE public.campus_agenda_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No public access to agenda registrations" ON public.campus_agenda_registrations;
CREATE POLICY "No public access to agenda registrations"
  ON public.campus_agenda_registrations
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

ALTER TABLE public.campus_helpdesk_tickets
  ADD COLUMN IF NOT EXISTS reporter_wa text;

CREATE INDEX IF NOT EXISTS idx_campus_helpdesk_reporter_wa_created_at
  ON public.campus_helpdesk_tickets (reporter_wa, created_at DESC)
  WHERE reporter_wa IS NOT NULL;

-- Lost & Found reads must go through the server API, which filters response fields.
DROP POLICY IF EXISTS "Public read lost found reports"
  ON public.campus_lost_found_reports;
REVOKE ALL ON TABLE public.campus_lost_found_reports FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.campus_lost_found_report_owners (
  report_id uuid PRIMARY KEY
    REFERENCES public.campus_lost_found_reports (id)
    ON DELETE CASCADE,
  reporter_wa text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_campus_lost_found_owners_reporter_wa
  ON public.campus_lost_found_report_owners (reporter_wa);

ALTER TABLE public.campus_lost_found_report_owners ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.campus_lost_found_report_owners FROM anon, authenticated;
GRANT ALL ON TABLE public.campus_lost_found_report_owners TO service_role;
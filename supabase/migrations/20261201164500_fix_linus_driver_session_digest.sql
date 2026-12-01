-- Ensure start_driver_session can resolve pgcrypto's digest() in Supabase's extensions schema
DO $$
DECLARE
  fn_sig regprocedure;
BEGIN
  FOR fn_sig IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'start_driver_session'
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, extensions', fn_sig);
  END LOOP;
END $$;

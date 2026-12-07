CREATE OR REPLACE FUNCTION public.start_driver_session(
  p_driver_id uuid,
  p_bus_id text,
  p_session_token text,
  p_device_info jsonb DEFAULT NULL,
  p_ip_address inet DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_session_id uuid;
BEGIN
  UPDATE public.driver_sessions
  SET status = 'ended',
      ended_at = pg_catalog.now()
  WHERE driver_id = p_driver_id
    AND status = 'active';

  INSERT INTO public.driver_sessions (
    driver_id,
    bus_id,
    session_token_hash,
    device_info,
    ip_address,
    status
  )
  VALUES (
    p_driver_id,
    p_bus_id,
    pg_catalog.encode(extensions.digest(p_session_token, 'sha256'), 'hex'),
    p_device_info,
    p_ip_address,
    'active'
  )
  RETURNING id INTO v_session_id;

  RETURN v_session_id;
END;
$$;

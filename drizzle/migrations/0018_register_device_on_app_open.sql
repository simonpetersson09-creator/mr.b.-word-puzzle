CREATE OR REPLACE FUNCTION public.word_register_open(p_device uuid, p_token text, p_platform text, p_country text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public, pg_catalog
AS $function$
DECLARE fallback_name text;
BEGIN
  IF p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
  -- Validate the device capability; this also creates the friend_devices row the ranking table points at.
  PERFORM public.friends_action(p_device, p_token, 'list');
  IF p_platform NOT IN ('ios','android') THEN RETURN; END IF;
  IF p_country IS NULL OR p_country !~ '^[A-Z]{2}$' THEN p_country := 'ZZ'; END IF;
  INSERT INTO public.word_board_calls(device_id, action, platform) VALUES (p_device, 'open', left(p_platform, 16));
  IF NOT EXISTS (SELECT 1 FROM public.monthly_players WHERE device_id = p_device) THEN
    SELECT nullif(btrim(name),'') INTO fallback_name FROM public.friend_devices WHERE id = p_device;
    INSERT INTO public.monthly_players(device_id, name, country, enabled, platform)
      VALUES (p_device, left(coalesce(fallback_name,'Player'), 24), p_country, false, p_platform)
      ON CONFLICT (device_id) DO NOTHING;
  END IF;
END $function$;
REVOKE ALL ON FUNCTION public.word_register_open(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.word_register_open(uuid, text, text, text) TO anon, authenticated;
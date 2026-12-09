CREATE FUNCTION public.game_backup_read(p_device uuid,p_token text,p_platform text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 RETURN COALESCE((SELECT jsonb_build_object('save',b.snapshot) FROM public.game_backups b WHERE b.device_id=p_device),jsonb_build_object('save',null));
END $$;
REVOKE ALL ON FUNCTION public.game_backup_read(uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_backup_read(uuid,text,text) TO anon,authenticated;
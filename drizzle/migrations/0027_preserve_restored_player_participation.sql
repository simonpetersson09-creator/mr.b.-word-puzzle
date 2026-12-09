CREATE OR REPLACE FUNCTION public.game_restore(p_device uuid,p_token text,p_recovery text,p_platform text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE code text; source_id uuid; saved jsonb; source_enabled boolean;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 code:=upper(regexp_replace(coalesce(p_recovery,''),'[^0-9A-Fa-f]','','g'));
 IF length(code)<>24 OR code !~ '^[0-9A-F]{24}$' THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 SELECT b.device_id,b.snapshot INTO source_id,saved FROM public.game_backups b WHERE b.recovery_hash=sha256(convert_to(code,'UTF8')) FOR UPDATE;
 IF source_id IS NULL THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 IF source_id=p_device THEN RETURN jsonb_build_object('save',saved); END IF;
 IF EXISTS(SELECT 1 FROM public.monthly_rounds WHERE device_id=p_device) OR EXISTS(SELECT 1 FROM public.friend_links WHERE sender=p_device OR recipient=p_device) THEN RAISE EXCEPTION 'recovery device not empty'; END IF;
 PERFORM pg_advisory_xact_lock(917263);
 SELECT p.enabled INTO source_enabled FROM public.monthly_players p WHERE p.device_id=source_id;
 UPDATE public.monthly_players SET enabled=false WHERE device_id=source_id;
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform)
 SELECT p_device,name,country,source_enabled,p_platform FROM public.monthly_players WHERE device_id=source_id
 ON CONFLICT(device_id) DO UPDATE SET name=EXCLUDED.name,country=EXCLUDED.country,enabled=EXCLUDED.enabled,platform=EXCLUDED.platform;
 UPDATE public.monthly_rounds SET device_id=p_device WHERE device_id=source_id;
 UPDATE public.friend_links SET sender=p_device WHERE sender=source_id;
 UPDATE public.friend_links SET recipient=p_device WHERE recipient=source_id;
 UPDATE public.friend_devices AS new_fd SET name=old_fd.name,name_is_custom=old_fd.name_is_custom,day=old_fd.day,completed=old_fd.completed,hcp=old_fd.hcp,daily_results=old_fd.daily_results,updated_at=now()
 FROM public.friend_devices AS old_fd WHERE old_fd.id=source_id AND new_fd.id=p_device;
 UPDATE public.friend_devices SET name_is_custom=false,token_hash=sha256(convert_to(gen_random_uuid()::text,'UTF8')),updated_at=now() WHERE id=source_id;
 DELETE FROM public.game_backups WHERE device_id=p_device;
 UPDATE public.game_backups SET device_id=p_device,updated_at=now() WHERE device_id=source_id;
 RETURN jsonb_build_object('save',saved);
END $$;
REVOKE ALL ON FUNCTION public.game_restore(uuid,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_restore(uuid,text,text,text) TO anon,authenticated;
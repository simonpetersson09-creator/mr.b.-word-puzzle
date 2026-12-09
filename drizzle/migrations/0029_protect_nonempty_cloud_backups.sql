CREATE OR REPLACE FUNCTION public.game_backup(p_device uuid,p_token text,p_recovery text,p_save jsonb,p_platform text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE code text;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 code:=upper(regexp_replace(coalesce(p_recovery,''),'[^0-9A-Fa-f]','','g'));
 IF length(code)<>24 OR code !~ '^[0-9A-F]{24}$' THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 IF p_save IS NULL OR jsonb_typeof(p_save)<>'object' OR p_save->>'version'<>'1' OR jsonb_typeof(p_save->'rounds')<>'object' OR jsonb_typeof(p_save->'settings')<>'object' OR octet_length(p_save::text)>1000000 THEN RAISE EXCEPTION 'invalid save'; END IF;
 IF NOT EXISTS(SELECT 1 FROM jsonb_object_keys(p_save->'rounds')) AND EXISTS(SELECT 1 FROM public.game_backups b WHERE b.device_id=p_device AND EXISTS(SELECT 1 FROM jsonb_object_keys(b.snapshot->'rounds'))) THEN RAISE EXCEPTION 'empty save cannot replace completed rounds'; END IF;
 INSERT INTO public.game_backups(device_id,recovery_hash,snapshot,updated_at)
 VALUES(p_device,sha256(convert_to(code,'UTF8')),p_save,now())
 ON CONFLICT(device_id) DO UPDATE SET recovery_hash=EXCLUDED.recovery_hash,snapshot=EXCLUDED.snapshot,updated_at=now();
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.game_backup(uuid,text,text,jsonb,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_backup(uuid,text,text,jsonb,text) TO anon,authenticated;
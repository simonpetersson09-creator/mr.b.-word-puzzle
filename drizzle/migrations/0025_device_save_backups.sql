CREATE TABLE public.game_backups (
 device_id uuid PRIMARY KEY REFERENCES public.friend_devices(id) ON DELETE CASCADE,
 recovery_hash bytea NOT NULL UNIQUE,
 snapshot jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (jsonb_typeof(snapshot)='object'),
 CHECK (snapshot->>'version'='1'),
 CHECK (jsonb_typeof(snapshot->'rounds')='object'),
 CHECK (jsonb_typeof(snapshot->'settings')='object')
);
GRANT ALL ON public.game_backups TO service_role;
ALTER TABLE public.game_backups ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.game_backup(p_device uuid,p_token text,p_recovery text,p_save jsonb,p_platform text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE code text;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 code:=upper(regexp_replace(coalesce(p_recovery,''),'[^0-9A-Fa-f]','','g'));
 IF length(code)<>24 OR code !~ '^[0-9A-F]{24}$' THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 IF p_save IS NULL OR jsonb_typeof(p_save)<>'object' OR p_save->>'version'<>'1' OR jsonb_typeof(p_save->'rounds')<>'object' OR jsonb_typeof(p_save->'settings')<>'object' OR octet_length(p_save::text)>1000000 THEN RAISE EXCEPTION 'invalid save'; END IF;
 INSERT INTO public.game_backups(device_id,recovery_hash,snapshot,updated_at)
 VALUES(p_device,sha256(convert_to(code,'UTF8')),p_save,now())
 ON CONFLICT(device_id) DO UPDATE SET recovery_hash=EXCLUDED.recovery_hash,snapshot=EXCLUDED.snapshot,updated_at=now();
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.game_backup(uuid,text,text,jsonb,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_backup(uuid,text,text,jsonb,text) TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.game_restore(p_device uuid,p_token text,p_recovery text,p_platform text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE code text; old_device uuid; saved jsonb;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 code:=upper(regexp_replace(coalesce(p_recovery,''),'[^0-9A-Fa-f]','','g'));
 IF length(code)<>24 OR code !~ '^[0-9A-F]{24}$' THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 SELECT b.device_id,b.snapshot INTO old_device,saved FROM public.game_backups b WHERE b.recovery_hash=sha256(convert_to(code,'UTF8')) FOR UPDATE;
 IF old_device IS NULL THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 IF old_device=p_device THEN RETURN jsonb_build_object('save',saved); END IF;
 IF EXISTS(SELECT 1 FROM public.monthly_rounds WHERE device_id=p_device) OR EXISTS(SELECT 1 FROM public.friend_links WHERE sender=p_device OR recipient=p_device) THEN RAISE EXCEPTION 'recovery device not empty'; END IF;
 PERFORM pg_advisory_xact_lock(917263);
 UPDATE public.monthly_players SET enabled=false WHERE device_id=old_device;
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform)
 SELECT p_device,name,country,enabled,p_platform FROM public.monthly_players WHERE device_id=old_device
 ON CONFLICT(device_id) DO UPDATE SET name=EXCLUDED.name,country=EXCLUDED.country,enabled=EXCLUDED.enabled,platform=EXCLUDED.platform;
 UPDATE public.monthly_rounds SET device_id=p_device WHERE device_id=old_device;
 UPDATE public.friend_links SET sender=p_device WHERE sender=old_device;
 UPDATE public.friend_links SET recipient=p_device WHERE recipient=old_device;
 UPDATE public.friend_devices new_device SET name=old_device.name,name_is_custom=old_device.name_is_custom,day=old_device.day,completed=old_device.completed,hcp=old_device.hcp,daily_results=old_device.daily_results,updated_at=now()
 FROM public.friend_devices old_device WHERE old_device.id=old_device AND new_device.id=p_device;
 UPDATE public.friend_devices SET name_is_custom=false,token_hash=sha256(convert_to(gen_random_uuid()::text,'UTF8')),updated_at=now() WHERE id=old_device;
 DELETE FROM public.game_backups WHERE device_id=p_device;
 UPDATE public.game_backups SET device_id=p_device,updated_at=now() WHERE device_id=old_device;
 RETURN jsonb_build_object('save',saved);
END $$;
REVOKE ALL ON FUNCTION public.game_restore(uuid,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_restore(uuid,text,text,text) TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.monthly_board(p_device uuid, p_token text, p_month text, p_country text, p_action text DEFAULT 'list'::text, p_name text DEFAULT ''::text, p_platform text DEFAULT 'web'::text, p_rounds jsonb DEFAULT '[]'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE start_day date; end_day date; item jsonb; played_day date; participant public.monthly_players%ROWTYPE; output jsonb; fallback_name text; desired_name text;
BEGIN
PERFORM public.friends_action(p_device,p_token,'list');
INSERT INTO public.word_board_calls(device_id,action,platform) VALUES(p_device,left(coalesce(p_action,''),16),left(coalesce(p_platform,''),16));
IF p_month IS NULL OR p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' OR p_country IS NULL OR p_country !~ '^[A-Z]{2}$' THEN RAISE EXCEPTION 'invalid month or country'; END IF;
start_day:=(p_month||'-01')::date; end_day:=(start_day+interval '1 month')::date;
IF p_action='join' THEN
 IF p_platform NOT IN ('ios','android') OR length(btrim(p_name)) NOT BETWEEN 1 AND 24 OR p_name ~ '[[:cntrl:]]' THEN RAISE EXCEPTION 'invalid player'; END IF;
 desired_name:=regexp_replace(btrim(p_name), '[[:space:]]+', ' ', 'g');
 IF desired_name ~ '^[^[:space:]]+ [0-9]{4}$' THEN
  SELECT coalesce((SELECT d.name FROM public.friend_devices d WHERE d.id=p_device AND d.name_is_custom AND length(btrim(d.name)) BETWEEN 1 AND 24),desired_name) INTO desired_name;
 END IF;
 IF EXISTS (SELECT 1 FROM public.monthly_players WHERE enabled AND device_id<>p_device AND lower(regexp_replace(btrim(name), '[[:space:]]+', ' ', 'g'))=lower(desired_name)) THEN RAISE EXCEPTION 'player name already taken' USING ERRCODE='23505'; END IF;
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(p_device,desired_name,p_country,true,p_platform) ON CONFLICT(device_id) DO UPDATE SET name=EXCLUDED.name,enabled=true;
ELSIF p_action='leave' THEN UPDATE public.monthly_players SET enabled=false WHERE device_id=p_device;
ELSIF p_action NOT IN ('list','sync') THEN RAISE EXCEPTION 'invalid action'; END IF;
IF p_platform IN ('ios','android') AND NOT EXISTS (SELECT 1 FROM public.monthly_players WHERE device_id=p_device) THEN
 SELECT nullif(btrim(name),'') INTO fallback_name FROM public.friend_devices WHERE id=p_device;
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(p_device,left(coalesce(fallback_name,'Player'),24),p_country,false,p_platform) ON CONFLICT(device_id) DO NOTHING;
END IF;
SELECT * INTO participant FROM public.monthly_players WHERE device_id=p_device;
IF p_action IN ('sync','join') AND participant.enabled AND participant.platform IN ('ios','android') THEN
 IF jsonb_typeof(p_rounds)<>'array' OR jsonb_array_length(p_rounds)>186 THEN RAISE EXCEPTION 'invalid rounds'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_rounds) LOOP
  IF jsonb_typeof(item)<>'object' OR (SELECT count(*) FROM jsonb_object_keys(item))<>3 OR item->>'day' IS NULL OR item->>'day' !~ '^\d{4}-\d{2}-\d{2}$' OR item->>'slot' IS NULL OR item->>'slot' !~ '^[0-2]$' OR item->>'score' IS NULL OR item->>'score' !~ '^(-[1-3]|[0-3])$' THEN RAISE EXCEPTION 'invalid round'; END IF;
  played_day:=(item->>'day')::date;
  IF played_day < (date_trunc('month',now())-interval '1 month')::date OR played_day > (now() AT TIME ZONE 'Pacific/Kiritimati')::date THEN RAISE EXCEPTION 'invalid game day'; END IF;
  INSERT INTO public.monthly_rounds(device_id,day,slot,score) VALUES(p_device,played_day,(item->>'slot')::integer,(item->>'score')::integer) ON CONFLICT(device_id,day,slot) DO NOTHING;
 END LOOP;
END IF;
WITH totals AS (SELECT p.device_id,p.name,count(*)::integer AS played,sum(r.score)::integer AS total,avg(r.score) AS average FROM public.monthly_players p JOIN public.monthly_rounds r ON r.device_id=p.device_id WHERE p.enabled AND p.platform IN ('ios','android') AND p.country=COALESCE(participant.country,p_country) AND r.day>=start_day AND r.day<end_day GROUP BY p.device_id,p.name), ranked AS (SELECT *,rank() OVER(ORDER BY average)::integer AS place FROM totals), leaders AS (SELECT * FROM ranked ORDER BY average,name,device_id LIMIT 20)
SELECT jsonb_build_object('month',p_month,'country',COALESCE(participant.country,p_country),'joined',COALESCE(participant.enabled,false),'name',COALESCE(participant.name,''),'leaders',COALESCE((SELECT jsonb_agg(jsonb_build_object('name',name,'played',played,'average',average,'place',place,'self',device_id=p_device) ORDER BY average,name,device_id) FROM leaders),'[]'::jsonb),'self',(SELECT jsonb_build_object('name',name,'played',played,'average',average,'place',(SELECT place FROM ranked WHERE device_id=p_device)) FROM totals WHERE device_id=p_device)) INTO output;
RETURN output;
END $function$;
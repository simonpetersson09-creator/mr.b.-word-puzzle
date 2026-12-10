CREATE TABLE public.hunt_results (
  device_id uuid NOT NULL REFERENCES public.friend_devices(id) ON DELETE CASCADE,
  day date NOT NULL,
  language text NOT NULL,
  score integer NOT NULL,
  words integer NOT NULL,
  total integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, day)
);
ALTER TABLE public.hunt_results ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hunt_results FROM anon, authenticated;
ALTER TABLE public.friend_devices ADD COLUMN hunt_result jsonb;

CREATE OR REPLACE FUNCTION public.hunt_submit(p_device uuid, p_token text, p_platform text, p_results jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $$
DECLARE item jsonb; d date; latest jsonb;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 IF jsonb_typeof(p_results)<>'array' OR jsonb_array_length(p_results)>62 THEN RAISE EXCEPTION 'invalid hunt results'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_results) LOOP
  IF (item->>'day') !~ '^\d{4}-\d{2}-\d{2}$' OR (item->>'score') !~ '^\d{1,4}$' OR (item->>'words') !~ '^\d{1,3}$' OR (item->>'total') !~ '^\d{1,4}$' OR coalesce(item->>'language','') !~ '^[a-z]{2,3}$' THEN RAISE EXCEPTION 'invalid hunt result'; END IF;
  d:=(item->>'day')::date;
  IF d>current_date+1 OR d<current_date-62 OR (item->>'words')::int>(item->>'total')::int THEN RAISE EXCEPTION 'invalid hunt day'; END IF;
  INSERT INTO public.hunt_results(device_id,day,language,score,words,total)
  VALUES(p_device,d,item->>'language',(item->>'score')::int,(item->>'words')::int,(item->>'total')::int)
  ON CONFLICT(device_id,day) DO NOTHING;
 END LOOP;
 SELECT jsonb_build_object('day',to_char(day,'YYYY-MM-DD'),'score',score,'words',words,'total',total) INTO latest FROM public.hunt_results WHERE device_id=p_device ORDER BY day DESC LIMIT 1;
 UPDATE public.friend_devices SET hunt_result=latest WHERE id=p_device;
 RETURN jsonb_build_object('ok',true);
END $$;

CREATE OR REPLACE FUNCTION public.hunt_monthly_board(p_device uuid, p_token text, p_month text, p_today date, p_scope text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $$
DECLARE start_day date; rows jsonb; me jsonb;
BEGIN
 IF p_month !~ '^\d{4}-\d{2}$' OR p_scope NOT IN ('world','friends') THEN RAISE EXCEPTION 'invalid board'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 start_day:=(p_month||'-01')::date;
 WITH pool AS (
   SELECT r.device_id, count(*)::int played, round(avg(r.score)::numeric,2) average, max(r.score) best,
     max(CASE WHEN r.day=p_today THEN r.score END) today
   FROM public.hunt_results r
   WHERE r.day>=start_day AND r.day<start_day+interval '1 month'
     AND (p_scope='world' OR r.device_id=p_device OR EXISTS(SELECT 1 FROM public.friend_links l WHERE l.status='accepted' AND ((l.sender=p_device AND l.recipient=r.device_id) OR (l.recipient=p_device AND l.sender=r.device_id))))
   GROUP BY r.device_id
 ), named AS (
   SELECT pool.*, coalesce(CASE WHEN mp.enabled THEN mp.name END, fd.name) name, mp.country,
     (p_scope='friends' OR pool.device_id=p_device OR coalesce(mp.enabled,false)) visible
   FROM pool JOIN public.friend_devices fd ON fd.id=pool.device_id LEFT JOIN public.monthly_players mp ON mp.device_id=pool.device_id
 ), ranked AS (
   SELECT named.*, rank() OVER (ORDER BY average DESC, played DESC) place FROM named WHERE visible
 )
 SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'country',country,'played',played,'average',average,'best',best,'today',today,'place',place,'self',device_id=p_device) ORDER BY place, name) FILTER (WHERE place<=20),'[]'::jsonb),
   (SELECT jsonb_build_object('name',name,'country',country,'played',played,'average',average,'best',best,'today',today,'place',place,'self',true) FROM ranked WHERE device_id=p_device)
 INTO rows, me FROM ranked;
 RETURN jsonb_build_object('month',p_month,'leaders',coalesce(rows,'[]'::jsonb),'self',me);
END $$;

CREATE OR REPLACE FUNCTION public.friends_daily_action(p_device uuid, p_token text, p_action text, p_name text DEFAULT ''::text, p_code text DEFAULT ''::text, p_target uuid DEFAULT NULL::uuid, p_hcp numeric DEFAULT NULL::numeric, p_day text DEFAULT NULL::text, p_completed integer DEFAULT 0, p_results jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE output jsonb; item jsonb; finished integer:=0; attempts integer; score integer; people jsonb; keys integer;
BEGIN
IF p_action='sync' AND p_results IS NOT NULL THEN
 IF jsonb_typeof(p_results)<>'array' OR jsonb_array_length(p_results)<>3 THEN RAISE EXCEPTION 'invalid daily results'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_results) LOOP
  IF item='null'::jsonb THEN CONTINUE; END IF;
  IF jsonb_typeof(item)<>'object' THEN RAISE EXCEPTION 'invalid daily result'; END IF;
  SELECT count(*) INTO keys FROM jsonb_object_keys(item);
  IF NOT (keys=3 OR (keys=4 AND jsonb_typeof(item->'word')='string' AND char_length(item->>'word') BETWEEN 1 AND 24)) OR jsonb_typeof(item->'won') IS DISTINCT FROM 'boolean' OR jsonb_typeof(item->'attempts') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'score') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'invalid daily result'; END IF;
  IF (item->>'attempts') !~ '^[1-6]$' OR (item->>'score') !~ '^(-[1-3]|[0-3])$' THEN RAISE EXCEPTION 'invalid daily score'; END IF;
  attempts:=(item->>'attempts')::integer; score:=(item->>'score')::integer;
  IF ((item->>'won')::boolean AND score<>attempts-4) OR (NOT (item->>'won')::boolean AND (attempts<>6 OR score<>3)) THEN RAISE EXCEPTION 'invalid daily score'; END IF;
  finished:=finished+1;
 END LOOP;
 IF finished<>p_completed THEN RAISE EXCEPTION 'invalid completed count'; END IF;
END IF;
output:=public.friends_action(p_device,p_token,p_action,p_name,p_code,p_target,p_hcp,p_day,p_completed);
IF p_action='sync' THEN UPDATE public.friend_devices SET daily_results=p_results WHERE id=p_device; END IF;
SELECT COALESCE(jsonb_agg(person || jsonb_build_object('results',CASE WHEN person->>'status'='accepted' THEN d.daily_results ELSE NULL END,'hunt',CASE WHEN person->>'status'='accepted' THEN d.hunt_result ELSE NULL END)), '[]'::jsonb) INTO people FROM jsonb_array_elements(output->'people') person JOIN public.friend_devices d ON d.id=(person->>'id')::uuid;
RETURN jsonb_set(output,'{people}',people);
END $function$;

CREATE OR REPLACE FUNCTION public.game_backup(p_device uuid, p_token text, p_recovery text, p_save jsonb, p_platform text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE code text;
BEGIN
 IF p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 code:=upper(regexp_replace(coalesce(p_recovery,''),'[^0-9A-Fa-f]','','g'));
 IF length(code)<>24 OR code !~ '^[0-9A-F]{24}$' THEN RAISE EXCEPTION 'invalid recovery code'; END IF;
 IF p_save IS NULL OR jsonb_typeof(p_save)<>'object' OR p_save->>'version'<>'1' OR jsonb_typeof(p_save->'rounds')<>'object' OR jsonb_typeof(p_save->'settings')<>'object' OR (p_save ? 'hunt' AND jsonb_typeof(p_save->'hunt')<>'object') OR octet_length(p_save::text)>1000000 THEN RAISE EXCEPTION 'invalid save'; END IF;
 INSERT INTO public.game_backups(device_id,recovery_hash,snapshot,updated_at)
 VALUES(p_device,sha256(convert_to(code,'UTF8')),p_save,now())
 ON CONFLICT(device_id) DO UPDATE SET recovery_hash=EXCLUDED.recovery_hash,
   snapshot=jsonb_set(jsonb_set(EXCLUDED.snapshot,'{rounds}',coalesce(public.game_backups.snapshot->'rounds','{}'::jsonb)||(EXCLUDED.snapshot->'rounds')),
     '{hunt}',coalesce(public.game_backups.snapshot->'hunt','{}'::jsonb)||coalesce(EXCLUDED.snapshot->'hunt','{}'::jsonb)),
   updated_at=now();
 RETURN jsonb_build_object('ok',true);
END $function$;

CREATE OR REPLACE FUNCTION public.hunt_restore_move(p_source uuid, p_target uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $$
 UPDATE public.hunt_results SET device_id=p_target WHERE device_id=p_source AND NOT EXISTS(SELECT 1 FROM public.hunt_results x WHERE x.device_id=p_target AND x.day=hunt_results.day);
 UPDATE public.friend_devices n SET hunt_result=o.hunt_result FROM public.friend_devices o WHERE o.id=p_source AND n.id=p_target AND n.hunt_result IS NULL;
$$;
REVOKE ALL ON FUNCTION public.hunt_restore_move(uuid,uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.game_restore_with_hunt() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $$
BEGIN
 IF NEW.device_id<>OLD.device_id THEN PERFORM public.hunt_restore_move(OLD.device_id,NEW.device_id); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER game_backups_move_hunt AFTER UPDATE OF device_id ON public.game_backups FOR EACH ROW EXECUTE FUNCTION public.game_restore_with_hunt();
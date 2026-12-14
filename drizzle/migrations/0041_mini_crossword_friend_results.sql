CREATE TABLE public.mini_friend_results (
 device_id uuid NOT NULL REFERENCES public.friend_devices(id), day date NOT NULL,
 language text NOT NULL, time_ms integer NOT NULL CHECK(time_ms BETWEEN 0 AND 604800000), helped boolean NOT NULL,
 PRIMARY KEY(device_id,day)
);
GRANT ALL ON public.mini_friend_results TO service_role;
REVOKE ALL ON public.mini_friend_results FROM anon,authenticated;
ALTER TABLE public.mini_friend_results ENABLE ROW LEVEL SECURITY;
INSERT INTO public.mini_friend_results(device_id,day,language,time_ms,helped) SELECT device_id,day,language,time_ms,false FROM public.mini_results;
CREATE FUNCTION public.mini_friend_submit(p_device uuid,p_token text,p_platform text,p_results jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE item jsonb; d date;
BEGIN
 IF p_platform IS NULL OR p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 IF p_results IS NULL OR jsonb_typeof(p_results)<>'array' OR jsonb_array_length(p_results)>62 THEN RAISE EXCEPTION 'invalid mini results'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_results) LOOP
  IF jsonb_typeof(item) IS DISTINCT FROM 'object' OR coalesce(item->>'day','') !~ '^\d{4}-\d{2}-\d{2}$' OR coalesce(item->>'time_ms','') !~ '^\d{1,9}$' OR NOT coalesce(public.hunt_language_supported(item->>'language'),false) OR coalesce(item->>'hints','') !~ '^\d{1,6}$' OR coalesce(item->>'checks','') !~ '^\d{1,6}$' OR jsonb_typeof(item->'finished') IS DISTINCT FROM 'boolean' OR item->>'finished'<>'true' THEN RAISE EXCEPTION 'invalid mini result'; END IF;
  d:=(item->>'day')::date;
  IF d>current_date+1 OR d<current_date-62 OR (item->>'time_ms')::int>604800000 THEN RAISE EXCEPTION 'invalid mini time or day'; END IF;
  INSERT INTO public.mini_friend_results(device_id,day,language,time_ms,helped) VALUES(p_device,d,item->>'language',(item->>'time_ms')::int,(item->>'hints')::int>0 OR (item->>'checks')::int>0) ON CONFLICT(device_id,day) DO NOTHING;
 END LOOP;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.mini_friend_submit(uuid,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mini_friend_submit(uuid,text,text,jsonb) TO anon,authenticated,service_role;
DO $$ DECLARE definition text; old_fragment text:='''hunt'',CASE WHEN person->>''status''=''accepted'' THEN d.hunt_result ELSE NULL END'; BEGIN
 definition:=pg_get_functiondef('public.friends_daily_action(uuid,text,text,text,text,uuid,numeric,text,integer,jsonb)'::regprocedure);
 IF strpos(definition,old_fragment)=0 THEN RAISE EXCEPTION 'friends enrichment not found'; END IF;
 definition:=replace(definition,old_fragment,old_fragment||',''mini'',CASE WHEN person->>''status''=''accepted'' THEN (SELECT jsonb_build_object(''day'',to_char(r.day,''YYYY-MM-DD''),''time_ms'',r.time_ms,''helped'',r.helped) FROM public.mini_friend_results r WHERE r.device_id=d.id ORDER BY r.day DESC LIMIT 1) ELSE NULL END');
 EXECUTE definition;
END $$;
CREATE FUNCTION public.mini_restore_friend_results() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$ BEGIN
 IF OLD.device_id<>NEW.device_id THEN
 UPDATE public.mini_friend_results SET device_id=NEW.device_id WHERE device_id=OLD.device_id AND NOT EXISTS(SELECT 1 FROM public.mini_friend_results x WHERE x.device_id=NEW.device_id AND x.day=mini_friend_results.day);
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mini_restore_friend_results() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER mini_restore_friend_results AFTER UPDATE OF device_id ON public.game_backups FOR EACH ROW EXECUTE FUNCTION public.mini_restore_friend_results();
DO $$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); target uuid:=gen_random_uuid(); token text:=repeat('e',64); result jsonb; payload jsonb; recovery text:=upper(encode(gen_random_bytes(12),'hex'));
BEGIN
 BEGIN
  PERFORM public.friends_action(a,token,'list'); PERFORM public.friends_action(b,token,'list'); PERFORM public.friends_action(c,token,'list');
  payload:=jsonb_build_array(jsonb_build_object('day',current_date,'language','sv','time_ms',154000,'hints',1,'checks',0,'finished',true));
  PERFORM public.mini_friend_submit(b,token,'ios',payload);
  PERFORM public.mini_friend_submit(b,token,'ios',jsonb_set(payload,'{0,time_ms}','1000'));
  IF NOT EXISTS(SELECT 1 FROM public.mini_friend_results WHERE device_id=b AND day=current_date AND time_ms=154000 AND helped) THEN RAISE EXCEPTION 'assisted or first result wrong'; END IF;
  IF EXISTS(SELECT 1 FROM public.mini_results WHERE device_id=b) THEN RAISE EXCEPTION 'assisted solve entered ranking'; END IF;
  BEGIN PERFORM public.mini_friend_submit(b,repeat('f',64),'ios',payload); RAISE EXCEPTION 'wrong credential accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.mini_friend_submit(b,token,'web',payload); RAISE EXCEPTION 'web accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.mini_friend_submit(b,token,'ios',jsonb_set(payload,'{0,finished}','false')); RAISE EXCEPTION 'unfinished accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='unfinished accepted' THEN RAISE; END IF; END;
  INSERT INTO public.friend_links(sender,recipient,status) VALUES(a,b,'accepted'),(c,b,'pending');
  result:=public.friends_daily_action(a,token,'list');
  IF result->'people'->0->'mini'->>'time_ms'<>'154000' OR result->'people'->0->'mini'->>'helped'<>'true' THEN RAISE EXCEPTION 'accepted result missing'; END IF;
  result:=public.friends_daily_action(c,token,'list');
  IF result->'people'->0->'mini'<>'null'::jsonb THEN RAISE EXCEPTION 'pending result exposed'; END IF;
  UPDATE public.friend_links SET status='blocked' WHERE sender=c AND recipient=b;
  result:=public.friends_daily_action(c,token,'list');
  IF result->'people'->0->'mini'<>'null'::jsonb THEN RAISE EXCEPTION 'blocked result exposed'; END IF;
  PERFORM public.game_backup(b,token,recovery,jsonb_build_object('version',1,'rounds','{}'::jsonb,'settings','{}'::jsonb),'ios');
  PERFORM public.friends_action(target,token,'list'); PERFORM public.game_restore(target,token,recovery,'ios');
  IF NOT EXISTS(SELECT 1 FROM public.mini_friend_results WHERE device_id=target AND helped AND time_ms=154000) OR EXISTS(SELECT 1 FROM public.mini_friend_results WHERE device_id=b) THEN RAISE EXCEPTION 'friend result restore failed'; END IF;
  RAISE EXCEPTION 'rollback generated test players' USING ERRCODE='ZX001';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END $$;
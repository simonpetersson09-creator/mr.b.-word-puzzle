CREATE TABLE public.mini_results (device_id uuid NOT NULL REFERENCES public.friend_devices(id), day date NOT NULL, language text NOT NULL, time_ms integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(device_id,day));
CREATE INDEX mini_results_language_day ON public.mini_results(language,day);
GRANT ALL ON public.mini_results TO service_role;
REVOKE ALL ON public.mini_results FROM anon, authenticated;
ALTER TABLE public.mini_results ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.mini_submit(p_device uuid,p_token text,p_platform text,p_results jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE item jsonb; d date;
BEGIN
 IF p_platform IS NULL OR p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 IF p_results IS NULL OR jsonb_typeof(p_results)<>'array' OR jsonb_array_length(p_results)>62 THEN RAISE EXCEPTION 'invalid mini results'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_results) LOOP
  IF coalesce(item->>'day','') !~ '^\d{4}-\d{2}-\d{2}$' OR coalesce(item->>'time_ms','') !~ '^\d{1,9}$' OR NOT coalesce(public.hunt_language_supported(item->>'language'),false) OR coalesce(item->>'hints','') <> '0' OR coalesce(item->>'checks','') <> '0' OR coalesce(item->>'finished','') <> 'true' THEN RAISE EXCEPTION 'invalid mini result'; END IF;
  d:=(item->>'day')::date;
  IF d>current_date+1 OR d<current_date-62 OR (item->>'time_ms')::int>604800000 THEN RAISE EXCEPTION 'invalid mini time or day'; END IF;
  INSERT INTO public.mini_results(device_id,day,language,time_ms) VALUES(p_device,d,item->>'language',(item->>'time_ms')::int) ON CONFLICT(device_id,day) DO NOTHING;
 END LOOP;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.mini_submit(uuid,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mini_submit(uuid,text,text,jsonb) TO anon,authenticated,service_role;
CREATE FUNCTION public.mini_monthly_board(p_device uuid,p_token text,p_platform text,p_month text,p_today date,p_scope text,p_language text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE start_day date; rows jsonb; me jsonb;
BEGIN
 IF p_platform IS NULL OR p_platform NOT IN ('ios','android') OR p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 IF p_month IS NULL OR p_month !~ '^\d{4}-\d{2}$' OR p_today IS NULL OR p_today<current_date-1 OR p_today>current_date+1 OR p_scope IS NULL OR p_scope NOT IN ('world','friends') OR NOT coalesce(public.hunt_language_supported(p_language),false) THEN RAISE EXCEPTION 'invalid mini board'; END IF;
 start_day:=(p_month||'-01')::date;
 IF start_day<date_trunc('month',p_today)-interval '1 month' OR start_day>date_trunc('month',p_today) THEN RAISE EXCEPTION 'invalid mini month'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 WITH pool AS (
 SELECT r.device_id,count(*)::int played,avg(r.time_ms)::numeric raw_average FROM public.mini_results r
 WHERE r.language=p_language AND r.day>=start_day AND r.day<start_day+interval '1 month' AND r.day<=p_today
 AND (p_scope='world' OR r.device_id=p_device OR EXISTS(SELECT 1 FROM public.friend_links l WHERE l.status='accepted' AND ((l.sender=p_device AND l.recipient=r.device_id) OR (l.recipient=p_device AND l.sender=r.device_id)))) GROUP BY r.device_id
 ), named AS (
 SELECT pool.*,coalesce(CASE WHEN mp.enabled THEN mp.name END,fd.name) name,mp.country,(p_scope='friends' OR pool.device_id=p_device OR coalesce(mp.enabled,false)) visible FROM pool JOIN public.friend_devices fd ON fd.id=pool.device_id LEFT JOIN public.monthly_players mp ON mp.device_id=pool.device_id
 ), ranked AS (
 SELECT named.*,rank() OVER(ORDER BY raw_average ASC,played DESC) place,row_number() OVER(ORDER BY raw_average ASC,played DESC,name,device_id) row_no FROM named WHERE visible
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'country',country,'played',played,'average',round(raw_average/1000,3),'place',place,'self',device_id=p_device) ORDER BY row_no) FILTER(WHERE row_no<=20),'[]'::jsonb),
 (SELECT jsonb_build_object('name',name,'country',country,'played',played,'average',round(raw_average/1000,3),'place',place,'self',true) FROM ranked WHERE device_id=p_device) INTO rows,me FROM ranked;
 RETURN jsonb_build_object('month',p_month,'language',p_language,'leaders',rows,'self',me);
END $$;
REVOKE ALL ON FUNCTION public.mini_monthly_board(uuid,text,text,text,date,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mini_monthly_board(uuid,text,text,text,date,text,text) TO anon,authenticated,service_role;
CREATE FUNCTION public.mini_restore_results() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$ BEGIN
 IF OLD.device_id<>NEW.device_id THEN
 UPDATE public.mini_results SET device_id=NEW.device_id WHERE device_id=OLD.device_id AND NOT EXISTS(SELECT 1 FROM public.mini_results x WHERE x.device_id=NEW.device_id AND x.day=mini_results.day);
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mini_restore_results() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER mini_restore_results AFTER UPDATE OF device_id ON public.game_backups FOR EACH ROW EXECUTE FUNCTION public.mini_restore_results();
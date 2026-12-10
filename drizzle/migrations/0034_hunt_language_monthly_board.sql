CREATE OR REPLACE FUNCTION public.hunt_language_monthly_board(p_device uuid, p_token text, p_month text, p_today date, p_scope text, p_language text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $$
DECLARE start_day date; rows jsonb; me jsonb;
BEGIN
 IF p_month IS NULL OR p_month !~ '^\d{4}-\d{2}$' OR p_scope IS NULL OR p_scope NOT IN ('world','friends') OR p_language IS NULL OR p_language NOT IN ('sv','en','no','da','fi','de','fr','es','nl','it','pt') THEN RAISE EXCEPTION 'invalid board'; END IF;
 PERFORM public.friends_action(p_device,p_token,'list');
 start_day:=(p_month||'-01')::date;
 WITH pool AS (
   SELECT r.device_id, count(*)::int played, avg(r.score)::numeric raw_average, sum(r.words)::int words, max(r.score) best,
     max(CASE WHEN r.day=p_today THEN r.score END) today
   FROM public.hunt_results r
   WHERE r.language=p_language AND r.day>=start_day AND r.day<start_day+interval '1 month'
     AND (p_scope='world' OR r.device_id=p_device OR EXISTS(SELECT 1 FROM public.friend_links l WHERE l.status='accepted' AND ((l.sender=p_device AND l.recipient=r.device_id) OR (l.recipient=p_device AND l.sender=r.device_id))))
   GROUP BY r.device_id
 ), named AS (
   SELECT pool.*, coalesce(CASE WHEN mp.enabled THEN mp.name END, fd.name) name, mp.country,
     (p_scope='friends' OR pool.device_id=p_device OR coalesce(mp.enabled,false)) visible
   FROM pool JOIN public.friend_devices fd ON fd.id=pool.device_id LEFT JOIN public.monthly_players mp ON mp.device_id=pool.device_id
 ), ranked AS (
   SELECT named.*, rank() OVER (ORDER BY raw_average DESC, played DESC) place FROM named WHERE visible
 )
 SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'country',country,'played',played,'words',words,'average',round(raw_average,2),'best',best,'today',today,'place',place,'self',device_id=p_device) ORDER BY place, name) FILTER (WHERE place<=20),'[]'::jsonb),
   (SELECT jsonb_build_object('name',name,'country',country,'played',played,'words',words,'average',round(raw_average,2),'best',best,'today',today,'place',place,'self',true) FROM ranked WHERE device_id=p_device)
 INTO rows, me FROM ranked;
 RETURN jsonb_build_object('month',p_month,'language',p_language,'leaders',coalesce(rows,'[]'::jsonb),'self',me);
END $$;
REVOKE ALL ON FUNCTION public.hunt_language_monthly_board(uuid,text,text,date,text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.hunt_language_monthly_board(uuid,text,text,date,text,text) TO anon, authenticated, service_role;

DO $$
DECLARE a numeric; n integer; w integer; ranks bigint[];
BEGIN
 WITH sample(player,language,score,words) AS (VALUES ('a','sv',21,2),('a','sv',1,1),('a','en',999,9))
 SELECT avg(score),count(*),sum(words) INTO a,n,w FROM sample WHERE language='sv';
 IF a<>11 OR n<>2 OR w<>3 THEN RAISE EXCEPTION 'language average/count test failed'; END IF;
 WITH sample(name,average,played) AS (VALUES ('a',11,2),('b',11,1),('c',11,1)),
 ranked AS (SELECT name,rank() OVER(ORDER BY average DESC,played DESC) place FROM sample)
 SELECT array_agg(place ORDER BY name) INTO ranks FROM ranked;
 IF ranks IS DISTINCT FROM ARRAY[1,2,2]::bigint[] THEN RAISE EXCEPTION 'hunt tie rank test failed'; END IF;
END $$;
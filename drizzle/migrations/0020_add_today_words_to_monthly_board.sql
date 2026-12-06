DROP FUNCTION IF EXISTS public.global_monthly_board(uuid,text,text,text,text,text,text,jsonb);

CREATE OR REPLACE FUNCTION public.global_monthly_board(p_device uuid, p_token text, p_month text, p_country text DEFAULT 'ZZ'::text, p_action text DEFAULT 'list'::text, p_name text DEFAULT ''::text, p_platform text DEFAULT 'web'::text, p_rounds jsonb DEFAULT '[]'::jsonb, p_today date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE original jsonb; output jsonb; start_day date; end_day date;
BEGIN
original:=public.monthly_board(p_device,p_token,p_month,p_country,p_action,p_name,p_platform,p_rounds);
start_day:=(p_month||'-01')::date; end_day:=(start_day+interval '1 month')::date;
WITH totals AS (SELECT p.device_id,p.name,p.country,count(*)::integer AS played,count(*) FILTER (WHERE r.day=p_today)::integer AS today,avg(r.score) AS average FROM public.monthly_players p JOIN public.monthly_rounds r ON r.device_id=p.device_id WHERE p.enabled AND p.platform IN ('ios','android') AND r.day>=start_day AND r.day<end_day GROUP BY p.device_id,p.name,p.country), ranked AS (SELECT *,rank() OVER(ORDER BY average)::integer AS place FROM totals), leaders AS (SELECT * FROM ranked ORDER BY average,name,device_id LIMIT 20)
SELECT original || jsonb_build_object('leaders',COALESCE((SELECT jsonb_agg(jsonb_build_object('name',name,'country',country,'played',played,'today',today,'average',average,'place',place,'self',device_id=p_device) ORDER BY average,name,device_id) FROM leaders),'[]'::jsonb),'self',(SELECT jsonb_build_object('name',name,'country',country,'played',played,'today',today,'average',average,'place',(SELECT place FROM ranked WHERE device_id=p_device)) FROM totals WHERE device_id=p_device)) INTO output;
RETURN output;
END $function$;

REVOKE ALL ON FUNCTION public.global_monthly_board(uuid,text,text,text,text,text,text,jsonb,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.global_monthly_board(uuid,text,text,text,text,text,text,jsonb,date) TO anon,authenticated;

DROP FUNCTION IF EXISTS public.friends_monthly_board(uuid,text,text);

CREATE OR REPLACE FUNCTION public.friends_monthly_board(p_device uuid, p_token text, p_month text, p_today date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE original jsonb; output jsonb; start_day date; end_day date;
BEGIN
 original:=public.monthly_board(p_device,p_token,p_month,'ZZ','list','','web','[]'::jsonb);
 start_day:=(p_month||'-01')::date;
 end_day:=(start_day+interval '1 month')::date;
 WITH accepted AS (
  SELECT p_device AS device_id
  UNION
  SELECT CASE WHEN l.sender=p_device THEN l.recipient ELSE l.sender END
  FROM public.friend_links l
  WHERE l.status='accepted' AND (l.sender=p_device OR l.recipient=p_device)
 ), totals AS (
  SELECT p.device_id,p.name,p.country,count(*)::integer AS played,count(*) FILTER (WHERE r.day=p_today)::integer AS today,avg(r.score) AS average
  FROM public.monthly_players p
  JOIN accepted a ON a.device_id=p.device_id
  JOIN public.monthly_rounds r ON r.device_id=p.device_id
  WHERE p.enabled AND p.platform IN ('ios','android') AND r.day>=start_day AND r.day<end_day
  GROUP BY p.device_id,p.name,p.country
 ), ranked AS (
  SELECT *,rank() OVER(ORDER BY average)::integer AS place FROM totals
 ), leaders AS (
  SELECT * FROM ranked ORDER BY average,name,device_id LIMIT 20
 )
 SELECT original || jsonb_build_object(
  'leaders',COALESCE((SELECT jsonb_agg(jsonb_build_object('name',name,'country',country,'played',played,'today',today,'average',average,'place',place,'self',device_id=p_device) ORDER BY average,name,device_id) FROM leaders),'[]'::jsonb),
  'self',(SELECT jsonb_build_object('name',name,'country',country,'played',played,'today',today,'average',average,'place',(SELECT place FROM ranked WHERE device_id=p_device)) FROM totals WHERE device_id=p_device)
 ) INTO output;
 RETURN output;
END $function$;

REVOKE ALL ON FUNCTION public.friends_monthly_board(uuid,text,text,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.friends_monthly_board(uuid,text,text,date) TO anon,authenticated,service_role;
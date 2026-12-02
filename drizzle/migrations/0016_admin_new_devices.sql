ALTER TABLE public.monthly_players ADD COLUMN first_seen_at timestamptz;
UPDATE public.monthly_players p SET first_seen_at = least(
  (SELECT min(r.day)::timestamptz FROM public.monthly_rounds r WHERE r.device_id = p.device_id),
  (SELECT d.updated_at FROM public.friend_devices d WHERE d.id = p.device_id));
UPDATE public.monthly_players SET first_seen_at = now() WHERE first_seen_at IS NULL;
ALTER TABLE public.monthly_players ALTER COLUMN first_seen_at SET DEFAULT now();

CREATE OR REPLACE FUNCTION public.word_admin_daily_stats()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH dates AS (
 SELECT d::date AS day FROM generate_series(date '2026-12-01', timezone('Europe/Stockholm', now())::date, interval '1 day') d
), app_rounds AS (
 SELECT r.day, r.device_id, r.score, p.platform FROM public.monthly_rounds r JOIN public.monthly_players p ON p.device_id=r.device_id
 WHERE p.platform IN ('ios','android') AND r.device_id <> '6d83ec50-ac09-49ba-b97e-053182698851'::uuid AND r.day BETWEEN date '2026-12-01' AND timezone('Europe/Stockholm', now())::date
), ads AS (
 SELECT timezone('Europe/Stockholm',displayed_at)::date AS day,
 count(*) FILTER (WHERE NOT is_test)::integer AS ad_shown,
 count(*) FILTER (WHERE NOT is_test AND platform='ios')::integer AS ad_ios,
 count(*) FILTER (WHERE NOT is_test AND platform='android')::integer AS ad_android,
 count(*) FILTER (WHERE is_test)::integer AS ad_test
 FROM public.word_ad_displays WHERE device_id <> '6d83ec50-ac09-49ba-b97e-053182698851'::uuid AND timezone('Europe/Stockholm',displayed_at)::date >= date '2026-12-01' GROUP BY 1
), news AS (
 SELECT timezone('Europe/Stockholm', first_seen_at)::date AS day, count(*)::integer AS new_devices
 FROM public.monthly_players WHERE platform IN ('ios','android') AND device_id <> '6d83ec50-ac09-49ba-b97e-053182698851'::uuid AND first_seen_at IS NOT NULL GROUP BY 1
), daily AS (
 SELECT d.day, count(DISTINCT r.device_id)::integer AS played,
 count(DISTINCT r.device_id) FILTER (WHERE r.platform='ios')::integer AS ios,
 count(DISTINCT r.device_id) FILTER (WHERE r.platform='android')::integer AS android,
 count(r.device_id)::integer AS finished, count(r.device_id) FILTER (WHERE r.score<3)::integer AS wins, round(avg(r.score),2) AS average
 FROM dates d LEFT JOIN app_rounds r ON r.day=d.day GROUP BY d.day
)
SELECT coalesce(jsonb_agg(jsonb_build_object('day',d.day,'newDevices',coalesce(n.new_devices,0),'played',played,'ios',ios,'android',android,'finished',finished,'wins',wins,'average',average,'adShown',coalesce(a.ad_shown,0),'adIos',coalesce(a.ad_ios,0),'adAndroid',coalesce(a.ad_android,0),'adTest',coalesce(a.ad_test,0)) ORDER BY d.day DESC),'[]'::jsonb) FROM daily d LEFT JOIN ads a ON a.day=d.day LEFT JOIN news n ON n.day=d.day;
$function$;
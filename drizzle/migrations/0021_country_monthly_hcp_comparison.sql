CREATE FUNCTION public.monthly_hcp_percentile(p_average numeric, p_others numeric[]) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public, pg_catalog AS $$
 SELECT CASE WHEN p_average IS NULL OR count(*)=0 THEN NULL ELSE round(100.0 * count(*) FILTER (WHERE score > p_average) / count(*))::integer END FROM unnest(p_others) AS scores(score) WHERE score IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.monthly_hcp_percentile(numeric,numeric[]) FROM PUBLIC;

CREATE FUNCTION public.country_monthly_rank(p_device uuid,p_token text,p_month text,p_country text,p_platform text,p_rounds jsonb DEFAULT '[]'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE board jsonb; region text; own_average numeric; others numeric[];
BEGIN
 board := public.monthly_board(p_device,p_token,p_month,p_country,'sync','',p_platform,p_rounds);
 region := board->>'country';
 WITH totals AS (
 SELECT p.device_id,avg(r.score) AS average FROM public.monthly_players p JOIN public.monthly_rounds r ON r.device_id=p.device_id
 WHERE p.enabled AND p.platform IN ('ios','android') AND p.country=region
 AND r.day >= (p_month||'-01')::date AND r.day < ((p_month||'-01')::date+interval '1 month')::date
 GROUP BY p.device_id
 ) SELECT max(average) FILTER (WHERE device_id=p_device),array_agg(average) FILTER (WHERE device_id<>p_device) INTO own_average,others FROM totals;
 RETURN jsonb_build_object('month',p_month,'country',region,'players',coalesce(cardinality(others),0),'betterThan',public.monthly_hcp_percentile(own_average,others));
END $$;
REVOKE ALL ON FUNCTION public.country_monthly_rank(uuid,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.country_monthly_rank(uuid,text,text,text,text,jsonb) TO anon,authenticated,service_role;
COMMENT ON FUNCTION public.country_monthly_rank(uuid,text,text,text,text,jsonb) IS 'Capability-checked monthly HCP comparison against other enabled app players in the same country. No identifiers returned.';
COMMENT ON FUNCTION public.submit_score(uuid,text,integer,integer,text) IS 'DEPRECATED for new clients: retained for legacy versions; replaced by country_monthly_rank for monthly HCP comparisons.';
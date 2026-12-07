CREATE OR REPLACE FUNCTION public.friends_search(p_device uuid, p_token text, p_query text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog'
AS $function$
DECLARE query text; output jsonb;
BEGIN
 IF p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$'
 OR NOT EXISTS(SELECT 1 FROM public.friend_devices WHERE id=p_device AND token_hash=sha256(convert_to(p_token,'UTF8')))
 THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 IF p_query IS NULL OR p_query ~ '[[:cntrl:]]' THEN RETURN '[]'::jsonb; END IF;
 query:=lower(regexp_replace(btrim(normalize(p_query,NFC)),'[[:space:]]+',' ','g'));
 IF length(query) NOT BETWEEN 3 AND 24 THEN RETURN '[]'::jsonb; END IF;
 WITH candidates AS (
  SELECT CASE WHEN d.name_is_custom AND length(btrim(d.name))>0 THEN d.name ELSE p.name END AS name, d.short_code, d.id
  FROM public.friend_devices d JOIN public.monthly_players p ON p.device_id=d.id
  WHERE d.id<>p_device AND p.platform IN ('ios','android')
  AND ((d.name_is_custom AND length(btrim(d.name))>0)
       OR (p.enabled AND length(btrim(p.name))>0 AND btrim(p.name) !~ '^[^[:space:]]+ [0-9]{4}$'))
 ), matches AS (
  SELECT c.name,c.short_code FROM candidates c
  WHERE strpos(lower(regexp_replace(btrim(normalize(c.name,NFC)),'[[:space:]]+',' ','g')),query)>0
  AND NOT EXISTS(SELECT 1 FROM public.friend_links l WHERE (l.sender=p_device AND l.recipient=c.id) OR (l.sender=c.id AND l.recipient=p_device))
  ORDER BY (lower(c.name)=query) DESC,lower(c.name),c.short_code LIMIT 10
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'code',short_code)),'[]'::jsonb) INTO output FROM matches;
 RETURN output;
END $function$;
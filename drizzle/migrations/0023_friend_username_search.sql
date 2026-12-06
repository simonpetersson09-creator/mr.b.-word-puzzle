ALTER TABLE public.friend_devices ADD COLUMN name_is_custom boolean NOT NULL DEFAULT false;
-- Legacy custom names can be recovered; generated player names remain undiscoverable.
UPDATE public.friend_devices d SET name_is_custom=true
WHERE length(btrim(d.name))>0
AND EXISTS(SELECT 1 FROM public.monthly_players p WHERE p.device_id=d.id AND p.platform IN ('ios','android'))
AND d.name !~* '^(Spelare |Player |Spiller |Pelaaja |Jugador |Joueur |Giocatore |Spieler |Speler |Jucătorul |Oyuncu |Gracz |Hráč |Igralec |Igrač |Jogador |Pemain |Người chơi |Παίκτης |Игрок |Гравець |プレイヤー|플레이어 |ผู้เล่น |खिलाड़ी |খেলোয়াড় |ખેલાડી |ಆಟಗಾರ |കളിക്കാരൻ |खेळाडू |ଖେଳାଳି |ਖਿਡਾਰੀ |வீரர் |ఆటగాడు )[0-9]{4}$'
AND d.name !~ '^[0-9]{4}\. játékos$';
CREATE FUNCTION public.friends_set_search_name(p_device uuid,p_token text,p_name text,p_custom boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE output jsonb;
BEGIN
 IF p_custom IS NULL THEN RAISE EXCEPTION 'invalid name choice'; END IF;
 output:=public.friends_daily_action(p_device,p_token,'name',p_name);
 UPDATE public.friend_devices SET name_is_custom=p_custom WHERE id=p_device;
 RETURN output;
END $$;
REVOKE ALL ON FUNCTION public.friends_set_search_name(uuid,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.friends_set_search_name(uuid,text,text,boolean) TO anon,authenticated,service_role;
CREATE FUNCTION public.friends_search(p_device uuid,p_token text,p_query text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE query text; output jsonb;
BEGIN
 IF p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$'
 OR NOT EXISTS(SELECT 1 FROM public.friend_devices WHERE id=p_device AND token_hash=sha256(convert_to(p_token,'UTF8')))
 THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 IF p_query IS NULL OR p_query ~ '[[:cntrl:]]' THEN RETURN '[]'::jsonb; END IF;
 query:=lower(regexp_replace(btrim(normalize(p_query,NFC)),'[[:space:]]+',' ','g'));
 IF length(query) NOT BETWEEN 3 AND 24 THEN RETURN '[]'::jsonb; END IF;
 WITH matches AS (
 SELECT d.name,d.short_code FROM public.friend_devices d
 JOIN public.monthly_players p ON p.device_id=d.id
 WHERE d.id<>p_device AND d.name_is_custom AND length(btrim(d.name))>0 AND p.platform IN ('ios','android')
 AND strpos(lower(regexp_replace(btrim(normalize(d.name,NFC)),'[[:space:]]+',' ','g')),query)>0
 AND NOT EXISTS(SELECT 1 FROM public.friend_links l WHERE (l.sender=p_device AND l.recipient=d.id) OR (l.sender=d.id AND l.recipient=p_device))
 ORDER BY (lower(d.name)=query) DESC,lower(d.name),d.short_code LIMIT 10
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'code',short_code)),'[]'::jsonb) INTO output FROM matches;
 RETURN output;
END $$;
REVOKE ALL ON FUNCTION public.friends_search(uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.friends_search(uuid,text,text) TO anon,authenticated,service_role;
COMMENT ON COLUMN public.friend_devices.name_is_custom IS 'Only explicitly chosen names are discoverable; old clients keep their existing behavior.';
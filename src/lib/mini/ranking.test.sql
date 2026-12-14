-- Rollback-only regression check; generated players are never retained.
BEGIN;
DO $$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); x uuid; target uuid:=gen_random_uuid(); token text:=repeat('e',64); recovery text:=upper(encode(gen_random_bytes(12),'hex')); game_day date:=current_date; month text:=to_char(current_date,'YYYY-MM'); board jsonb; payload jsonb;
BEGIN
 PERFORM public.friends_action(a,token,'list'); PERFORM public.friends_action(b,token,'list'); PERFORM public.friends_action(c,token,'list'); PERFORM public.friends_action(d,token,'list');
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(a,'Mini test A','SE',true,'ios'),(b,'Mini test B','SE',true,'android'),(c,'Mini test C','SE',true,'ios'),(d,'Mini test D','SE',true,'ios');
 payload:=jsonb_build_array(jsonb_build_object('day',game_day,'language','sv','time_ms',90000,'hints',0,'checks',0,'finished',true));
 PERFORM public.mini_submit(a,token,'ios',payload);
 -- A faster retry must not replace the first result or create a second solve.
 PERFORM public.mini_submit(a,token,'ios',jsonb_set(payload,'{0,time_ms}','1000'));
 IF (SELECT time_ms FROM public.mini_results WHERE device_id=a AND mini_results.day=game_day)<>90000 THEN RAISE EXCEPTION 'first result replaced'; END IF;
 BEGIN PERFORM public.mini_submit(a,token,'ios',jsonb_set(payload,'{0,hints}','1')); RAISE EXCEPTION 'hint accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='hint accepted' THEN RAISE; END IF; END;
 BEGIN PERFORM public.mini_submit(a,token,'ios',jsonb_set(payload,'{0,checks}','1')); RAISE EXCEPTION 'check accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='check accepted' THEN RAISE; END IF; END;
 BEGIN PERFORM public.mini_submit(a,token,'ios',jsonb_set(payload,'{0,finished}','false')); RAISE EXCEPTION 'unfinished accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM='unfinished accepted' THEN RAISE; END IF; END;
 BEGIN PERFORM public.mini_submit(a,token,'web',payload); RAISE EXCEPTION 'web accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.mini_submit(a,repeat('f',64),'ios',payload); RAISE EXCEPTION 'wrong token accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 INSERT INTO public.mini_results(device_id,day,language,time_ms) VALUES(b,game_day,'sv',60000),(c,game_day,'sv',60000),(c,game_day-1,'sv',60000),(d,game_day,'en',1000),(a,(date_trunc('month',game_day)-interval '1 day')::date,'sv',120000);
 board:=public.mini_monthly_board(a,token,'ios',month,game_day,'world','sv');
 IF board->'leaders'->0->>'name'<>'Mini test C' OR board->'leaders'->0->>'played'<>'2' OR board->'leaders'->1->>'name'<>'Mini test B' OR board->'self'->>'average'<>'90.000' OR board->'self'->>'played'<>'1' THEN RAISE EXCEPTION 'time, solve-count or month ranking wrong: %',board; END IF;
 IF jsonb_array_length(board->'leaders')<>3 OR board::text LIKE '%device_id%' THEN RAISE EXCEPTION 'language filter or privacy failed'; END IF;
 INSERT INTO public.friend_links(sender,recipient,status) VALUES(a,b,'accepted'),(a,c,'pending');
 board:=public.mini_monthly_board(a,token,'ios',month,game_day,'friends','sv');
 IF jsonb_array_length(board->'leaders')<>2 OR board->'leaders'->0->>'name'<>'Mini test B' THEN RAISE EXCEPTION 'friend filter wrong: %',board; END IF;
 board:=public.mini_monthly_board(a,token,'ios',to_char(game_day-interval '1 month','YYYY-MM'),game_day,'world','sv');
 IF board->'self'->>'average'<>'120.000' THEN RAISE EXCEPTION 'previous month failed'; END IF;
 FOR i IN 1..21 LOOP
 x:=gen_random_uuid(); PERFORM public.friends_action(x,token,'list');
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(x,'Mini filler '||x,'SE',true,'ios');
 INSERT INTO public.mini_results(device_id,day,language,time_ms) VALUES(x,game_day,'sv',200000);
 END LOOP;
 board:=public.mini_monthly_board(a,token,'ios',month,game_day,'world','sv');
 IF jsonb_array_length(board->'leaders')<>20 THEN RAISE EXCEPTION 'top 20 overflow with ties'; END IF;
 UPDATE public.monthly_players SET enabled=false WHERE device_id=c;
 board:=public.mini_monthly_board(a,token,'ios',month,game_day,'world','sv');
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(board->'leaders') r WHERE r->>'name'='Mini test C') THEN RAISE EXCEPTION 'hidden player visible'; END IF;
 -- Actual recovery moves ranking ownership along with the backup, not just local statistics.
 PERFORM public.game_backup(a,token,recovery,jsonb_build_object('version',1,'rounds','{}'::jsonb,'settings','{}'::jsonb),'ios');
 PERFORM public.friends_action(target,token,'list');
 PERFORM public.game_restore(target,token,recovery,'ios');
 IF NOT EXISTS(SELECT 1 FROM public.mini_results WHERE device_id=target AND time_ms=90000) OR EXISTS(SELECT 1 FROM public.mini_results WHERE device_id=a) THEN RAISE EXCEPTION 'ranking restore failed'; END IF;
END $$;
ROLLBACK;

-- Actual RPC regression checks. All generated players/results are rolled back.
BEGIN;
DO $$
DECLARE
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 token text:=repeat('e',64); game_day date:=current_date;
 month text:=to_char(current_date,'YYYY-MM');
 previous_day date:=(date_trunc('month',current_date)-interval '1 day')::date;
 board jsonb; scope text; i integer;
BEGIN
 PERFORM public.friends_action(a,token,'list');
 PERFORM public.friends_action(b,token,'list');
 PERFORM public.friends_action(c,token,'list');
 INSERT INTO public.monthly_players(device_id,name,country,enabled,platform)
 VALUES(a,'Three words A','QX',true,'ios'),(b,'Three words B','QX',true,'android'),(c,'Three words C','QX',true,'ios');
 INSERT INTO public.friend_links(sender,recipient,status) VALUES(a,b,'accepted'),(a,c,'accepted');
 INSERT INTO public.monthly_rounds(device_id,day,slot,score)
 SELECT b,game_day,slot,3 FROM generate_series(0,2) slot;
 INSERT INTO public.monthly_rounds(device_id,day,slot,score)
 SELECT c,game_day,slot,-3 FROM generate_series(0,2) slot;
 FOR i IN 0..3 LOOP
  IF i>0 THEN
   INSERT INTO public.monthly_rounds(device_id,day,slot,score) VALUES(a,game_day,i-1,-3);
  END IF;
  FOR scope IN SELECT unnest(ARRAY['country','world','friends']) LOOP
   IF scope='country' THEN
    board:=public.monthly_board(a,token,month,'QX');
   ELSIF scope='world' THEN
    board:=public.global_monthly_board(a,token,month,'QX','list','','ios','[]'::jsonb,game_day);
   ELSE
    board:=public.friends_monthly_board(a,token,month,game_day);
   END IF;
   IF i<3 AND board->'self' IS DISTINCT FROM 'null'::jsonb THEN
    RAISE EXCEPTION '% qualified with only % completed words: %',scope,i,board;
   END IF;
   IF i=3 AND (board->'self'->>'played' IS DISTINCT FROM '3' OR (board->'self'->>'average')::numeric IS DISTINCT FROM -3::numeric) THEN
    RAISE EXCEPTION '% did not qualify with three same-day words: %',scope,board;
   END IF;
  END LOOP;
  board:=public.country_monthly_rank(a,token,month,'QX','ios');
  IF i<3 AND board->'betterThan' IS DISTINCT FROM 'null'::jsonb THEN RAISE EXCEPTION 'Country comparison qualified early'; END IF;
  IF i=3 AND board->>'betterThan' IS NULL THEN RAISE EXCEPTION 'Country comparison did not qualify'; END IF;
 END LOOP;
 board:=public.friends_monthly_board(a,token,month,game_day);
 IF jsonb_array_length(board->'leaders')<>3 OR board->'leaders'->2->>'place'<>'3' THEN
  RAISE EXCEPTION 'Tie ranking or skipped medal place changed: %',board;
 END IF;
 INSERT INTO public.monthly_rounds(device_id,day,slot,score)
 VALUES(a,previous_day,0,3),(a,previous_day,1,3);
 board:=public.global_monthly_board(a,token,to_char(previous_day,'YYYY-MM'),'QX');
 IF board->'self' IS DISTINCT FROM 'null'::jsonb THEN RAISE EXCEPTION 'Current-month words qualified previous month'; END IF;
 INSERT INTO public.monthly_rounds(device_id,day,slot,score) VALUES(a,previous_day,2,3);
 board:=public.global_monthly_board(a,token,to_char(previous_day,'YYYY-MM'),'QX');
 IF board->'self'->>'played' IS DISTINCT FROM '3' THEN RAISE EXCEPTION 'Three lost words did not qualify previous month'; END IF;
 UPDATE public.monthly_players SET platform='web' WHERE device_id=b;
 UPDATE public.monthly_players SET enabled=false WHERE device_id=c;
 board:=public.friends_monthly_board(a,token,month,game_day);
 IF jsonb_array_length(board->'leaders')<>1 THEN RAISE EXCEPTION 'Web or hidden players qualified'; END IF;
 BEGIN
  PERFORM public.global_monthly_board(a,repeat('f',64),month,'QX');
  RAISE EXCEPTION 'Wrong capability accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
ROLLBACK;
-- Generated test players roll back inside the exception block; no data is retained.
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
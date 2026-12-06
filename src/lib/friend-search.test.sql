-- Run with a privileged SQL session. All fixtures roll back inside the subtransaction.
DO $$
DECLARE me uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); web_device uuid:=gen_random_uuid(); generated uuid:=gen_random_uuid(); blocked uuid:=gen_random_uuid();
token text:=repeat('a',64); results jsonb; code text; output jsonb; prefix text:='ST'||left(replace(gen_random_uuid()::text,'-',''),12);
BEGIN
 BEGIN
  PERFORM public.friends_set_search_name(me,token,prefix||'Me',true);
  PERFORM public.friends_set_search_name(other,token,left(prefix,14)||'Åke',true);
  PERFORM public.friends_set_search_name(web_device,token,left(prefix,14)||'Web',true);
  PERFORM public.friends_set_search_name(generated,token,left(prefix,14)||'Default',false);
  PERFORM public.friends_set_search_name(blocked,token,left(prefix,14)||'Blocked',true);
  INSERT INTO public.monthly_players(device_id,name,country,platform) VALUES
   (me,'Search fixture','SE','ios'),(other,'Search fixture','SE','android'),
   (web_device,'Search fixture','SE','web'),(generated,'Search fixture','SE','ios'),(blocked,'Search fixture','SE','ios');
  INSERT INTO public.friend_links(sender,recipient,status) VALUES(blocked,me,'blocked');
  IF public.friends_search(me,token,'Se')<>'[]'::jsonb THEN RAISE EXCEPTION 'two characters must not search'; END IF;
  results:=public.friends_search(me,token,lower(left(prefix,14)));
  IF jsonb_array_length(results)<>1 THEN RAISE EXCEPTION 'must exclude self, generated names, web devices and either-direction blocks'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(results->0))<>2 OR results->0->>'name' IS NULL OR results->0->>'code' IS NULL THEN RAISE EXCEPTION 'only name and invitation code may be returned'; END IF;
  IF jsonb_array_length(public.friends_search(me,token,'åke'))<1 THEN RAISE EXCEPTION 'case-insensitive Unicode search failed'; END IF;
  IF public.friends_search(me,token,'%%%')<>'[]'::jsonb THEN RAISE EXCEPTION 'wildcards must be literal'; END IF;
  BEGIN
   PERFORM public.friends_search(me,repeat('b',64),left(prefix,14));
   RAISE EXCEPTION 'wrong capability was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  code:=results->0->>'code';
  output:=public.friends_daily_action(me,token,'invite','',code);
  IF NOT EXISTS(SELECT 1 FROM public.friend_links WHERE sender=me AND recipient=other AND status='pending') THEN RAISE EXCEPTION 'name-search invitation did not create pending request'; END IF;
  IF public.friends_search(me,token,left(prefix,14))<>'[]'::jsonb THEN RAISE EXCEPTION 'pending requests must be excluded'; END IF;
  output:=public.friends_daily_action(other,token,'accept','','',me);
  IF NOT EXISTS(SELECT 1 FROM public.friend_links WHERE sender=me AND recipient=other AND status='accepted') THEN RAISE EXCEPTION 'recipient could not accept invitation'; END IF;
  IF public.friends_search(me,token,left(prefix,14))<>'[]'::jsonb THEN RAISE EXCEPTION 'accepted friends must be excluded'; END IF;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback successful test fixtures';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END $$;
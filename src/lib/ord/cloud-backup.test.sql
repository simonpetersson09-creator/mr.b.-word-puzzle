-- Run with a privileged SQL session. Every fixture rolls back inside the subtransaction.
DO $$
DECLARE old_id uuid:=gen_random_uuid(); new_id uuid:=gen_random_uuid(); friend_id uuid:=gen_random_uuid();
 token text:=repeat('c',64); code text:='00112233445566778899AABB'; other_code text:='FFEEDDCCBBAA998877665544';
 prefix text:='Backup '||left(replace(gen_random_uuid()::text,'-',''),8); fixture_snapshot jsonb; restored jsonb;
BEGIN
 BEGIN
  fixture_snapshot:=jsonb_build_object('version',1,'settings',jsonb_build_object('sound',true,'haptics',true,'playerName',prefix),'rounds',jsonb_build_object('2026-12-09',jsonb_build_object('date','2026-12-09','answer','KANEL','guesses',jsonb_build_array('KANEL'))));
  PERFORM public.game_backup(old_id,token,code,fixture_snapshot,'ios');
  PERFORM public.game_backup(new_id,token,other_code,jsonb_build_object('version',1,'settings',jsonb_build_object('sound',true,'haptics',true),'rounds','{}'::jsonb),'ios');
  BEGIN
   PERFORM public.game_backup(old_id,token,code,jsonb_build_object('version',1,'settings',jsonb_build_object(),'rounds',jsonb_build_object()),'ios');
   RAISE EXCEPTION 'empty installation replaced completed cloud rounds';
  EXCEPTION WHEN raise_exception THEN
   IF SQLERRM<>'empty save cannot replace completed rounds' THEN RAISE; END IF;
  END;
  IF NOT EXISTS(SELECT 1 FROM public.game_backups b WHERE b.device_id=old_id AND b.snapshot=fixture_snapshot) THEN RAISE EXCEPTION 'empty installation erased cloud snapshot'; END IF;
  IF public.game_backup_read(old_id,token,'ios')->'save'<>fixture_snapshot THEN RAISE EXCEPTION 'same-device backup could not be read'; END IF;
  PERFORM public.friends_action(friend_id,token,'name','Backup friend');
  UPDATE public.friend_devices SET name=prefix,name_is_custom=true WHERE id=old_id;
  INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(old_id,prefix,'SE',true,'ios'),(new_id,'Spelare 9999','SE',true,'ios');
  INSERT INTO public.monthly_rounds(device_id,day,slot,score) VALUES(old_id,'2026-12-09',0,-1);
  INSERT INTO public.friend_links(sender,recipient,status) VALUES(old_id,friend_id,'accepted');
  restored:=public.game_restore(new_id,token,'0011-2233-4455-6677-8899-aabb','ios');
  IF restored->'save'<>fixture_snapshot THEN RAISE EXCEPTION 'snapshot did not survive restore'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.monthly_rounds WHERE device_id=new_id AND day='2026-12-09' AND slot=0 AND score=-1) OR EXISTS(SELECT 1 FROM public.monthly_rounds WHERE device_id=old_id) THEN RAISE EXCEPTION 'rounds were not transferred'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.friend_links WHERE sender=new_id AND recipient=friend_id AND status='accepted') THEN RAISE EXCEPTION 'friend was not transferred'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.monthly_players WHERE device_id=new_id AND name=prefix AND enabled) OR EXISTS(SELECT 1 FROM public.monthly_players WHERE device_id=old_id AND enabled) THEN RAISE EXCEPTION 'player identity was not transferred'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.game_backups b WHERE b.device_id=new_id AND b.snapshot=fixture_snapshot) OR EXISTS(SELECT 1 FROM public.game_backups WHERE device_id=old_id) THEN RAISE EXCEPTION 'backup ownership was not transferred'; END IF;
  PERFORM public.friends_set_search_name(new_id,token,'Spelare 9999',false);
  IF NOT EXISTS(SELECT 1 FROM public.friend_devices d WHERE d.id=new_id AND d.name=prefix AND d.name_is_custom) THEN RAISE EXCEPTION 'background sync overwrote custom friend name'; END IF;
  PERFORM public.monthly_board(new_id,token,'2026-12','SE','join','Spelare 9999','ios','[]'::jsonb);
  IF NOT EXISTS(SELECT 1 FROM public.monthly_players WHERE device_id=new_id AND name=prefix AND enabled) THEN RAISE EXCEPTION 'custom name was overwritten by generated name'; END IF;
  BEGIN PERFORM public.game_backup(old_id,token,code,fixture_snapshot,'ios'); RAISE EXCEPTION 'old credential still works'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.game_backup(new_id,repeat('d',64),code,fixture_snapshot,'ios'); RAISE EXCEPTION 'wrong new credential accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.game_backup(new_id,token,code,fixture_snapshot,'web'); RAISE EXCEPTION 'web backup accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.game_backup_read(new_id,repeat('d',64),'ios'); RAISE EXCEPTION 'wrong read credential accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.game_backup_read(new_id,token,'web'); RAISE EXCEPTION 'web backup read accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback successful test fixtures';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END $$;

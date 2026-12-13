-- Rollback-only regression check: never touches an existing player.
BEGIN;
DO $$
DECLARE device uuid:=gen_random_uuid(); target uuid:=gen_random_uuid(); token text:=repeat('c',64); code text:=upper(encode(gen_random_bytes(12),'hex')); snapshot jsonb;
BEGIN
 PERFORM public.game_backup(device,token,code,jsonb_build_object('version',1,'rounds','{}'::jsonb,'settings','{}'::jsonb,'mini',jsonb_build_object('2026-12-13',jsonb_build_object('finished',true,'marker','completed'))),'ios');
 PERFORM public.game_backup(device,token,code,jsonb_build_object('version',1,'rounds','{}'::jsonb,'settings','{}'::jsonb),'ios');
 SELECT b.snapshot INTO snapshot FROM public.game_backups b WHERE b.device_id=device;
 IF snapshot->'mini'->'2026-12-13'->>'marker' IS DISTINCT FROM 'completed' THEN RAISE EXCEPTION 'old client erased mini'; END IF;
 PERFORM public.game_backup(device,token,code,jsonb_build_object('version',1,'rounds','{}'::jsonb,'settings','{}'::jsonb,'mini',jsonb_build_object('2026-12-13',jsonb_build_object('finished',false,'marker','stale'))),'ios');
 SELECT b.snapshot INTO snapshot FROM public.game_backups b WHERE b.device_id=device;
 IF snapshot->'mini'->'2026-12-13'->>'marker' IS DISTINCT FROM 'completed' THEN RAISE EXCEPTION 'stale client erased completion'; END IF;
 PERFORM public.friends_action(target,token,'list');
 snapshot:=public.game_restore(target,token,code,'ios');
 IF snapshot->'save'->'mini'->'2026-12-13'->>'marker' IS DISTINCT FROM 'completed' THEN RAISE EXCEPTION 'restore omitted mini'; END IF;
 IF NOT public.word_record_ad_diagnostic(target,token,'mini:'||current_date::text,'shown','none','ios',true,now()) THEN RAISE EXCEPTION 'mini diagnostic missing'; END IF;
END $$;
ROLLBACK;

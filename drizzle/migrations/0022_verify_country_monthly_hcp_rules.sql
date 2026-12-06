GRANT EXECUTE ON FUNCTION public.monthly_hcp_percentile(numeric,numeric[]) TO service_role;
DO $$
DECLARE own_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); disabled_id uuid:=gen_random_uuid(); web_id uuid:=gen_random_uuid(); old_id uuid:=gen_random_uuid(); token text:=repeat('a',64); result jsonb; test_day date:=current_date; month_key text:=to_char(current_date,'YYYY-MM');
BEGIN
 IF public.monthly_hcp_percentile(-2,ARRAY[-3,-1,0]::numeric[]) IS DISTINCT FROM 67 THEN RAISE EXCEPTION 'lower HCP calculation failed'; END IF;
 IF public.monthly_hcp_percentile(-2,ARRAY[-2,-2,0]::numeric[]) IS DISTINCT FROM 33 THEN RAISE EXCEPTION 'tie calculation failed'; END IF;
 IF public.monthly_hcp_percentile(-2,ARRAY[]::numeric[]) IS NOT NULL THEN RAISE EXCEPTION 'solo calculation failed'; END IF;
 IF public.monthly_hcp_percentile(NULL,ARRAY[-2]::numeric[]) IS NOT NULL THEN RAISE EXCEPTION 'missing own average failed'; END IF;
 BEGIN
  PERFORM public.monthly_board(own_id,token,month_key,'QX','join','Test '||left(own_id::text,8),'ios',jsonb_build_array(jsonb_build_object('day',test_day,'slot',0,'score',-2)));
  result:=public.country_monthly_rank(own_id,token,month_key,'QX','ios');
  IF result->>'betterThan' IS NOT NULL OR (result->>'players')::integer<>0 THEN RAISE EXCEPTION 'solo RPC failed'; END IF;
  PERFORM public.monthly_board(other_id,token,month_key,'QX','join','Test '||left(other_id::text,8),'android',jsonb_build_array(jsonb_build_object('day',test_day,'slot',0,'score',-2)));
  PERFORM public.monthly_board(disabled_id,token,month_key,'QX','join','Test '||left(disabled_id::text,8),'ios',jsonb_build_array(jsonb_build_object('day',test_day,'slot',0,'score',3)));
  PERFORM public.monthly_board(disabled_id,token,month_key,'QX','leave','','ios');
  PERFORM public.friends_action(web_id,token,'list');
  INSERT INTO public.monthly_players(device_id,name,country,enabled,platform) VALUES(web_id,'Test web','QX',true,'web');
  INSERT INTO public.monthly_rounds(device_id,day,slot,score) VALUES(web_id,test_day,0,3);
  PERFORM public.monthly_board(old_id,token,month_key,'QX','join','Test '||left(old_id::text,8),'ios',jsonb_build_array(jsonb_build_object('day',(date_trunc('month',test_day)-interval '1 day')::date,'slot',0,'score',3)));
  result:=public.country_monthly_rank(own_id,token,month_key,'QX','ios');
  IF (result->>'players')::integer<>1 OR (result->>'betterThan')::integer<>0 THEN RAISE EXCEPTION 'tie, month or population RPC failed'; END IF;
  result:=public.country_monthly_rank(disabled_id,token,month_key,'QX','ios');
  IF result->>'betterThan' IS NOT NULL OR EXISTS(SELECT 1 FROM public.monthly_players WHERE device_id=disabled_id AND enabled) THEN RAISE EXCEPTION 'hidden participant re-enabled'; END IF;
  BEGIN
   PERFORM public.country_monthly_rank(own_id,repeat('b',64),month_key,'QX','ios');
   RAISE EXCEPTION 'invalid capability accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback test fixtures';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END $$;
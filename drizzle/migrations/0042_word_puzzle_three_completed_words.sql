DO $migration$
DECLARE signature text; definition text; updated text;
BEGIN
 FOREACH signature IN ARRAY ARRAY[
 'public.monthly_board(uuid,text,text,text,text,text,text,jsonb)',
 'public.global_monthly_board(uuid,text,text,text,text,text,text,jsonb,date)',
 'public.friends_monthly_board(uuid,text,text,date)',
 'public.country_monthly_rank(uuid,text,text,text,text,jsonb)'
 ] LOOP
  definition := pg_get_functiondef(signature::regprocedure);
  IF position('HAVING count(*) >= 3' IN definition)>0 THEN CONTINUE; END IF;
  IF signature LIKE 'public.monthly_board(%' THEN
   updated := replace(definition,'GROUP BY p.device_id,p.name), ranked','GROUP BY p.device_id,p.name HAVING count(*) >= 3), ranked');
  ELSIF signature LIKE 'public.global_monthly_board(%' THEN
   updated := replace(definition,'GROUP BY p.device_id,p.name,p.country), ranked','GROUP BY p.device_id,p.name,p.country HAVING count(*) >= 3), ranked');
  ELSIF signature LIKE 'public.friends_monthly_board(%' THEN
   updated := replace(definition,'GROUP BY p.device_id,p.name,p.country','GROUP BY p.device_id,p.name,p.country HAVING count(*) >= 3');
  ELSE
   updated := replace(definition,'GROUP BY p.device_id','GROUP BY p.device_id HAVING count(*) >= 3');
  END IF;
  IF updated=definition OR position('HAVING count(*) >= 3' IN updated)=0 THEN
   RAISE EXCEPTION 'Could not apply qualification to %',signature;
  END IF;
  EXECUTE updated;
 END LOOP;
END $migration$;
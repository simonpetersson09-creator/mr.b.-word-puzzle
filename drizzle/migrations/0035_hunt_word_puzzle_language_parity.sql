CREATE OR REPLACE FUNCTION public.hunt_language_supported(p_language text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public, pg_catalog AS $$ SELECT coalesce(p_language = ANY (ARRAY['sv','en','no','da','fi','es','fr','it','de','nl','ca','ro','tr','pl','cs','sk','sl','hr','hu','pt','pt-BR','id','ms','vi','el','ru','uk','ja','ko','hi','bn','ta']), false) $$;
REVOKE ALL ON FUNCTION public.hunt_language_supported(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hunt_language_supported(text) TO anon, authenticated, service_role;
DO $$
DECLARE board_definition text; submit_definition text;
BEGIN
 board_definition := pg_get_functiondef('public.hunt_language_monthly_board(uuid,text,text,date,text,text)'::regprocedure);
 IF strpos(board_definition, 'p_language NOT IN (''sv'',''en'',''no'',''da'',''fi'',''de'',''fr'',''es'',''nl'',''it'',''pt'')') = 0 THEN RAISE EXCEPTION 'Unexpected hunt board language validation'; END IF;
 board_definition := replace(board_definition, 'p_language NOT IN (''sv'',''en'',''no'',''da'',''fi'',''de'',''fr'',''es'',''nl'',''it'',''pt'')', 'NOT public.hunt_language_supported(p_language)');
 EXECUTE board_definition;
 submit_definition := pg_get_functiondef('public.hunt_submit(uuid,text,text,jsonb)'::regprocedure);
 IF strpos(submit_definition, 'coalesce(item->>''language'','''') !~ ''^[a-z]{2,3}$''') = 0 THEN RAISE EXCEPTION 'Unexpected hunt submit language validation'; END IF;
 submit_definition := replace(submit_definition, 'coalesce(item->>''language'','''') !~ ''^[a-z]{2,3}$''', 'NOT public.hunt_language_supported(item->>''language'')');
 EXECUTE submit_definition;
END $$;
COMMENT ON FUNCTION public.hunt_language_supported(text) IS 'Ordjakt and Word Puzzle share 32 playable languages; UI-only languages remain unsupported. Existing capability checks and first-result rules are unchanged.';
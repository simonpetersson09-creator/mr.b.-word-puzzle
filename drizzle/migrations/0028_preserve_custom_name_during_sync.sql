CREATE OR REPLACE FUNCTION public.friends_set_search_name(p_device uuid,p_token text,p_name text,p_custom boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE output jsonb; existing_name text; existing_custom boolean;
BEGIN
 IF p_custom IS NULL THEN RAISE EXCEPTION 'invalid name choice'; END IF;
 SELECT d.name,d.name_is_custom INTO existing_name,existing_custom FROM public.friend_devices d WHERE d.id=p_device;
 IF existing_custom AND NOT p_custom THEN
  output:=public.friends_daily_action(p_device,p_token,'name',existing_name);
  UPDATE public.friend_devices SET name_is_custom=true WHERE id=p_device;
 ELSE
  output:=public.friends_daily_action(p_device,p_token,'name',p_name);
  UPDATE public.friend_devices SET name_is_custom=p_custom WHERE id=p_device;
 END IF;
 RETURN output;
END $$;
REVOKE ALL ON FUNCTION public.friends_set_search_name(uuid,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.friends_set_search_name(uuid,text,text,boolean) TO anon,authenticated,service_role;
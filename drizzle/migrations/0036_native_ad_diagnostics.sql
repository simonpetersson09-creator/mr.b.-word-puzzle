CREATE TABLE public.word_ad_diagnostics (
 device_id uuid NOT NULL REFERENCES public.word_ad_devices(device_id),
 round_id text NOT NULL CHECK(round_id ~ '^(hunt:)?\d{4}-\d{2}-\d{2}(:[23])?$'),
 event text NOT NULL CHECK(event IN ('load_started','loaded','load_failed','show_requested','shown','show_failed','skipped','dismissed')),
 reason text NOT NULL CHECK(reason IN ('none','not_eligible','consent_error','no_fill','network','timeout','internal','unknown','loading','not_ready','expired','wrong_round','consent_changed','unavailable')),
 platform text NOT NULL CHECK(platform IN ('ios','android')),
 is_test boolean NOT NULL,
 occurred_at timestamptz NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(device_id,round_id,event)
);
GRANT ALL ON public.word_ad_diagnostics TO service_role;
ALTER TABLE public.word_ad_diagnostics ENABLE ROW LEVEL SECURITY;
CREATE INDEX word_ad_diagnostics_date ON public.word_ad_diagnostics(occurred_at);
CREATE OR REPLACE FUNCTION public.word_record_ad_diagnostic(p_device uuid,p_token text,p_round text,p_event text,p_reason text,p_platform text,p_test boolean,p_occurred_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE h bytea; stored bytea; d date;
BEGIN
 IF p_device IS NULL OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' OR p_round IS NULL OR p_round !~ '^(hunt:)?\d{4}-\d{2}-\d{2}(:[23])?$' OR p_event IS NULL OR p_event NOT IN ('load_started','loaded','load_failed','show_requested','shown','show_failed','skipped','dismissed') OR p_reason IS NULL OR p_reason NOT IN ('none','not_eligible','consent_error','no_fill','network','timeout','internal','unknown','loading','not_ready','expired','wrong_round','consent_changed','unavailable') OR p_platform IS NULL OR p_platform NOT IN ('ios','android') OR p_test IS NULL OR p_occurred_at IS NULL THEN RAISE EXCEPTION 'invalid diagnostic'; END IF;
 d:=left(regexp_replace(p_round,'^hunt:',''),10)::date;
 IF p_occurred_at>now()+interval '5 minutes' OR p_occurred_at<now()-interval '30 days' OR d>(p_occurred_at AT TIME ZONE 'UTC')::date+1 OR d<(p_occurred_at AT TIME ZONE 'UTC')::date-2 THEN RAISE EXCEPTION 'invalid diagnostic date'; END IF;
 h:=sha256(convert_to(p_token,'UTF8'));
 INSERT INTO public.word_ad_devices(device_id,token_hash) VALUES(p_device,h) ON CONFLICT DO NOTHING;
 SELECT token_hash INTO stored FROM public.word_ad_devices WHERE device_id=p_device FOR UPDATE;
 IF stored IS DISTINCT FROM h THEN RAISE EXCEPTION 'invalid credential' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.word_ad_diagnostics WHERE device_id=p_device AND round_id=p_round AND event=p_event) THEN RETURN true; END IF;
 IF (SELECT count(*) FROM public.word_ad_diagnostics WHERE device_id=p_device AND received_at>=date_trunc('day',now()))>=1000 THEN RAISE EXCEPTION 'diagnostic limit'; END IF;
 INSERT INTO public.word_ad_diagnostics(device_id,round_id,event,reason,platform,is_test,occurred_at) VALUES(p_device,p_round,p_event,p_reason,p_platform,p_test,p_occurred_at);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.word_record_ad_diagnostic(uuid,text,text,text,text,text,boolean,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.word_record_ad_diagnostic(uuid,text,text,text,text,text,boolean,timestamptz) TO anon,authenticated,service_role;
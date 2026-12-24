CREATE TABLE public.exams (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 exam_type text NOT NULL CHECK (exam_type IN ('TYT','AYT')),
 exam_date date NOT NULL,
 publisher text NOT NULL CHECK (char_length(publisher) BETWEEN 1 AND 100),
 scores jsonb NOT NULL,
 total_net numeric(6,2) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.exams TO anon, authenticated;
GRANT ALL ON public.exams TO service_role;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public exam reading" ON public.exams FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX exams_type_date_id_idx ON public.exams (exam_type, exam_date, id);
CREATE FUNCTION public.exam_summary(p_type text) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT jsonb_build_object('count',count(*),'average',coalesce(round(avg(total_net),2),0),'best',coalesce(max(total_net),0)) FROM public.exams WHERE exam_type=p_type;
$$;
REVOKE EXECUTE ON FUNCTION public.exam_summary(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.exam_summary(text) TO anon, authenticated, service_role;
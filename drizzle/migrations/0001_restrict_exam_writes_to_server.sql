REVOKE ALL ON public.exams FROM anon, authenticated;
GRANT SELECT ON public.exams TO anon, authenticated;
GRANT ALL ON public.exams TO service_role;
ALTER TABLE public.exams DROP CONSTRAINT IF EXISTS exams_grade_subject_term_key;
ALTER TABLE public.exams ADD CONSTRAINT exams_owner_grade_subject_term_key UNIQUE (created_by, grade, subject, term);

DROP POLICY IF EXISTS "Authenticated users can insert exams" ON public.exams;
DROP POLICY IF EXISTS "Creators can update their exams" ON public.exams;
REVOKE ALL ON public.exams FROM anon;
REVOKE INSERT, UPDATE ON public.exams FROM authenticated;
GRANT SELECT, DELETE ON public.exams TO authenticated;
GRANT ALL ON public.exams TO service_role;

DROP POLICY IF EXISTS "Owners can insert attempts" ON public.exam_attempts;
REVOKE ALL ON public.exam_attempts FROM anon;
REVOKE INSERT, UPDATE ON public.exam_attempts FROM authenticated;
GRANT SELECT, DELETE ON public.exam_attempts TO authenticated;
GRANT ALL ON public.exam_attempts TO service_role;

DROP POLICY IF EXISTS "Anyone can read scheme references" ON public.scheme_references;
DROP POLICY IF EXISTS "Authenticated users can read scheme references" ON public.scheme_references;
REVOKE ALL ON public.scheme_references FROM anon, authenticated;
GRANT ALL ON public.scheme_references TO service_role;
DROP POLICY IF EXISTS "Anyone can read scheme references" ON public.scheme_references;
CREATE POLICY "Authenticated users can read scheme references"
ON public.scheme_references
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON TABLE public.scheme_references FROM anon;
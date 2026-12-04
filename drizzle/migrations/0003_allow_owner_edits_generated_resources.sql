GRANT UPDATE ON TABLE public.generated_resources TO authenticated;

CREATE POLICY "Users can update own resources"
ON public.generated_resources
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
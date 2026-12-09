CREATE TABLE public.teacher_pedagogical_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_field text NOT NULL CHECK (target_field IN ('assessment', 'learning_outcomes', 'learning_experiences', 'learning_resources', 'key_inquiry_question', 'general')),
  directive text NOT NULL CHECK (char_length(btrim(directive)) BETWEEN 1 AND 3000),
  source_feedback text NOT NULL CHECK (char_length(btrim(source_feedback)) BETWEEN 1 AND 2000),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_pedagogical_memory TO authenticated;
GRANT ALL ON public.teacher_pedagogical_memory TO service_role;
ALTER TABLE public.teacher_pedagogical_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage their own pedagogical memory"
  ON public.teacher_pedagogical_memory
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
CREATE INDEX teacher_pedagogical_memory_user_active_created_idx
  ON public.teacher_pedagogical_memory (user_id, is_active, created_at DESC);
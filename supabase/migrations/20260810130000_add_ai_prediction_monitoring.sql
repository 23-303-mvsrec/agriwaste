CREATE TABLE IF NOT EXISTS public.ai_prediction_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prediction_type TEXT NOT NULL CHECK (prediction_type IN ('residue_identification', 'burning_risk', 'reuse_recommendation')),
  prediction JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence NUMERIC CHECK (confidence >= 0 AND confidence <= 100),
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  model_version TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'reviewed')),
  review_outcome TEXT CHECK (review_outcome IN ('correct', 'incorrect', 'needs_correction')),
  reviewer_id UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_prediction_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can insert own AI logs" ON public.ai_prediction_logs;
CREATE POLICY "Users can insert own AI logs" ON public.ai_prediction_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own AI logs" ON public.ai_prediction_logs;
CREATE POLICY "Users can view own AI logs" ON public.ai_prediction_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view AI logs" ON public.ai_prediction_logs;
CREATE POLICY "Admins can view AI logs" ON public.ai_prediction_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can review AI logs" ON public.ai_prediction_logs;
CREATE POLICY "Admins can review AI logs" ON public.ai_prediction_logs FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

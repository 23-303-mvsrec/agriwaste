-- Carbon-credit decisions are independent from collection and farming operations.
-- The platform Admin is the single designated carbon verifier.

DROP POLICY IF EXISTS "Allow authenticated users to read carbon credits" ON public.carbon_credit_records;
DROP POLICY IF EXISTS "Allow users to insert/update carbon credits" ON public.carbon_credit_records;
DROP POLICY IF EXISTS "Allow authenticated users to read credit audit logs" ON public.carbon_credit_audit_logs;
DROP POLICY IF EXISTS "Allow authenticated users to insert credit audit logs" ON public.carbon_credit_audit_logs;

CREATE POLICY "Users can view their carbon credit records"
  ON public.carbon_credit_records
  FOR SELECT
  TO authenticated
  USING (
    farmer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.transactions t
      WHERE t.id = carbon_credit_records.transaction_id AND t.industry_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE POLICY "Admin is the sole carbon credit verifier"
  ON public.carbon_credit_records
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users can view relevant carbon audit logs"
  ON public.carbon_credit_audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.carbon_credit_records c
      WHERE c.id = carbon_credit_audit_logs.credit_id
        AND (
          c.farmer_id = auth.uid()
          OR public.has_role(auth.uid(), 'admin'::public.app_role)
          OR EXISTS (SELECT 1 FROM public.transactions t WHERE t.id = c.transaction_id AND t.industry_id = auth.uid())
        )
    )
  );

CREATE POLICY "Admin can write carbon audit logs"
  ON public.carbon_credit_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.carbon_credit_records
  ADD CONSTRAINT carbon_credit_records_transaction_id_key UNIQUE (transaction_id);

CREATE OR REPLACE FUNCTION public.create_carbon_credit_for_completed_collection()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  farmer_profile public.profiles%ROWTYPE;
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    SELECT * INTO farmer_profile FROM public.profiles WHERE user_id = NEW.farmer_id;

    INSERT INTO public.carbon_credit_records (
      transaction_id, farmer_id, farmer_name, village, crop_type, quantity_tons,
      co2_saved_kg, status, batch_number
    ) VALUES (
      NEW.id, NEW.farmer_id, COALESCE(farmer_profile.name, 'Farmer'),
      COALESCE(farmer_profile.village, 'Not recorded'), NEW.crop_type, NEW.quantity,
      COALESCE(NEW.carbon_saved, NEW.quantity * 1500), 'pending_verification',
      'CC-' || to_char(CURRENT_DATE, 'YYYYMMDD') || '-' || upper(substr(NEW.id::text, 1, 8))
    ) ON CONFLICT (transaction_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS create_carbon_credit_after_collection ON public.transactions;
CREATE TRIGGER create_carbon_credit_after_collection
  AFTER UPDATE OF status ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.create_carbon_credit_for_completed_collection();

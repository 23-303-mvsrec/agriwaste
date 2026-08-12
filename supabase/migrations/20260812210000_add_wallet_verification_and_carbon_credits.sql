-- Migration: Add Real Cardano Wallet Verification & Carbon Credit Tables
-- Filename: 20260812210000_add_wallet_verification_and_carbon_credits.sql

-- 1. Wallet Verification Challenges Table
CREATE TABLE IF NOT EXISTS public.wallet_verification_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  wallet_address TEXT NOT NULL,
  nonce TEXT UNIQUE NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT false
);

ALTER TABLE public.wallet_verification_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to read/insert their verification challenges"
  ON public.wallet_verification_challenges
  FOR ALL
  USING (auth.uid() = user_id OR auth.role() = 'service_role')
  WITH CHECK (auth.uid() = user_id OR auth.role() = 'service_role');

-- 2. Wallet Verification Sessions Table
CREATE TABLE IF NOT EXISTS public.wallet_verification_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  wallet_address TEXT NOT NULL,
  stake_address TEXT,
  nonce TEXT NOT NULL,
  signature TEXT NOT NULL,
  verified_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.wallet_verification_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to read/insert their verification sessions"
  ON public.wallet_verification_sessions
  FOR ALL
  USING (auth.uid() = user_id OR auth.role() = 'service_role')
  WITH CHECK (auth.uid() = user_id OR auth.role() = 'service_role');

-- 3. Carbon Credit Records Table
CREATE TABLE IF NOT EXISTS public.carbon_credit_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL,
  farmer_name TEXT NOT NULL,
  village TEXT DEFAULT 'Tukkuguda',
  crop_type TEXT NOT NULL,
  quantity_tons NUMERIC NOT NULL,
  co2_saved_kg NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('draft', 'pending_verification', 'issued', 'verified', 'retired', 'revoked')),
  policy_id TEXT DEFAULT 'b8918237e1903bc189100091845f912a78129034',
  batch_number TEXT NOT NULL,
  issuance_date TIMESTAMPTZ DEFAULT now(),
  expiry_date TIMESTAMPTZ,
  approver_id UUID,
  approved_at TIMESTAMPTZ,
  approval_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.carbon_credit_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read carbon credits"
  ON public.carbon_credit_records
  FOR SELECT
  USING (true);

CREATE POLICY "Allow users to insert/update carbon credits"
  ON public.carbon_credit_records
  FOR ALL
  USING (auth.uid() = farmer_id OR auth.role() = 'service_role' OR EXISTS (
    SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('admin', 'ngo', 'panchayat', 'industry')
  ))
  WITH CHECK (auth.uid() = farmer_id OR auth.role() = 'service_role' OR EXISTS (
    SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('admin', 'ngo', 'panchayat', 'industry')
  ));

-- 4. Carbon Credit Audit Logs Table
CREATE TABLE IF NOT EXISTS public.carbon_credit_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id UUID REFERENCES public.carbon_credit_records(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  performed_by UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.carbon_credit_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read credit audit logs"
  ON public.carbon_credit_audit_logs
  FOR SELECT
  USING (true);

CREATE POLICY "Allow authenticated users to insert credit audit logs"
  ON public.carbon_credit_audit_logs
  FOR INSERT
  WITH CHECK (true);

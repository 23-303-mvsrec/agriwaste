-- ============================================================
-- AGRICONNECT AI / NIRDHOOM — CONSOLIDATED MASTER SUPABASE SCHEMA & SEED
-- Execute this single script in your new Supabase SQL Editor!
-- It recreates all tables, functions, triggers AND migrates all 6 demo accounts & data!
-- ============================================================

-- 1. EXTENSIONS & ENUMS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('farmer', 'industry', 'ngo', 'panchayat', 'admin');
  END IF;
END
$$;

-- 2. CORE TABLES

-- Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  name text,
  email text,
  phone text,
  village text,
  address text,
  land_size numeric,
  company_name text,
  industry_type text,
  monthly_requirement numeric,
  price_offered_per_ton numeric,
  lat numeric,
  lng numeric,
  approved boolean DEFAULT true,
  credit_score integer DEFAULT 650,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS industry_type text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS monthly_requirement numeric;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS price_offered_per_ton numeric;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS credit_score integer DEFAULT 650;

-- User Roles Table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Residue Listings Table
CREATE TABLE IF NOT EXISTS public.residue_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL,
  crop_type text NOT NULL,
  quantity numeric NOT NULL,
  price_per_ton numeric DEFAULT 0,
  base_price_per_ton numeric,
  adjusted_price_per_ton numeric,
  total_value numeric NOT NULL,
  location jsonb,
  address text,
  image_url text,
  status text DEFAULT 'available',
  moisture numeric,
  moisture_level numeric,
  quality_grade text,
  ai_confidence numeric,
  lat numeric,
  lng numeric,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS price_per_ton numeric DEFAULT 0;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS base_price_per_ton numeric;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS adjusted_price_per_ton numeric;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS moisture numeric;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS moisture_level numeric;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS lat numeric;
ALTER TABLE public.residue_listings ADD COLUMN IF NOT EXISTS lng numeric;

-- Transactions Table
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid,
  farmer_id uuid NOT NULL,
  industry_id uuid NOT NULL,
  crop_type text NOT NULL,
  quantity numeric NOT NULL,
  price_per_ton numeric NOT NULL,
  total_value numeric NOT NULL,
  transport_distance numeric DEFAULT 0,
  transport_cost numeric DEFAULT 0,
  net_profit numeric DEFAULT 0,
  cluster_eligible boolean DEFAULT false,
  transport_savings numeric DEFAULT 0,
  carbon_saved numeric DEFAULT 0,
  credit_points numeric DEFAULT 0,
  status text DEFAULT 'pending',
  pickup_date text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  type text DEFAULT 'info',
  created_at timestamptz DEFAULT now()
);

-- AI Prediction Logs
CREATE TABLE IF NOT EXISTS public.ai_prediction_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  prediction_type text NOT NULL,
  prediction jsonb NOT NULL,
  confidence numeric,
  context jsonb,
  status text DEFAULT 'pending_review',
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- User Stats (Gamification)
CREATE TABLE IF NOT EXISTS public.user_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  total_points numeric DEFAULT 0,
  total_co2_saved numeric DEFAULT 0,
  total_transactions integer DEFAULT 0,
  current_streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  last_activity_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Complaints Table
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complainant_id uuid NOT NULL,
  transaction_id uuid,
  reported_user_id uuid,
  reason text NOT NULL,
  details text,
  resolution text,
  points_deducted numeric DEFAULT 0,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- Fraud Reports Table
CREATE TABLE IF NOT EXISTS public.fraud_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL,
  reported_user_id uuid NOT NULL,
  reason text NOT NULL,
  details text,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- NGO Campaigns Table
CREATE TABLE IF NOT EXISTS public.ngo_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ngo_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  target_villages text[] DEFAULT '{}',
  start_date date,
  end_date date,
  target_farmers integer DEFAULT 0,
  target_tons numeric DEFAULT 0,
  status text DEFAULT 'planned',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Panchayat Collection Drives
CREATE TABLE IF NOT EXISTS public.panchayat_collection_drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL,
  name text NOT NULL,
  village text NOT NULL,
  scheduled_date date,
  target_tons numeric DEFAULT 0,
  collected_tons numeric DEFAULT 0,
  notes text,
  status text DEFAULT 'planned',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.panchayat_collection_drives ADD COLUMN IF NOT EXISTS collected_tons numeric DEFAULT 0;

-- Panchayat Awareness Programs
CREATE TABLE IF NOT EXISTS public.panchayat_awareness_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL,
  title text NOT NULL,
  village text NOT NULL,
  program_date date,
  attendees integer DEFAULT 0,
  notes text,
  status text DEFAULT 'planned',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.panchayat_awareness_programs ADD COLUMN IF NOT EXISTS status text DEFAULT 'planned';

-- Burning Incidents Table
CREATE TABLE IF NOT EXISTS public.burning_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL,
  village text NOT NULL,
  severity text DEFAULT 'medium',
  incident_date date DEFAULT CURRENT_DATE,
  status text DEFAULT 'open',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- DISABLE ROW LEVEL SECURITY (for hackathon execution ease)
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.residue_listings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prediction_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.fraud_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ngo_campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.panchayat_collection_drives DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.panchayat_awareness_programs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.burning_incidents DISABLE ROW LEVEL SECURITY;

-- 3. HELPER FUNCTIONS & TRIGGERS

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role::text FROM public.user_roles WHERE user_id = _user_id LIMIT 1;
$$;

-- Update User Stats Trigger Function (Cleaned up, no inner UPDATE)
CREATE OR REPLACE FUNCTION public.update_user_stats_on_complete()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  farmer_points numeric;
  industry_points numeric;
  co2_amount numeric;
  today date := CURRENT_DATE;
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    farmer_points := NEW.quantity * 8;
    industry_points := NEW.quantity * 5;
    co2_amount := NEW.quantity * 1500;

    INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
    VALUES (NEW.farmer_id, farmer_points, co2_amount, 1, 1, 1, today)
    ON CONFLICT (user_id) DO UPDATE SET
      total_points = user_stats.total_points + farmer_points,
      total_co2_saved = user_stats.total_co2_saved + co2_amount,
      total_transactions = user_stats.total_transactions + 1,
      last_activity_date = today,
      updated_at = now();

    INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
    VALUES (NEW.industry_id, industry_points, co2_amount, 1, 1, 1, today)
    ON CONFLICT (user_id) DO UPDATE SET
      total_points = user_stats.total_points + industry_points,
      total_co2_saved = user_stats.total_co2_saved + co2_amount,
      total_transactions = user_stats.total_transactions + 1,
      last_activity_date = today,
      updated_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_stats_on_complete ON public.transactions;
CREATE TRIGGER trg_update_stats_on_complete
  AFTER UPDATE OF status ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_user_stats_on_complete();

-- Validate Procurement Transaction Trigger Function
CREATE OR REPLACE FUNCTION public.validate_procurement_transaction()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      NEW.status := 'pending';
    END IF;
    NEW.carbon_saved := NEW.quantity * 1500;
    NEW.credit_points := NEW.quantity * 8;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
      NEW.carbon_saved := NEW.quantity * 1500;
      NEW.credit_points := NEW.quantity * 8;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_procurement_transaction ON public.transactions;
CREATE TRIGGER validate_procurement_transaction
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.validate_procurement_transaction();

-- Sync Listing Status Trigger Function
CREATE OR REPLACE FUNCTION public.sync_listing_procurement_status()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  active_request_exists BOOLEAN;
BEGIN
  IF NEW.listing_id IS NULL THEN RETURN NEW; END IF;

  IF NEW.status = 'completed' THEN
    UPDATE public.residue_listings SET status = 'completed' WHERE id = NEW.listing_id;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.transactions
      WHERE listing_id = NEW.listing_id AND status IN ('pending', 'accepted', 'scheduled', 'collected')
    ) INTO active_request_exists;

    UPDATE public.residue_listings
    SET status = CASE WHEN active_request_exists THEN 'pending' ELSE 'available' END
    WHERE id = NEW.listing_id AND status <> 'completed';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_listing_procurement_status ON public.transactions;
CREATE TRIGGER sync_listing_procurement_status
  AFTER INSERT OR UPDATE OF status ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_listing_procurement_status();

-- 4. NGO & PANCHAYAT INTELLIGENCE RPCs

CREATE OR REPLACE FUNCTION public.get_ngo_village_intelligence()
RETURNS TABLE (
  village text,
  farmers bigint,
  active_farmers bigint,
  adopted_farmers bigint,
  residue_available numeric,
  completed_tons numeric,
  co2_avoided numeric,
  burning_risk numeric,
  latest_activity timestamptz,
  crop_types text[],
  residue_submissions bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  WITH village_farmers AS (
    SELECT p.village, COUNT(DISTINCT p.user_id) AS total_farmers
    FROM public.profiles p WHERE p.village IS NOT NULL AND p.village <> '' GROUP BY p.village
  ),
  village_listings AS (
    SELECT p.village,
      COUNT(DISTINCT rl.farmer_id) AS active_farmers,
      COUNT(rl.id) AS residue_submissions,
      COALESCE(SUM(CASE WHEN rl.status IN ('available', 'pending') THEN rl.quantity ELSE 0 END), 0) AS residue_available,
      MAX(rl.created_at) AS max_listing_date,
      array_remove(array_agg(DISTINCT rl.crop_type), NULL) AS crop_types
    FROM public.profiles p JOIN public.residue_listings rl ON p.user_id = rl.farmer_id
    WHERE p.village IS NOT NULL AND p.village <> '' GROUP BY p.village
  ),
  village_tx AS (
    SELECT p.village,
      COUNT(DISTINCT t.farmer_id) AS adopted_farmers,
      COALESCE(SUM(CASE WHEN t.status = 'completed' THEN t.quantity ELSE 0 END), 0) AS completed_tons,
      COALESCE(SUM(CASE WHEN t.status = 'completed' THEN t.carbon_saved ELSE 0 END), 0) / 1000.0 AS co2_avoided,
      MAX(t.created_at) AS max_tx_date
    FROM public.profiles p JOIN public.transactions t ON p.user_id = t.farmer_id
    WHERE p.village IS NOT NULL AND p.village <> '' GROUP BY p.village
  )
  SELECT
    vf.village,
    vf.total_farmers AS farmers,
    COALESCE(vl.active_farmers, 0) AS active_farmers,
    COALESCE(vt.adopted_farmers, 0) AS adopted_farmers,
    COALESCE(vl.residue_available, 0) AS residue_available,
    COALESCE(vt.completed_tons, 0) AS completed_tons,
    COALESCE(vt.co2_avoided, 0) AS co2_avoided,
    ROUND(GREATEST(15.0, LEAST(95.0,
      40.0 + (COALESCE(vl.residue_available, 0) * 1.2) - (COALESCE(vt.completed_tons, 0) * 0.8)
    ))::numeric, 1) AS burning_risk,
    GREATEST(vl.max_listing_date, vt.max_tx_date) AS latest_activity,
    COALESCE(vl.crop_types, ARRAY[]::text[]) AS crop_types,
    COALESCE(vl.residue_submissions, 0) AS residue_submissions
  FROM village_farmers vf
  LEFT JOIN village_listings vl ON vf.village = vl.village
  LEFT JOIN village_tx vt ON vf.village = vt.village;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_panchayat_village_operations()
RETURNS TABLE (
  village text,
  farmers bigint,
  active_farmers bigint,
  residue_available numeric,
  completed_tons numeric,
  co2_avoided numeric,
  burning_risk numeric,
  latest_activity timestamptz,
  crop_types text[]
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY SELECT i.village, i.farmers, i.active_farmers, i.residue_available, i.completed_tons, i.co2_avoided, i.burning_risk, i.latest_activity, i.crop_types
  FROM public.get_ngo_village_intelligence() i;
END;
$$;

-- 5. MIGRATING ALL SEED ACCOUNTS AND DEMO DATA

DO $$
DECLARE
  v_farmer1_id uuid := '11111111-1111-4111-a111-111111111111';
  v_farmer2_id uuid := '22222222-2222-4222-a222-222222222222';
  v_panchayat_id uuid := '33333333-3333-4333-a333-333333333333';
  v_ngo_id uuid := '44444444-4444-4444-a444-444444444444';
  v_industry_id uuid := '55555555-5555-4555-a555-555555555555';
  v_admin_id uuid := '66666666-6666-4666-a666-666666666666';
  
  v_listing1_id uuid := 'a1111111-1111-4111-a111-111111111111';
  v_listing2_id uuid := 'a2222222-2222-4222-a222-222222222222';
  v_listing3_id uuid := 'a3333333-3333-4333-a333-333333333333';
  
  v_encrypted_password text := crypt('Pass123!', gen_salt('bf'));
BEGIN

  -- 5.1 AUTH ACCOUNTS (Password: Pass123!)
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role)
  VALUES
    (v_farmer1_id, '00000000-0000-0000-0000-000000000000', 'farmer.tukkuguda@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Ramesh Reddy","role":"farmer"}'::jsonb, now(), now(), 'authenticated', 'authenticated'),
    (v_farmer2_id, '00000000-0000-0000-0000-000000000000', 'farmer2.tukkuguda@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Srinivas Rao","role":"farmer"}'::jsonb, now(), now(), 'authenticated', 'authenticated'),
    (v_panchayat_id, '00000000-0000-0000-0000-000000000000', 'panchayat.tukkuguda@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Tukkuguda Gram Panchayat","role":"panchayat"}'::jsonb, now(), now(), 'authenticated', 'authenticated'),
    (v_ngo_id, '00000000-0000-0000-0000-000000000000', 'ngo.greenearth@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Green Earth Telangana Foundation","role":"ngo"}'::jsonb, now(), now(), 'authenticated', 'authenticated'),
    (v_industry_id, '00000000-0000-0000-0000-000000000000', 'industry.bioenergy@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Ranga Reddy BioPower Pvt Ltd","role":"industry"}'::jsonb, now(), now(), 'authenticated', 'authenticated'),
    (v_admin_id, '00000000-0000-0000-0000-000000000000', 'admin@agriconnect.com', v_encrypted_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"System Administrator","role":"admin"}'::jsonb, now(), now(), 'authenticated', 'authenticated')
  ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- 5.2 PROFILES
  INSERT INTO public.profiles (user_id, name, email, phone, village, land_size, lat, lng, address, approved, credit_score, company_name, industry_type, monthly_requirement, price_offered_per_ton)
  VALUES
    (v_farmer1_id, 'Ramesh Reddy', 'farmer.tukkuguda@agriconnect.com', '9848012345', 'Tukkuguda', 8.5, 17.2088, 78.4739, 'Main Road, Tukkuguda, Ranga Reddy, Telangana', true, 650, null, null, null, null),
    (v_farmer2_id, 'Srinivas Rao', 'farmer2.tukkuguda@agriconnect.com', '9848054321', 'Tukkuguda', 12.0, 17.2105, 78.4780, 'Near Bus Stand, Tukkuguda, Ranga Reddy, Telangana', true, 580, null, null, null, null),
    (v_panchayat_id, 'Tukkuguda Gram Panchayat', 'panchayat.tukkuguda@agriconnect.com', '04024001122', 'Tukkuguda', null, 17.2095, 78.4750, 'Gram Panchayat Office, Tukkuguda, Telangana', true, 720, null, null, null, null),
    (v_ngo_id, 'Green Earth Telangana Foundation', 'ngo.greenearth@agriconnect.com', '04023004455', 'Tukkuguda', null, 17.2150, 78.4800, 'Green Earth Office, Maheshwaram Road, Tukkuguda', true, 800, null, null, null, null),
    (v_industry_id, 'Ranga Reddy BioPower Pvt Ltd', 'industry.bioenergy@agriconnect.com', '04025008899', 'Tukkuguda', null, 17.2200, 78.4900, 'Industrial Park, Fab City Road, Tukkuguda, Telangana', true, 750, 'Ranga Reddy BioPower Pvt Ltd', 'Power Plant', 250, 2200),
    (v_admin_id, 'System Administrator', 'admin@agriconnect.com', '04020000000', 'Hyderabad', null, 17.3850, 78.4867, 'AgriConnect HQ, Hyderabad, Telangana', true, 900, null, null, null, null)
  ON CONFLICT (user_id) DO UPDATE SET
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    village = EXCLUDED.village,
    approved = true;

  -- 5.3 USER ROLES
  INSERT INTO public.user_roles (user_id, role)
  VALUES
    (v_farmer1_id, 'farmer'::public.app_role),
    (v_farmer2_id, 'farmer'::public.app_role),
    (v_panchayat_id, 'panchayat'::public.app_role),
    (v_ngo_id, 'ngo'::public.app_role),
    (v_industry_id, 'industry'::public.app_role),
    (v_admin_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  -- 5.4 RESIDUE LISTINGS
  INSERT INTO public.residue_listings (id, farmer_id, crop_type, quantity, price_per_ton, base_price_per_ton, adjusted_price_per_ton, total_value, moisture, moisture_level, quality_grade, ai_confidence, lat, lng, address, status)
  VALUES
    (v_listing1_id, v_farmer1_id, 'Paddy', 35.0, 2150, 2000, 2150, 75250, 11.5, 11.5, 'A', 96, 17.2088, 78.4739, 'Tukkuguda North Fields, Telangana', 'available'),
    (v_listing2_id, v_farmer2_id, 'Wheat', 50.0, 1950, 1850, 1950, 97500, 14.0, 14.0, 'B', 91, 17.2105, 78.4780, 'Tukkuguda East Farm, Telangana', 'pending'),
    (v_listing3_id, v_farmer1_id, 'Paddy', 20.0, 2200, 2000, 2200, 44000, 10.0, 10.0, 'A', 98, 17.2088, 78.4739, 'Tukkuguda South Farm, Telangana', 'completed')
  ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;

  -- 5.5 TRANSACTIONS (UUIDs must be valid hex: 0-9, a-f)
  INSERT INTO public.transactions (
    id, listing_id, farmer_id, industry_id, crop_type, quantity, price_per_ton, total_value,
    transport_distance, transport_cost, net_profit, cluster_eligible, transport_savings,
    carbon_saved, credit_points, status, pickup_date
  ) VALUES
    (
      'b1111111-1111-4111-a111-111111111111', v_listing2_id, v_farmer2_id, v_industry_id,
      'Wheat', 50.0, 1950, 97500, 3.2, 2720, 94780, true, 480,
      75000, 400, 'pending', current_date + interval '3 days'
    ),
    (
      'b2222222-2222-4222-a222-222222222222', v_listing3_id, v_farmer1_id, v_industry_id,
      'Paddy', 20.0, 2200, 44000, 2.5, 1700, 42300, true, 300,
      30000, 160, 'completed', current_date - interval '2 days'
    )
  ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;

  -- 5.6 USER STATS
  INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
  VALUES
    (v_farmer1_id, 160, 30000, 1, 3, 5, current_date),
    (v_farmer2_id, 50, 0, 0, 1, 1, current_date),
    (v_industry_id, 160, 30000, 1, 3, 3, current_date)
  ON CONFLICT (user_id) DO UPDATE SET total_points = EXCLUDED.total_points;

  -- 5.7 PANCHAYAT DRIVES & PROGRAMS (UUIDs must be valid hex: 0-9, a-f)
  INSERT INTO public.panchayat_collection_drives (id, panchayat_id, name, village, scheduled_date, target_tons, collected_tons, status, notes)
  VALUES
    ('c1111111-1111-4111-a111-111111111111', v_panchayat_id, 'Tukkuguda Paddy Stubble Pickup Drive', 'Tukkuguda', current_date + interval '2 days', 100.0, 20.0, 'active', 'Cluster collection point set up near Gram Panchayat warehouse.')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.panchayat_awareness_programs (id, panchayat_id, title, village, program_date, attendees, status, notes)
  VALUES
    ('e1111111-1111-4111-a111-111111111111', v_panchayat_id, 'Zero-Burning & Bio-Ethanol Value Chain Workshop', 'Tukkuguda', current_date - interval '5 days', 85, 'completed', 'Educated 85 local farmers on stubble selling benefits vs burning fines.')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.burning_incidents (id, panchayat_id, village, severity, incident_date, status, notes)
  VALUES
    ('f1111111-1111-4111-a111-111111111111', v_panchayat_id, 'Tukkuguda', 'medium', current_date - interval '10 days', 'resolved', 'Early burning report near Ward 4 resolved by Panchayat squad; biomass redirected to BioPower plant.')
  ON CONFLICT (id) DO NOTHING;

  -- 5.8 NGO CAMPAIGNS
  INSERT INTO public.ngo_campaigns (id, ngo_id, name, description, target_villages, start_date, end_date, target_farmers, target_tons, status)
  VALUES
    ('a4444444-4444-4444-a444-444444444444', v_ngo_id, 'Tukkuguda Clean Air & Stubble Diversion Drive', 'Mobilizing farmers in Tukkuguda and neighboring mandals to eliminate field burning and trade residue.', ARRAY['Tukkuguda'], current_date - interval '15 days', current_date + interval '30 days', 40, 150.0, 'active')
  ON CONFLICT (id) DO NOTHING;

  -- 5.9 NOTIFICATIONS
  INSERT INTO public.notifications (user_id, message, type)
  VALUES
    (v_farmer1_id, 'Your 20t Paddy transaction with Ranga Reddy BioPower is completed! ₹42,300 net profit credited.', 'success'),
    (v_farmer2_id, 'Ranga Reddy BioPower sent a collection request for your 50t Wheat listing in Tukkuguda.', 'info'),
    (v_industry_id, 'Collection scheduled for 50t Wheat from Srinivas Rao in Tukkuguda.', 'info'),
    (v_panchayat_id, 'Tukkuguda stubble collection drive has reached 20% of target (20t diverted).', 'success'),
    (v_ngo_id, 'Tukkuguda campaign active: 85 farmers educated and 2 listings live.', 'info')
  ON CONFLICT DO NOTHING;

END $$;

-- Done! Complete database schema and demo ecosystem migrated with 100% valid hex UUIDs!

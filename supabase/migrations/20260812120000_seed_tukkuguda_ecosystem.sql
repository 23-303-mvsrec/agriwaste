-- Seed Tukkuguda Ecosystem (Farmers, Panchayat, NGO, Industry, Admin and synchronized operational data)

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
  CREATE EXTENSION IF NOT EXISTS pgcrypto;

  -- 1. AUTH USERS
  -- Farmer 1 (Ramesh Reddy - Tukkuguda)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_farmer1_id, '00000000-0000-0000-0000-000000000000', 'farmer.tukkuguda@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Ramesh Reddy","role":"farmer"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- Farmer 2 (Srinivas Rao - Tukkuguda)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_farmer2_id, '00000000-0000-0000-0000-000000000000', 'farmer2.tukkuguda@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Srinivas Rao","role":"farmer"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- Panchayat (Tukkuguda Gram Panchayat)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_panchayat_id, '00000000-0000-0000-0000-000000000000', 'panchayat.tukkuguda@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Tukkuguda Gram Panchayat","role":"panchayat"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- NGO (Green Earth Telangana Foundation)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_ngo_id, '00000000-0000-0000-0000-000000000000', 'ngo.greenearth@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Green Earth Telangana Foundation","role":"ngo"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- Industry (Ranga Reddy BioPower Pvt Ltd)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_industry_id, '00000000-0000-0000-0000-000000000000', 'industry.bioenergy@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Ranga Reddy BioPower Pvt Ltd","role":"industry"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- Admin
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
  ) VALUES (
    v_admin_id, '00000000-0000-0000-0000-000000000000', 'admin@agriconnect.com', v_encrypted_password, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"System Administrator","role":"admin"}'::jsonb, now(), now(), 'authenticated', 'authenticated'
  ) ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, email_confirmed_at = now();

  -- 2. PUBLIC PROFILES
  INSERT INTO public.profiles (user_id, name, email, phone, village, land_size, lat, lng, address, approved, credit_score)
  VALUES
    (v_farmer1_id, 'Ramesh Reddy', 'farmer.tukkuguda@agriconnect.com', '9848012345', 'Tukkuguda', 8.5, 17.2088, 78.4739, 'Main Road, Tukkuguda, Ranga Reddy, Telangana', true, 650),
    (v_farmer2_id, 'Srinivas Rao', 'farmer2.tukkuguda@agriconnect.com', '9848054321', 'Tukkuguda', 12.0, 17.2105, 78.4780, 'Near Bus Stand, Tukkuguda, Ranga Reddy, Telangana', true, 580),
    (v_panchayat_id, 'Tukkuguda Gram Panchayat', 'panchayat.tukkuguda@agriconnect.com', '04024001122', 'Tukkuguda', null, 17.2095, 78.4750, 'Gram Panchayat Office, Tukkuguda, Telangana', true, 720),
    (v_ngo_id, 'Green Earth Telangana Foundation', 'ngo.greenearth@agriconnect.com', '04023004455', 'Tukkuguda', null, 17.2150, 78.4800, 'Green Earth Office, Maheshwaram Road, Tukkuguda', true, 800),
    (v_industry_id, 'Ranga Reddy BioPower Pvt Ltd', 'industry.bioenergy@agriconnect.com', '04025008899', 'Tukkuguda', null, 17.2200, 78.4900, 'Industrial Park, Fab City Road, Tukkuguda, Telangana', true, 750),
    (v_admin_id, 'System Administrator', 'admin@agriconnect.com', '04020000000', 'Hyderabad', null, 17.3850, 78.4867, 'AgriConnect HQ, Hyderabad, Telangana', true, 900)
  ON CONFLICT (user_id) DO UPDATE SET
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    village = EXCLUDED.village,
    land_size = EXCLUDED.land_size,
    lat = EXCLUDED.lat,
    lng = EXCLUDED.lng,
    address = EXCLUDED.address,
    approved = true;

  -- 3. USER ROLES
  INSERT INTO public.user_roles (user_id, role)
  VALUES
    (v_farmer1_id, 'farmer'::public.app_role),
    (v_farmer2_id, 'farmer'::public.app_role),
    (v_panchayat_id, 'panchayat'::public.app_role),
    (v_ngo_id, 'ngo'::public.app_role),
    (v_industry_id, 'industry'::public.app_role),
    (v_admin_id, 'admin'::public.app_role)
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  -- 4. INDUSTRY PROFILES
  INSERT INTO public.industry_profiles (user_id, company_name, industry_type, monthly_requirement, price_offered_per_ton, lat, lng, address)
  VALUES
    (v_industry_id, 'Ranga Reddy BioPower Pvt Ltd', 'Power Plant', 250, 2200, 17.2200, 78.4900, 'Industrial Park, Fab City Road, Tukkuguda, Telangana')
  ON CONFLICT (user_id) DO UPDATE SET
    company_name = EXCLUDED.company_name,
    industry_type = EXCLUDED.industry_type,
    monthly_requirement = EXCLUDED.monthly_requirement,
    price_offered_per_ton = EXCLUDED.price_offered_per_ton,
    lat = EXCLUDED.lat,
    lng = EXCLUDED.lng,
    address = EXCLUDED.address;

  -- 5. RESIDUE LISTINGS
  INSERT INTO public.residue_listings (id, farmer_id, crop_type, quantity, moisture_level, quality_grade, ai_confidence, base_price_per_ton, adjusted_price_per_ton, total_value, lat, lng, address, status)
  VALUES
    (v_listing1_id, v_farmer1_id, 'Paddy', 35.0, 11.5, 'A', 96, 2000, 2150, 75250, 17.2088, 78.4739, 'Tukkuguda North Fields, Telangana', 'available'),
    (v_listing2_id, v_farmer2_id, 'Wheat', 50.0, 14.0, 'B', 91, 1850, 1950, 97500, 17.2105, 78.4780, 'Tukkuguda East Farm, Telangana', 'pending'),
    (v_listing3_id, v_farmer1_id, 'Paddy', 20.0, 10.0, 'A', 98, 2000, 2200, 44000, 17.2088, 78.4739, 'Tukkuguda South Farm, Telangana', 'completed')
  ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, adjusted_price_per_ton = EXCLUDED.adjusted_price_per_ton;

  -- 6. TRANSACTIONS
  INSERT INTO public.transactions (
    id, listing_id, farmer_id, industry_id, crop_type, quantity, price_per_ton, total_value,
    transport_distance, transport_cost, net_profit, cluster_eligible, transport_savings,
    carbon_saved, credit_points, status, pickup_date
  ) VALUES
    (
      'b1111111-1111-4111-a111-111111111111', v_listing2_id, v_farmer2_id, v_industry_id,
      'Wheat', 50.0, 1950, 97500, 3.2, 2720, 94780, true, 480,
      75.0, 400, 'pending', current_date + interval '3 days'
    ),
    (
      'b2222222-2222-4222-a222-222222222222', v_listing3_id, v_farmer1_id, v_industry_id,
      'Paddy', 20.0, 2200, 44000, 2.5, 1700, 42300, true, 300,
      30.0, 160, 'completed', current_date - interval '2 days'
    )
  ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;

  -- 7. USER STATS (GAMIFICATION)
  INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
  VALUES
    (v_farmer1_id, 160, 30000, 1, 3, 5, current_date),
    (v_farmer2_id, 50, 0, 0, 1, 1, current_date),
    (v_industry_id, 160, 30000, 1, 3, 3, current_date)
  ON CONFLICT (user_id) DO UPDATE SET total_points = EXCLUDED.total_points, total_co2_saved = EXCLUDED.total_co2_saved;

  -- 8. PANCHAYAT COLLECTION DRIVES & PROGRAMS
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

  -- 9. NGO CAMPAIGNS
  INSERT INTO public.ngo_campaigns (id, ngo_id, name, description, target_villages, start_date, end_date, target_farmers, target_tons, status)
  VALUES
    ('a4444444-4444-4444-a444-444444444444', v_ngo_id, 'Tukkuguda Clean Air & Stubble Diversion Drive', 'Mobilizing farmers in Tukkuguda and neighboring mandals to eliminate field burning and trade residue.', ARRAY['Tukkuguda'], current_date - interval '15 days', current_date + interval '30 days', 40, 150.0, 'active')
  ON CONFLICT (id) DO NOTHING;

  -- 10. NOTIFICATIONS
  INSERT INTO public.notifications (user_id, message, type)
  VALUES
    (v_farmer1_id, 'Your 20t Paddy transaction with Ranga Reddy BioPower is completed! ₹42,300 net profit credited.', 'success'),
    (v_farmer2_id, 'Ranga Reddy BioPower sent a collection request for your 50t Wheat listing in Tukkuguda.', 'info'),
    (v_industry_id, 'Collection scheduled for 50t Wheat from Srinivas Rao in Tukkuguda.', 'info'),
    (v_panchayat_id, 'Tukkuguda stubble collection drive has reached 20% of target (20t diverted).', 'success'),
    (v_ngo_id, 'Tukkuguda campaign active: 85 farmers educated and 2 listings live.', 'info')
  ON CONFLICT DO NOTHING;

END $$;

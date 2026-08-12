-- Restore the authorization boundary disabled by an earlier hardening migration.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industry_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.residue_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Users can read own role" ON public.user_roles;
CREATE POLICY "Users can read own role" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can read all roles" ON public.user_roles;
CREATE POLICY "Admins can read all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Industry can view own profile" ON public.industry_profiles;
CREATE POLICY "Industry can view own profile" ON public.industry_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Anyone authenticated can view industries" ON public.industry_profiles;
CREATE POLICY "Anyone authenticated can view industries" ON public.industry_profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Industry can insert own profile" ON public.industry_profiles;
CREATE POLICY "Industry can insert own profile" ON public.industry_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Industry can update own profile" ON public.industry_profiles;
CREATE POLICY "Industry can update own profile" ON public.industry_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated can view available" ON public.residue_listings;
CREATE POLICY "Authenticated can view available" ON public.residue_listings FOR SELECT TO authenticated USING (status = 'available');
DROP POLICY IF EXISTS "Farmers can view own listings" ON public.residue_listings;
CREATE POLICY "Farmers can view own listings" ON public.residue_listings FOR SELECT TO authenticated USING (auth.uid() = farmer_id);
DROP POLICY IF EXISTS "Farmers can insert own listings" ON public.residue_listings;
CREATE POLICY "Farmers can insert own listings" ON public.residue_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = farmer_id);
DROP POLICY IF EXISTS "Farmers can update own listings" ON public.residue_listings;
CREATE POLICY "Farmers can update own listings" ON public.residue_listings FOR UPDATE TO authenticated USING (auth.uid() = farmer_id) WITH CHECK (auth.uid() = farmer_id);
DROP POLICY IF EXISTS "Admins can view all listings" ON public.residue_listings;
CREATE POLICY "Admins can view all listings" ON public.residue_listings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Industry can update listings via transaction" ON public.residue_listings;
CREATE POLICY "Industry can update listings via transaction" ON public.residue_listings FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.transactions t WHERE t.listing_id = residue_listings.id AND t.industry_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.transactions t WHERE t.listing_id = residue_listings.id AND t.industry_id = auth.uid()));

DROP POLICY IF EXISTS "Farmers can view own txns" ON public.transactions;
CREATE POLICY "Farmers can view own txns" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = farmer_id);
DROP POLICY IF EXISTS "Industry can view own txns" ON public.transactions;
CREATE POLICY "Industry can view own txns" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = industry_id);
DROP POLICY IF EXISTS "Admins can view all txns" ON public.transactions;
CREATE POLICY "Admins can view all txns" ON public.transactions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Authenticated can insert txns" ON public.transactions;
CREATE POLICY "Authenticated can insert txns" ON public.transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = farmer_id OR auth.uid() = industry_id);
DROP POLICY IF EXISTS "Farmers can update own txns" ON public.transactions;
CREATE POLICY "Farmers can update own txns" ON public.transactions FOR UPDATE TO authenticated USING (auth.uid() = farmer_id) WITH CHECK (auth.uid() = farmer_id);
DROP POLICY IF EXISTS "Industry can update own txns" ON public.transactions;
CREATE POLICY "Industry can update own txns" ON public.transactions FOR UPDATE TO authenticated USING (auth.uid() = industry_id) WITH CHECK (auth.uid() = industry_id);

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.industry_profiles i WHERE i.user_id = notifications.user_id)
  OR EXISTS (SELECT 1 FROM public.transactions t WHERE (t.farmer_id = auth.uid() AND t.industry_id = notifications.user_id) OR (t.industry_id = auth.uid() AND t.farmer_id = notifications.user_id))
);

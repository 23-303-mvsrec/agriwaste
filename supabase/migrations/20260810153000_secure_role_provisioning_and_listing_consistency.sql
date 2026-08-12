-- New self-service accounts must never be able to mint an administrator role.
-- Existing administrator assignments are preserved; they must be provisioned separately.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role public.app_role;
BEGIN
  requested_role := CASE COALESCE(NEW.raw_user_meta_data->>'role', 'farmer')
    WHEN 'farmer' THEN 'farmer'::public.app_role
    WHEN 'ngo' THEN 'ngo'::public.app_role
    WHEN 'panchayat' THEN 'panchayat'::public.app_role
    WHEN 'industry' THEN 'industry'::public.app_role
    ELSE 'farmer'::public.app_role
  END;

  INSERT INTO public.profiles (user_id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', ''), NEW.email);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, requested_role);

  RETURN NEW;
END;
$$;

-- Available listing details are an industry-discovery concern. Farmers retain
-- access to their own records and administrators retain oversight access.
DROP POLICY IF EXISTS "Authenticated can view available" ON public.residue_listings;
CREATE POLICY "Industry can view available listings" ON public.residue_listings
  FOR SELECT TO authenticated
  USING (
    status = 'available'
    AND public.has_role(auth.uid(), 'industry'::public.app_role)
  );

-- Listing lifecycle is derived from its procurement transaction, not a second,
-- independently writable client update.
DROP POLICY IF EXISTS "Farmers can update own listings" ON public.residue_listings;
DROP POLICY IF EXISTS "Industry can update listings via transaction" ON public.residue_listings;

CREATE OR REPLACE FUNCTION public.validate_procurement_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  listing_quantity NUMERIC;
  reserved_quantity NUMERIC;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NULL OR NOT (
      (auth.uid() = NEW.farmer_id AND public.has_role(auth.uid(), 'farmer'::public.app_role))
      OR (auth.uid() = NEW.industry_id AND public.has_role(auth.uid(), 'industry'::public.app_role))
    ) THEN
      RAISE EXCEPTION 'You are not authorized to create this transaction';
    END IF;

    IF NEW.listing_id IS NOT NULL THEN
      SELECT quantity INTO listing_quantity
      FROM public.residue_listings
      WHERE id = NEW.listing_id AND status = 'available'
      FOR UPDATE;

      IF listing_quantity IS NULL THEN
        RAISE EXCEPTION 'This residue listing is no longer available';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM public.residue_listings
        WHERE id = NEW.listing_id AND farmer_id = NEW.farmer_id
      ) THEN
        RAISE EXCEPTION 'Transaction farmer does not own the residue listing';
      END IF;

      IF NEW.quantity <> listing_quantity THEN
        RAISE EXCEPTION 'A collection request must reserve the full available listing quantity';
      END IF;

      SELECT COALESCE(SUM(quantity), 0) INTO reserved_quantity
      FROM public.transactions
      WHERE listing_id = NEW.listing_id
        AND status IN ('pending', 'accepted', 'scheduled', 'collected');

      IF reserved_quantity > 0 THEN
        RAISE EXCEPTION 'This residue listing already has an active collection request';
      END IF;
    END IF;
  ELSE
    IF NEW.listing_id IS DISTINCT FROM OLD.listing_id
      OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
      OR NEW.industry_id IS DISTINCT FROM OLD.industry_id
      OR NEW.quantity IS DISTINCT FROM OLD.quantity
      OR NEW.crop_type IS DISTINCT FROM OLD.crop_type
      OR NEW.price_per_ton IS DISTINCT FROM OLD.price_per_ton
      OR NEW.total_value IS DISTINCT FROM OLD.total_value
      OR NEW.transport_distance IS DISTINCT FROM OLD.transport_distance
      OR NEW.transport_cost IS DISTINCT FROM OLD.transport_cost
      OR NEW.net_profit IS DISTINCT FROM OLD.net_profit
      OR NEW.cluster_eligible IS DISTINCT FROM OLD.cluster_eligible
      OR NEW.transport_savings IS DISTINCT FROM OLD.transport_savings
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Procurement details cannot be changed after creation';
    END IF;

    IF NEW.pickup_date IS DISTINCT FROM OLD.pickup_date
      AND auth.uid() <> NEW.industry_id
      AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only the assigned industry can change the pickup date';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF auth.uid() <> NEW.industry_id AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
        RAISE EXCEPTION 'Only the assigned industry can update procurement status';
      END IF;
      IF OLD.status = 'pending' AND NEW.status NOT IN ('accepted', 'rejected') THEN
        RAISE EXCEPTION 'Pending requests can only be accepted or rejected';
      ELSIF OLD.status = 'accepted' AND NEW.status NOT IN ('scheduled', 'completed', 'rejected') THEN
        RAISE EXCEPTION 'Accepted requests must be scheduled, completed, or rejected';
      ELSIF OLD.status = 'scheduled' AND NEW.status NOT IN ('collected', 'rejected') THEN
        RAISE EXCEPTION 'Scheduled requests must be collected or rejected';
      ELSIF OLD.status = 'collected' AND NEW.status <> 'completed' THEN
        RAISE EXCEPTION 'Collected requests can only be completed';
      ELSIF OLD.status IN ('completed', 'rejected') THEN
        RAISE EXCEPTION 'Closed procurement requests cannot change status';
      END IF;
    END IF;

    IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
      NEW.carbon_saved := NEW.quantity * 1.5;
      NEW.credit_points := NEW.quantity * 8;
    ELSIF NEW.carbon_saved IS DISTINCT FROM OLD.carbon_saved
      OR NEW.credit_points IS DISTINCT FROM OLD.credit_points THEN
      RAISE EXCEPTION 'Environmental metrics are calculated only when collection is completed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_listing_procurement_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  active_request_exists BOOLEAN;
BEGIN
  IF NEW.listing_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'completed' THEN
    UPDATE public.residue_listings SET status = 'completed' WHERE id = NEW.listing_id;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.transactions
      WHERE listing_id = NEW.listing_id
        AND status IN ('pending', 'accepted', 'scheduled', 'collected')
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

-- A notification must be self-addressed, administrative, or between the two
-- parties of an existing transaction. This prevents arbitrary authenticated
-- users from sending messages to industries or farmers.
DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.transactions t
      WHERE (t.farmer_id = auth.uid() AND t.industry_id = notifications.user_id)
         OR (t.industry_id = auth.uid() AND t.farmer_id = notifications.user_id)
    )
  );

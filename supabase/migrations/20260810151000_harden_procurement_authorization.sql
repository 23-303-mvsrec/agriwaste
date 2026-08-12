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
    IF auth.uid() IS NULL OR (auth.uid() <> NEW.industry_id AND auth.uid() <> NEW.farmer_id) THEN
      RAISE EXCEPTION 'You are not authorized to create this transaction';
    END IF;

    IF NEW.listing_id IS NOT NULL THEN
      SELECT quantity INTO listing_quantity
      FROM public.residue_listings
      WHERE id = NEW.listing_id AND status IN ('available', 'pending')
      FOR UPDATE;

      IF listing_quantity IS NULL THEN
        RAISE EXCEPTION 'This residue listing is no longer available';
      END IF;

      IF NOT EXISTS (SELECT 1 FROM public.residue_listings WHERE id = NEW.listing_id AND farmer_id = NEW.farmer_id) THEN
        RAISE EXCEPTION 'Transaction farmer does not own the residue listing';
      END IF;

      SELECT COALESCE(SUM(quantity), 0) INTO reserved_quantity
      FROM public.transactions
      WHERE listing_id = NEW.listing_id
        AND status IN ('pending', 'accepted', 'scheduled', 'collected');

      IF reserved_quantity + NEW.quantity > listing_quantity THEN
        RAISE EXCEPTION 'Requested quantity exceeds the available residue';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.listing_id IS DISTINCT FROM OLD.listing_id OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id OR NEW.industry_id IS DISTINCT FROM OLD.industry_id OR NEW.quantity IS DISTINCT FROM OLD.quantity THEN
      RAISE EXCEPTION 'Procurement ownership and quantity cannot be changed';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF auth.uid() <> NEW.industry_id AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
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
  END IF;

  RETURN NEW;
END;
$$;

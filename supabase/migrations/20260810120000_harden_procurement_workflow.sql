-- Extend the existing transaction lifecycle without replacing legacy records.
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_status_check;
ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_status_check
  CHECK (status IN ('pending', 'accepted', 'scheduled', 'collected', 'completed', 'rejected'));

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
  IF TG_OP = 'INSERT' AND NEW.listing_id IS NOT NULL THEN
    SELECT quantity INTO listing_quantity
    FROM public.residue_listings
    WHERE id = NEW.listing_id AND status IN ('available', 'pending');

    IF listing_quantity IS NULL THEN
      RAISE EXCEPTION 'This residue listing is no longer available';
    END IF;

    SELECT COALESCE(SUM(quantity), 0) INTO reserved_quantity
    FROM public.transactions
    WHERE listing_id = NEW.listing_id
      AND status IN ('pending', 'accepted', 'scheduled', 'collected');

    IF reserved_quantity + NEW.quantity > listing_quantity THEN
      RAISE EXCEPTION 'Requested quantity exceeds the available residue';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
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

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_procurement_transaction ON public.transactions;
CREATE TRIGGER validate_procurement_transaction
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.validate_procurement_transaction();

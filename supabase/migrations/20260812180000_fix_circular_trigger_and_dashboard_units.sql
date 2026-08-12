-- Migration: Fix circular trigger on transactions update and standardize carbon units to kg

-- 1. Replace update_user_stats_on_complete function to REMOVE inner UPDATE transactions
CREATE OR REPLACE FUNCTION public.update_user_stats_on_complete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  farmer_points numeric;
  industry_points numeric;
  co2_amount numeric;
  today date := CURRENT_DATE;
BEGIN
  -- Only fire when status changes to 'completed'
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    farmer_points := NEW.quantity * 8; -- 8 points per ton
    industry_points := NEW.quantity * 5; -- 5 points per ton
    co2_amount := NEW.quantity * 1500; -- 1500 kg (1.5 t) per ton

    -- REMOVED: UPDATE transactions SET carbon_saved = co2_amount, credit_points = farmer_points WHERE id = NEW.id;
    -- Removing this inner UPDATE prevents the circular trigger deadlock!

    -- Upsert farmer stats
    INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
    VALUES (NEW.farmer_id, farmer_points, co2_amount, 1, 1, 1, today)
    ON CONFLICT (user_id) DO UPDATE SET
      total_points = user_stats.total_points + farmer_points,
      total_co2_saved = user_stats.total_co2_saved + co2_amount,
      total_transactions = user_stats.total_transactions + 1,
      current_streak = CASE
        WHEN user_stats.last_activity_date = today - 1 THEN user_stats.current_streak + 1
        WHEN user_stats.last_activity_date = today THEN user_stats.current_streak
        ELSE 1
      END,
      longest_streak = GREATEST(user_stats.longest_streak,
        CASE
          WHEN user_stats.last_activity_date = today - 1 THEN user_stats.current_streak + 1
          WHEN user_stats.last_activity_date = today THEN user_stats.current_streak
          ELSE 1
        END),
      last_activity_date = today,
      updated_at = now();

    -- Upsert industry stats
    INSERT INTO public.user_stats (user_id, total_points, total_co2_saved, total_transactions, current_streak, longest_streak, last_activity_date)
    VALUES (NEW.industry_id, industry_points, co2_amount, 1, 1, 1, today)
    ON CONFLICT (user_id) DO UPDATE SET
      total_points = user_stats.total_points + industry_points,
      total_co2_saved = user_stats.total_co2_saved + co2_amount,
      total_transactions = user_stats.total_transactions + 1,
      current_streak = CASE
        WHEN user_stats.last_activity_date = today - 1 THEN user_stats.current_streak + 1
        WHEN user_stats.last_activity_date = today THEN user_stats.current_streak
        ELSE 1
      END,
      longest_streak = GREATEST(user_stats.longest_streak,
        CASE
          WHEN user_stats.last_activity_date = today - 1 THEN user_stats.current_streak + 1
          WHEN user_stats.last_activity_date = today THEN user_stats.current_streak
          ELSE 1
        END),
      last_activity_date = today,
      updated_at = now();
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Update validate_procurement_transaction to calculate carbon_saved in kg (quantity * 1500) and credit_points (quantity * 8)
CREATE OR REPLACE FUNCTION public.validate_procurement_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() <> NEW.industry_id AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only the ordering industry can create a procurement request';
    END IF;
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'New procurement requests must start as pending';
    END IF;
    IF NEW.carbon_saved IS NULL OR NEW.carbon_saved = 0 THEN
      NEW.carbon_saved := NEW.quantity * 1500; -- Standardized in kg
    END IF;
    IF NEW.credit_points IS NULL OR NEW.credit_points = 0 THEN
      NEW.credit_points := NEW.quantity * 8; -- Standardized to 8 points per ton
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
      OR NEW.industry_id IS DISTINCT FROM OLD.industry_id
      OR NEW.crop_type IS DISTINCT FROM OLD.crop_type
      OR NEW.quantity IS DISTINCT FROM OLD.quantity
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
      NEW.carbon_saved := NEW.quantity * 1500; -- Standardized in kg (1.5 tons = 1500 kg)
      NEW.credit_points := NEW.quantity * 8; -- Standardized to 8 points per ton
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Fix existing transactions in DB if carbon_saved was saved as tons (< 100)
UPDATE public.transactions
SET carbon_saved = quantity * 1500,
    credit_points = quantity * 8
WHERE carbon_saved < quantity * 10 AND status = 'completed';

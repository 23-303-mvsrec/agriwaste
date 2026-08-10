CREATE TABLE IF NOT EXISTS public.ngo_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ngo_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'paused')),
  target_villages text[] NOT NULL DEFAULT '{}',
  start_date date,
  end_date date,
  target_farmers integer NOT NULL DEFAULT 0 CHECK (target_farmers >= 0),
  target_tons numeric NOT NULL DEFAULT 0 CHECK (target_tons >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ngo_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "NGOs can manage own campaigns" ON public.ngo_campaigns;
CREATE POLICY "NGOs can manage own campaigns" ON public.ngo_campaigns
FOR ALL TO authenticated
USING (ngo_id = auth.uid() AND public.has_role(auth.uid(), 'ngo'::public.app_role))
WITH CHECK (ngo_id = auth.uid() AND public.has_role(auth.uid(), 'ngo'::public.app_role));

DROP POLICY IF EXISTS "Admins can manage NGO campaigns" ON public.ngo_campaigns;
CREATE POLICY "Admins can manage NGO campaigns" ON public.ngo_campaigns
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS update_ngo_campaigns_updated_at ON public.ngo_campaigns;
CREATE TRIGGER update_ngo_campaigns_updated_at
  BEFORE UPDATE ON public.ngo_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_ngo_campaigns_ngo_id ON public.ngo_campaigns(ngo_id);
CREATE INDEX IF NOT EXISTS idx_ngo_campaigns_status ON public.ngo_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_ngo_campaigns_target_villages ON public.ngo_campaigns USING gin(target_villages);

CREATE OR REPLACE FUNCTION public.get_ngo_village_intelligence()
RETURNS TABLE (
  village text,
  farmers integer,
  active_farmers integer,
  adopted_farmers integer,
  residue_submissions integer,
  residue_available numeric,
  completed_tons numeric,
  co2_avoided numeric,
  avg_lat numeric,
  avg_lng numeric,
  burning_risk integer,
  intervention_priority text,
  latest_activity timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'ngo'::public.app_role)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  WITH villages AS (
    SELECT
      COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') AS village_name,
      COUNT(DISTINCT p.user_id)::integer AS farmer_count,
      AVG(p.lat)::numeric AS village_lat,
      AVG(p.lng)::numeric AS village_lng
    FROM public.profiles p
    WHERE p.approved = true
    GROUP BY COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location')
  ),
  village_metrics AS (
    SELECT
      v.village_name,
      v.farmer_count,
      COALESCE((
        SELECT COUNT(DISTINCT rl.farmer_id)::integer
        FROM public.residue_listings rl
        JOIN public.profiles p ON p.user_id = rl.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
      ), 0) AS active_count,
      COALESCE((
        SELECT COUNT(DISTINCT t.farmer_id)::integer
        FROM public.transactions t
        JOIN public.profiles p ON p.user_id = t.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
          AND t.status = 'completed'
      ), 0) AS adopted_count,
      COALESCE((
        SELECT COUNT(*)::integer
        FROM public.residue_listings rl
        JOIN public.profiles p ON p.user_id = rl.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
      ), 0) AS submission_count,
      COALESCE((
        SELECT SUM(rl.quantity)::numeric
        FROM public.residue_listings rl
        JOIN public.profiles p ON p.user_id = rl.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
          AND rl.status = 'available'
      ), 0) AS available_tons,
      COALESCE((
        SELECT SUM(t.quantity)::numeric
        FROM public.transactions t
        JOIN public.profiles p ON p.user_id = t.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
          AND t.status = 'completed'
      ), 0) AS collected_tons,
      COALESCE((
        SELECT SUM(t.carbon_saved)::numeric
        FROM public.transactions t
        JOIN public.profiles p ON p.user_id = t.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
          AND t.status = 'completed'
      ), 0) AS avoided_co2,
      GREATEST(
        COALESCE((
          SELECT MAX(rl.created_at)
          FROM public.residue_listings rl
          JOIN public.profiles p ON p.user_id = rl.farmer_id
          WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
        ), '1970-01-01'::timestamptz),
        COALESCE((
          SELECT MAX(t.created_at)
          FROM public.transactions t
          JOIN public.profiles p ON p.user_id = t.farmer_id
          WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
        ), '1970-01-01'::timestamptz)
      ) AS activity_at,
      v.village_lat,
      v.village_lng
    FROM villages v
  ),
  scored AS (
    SELECT
      vm.*,
      LEAST(
        100,
        GREATEST(
          0,
          ROUND(
            35
            + (vm.available_tons * 2.5)
            + CASE WHEN vm.farmer_count > 0 THEN ((vm.farmer_count - vm.adopted_count)::numeric / vm.farmer_count) * 30 ELSE 0 END
            - (vm.collected_tons * 1.5)
          )
        )
      )::integer AS risk_score
    FROM village_metrics vm
  )
  SELECT
    s.village_name,
    s.farmer_count,
    s.active_count,
    s.adopted_count,
    s.submission_count,
    s.available_tons,
    s.collected_tons,
    s.avoided_co2,
    s.village_lat,
    s.village_lng,
    s.risk_score,
    CASE
      WHEN s.risk_score >= 75 THEN 'urgent'
      WHEN s.risk_score >= 50 THEN 'high'
      WHEN s.risk_score >= 25 THEN 'medium'
      ELSE 'low'
    END,
    NULLIF(s.activity_at, '1970-01-01'::timestamptz)
  FROM scored s
  ORDER BY s.risk_score DESC, s.available_tons DESC, s.village_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_ngo_village_intelligence() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ngo_village_intelligence() TO authenticated;

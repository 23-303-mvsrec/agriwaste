DROP FUNCTION IF EXISTS public.get_ngo_village_intelligence();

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
  crop_types text[],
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
      COALESCE((
        SELECT ARRAY_AGG(DISTINCT rl.crop_type ORDER BY rl.crop_type)
        FROM public.residue_listings rl
        JOIN public.profiles p ON p.user_id = rl.farmer_id
        WHERE COALESCE(NULLIF(BTRIM(p.village), ''), 'Unknown location') = v.village_name
      ), ARRAY[]::text[]) AS crops,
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
    s.crops,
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

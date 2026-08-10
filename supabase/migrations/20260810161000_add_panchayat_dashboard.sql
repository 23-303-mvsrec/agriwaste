CREATE TABLE IF NOT EXISTS public.panchayat_collection_drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  village text NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'paused')),
  scheduled_date date,
  target_tons numeric NOT NULL DEFAULT 0 CHECK (target_tons >= 0),
  collected_tons numeric NOT NULL DEFAULT 0 CHECK (collected_tons >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.panchayat_awareness_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  village text NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'paused')),
  program_date date,
  attendees integer NOT NULL DEFAULT 0 CHECK (attendees >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.burning_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panchayat_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  village text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  incident_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.panchayat_collection_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panchayat_awareness_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.burning_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Panchayats can manage own collection drives" ON public.panchayat_collection_drives;
CREATE POLICY "Panchayats can manage own collection drives" ON public.panchayat_collection_drives
FOR ALL TO authenticated
USING (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role))
WITH CHECK (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role));

DROP POLICY IF EXISTS "Admins can manage collection drives" ON public.panchayat_collection_drives;
CREATE POLICY "Admins can manage collection drives" ON public.panchayat_collection_drives
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Panchayats can manage own awareness programs" ON public.panchayat_awareness_programs;
CREATE POLICY "Panchayats can manage own awareness programs" ON public.panchayat_awareness_programs
FOR ALL TO authenticated
USING (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role))
WITH CHECK (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role));

DROP POLICY IF EXISTS "Admins can manage awareness programs" ON public.panchayat_awareness_programs;
CREATE POLICY "Admins can manage awareness programs" ON public.panchayat_awareness_programs
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Panchayats can manage own burning incidents" ON public.burning_incidents;
CREATE POLICY "Panchayats can manage own burning incidents" ON public.burning_incidents
FOR ALL TO authenticated
USING (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role))
WITH CHECK (panchayat_id = auth.uid() AND public.has_role(auth.uid(), 'panchayat'::public.app_role));

DROP POLICY IF EXISTS "Admins can manage burning incidents" ON public.burning_incidents;
CREATE POLICY "Admins can manage burning incidents" ON public.burning_incidents
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS update_panchayat_collection_drives_updated_at ON public.panchayat_collection_drives;
CREATE TRIGGER update_panchayat_collection_drives_updated_at
  BEFORE UPDATE ON public.panchayat_collection_drives
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_panchayat_awareness_programs_updated_at ON public.panchayat_awareness_programs;
CREATE TRIGGER update_panchayat_awareness_programs_updated_at
  BEFORE UPDATE ON public.panchayat_awareness_programs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_burning_incidents_updated_at ON public.burning_incidents;
CREATE TRIGGER update_burning_incidents_updated_at
  BEFORE UPDATE ON public.burning_incidents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_panchayat_drives_owner_status ON public.panchayat_collection_drives(panchayat_id, status);
CREATE INDEX IF NOT EXISTS idx_panchayat_drives_village ON public.panchayat_collection_drives(village);
CREATE INDEX IF NOT EXISTS idx_panchayat_programs_owner_status ON public.panchayat_awareness_programs(panchayat_id, status);
CREATE INDEX IF NOT EXISTS idx_panchayat_programs_village ON public.panchayat_awareness_programs(village);
CREATE INDEX IF NOT EXISTS idx_burning_incidents_owner_status ON public.burning_incidents(panchayat_id, status);
CREATE INDEX IF NOT EXISTS idx_burning_incidents_village_date ON public.burning_incidents(village, incident_date DESC);

CREATE OR REPLACE FUNCTION public.get_panchayat_village_operations()
RETURNS TABLE (
  village text,
  farmers integer,
  residue_available numeric,
  completed_tons numeric,
  collection_progress integer,
  burning_risk integer,
  burning_incidents integer,
  open_incidents integer,
  active_drives integer,
  awareness_programs integer,
  avg_lat numeric,
  avg_lng numeric,
  latest_activity timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'panchayat'::public.app_role)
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
  metrics AS (
    SELECT
      v.village_name,
      v.farmer_count,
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
        SELECT COUNT(*)::integer
        FROM public.burning_incidents bi
        WHERE bi.panchayat_id = auth.uid()
          AND bi.village = v.village_name
      ), 0) AS incident_count,
      COALESCE((
        SELECT COUNT(*)::integer
        FROM public.burning_incidents bi
        WHERE bi.panchayat_id = auth.uid()
          AND bi.village = v.village_name
          AND bi.status = 'open'
      ), 0) AS open_count,
      COALESCE((
        SELECT COUNT(*)::integer
        FROM public.panchayat_collection_drives pcd
        WHERE pcd.panchayat_id = auth.uid()
          AND pcd.village = v.village_name
          AND pcd.status = 'active'
      ), 0) AS drive_count,
      COALESCE((
        SELECT COUNT(*)::integer
        FROM public.panchayat_awareness_programs pap
        WHERE pap.panchayat_id = auth.uid()
          AND pap.village = v.village_name
      ), 0) AS program_count,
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
      m.*,
      CASE
        WHEN (m.available_tons + m.collected_tons) > 0
          THEN ROUND((m.collected_tons / (m.available_tons + m.collected_tons)) * 100)
        ELSE 0
      END::integer AS progress_score,
      LEAST(
        100,
        GREATEST(
          0,
          ROUND(30 + (m.available_tons * 2) + (m.open_count * 18) - (m.collected_tons * 1.5) - (m.drive_count * 6))
        )
      )::integer AS risk_score
    FROM metrics m
  )
  SELECT
    s.village_name,
    s.farmer_count,
    s.available_tons,
    s.collected_tons,
    s.progress_score,
    s.risk_score,
    s.incident_count,
    s.open_count,
    s.drive_count,
    s.program_count,
    s.village_lat,
    s.village_lng,
    NULLIF(s.activity_at, '1970-01-01'::timestamptz)
  FROM scored s
  ORDER BY s.risk_score DESC, s.open_count DESC, s.available_tons DESC, s.village_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_panchayat_village_operations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_panchayat_village_operations() TO authenticated;

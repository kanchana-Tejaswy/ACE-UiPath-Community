-- ============================================================================
-- ACE UiPath Learning Academy — Certification Expiry & Verification Hardening
-- Date: 2026-12-25
-- Purpose:
--   Update get_public_impact_statistics() so UiPath Certifications count
--   excludes expired credentials (expiration_date < CURRENT_DATE).
--
-- Rollback Instructions:
--   Re-run the original get_public_impact_statistics() definition from
--   20261225_community_impact_management.sql.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_public_impact_statistics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_students_trained INTEGER := 0;
  v_automations_built INTEGER := 0;
  v_uipath_certifications INTEGER := 0;
  v_hours_automated NUMERIC(12, 2) := 0;
BEGIN
  SELECT COUNT(DISTINCT LOWER(TRIM(student_identifier)))
    INTO v_students_trained
    FROM public.training_attendance
   WHERE verification_status = 'VERIFIED'
     AND attendance_status IN ('PRESENT', 'COMPLETED');

  SELECT COUNT(*)
    INTO v_automations_built
    FROM public.projects
   WHERE status IN ('Approved', 'Featured');

  SELECT COUNT(*)
    INTO v_uipath_certifications
    FROM public.uipath_certifications
   WHERE verification_status = 'VERIFIED'
     AND (expiration_date IS NULL OR expiration_date >= CURRENT_DATE);

  SELECT COALESCE(ROUND(SUM(calculated_hours_saved), 1), 0)
    INTO v_hours_automated
    FROM public.automation_impact_records
   WHERE verification_status = 'VERIFIED'
     AND measurement_type = 'MEASURED';

  RETURN jsonb_build_object(
    'students_trained', v_students_trained,
    'automations_built', v_automations_built,
    'uipath_certifications', v_uipath_certifications,
    'hours_automated', v_hours_automated,
    'last_updated', NOW()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_impact_statistics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_impact_statistics() TO anon, authenticated;

-- ============================================================================
-- ACE UiPath Community — Community Impact Management System Migration
-- Date: 2026-12-25
-- Purpose:
--   1. Add verified training sessions & attendance tracking
--   2. Add verified UiPath certification credential workflow
--   3. Add structured automation impact / hours saved tracking
--   4. Add public aggregate-only RPC `get_public_impact_statistics()`
--   5. Enforce strict RLS (no public PII or private credential exposure)
--
-- Rollback Instructions:
--   DROP FUNCTION IF EXISTS public.get_public_impact_statistics();
--   DROP TABLE IF EXISTS public.automation_impact_records;
--   DROP TABLE IF EXISTS public.uipath_certifications;
--   DROP TABLE IF EXISTS public.training_attendance;
--   DROP TABLE IF EXISTS public.training_sessions;
-- ============================================================================

-- 1. Training Sessions (workshops, bootcamps, hands-on training)
CREATE TABLE IF NOT EXISTS public.training_sessions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  activity_id TEXT NULL,
  session_date DATE NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  instructor TEXT NULL,
  evidence_url TEXT NULL,
  notes TEXT NULL,
  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);    

-- 2. Student Training Attendance & Completion Records
CREATE TABLE IF NOT EXISTS public.training_attendance (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  student_identifier TEXT NOT NULL, -- Normalized roll_number or email or user_id for unique counting
  student_name TEXT NOT NULL,
  student_email TEXT NULL,
  roll_number TEXT NULL,
  branch TEXT NULL,
  attendance_status TEXT NOT NULL CHECK (attendance_status IN ('PRESENT', 'COMPLETED')),
  completed_at TIMESTAMPTZ NULL,
  evidence_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
  verification_notes TEXT NULL,
  verified_by TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.training_attendance
  DROP CONSTRAINT IF EXISTS uq_training_attendance_session_student;

CREATE UNIQUE INDEX IF NOT EXISTS uq_training_attendance_session_student
  ON public.training_attendance (session_id, LOWER(TRIM(student_identifier)));

CREATE INDEX IF NOT EXISTS idx_training_attendance_verified
  ON public.training_attendance (verification_status, attendance_status, student_identifier);

-- 3. Verified UiPath Certifications
CREATE TABLE IF NOT EXISTS public.uipath_certifications (
  id TEXT PRIMARY KEY,
  student_identifier TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NULL,
  roll_number TEXT NULL,
  certification_name TEXT NOT NULL,
  credential_id TEXT NULL,
  issuing_organization TEXT NOT NULL DEFAULT 'UiPath',
  issue_date DATE NOT NULL,
  expiration_date DATE NULL,
  verification_url TEXT NULL,
  evidence_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
  verification_notes TEXT NULL,
  verified_by TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  submitted_by UUID NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_cert_dates CHECK (expiration_date IS NULL OR expiration_date >= issue_date)
);

-- Prevent duplicate credentials (when credential_id is provided, or same student+cert+date)
CREATE UNIQUE INDEX IF NOT EXISTS uq_uipath_cert_credential_id
  ON public.uipath_certifications (LOWER(TRIM(credential_id)))
  WHERE credential_id IS NOT NULL AND TRIM(credential_id) <> '';

CREATE UNIQUE INDEX IF NOT EXISTS uq_uipath_cert_student_name_date
  ON public.uipath_certifications (LOWER(TRIM(student_identifier)), LOWER(TRIM(certification_name)), issue_date);

-- 4. Automation Impact / Hours Saved Records
CREATE TABLE IF NOT EXISTS public.automation_impact_records (
  id TEXT PRIMARY KEY,
  project_id TEXT NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  project_title TEXT NOT NULL,
  process_description TEXT NOT NULL,
  manual_minutes_per_run NUMERIC(10, 2) NOT NULL CHECK (manual_minutes_per_run >= 0),
  automated_minutes_per_run NUMERIC(10, 2) NOT NULL CHECK (automated_minutes_per_run >= 0),
  execution_frequency TEXT NOT NULL,
  verified_execution_count INTEGER NOT NULL CHECK (verified_execution_count >= 0),
  measurement_period TEXT NOT NULL,
  measurement_type TEXT NOT NULL DEFAULT 'MEASURED' CHECK (measurement_type IN ('MEASURED', 'ESTIMATED')),
  calculated_hours_saved NUMERIC(12, 2) GENERATED ALWAYS AS (
    ROUND(
      (
        GREATEST(0, manual_minutes_per_run - automated_minutes_per_run)
        * verified_execution_count
      ) / 60.0,
      2
    )
  ) STORED,
  evidence_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
  verification_notes TEXT NULL,
  verified_by TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  submitted_by UUID NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_automation_impact_verified
  ON public.automation_impact_records (verification_status, measurement_type);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uipath_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_impact_records ENABLE ROW LEVEL SECURITY;

-- Helper predicate inline: Admin check against public.users
-- Training Sessions: Admin-only full access
DROP POLICY IF EXISTS "Admin manage training_sessions" ON public.training_sessions;
CREATE POLICY "Admin manage training_sessions"
  ON public.training_sessions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  );

-- Training Attendance: Admin-only full access
DROP POLICY IF EXISTS "Admin manage training_attendance" ON public.training_attendance;
CREATE POLICY "Admin manage training_attendance"
  ON public.training_attendance
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  );

-- UiPath Certifications: Admins manage all; authenticated users may submit PENDING or view own
DROP POLICY IF EXISTS "Admin manage uipath_certifications" ON public.uipath_certifications;
CREATE POLICY "Admin manage uipath_certifications"
  ON public.uipath_certifications
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  );

DROP POLICY IF EXISTS "Users submit own pending certifications" ON public.uipath_certifications;
CREATE POLICY "Users submit own pending certifications"
  ON public.uipath_certifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    submitted_by = auth.uid()
    AND verification_status = 'PENDING'
    AND verified_by IS NULL
    AND verified_at IS NULL
  );

DROP POLICY IF EXISTS "Users view own certifications" ON public.uipath_certifications;
CREATE POLICY "Users view own certifications"
  ON public.uipath_certifications
  FOR SELECT
  TO authenticated
  USING (submitted_by = auth.uid());

-- Automation Impact Records: Admins manage all; authenticated users may submit PENDING or view own
DROP POLICY IF EXISTS "Admin manage automation_impact_records" ON public.automation_impact_records;
CREATE POLICY "Admin manage automation_impact_records"
  ON public.automation_impact_records
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND UPPER(u.role) = 'ADMIN'
        AND COALESCE(u.status, 'ACTIVE') = 'ACTIVE'
    )
  );

DROP POLICY IF EXISTS "Users submit own pending impact records" ON public.automation_impact_records;
CREATE POLICY "Users submit own pending impact records"
  ON public.automation_impact_records
  FOR INSERT
  TO authenticated
  WITH CHECK (
    submitted_by = auth.uid()
    AND verification_status = 'PENDING'
    AND verified_by IS NULL
    AND verified_at IS NULL
  );

DROP POLICY IF EXISTS "Users view own impact records" ON public.automation_impact_records;
CREATE POLICY "Users view own impact records"
  ON public.automation_impact_records
  FOR SELECT
  TO authenticated
  USING (submitted_by = auth.uid());

-- ============================================================================
-- PUBLIC AGGREGATE-ONLY RPC (No PII exposed to public homepage)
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
   WHERE verification_status = 'VERIFIED';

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

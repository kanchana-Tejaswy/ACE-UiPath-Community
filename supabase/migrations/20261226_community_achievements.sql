-- ============================================================================
-- ACE UiPath Community — Dynamic Achievements & Recognitions Migration
-- Date: 2026-12-26
-- Purpose:
--   1. Create canonical `public.community_achievements` table for homepage gallery
--   2. Preserve and seed the 5 existing verified institutional/community recognitions
--   3. Enforce RLS: public visitors read only published items; admins manage all
--
-- Rollback Instructions:
--   DROP TABLE IF EXISTS public.community_achievements;
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.community_achievements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  awarding_organization TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Institutional Achievement',
  recipient_label TEXT NOT NULL DEFAULT 'ACE Engineering College',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  original_image_url TEXT NULL,
  achievement_date TEXT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_achievements_published_order
  ON public.community_achievements (is_published, display_order ASC, created_at ASC);

-- Seed the 5 existing verified recognitions (idempotent, preserves existing records)
INSERT INTO public.community_achievements (
  id,
  title,
  awarding_organization,
  category,
  recipient_label,
  description,
  image_url,
  original_image_url,
  achievement_date,
  display_order,
  is_published
)
VALUES
  (
    'ach_hackabot_plaque',
    'Hack-a-bot! Contribution Recognition',
    'UiPath Community',
    'Community Contribution',
    'ACE UiPath Community',
    'Recognition plaque inscribed: "Thank you for contributing to the success of Hack-a-bot!"',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/cropped/hack-a-bot-plaque.jpg',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/originals/source-1-ict-and-hackabot.jpg',
    NULL,
    1,
    TRUE
  ),
  (
    'ach_ict_academy_2023',
    'Most Engaged Institutions of the Year 2023',
    'ICT Academy',
    'Institutional Achievement',
    'ACE Engineering College, Ghatkesar',
    'Trophy presented to ACE Engineering College, Ghatkesar in recognition of institutional engagement in 2023.',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/cropped/ict-academy-2023.jpg',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/originals/source-1-ict-and-hackabot.jpg',
    '2023',
    2,
    TRUE
  ),
  (
    'ach_skillathon_2024',
    'Automation Explorer Skill-A-Thon 2024 — Certificate of Recognition',
    'UiPath Academic Alliance & ICT Academy',
    'Institutional Achievement',
    'ACE Engineering College, Hyderabad',
    'Certificate of Recognition awarded for 200 students completion in Skill-A-Thon 2024 during Feb 2024 to May 2024.',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/cropped/uipath-skillathon-2024.jpg',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/originals/source-2-skillathon-2024.jpg',
    'May 2024',
    3,
    TRUE
  ),
  (
    'ach_honeywell_coe_2022',
    'Center of Excellence for Women Empowerment — Certificate of Membership',
    'Honeywell & ICT Academy',
    'Institutional Achievement',
    'ACE Engineering College, Medchal, Telangana',
    'Certifies ACE Engineering College as a Center of Excellence for Women Empowerment to train women students on Advanced IT Skills under the Honeywell Student Empowerment Program (14 November 2022).',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/cropped/honeywell-coe-membership.jpg',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/originals/source-3-honeywell-coe.jpg',
    '14 November 2022',
    4,
    TRUE
  ),
  (
    'ach_uipath_academic_alliance',
    'UiPath Academic Alliance Educational Alliance Recognition',
    'UiPath Academic Alliance',
    'Institutional Achievement',
    'ACE Engineering College, Ghatkesar, Hyderabad',
    'Recognizes UiPath’s educational alliance with ACE Engineering College, Ghatkesar, Hyderabad, India for collaboration on growing the Robotic Process Automation (RPA) knowledge ecosystem.',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/cropped/uipath-academic-alliance.jpg',
    'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements/originals/source-4-uipath-alliance.jpg',
    NULL,
    5,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.community_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published community_achievements" ON public.community_achievements;
CREATE POLICY "Public read published community_achievements"
  ON public.community_achievements
  FOR SELECT
  USING (
    is_published = TRUE
    OR public.is_core_or_admin()
  );

DROP POLICY IF EXISTS "Admin manage community_achievements" ON public.community_achievements;
DROP POLICY IF EXISTS "Core and Admin insert community_achievements" ON public.community_achievements;
CREATE POLICY "Core and Admin insert community_achievements"
  ON public.community_achievements
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_core_or_admin());

DROP POLICY IF EXISTS "Core and Admin update community_achievements" ON public.community_achievements;
CREATE POLICY "Core and Admin update community_achievements"
  ON public.community_achievements
  FOR UPDATE
  TO authenticated
  USING (public.is_core_or_admin())
  WITH CHECK (public.is_core_or_admin());

DROP POLICY IF EXISTS "Admin delete community_achievements" ON public.community_achievements;
CREATE POLICY "Admin delete community_achievements"
  ON public.community_achievements
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

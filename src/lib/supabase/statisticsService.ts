import { supabase, isSupabaseConfigured } from './client';

export type StatMetricId =
  | 'students_trained'
  | 'automations_built'
  | 'uipath_certifications'
  | 'hours_automated'
  | 'uipath_blogs_published';

export type StatAvailabilityStatus = 'tracked' | 'not_tracked' | 'error';

export interface HomepageStatisticItem {
  id: StatMetricId | (string & {});
  title: string;
  status: StatAvailabilityStatus;
  value: number | null;
  displayValue: string;
  description: string;
  source: string;
}

export interface HomepageStatisticsResult {
  items: HomepageStatisticItem[];
  lastUpdated: string;
}

function buildStaticMetric(
  id: StatMetricId,
  title: string,
  value: number | string | null | undefined,
  defaultDescription: string,
  source: string
): HomepageStatisticItem {
  if (value === undefined || value === null || String(value).trim() === '') {
    return {
      id,
      title,
      status: 'not_tracked',
      value: null,
      displayValue: 'Not set',
      description: defaultDescription,
      source
    };
  }

  const raw = String(value).trim();
  const parsed = Number(raw.replace(/[^\d.]/g, ''));
  const numericVal = Number.isFinite(parsed) ? parsed : null;

  return {
    id,
    title,
    status: 'tracked',
    value: numericVal,
    displayValue: typeof value === 'number' ? value.toLocaleString() : raw,
    description: defaultDescription,
    source
  };
}

export interface StaticHomepageStatsInput {
  staticStudentsTrained?: number | string | null;
  staticCertifications?: number | string | null;
}

/**
 * Fetches homepage impact statistics:
 * - Students Trained & UiPath Certifications: static/manual admin-configured values from site_settings
 * - Automations Built & Hours Automated: dynamic via get_public_impact_statistics()
 * - UiPath Blogs Published: dynamic head-only count of PUBLISHED rows with valid slug/URL in public.articles
 */
export async function fetchHomepageStatistics(
  staticInput?: number | string | null | StaticHomepageStatsInput
): Promise<HomepageStatisticsResult> {
  const nowIso = new Date().toISOString();
  const opts: StaticHomepageStatsInput =
    staticInput !== null && typeof staticInput === 'object'
      ? staticInput
      : { staticStudentsTrained: staticInput };

  const studentsMetric = buildStaticMetric(
    'students_trained',
    'Students Trained',
    opts.staticStudentsTrained,
    'Workshops & training cohorts across engineering branches',
    'site_settings.totalStudentsTrained (static)'
  );

  const certificationsMetric = buildStaticMetric(
    'uipath_certifications',
    'UiPath Certifications',
    opts.staticCertifications,
    'Certified Associate & Specialist developers at ACE',
    'site_settings.totalCertifications (static)'
  );

  if (!isSupabaseConfigured()) {
    return {
      items: [
        studentsMetric,
        {
          id: 'automations_built',
          title: 'Automations Built',
          status: 'error',
          value: null,
          displayValue: 'Unavailable',
          description: 'Database connection is not configured',
          source: 'public.projects'
        },
        certificationsMetric,
        {
          id: 'hours_automated',
          title: 'Hours Automated',
          status: 'error',
          value: null,
          displayValue: 'Unavailable',
          description: 'Database connection is not configured',
          source: 'public.automation_impact_records'
        },
        {
          id: 'uipath_blogs_published',
          title: 'UiPath Blogs Published',
          status: 'error',
          value: null,
          displayValue: 'Unavailable',
          description: 'Database connection is not configured',
          source: 'public.articles'
        }
      ],
      lastUpdated: nowIso
    };
  }

  // Fetch published blogs count (status = PUBLISHED and valid non-empty slug/URL)
  let blogsMetric: HomepageStatisticItem;
  try {
    const { count: blogsCount, error: blogsError } = await supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PUBLISHED')
      .not('slug', 'is', null)
      .neq('slug', '');

    if (blogsError || blogsCount === null) {
      blogsMetric = {
        id: 'uipath_blogs_published',
        title: 'UiPath Blogs Published',
        status: 'error',
        value: null,
        displayValue: 'Unavailable',
        description: 'Unable to load published blogs count',
        source: 'public.articles'
      };
    } else {
      blogsMetric = {
        id: 'uipath_blogs_published',
        title: 'UiPath Blogs Published',
        status: 'tracked',
        value: blogsCount,
        displayValue: blogsCount.toLocaleString(),
        description: 'Published UiPath technical blogs & guides',
        source: 'public.articles (PUBLISHED, valid URL/slug)'
      };
    }
  } catch {
    blogsMetric = {
      id: 'uipath_blogs_published',
      title: 'UiPath Blogs Published',
      status: 'error',
      value: null,
      displayValue: 'Unavailable',
      description: 'Unable to load published blogs count',
      source: 'public.articles'
    };
  }

  // Fetch dynamic verified impact metrics from aggregate-only RPC
  try {
    const { data, error } = await supabase.rpc('get_public_impact_statistics');
    if (!error && data && typeof data === 'object') {
      const automationsBuilt = Number((data as any).automations_built ?? 0);
      const hoursAutomated = Number((data as any).hours_automated ?? 0);
      const lastUpdated = (data as any).last_updated || nowIso;

      return {
        items: [
          studentsMetric,
          {
            id: 'automations_built',
            title: 'Automations Built',
            status: 'tracked',
            value: automationsBuilt,
            displayValue: automationsBuilt.toLocaleString(),
            description: 'Approved & featured student automation projects',
            source: 'public.projects (Approved, Featured)'
          },
          certificationsMetric,
          {
            id: 'hours_automated',
            title: 'Hours Automated',
            status: 'tracked',
            value: hoursAutomated,
            displayValue: hoursAutomated.toLocaleString(undefined, { maximumFractionDigits: 1 }),
            description: 'Verified measured manual hours saved across deployed bots',
            source: 'public.automation_impact_records (VERIFIED, MEASURED)'
          },
          blogsMetric
        ],
        lastUpdated
      };
    }
  } catch {
    // Fall through to projects-only query if RPC is unavailable
  }

  let automationsMetric: HomepageStatisticItem;
  try {
    const { count, error } = await supabase
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .in('status', ['Approved', 'Featured']);

    if (error || count === null) {
      automationsMetric = {
        id: 'automations_built',
        title: 'Automations Built',
        status: 'error',
        value: null,
        displayValue: 'Unavailable',
        description: 'Unable to load verified project count',
        source: 'public.projects'
      };
    } else {
      automationsMetric = {
        id: 'automations_built',
        title: 'Automations Built',
        status: 'tracked',
        value: count,
        displayValue: count.toLocaleString(),
        description: 'Approved & featured student automation projects',
        source: 'public.projects (Approved, Featured)'
      };
    }
  } catch {
    automationsMetric = {
      id: 'automations_built',
      title: 'Automations Built',
      status: 'error',
      value: null,
      displayValue: 'Unavailable',
      description: 'Unable to load verified project count',
      source: 'public.projects'
    };
  }

  return {
    items: [
      studentsMetric,
      automationsMetric,
      certificationsMetric,
      {
        id: 'hours_automated',
        title: 'Hours Automated',
        status: 'not_tracked',
        value: null,
        displayValue: 'Not tracked yet',
        description: 'Documented automation time-saving records not yet tracked',
        source: 'NOT_TRACKED'
      },
      blogsMetric
    ],
    lastUpdated: nowIso
  };
}

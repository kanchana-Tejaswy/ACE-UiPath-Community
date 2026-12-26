import { 
  Activity, 
  ProjectShowcase, 
  CommunityResource, 
  LearningPath, 
  Challenge, 
  LeadershipMember, 
  SiteSettings, 
  ActivityDraft,
  Article,
  ArticleStatus
} from '../../types';
import { normalizeBannerAspectRatio } from '../../utils/bannerRatio';
import {
  DEFAULT_EVENT_TIMEZONE,
  computeEventStatus,
  formatTimeAmPm
} from '../../utils/eventLifecycle';
import { 
  DatabaseActivityRow, 
  DatabaseProjectRow, 
  DatabaseResourceRow, 
  DatabaseLearningPathRow, 
  DatabaseChallengeRow, 
  DatabaseLeadershipRow, 
  DatabaseActivityDraftRow,
  DatabaseArticleRow
} from './types';

// Activities
function parseEncodedTimeStart(raw?: string): { timeStart: string; timezone: string } {
  if (!raw) return { timeStart: '', timezone: DEFAULT_EVENT_TIMEZONE };
  const tzMatch = raw.match(/^(.*?)\s*\[([^\]]+)\]\s*$/);
  if (tzMatch) {
    return {
      timeStart: tzMatch[1].trim(),
      timezone: tzMatch[2].trim() || DEFAULT_EVENT_TIMEZONE
    };
  }
  return { timeStart: raw.trim(), timezone: DEFAULT_EVENT_TIMEZONE };
}

function parseEncodedTimeEnd(raw?: string, fallbackDate?: string): { timeEnd: string; endDate?: string } {
  if (!raw) return { timeEnd: '', endDate: fallbackDate };
  const clean = raw.trim();
  const dateTimeMatch = clean.match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/);
  if (dateTimeMatch) {
    return { endDate: dateTimeMatch[1], timeEnd: dateTimeMatch[2].trim() };
  }
  return { endDate: fallbackDate, timeEnd: clean };
}

export function mapActivityRowToEntity(row: DatabaseActivityRow): Activity {
  const { timeStart, timezone } = parseEncodedTimeStart(row.time_start);
  const { timeEnd, endDate } = parseEncodedTimeEnd(row.time_end, row.activity_date);
  const computed = computeEventStatus({
    date: row.activity_date,
    endDate,
    timeStart,
    timeEnd,
    timezone
  });

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category as any,
    eventType: row.event_type as any,
    date: row.activity_date,
    endDate,
    timezone,
    timeStart,
    timeEnd,
    venue: row.venue,
    summary: row.summary,
    fullDescriptionMd: row.full_description_md,
    objectives: row.objectives_text || [],
    agenda: row.agenda || [],
    uipathTopicsCovered: row.uipath_topics || [],
    learningOutcomes: row.learning_outcomes || [],
    bannerImage: row.banner_image_url,
    galleryImages: row.gallery_images && row.gallery_images.length > 0 ? row.gallery_images : [row.banner_image_url],
    recordingUrl: row.recording_url,
    slidesUrl: row.slides_url,
    githubUrl: row.github_url,
    workflowPackageUrl: row.workflow_package_url,
    status: computed.status,
    isFeatured: Boolean(row.is_featured),
    speakers: row.speakers || [],
    achievements: row.achievements || [],
    createdAt: row.created_at
  };
}

export function mapActivityEntityToRow(act: Activity): DatabaseActivityRow {
  const tz = act.timezone?.trim() || DEFAULT_EVENT_TIMEZONE;
  const formattedStart = formatTimeAmPm(act.timeStart) || act.timeStart || '10:00 AM';
  const encodedTimeStart = tz !== DEFAULT_EVENT_TIMEZONE ? `${formattedStart} [${tz}]` : formattedStart;
  const formattedEnd = formatTimeAmPm(act.timeEnd) || act.timeEnd || '';
  const hasSeparateEndDate = Boolean(act.endDate && act.date && act.endDate !== act.date);
  const encodedTimeEnd = formattedEnd
    ? (hasSeparateEndDate ? `${act.endDate} ${formattedEnd}` : formattedEnd)
    : '';
  const computed = computeEventStatus(act);

  return {
    id: act.id,
    slug: act.slug || act.id,
    title: act.title || 'Untitled Activity',
    category: act.category || 'WORKSHOP',
    event_type: act.eventType || 'WORKSHOP',
    activity_date: act.date || new Date().toISOString().split('T')[0],
    time_start: encodedTimeStart,
    time_end: encodedTimeEnd,
    venue: act.venue || 'ACE Campus',
    summary: act.summary || '',
    full_description_md: act.fullDescriptionMd || '',
    objectives_text: act.objectives || [],
    agenda: act.agenda || [],
    uipath_topics: act.uipathTopicsCovered || [],
    learning_outcomes: act.learningOutcomes || [],
    banner_image_url: act.bannerImage || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4',
    gallery_images: act.galleryImages || [],
    recording_url: act.recordingUrl || '',
    slides_url: act.slidesUrl || '',
    github_url: act.githubUrl || '',
    workflow_package_url: act.workflowPackageUrl || '',
    status: computed.status,
    is_featured: Boolean(act.isFeatured),
    speakers: act.speakers || [],
    achievements: act.achievements || [],
    updated_at: new Date().toISOString()
  };
}

// Projects
export function mapProjectRowToEntity(row: DatabaseProjectRow): ProjectShowcase {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    summary: row.summary,
    problemStatement: row.problem_statement,
    solutionDescription: row.solution_description,
    uipathToolsUsed: row.uipath_tools_used || [],
    roiMetrics: row.roi_metrics,
    repoUrl: row.repo_url,
    packageDownloadUrl: row.package_download_url,
    videoDemoUrl: row.video_demo_url,
    previewImages: row.preview_images && row.preview_images.length > 0 ? row.preview_images : ['https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'],
    authorName: row.author_name,
    authorRollNumber: row.author_roll_number,
    authorBranch: row.author_branch,
    authorAvatar: row.author_avatar,
    authorLinkedin: row.author_linkedin,
    status: row.status,
    downloadCount: row.download_count || 0,
    upvotes: row.upvotes || 0,
    createdAt: row.created_at || new Date().toISOString()
  };
}

export function mapProjectEntityToRow(proj: ProjectShowcase): DatabaseProjectRow {
  return {
    id: proj.id,
    slug: proj.slug || proj.id,
    title: proj.title || 'Untitled Project',
    tagline: proj.tagline || '',
    summary: proj.summary || '',
    problem_statement: proj.problemStatement || '',
    solution_description: proj.solutionDescription || '',
    uipath_tools_used: proj.uipathToolsUsed || ['UiPath Studio'],
    roi_metrics: typeof proj.roiMetrics === 'string' ? proj.roiMetrics : JSON.stringify(proj.roiMetrics || { hoursSaved: 0, accuracyImprovement: '0%' }),
    repo_url: proj.repoUrl || '',
    package_download_url: proj.packageDownloadUrl || '',
    video_demo_url: proj.videoDemoUrl || '',
    preview_images: proj.previewImages || [],
    author_name: proj.authorName || 'Community Contributor',
    author_roll_number: proj.authorRollNumber || '',
    author_branch: proj.authorBranch || 'CSE',
    author_avatar: proj.authorAvatar || '',
    author_linkedin: proj.authorLinkedin || '',
    status: proj.status || 'Approved',
    download_count: proj.downloadCount || 0,
    upvotes: proj.upvotes || 0,
    created_at: proj.createdAt || new Date().toISOString()
  };
}

// Resources
export function mapResourceRowToEntity(row: DatabaseResourceRow): CommunityResource {
  return {
    id: row.id,
    title: row.title,
    category: row.category as any,
    description: row.description,
    uipathVersion: row.uipath_version,
    downloadUrl: row.download_url,
    fileType: row.file_type as any,
    tags: row.tags || [],
    downloadCount: row.download_count || 0,
    createdAt: row.created_at
  };
}

export function mapResourceEntityToRow(res: CommunityResource): DatabaseResourceRow {
  return {
    id: res.id,
    title: res.title || 'Community Resource',
    category: res.category || 'WORKFLOW_TEMPLATE',
    description: res.description || '',
    uipath_version: res.uipathVersion || '2024.10',
    download_url: res.downloadUrl || '#',
    file_type: res.fileType || 'XAML',
    tags: res.tags || ['UiPath'],
    download_count: res.downloadCount || 0,
    created_at: res.createdAt || new Date().toISOString()
  };
}

// Learning Paths
export function mapLearningPathRowToEntity(row: DatabaseLearningPathRow): LearningPath {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    level: row.level as any,
    targetAudience: row.target_audience,
    estimatedHours: row.estimated_hours,
    iconName: row.icon_name,
    description: row.description,
    orderIndex: row.order_index,
    isPublished: row.is_published,
    modules: row.modules || []
  };
}

export function mapLearningPathEntityToRow(path: LearningPath): DatabaseLearningPathRow {
  const numericHours = typeof path.estimatedHours === 'number'
    ? path.estimatedHours
    : parseInt(String(path.estimatedHours || '32').replace(/\D/g, ''), 10) || 32;

  return {
    id: path.id,
    slug: path.slug || path.id,
    title: path.title || 'Learning Path',
    tagline: path.tagline || '',
    level: path.level || 'BEGINNER',
    target_audience: path.targetAudience || 'Students',
    estimated_hours: numericHours,
    icon_name: path.iconName || 'BookOpen',
    description: path.description || '',
    order_index: path.orderIndex || 1,
    is_published: path.isPublished !== false,
    modules: path.modules || []
  };
}

// Challenges
export function mapChallengeRowToEntity(row: DatabaseChallengeRow): Challenge {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    theme: row.theme,
    category: row.category as any,
    status: (row.status as any) || 'Active',
    startDate: row.start_date,
    endDate: row.end_date,
    startTime: row.start_time,
    endTime: row.end_time,
    registrationDeadline: row.registration_deadline,
    registrationDeadlineTime: row.registration_deadline_time,
    registrationUrl: row.registration_url,
    communityChannelUrl: row.community_channel_url,
    bannerImage: row.banner_image_url,
    isFeatured: Boolean(row.is_featured),
    prizePool: row.prize_pool,
    descriptionMd: row.description_md,
    rulesMd: row.rules_md,
    evaluationCriteria: row.evaluation_criteria || [],
    starterDatasetUrl: row.starter_dataset_url,
    submissionCount: row.submission_count || 0,
    recordings: row.recordings || [],
    useCases: row.use_cases || [],
    referenceMaterials: row.reference_materials || [],
    winners: row.winners || []
  };
}

export function mapChallengeEntityToRow(chal: Challenge): DatabaseChallengeRow {
  return {
    id: chal.id,
    slug: chal.slug || chal.id,
    title: chal.title || 'Untitled Challenge',
    theme: chal.theme || chal.title || 'Enterprise Automation',
    category: chal.category || 'HACKATHON',
    status: chal.status || 'ACTIVE',
    start_date: chal.startDate || new Date().toISOString().split('T')[0],
    end_date: chal.endDate || new Date().toISOString().split('T')[0],
    start_time: chal.startTime,
    end_time: chal.endTime,
    registration_deadline: chal.registrationDeadline,
    registration_deadline_time: chal.registrationDeadlineTime,
    registration_url: chal.registrationUrl,
    community_channel_url: chal.communityChannelUrl,
    banner_image_url: chal.bannerImage,
    is_featured: Boolean(chal.isFeatured),
    prize_pool: chal.prizePool || 'Certificates & Recognition',
    description_md: chal.descriptionMd || '',
    rules_md: chal.rulesMd || '',
    evaluation_criteria: chal.evaluationCriteria || [],
    starter_dataset_url: chal.starterDatasetUrl,
    submission_count: chal.submissionCount || 0,
    recordings: chal.recordings,
    use_cases: chal.useCases,
    reference_materials: chal.referenceMaterials,
    winners: chal.winners
  };
}

// Leadership
export function mapLeadershipRowToEntity(row: DatabaseLeadershipRow): LeadershipMember {
  const parts = row.academic_year?.includes('-') ? row.academic_year.split('-').map((s) => s.trim()) : [];
  const derivedStart = parts[0] || undefined;
  const derivedEnd = parts[1] || undefined;
  const isAlumniCategory = row.category === 'Alumni' || row.category === 'Alumni Mentor';

  const categories = Array.isArray(row.roster_categories) && row.roster_categories.length > 0
    ? (row.roster_categories as any[])
    : [row.category || 'Core Team Member'];

  return {
    id: row.id,
    name: row.name,
    roleTitle: row.role_title,
    category: (categories[0] || row.category || 'Core Team Member') as any,
    rosterCategories: categories as any,
    academicYear: row.academic_year,
    avatarUrl: row.avatar_url,
    startYear: row.start_year ?? derivedStart,
    endYear: row.end_year ?? (derivedEnd === 'Present' ? undefined : derivedEnd),
    isActive: row.is_active !== undefined ? row.is_active : !isAlumniCategory,
    department: row.department ?? undefined,
    linkedinUrl: row.linkedin_url ?? undefined,
    githubUrl: row.github_url ?? undefined,
    uipathProfileUrl: row.uipath_profile_url ?? undefined,
    bio: row.bio,
    contributions: row.contributions || [],
    orderIndex: row.order_index
  };
}

export function mapLeadershipEntityToRow(lead: LeadershipMember): DatabaseLeadershipRow {
  // Format standardized tenure string for academic_year
  const computedTenure = lead.startYear
    ? `${lead.startYear} - ${lead.isActive !== false ? 'Present' : (lead.endYear || 'Past')}`
    : (lead.academicYear || '2024 - Present');

  const categories = Array.isArray(lead.rosterCategories) && lead.rosterCategories.length > 0
    ? lead.rosterCategories
    : [lead.category || 'Core Team Member'];

  const toNullable = (val?: string | number | null): string | null => {
    if (val === undefined || val === null) return null;
    const trimmed = String(val).trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  return {
    id: lead.id,
    name: lead.name || 'Team Member',
    role_title: lead.roleTitle || 'Community Contributor',
    category: String(categories[0] || lead.category || 'Core Team Member'),
    roster_categories: categories.map(String),
    academic_year: computedTenure,
    avatar_url: lead.avatarUrl ?? '',
    start_year: toNullable(lead.startYear),
    end_year: lead.isActive !== false ? null : toNullable(lead.endYear),
    is_active: lead.isActive !== false,
    department: toNullable(lead.department),
    linkedin_url: toNullable(lead.linkedinUrl),
    github_url: toNullable(lead.githubUrl),
    uipath_profile_url: toNullable(lead.uipathProfileUrl),
    bio: lead.bio || '',
    contributions: Array.isArray(lead.contributions)
      ? lead.contributions.filter(Boolean).map(String)
      : (typeof lead.contributions === 'string' && (lead.contributions as string).trim() ? [(lead.contributions as string).trim()] : []),
    order_index: lead.orderIndex || 1
  };
}

// Activity Drafts
export function mapActivityDraftRowToEntity(row: DatabaseActivityDraftRow): ActivityDraft {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category as any,
    eventType: row.event_type as any,
    date: row.activity_date,
    timeStart: row.time_start,
    timeEnd: row.time_end,
    venue: row.venue,
    summary: row.summary,
    fullDescriptionMd: row.full_description_md || '',
    objectives: row.objectives || [],
    agenda: row.agenda || [],
    uipathTopicsCovered: row.uipath_topics_covered || [],
    learningOutcomes: row.learning_outcomes || [],
    bannerImage: row.banner_image || '',
    galleryImages: row.gallery_images || [],
    recordingUrl: row.recording_url,
    slidesUrl: row.slides_url,
    githubUrl: row.github_url,
    workflowPackageUrl: row.workflow_package_url,
    speakers: row.speakers || [],
    achievements: row.achievements || [],
    status: row.status as any,
    isFeatured: Boolean(row.is_featured),
    createdBy: row.created_by,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    reviewNotes: row.review_notes,
    completionPercentage: row.completion_percentage || 50
  };
}

export function mapActivityDraftEntityToRow(draft: ActivityDraft): DatabaseActivityDraftRow {
  return {
    id: draft.id,
    slug: draft.slug || draft.id,
    title: draft.title || 'Untitled Draft',
    category: draft.category || 'WORKSHOP',
    event_type: draft.eventType || 'WORKSHOP',
    activity_date: draft.date || new Date().toISOString().split('T')[0],
    time_start: draft.timeStart || '10:00 AM',
    time_end: draft.timeEnd || '01:00 PM',
    venue: draft.venue || 'ACE Campus',
    summary: draft.summary || '',
    full_description_md: draft.fullDescriptionMd || '',
    objectives: draft.objectives || [],
    agenda: draft.agenda || [],
    uipath_topics_covered: draft.uipathTopicsCovered || [],
    learning_outcomes: draft.learningOutcomes || [],
    banner_image: draft.bannerImage || '',
    gallery_images: draft.galleryImages || [],
    recording_url: draft.recordingUrl,
    slides_url: draft.slidesUrl,
    github_url: draft.githubUrl,
    workflow_package_url: draft.workflowPackageUrl,
    speakers: draft.speakers || [],
    achievements: draft.achievements || [],
    status: draft.status || 'DRAFT',
    is_featured: Boolean(draft.isFeatured),
    created_by: draft.createdBy || 'Core Team',
    created_at: draft.createdAt || new Date().toISOString(),
    updated_at: draft.updatedAt || new Date().toISOString(),
    submitted_at: draft.submittedAt,
    reviewed_at: draft.reviewedAt,
    review_notes: draft.reviewNotes,
    completion_percentage: draft.completionPercentage || 50
  };
}

// Articles & Technical Write-ups
export function mapArticleRowToEntity(row: DatabaseArticleRow): Article {
  const normalizedRatio = normalizeBannerAspectRatio(row.aspect_ratio);
  const rawStatus = String(row.status || 'PUBLISHED').toUpperCase().trim();
  const normalizedStatus: ArticleStatus = (rawStatus === 'DRAFT' || rawStatus === 'SCHEDULED')
    ? rawStatus
    : 'PUBLISHED';

  return {
    id: row.id,
    slug: row.slug || row.id,
    title: row.title || 'Untitled Publication',
    excerpt: row.excerpt || '',
    content: row.content || '',
    coverImage: row.cover_image,
    coverImageUrl: row.cover_image,
    aspectRatio: normalizedRatio,
    coverBanner: {
      url: row.cover_image,
      aspectRatio: normalizedRatio
    },
    category: row.category as any,
    authorId: row.author_id,
    authorName: row.author_name || 'ACE Core Team',
    authorRole: row.author_role || 'Community Author',
    authorAvatar: row.author_avatar,
    status: normalizedStatus,
    scheduledAt: row.scheduled_at,
    publishedAt: row.published_at || (normalizedStatus === 'PUBLISHED' ? (row.created_at || new Date().toISOString()) : undefined),
    isFeatured: Boolean(row.is_featured),
    views: row.views || 0,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    createdBy: row.created_by,
    updatedBy: row.updated_by
  };
}

export function mapArticleEntityToRow(article: Article): DatabaseArticleRow {
  const ratio = normalizeBannerAspectRatio(article.coverBanner?.aspectRatio || article.aspectRatio);
  const rawStatus = String(article.status || 'PUBLISHED').toUpperCase().trim();
  const normalizedStatus = (rawStatus === 'DRAFT' || rawStatus === 'SCHEDULED') ? rawStatus : 'PUBLISHED';

  return {
    id: article.id,
    slug: article.slug || article.id,
    title: article.title || 'Untitled Article',
    excerpt: article.excerpt || '',
    content: article.content || '',
    cover_image: article.coverBanner?.url || article.coverImageUrl || article.coverImage || '',
    aspect_ratio: ratio,
    category: article.category || 'TUTORIAL',
    author_id: article.authorId,
    author_name: article.authorName || 'ACE UiPath Core Team',
    author_role: article.authorRole || 'Community Author',
    author_avatar: article.authorAvatar,
    status: normalizedStatus,
    scheduled_at: article.scheduledAt,
    published_at: article.publishedAt || (normalizedStatus === 'PUBLISHED' ? new Date().toISOString() : undefined),
    is_featured: Boolean(article.isFeatured),
    views: article.views || 0,
    created_at: article.createdAt || new Date().toISOString(),
    updated_at: article.updatedAt || new Date().toISOString(),
    created_by: article.createdBy,
    updated_by: article.updatedBy
  };
}


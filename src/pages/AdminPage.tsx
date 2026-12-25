import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, 
  Layers, 
  Trophy, 
  FileCode, 
  Plus, 
  Edit3, 
  Trash2, 
  Download, 
  CheckCircle2, 
  Save, 
  X,
  LayoutDashboard,
  Shield,
  Search,
  BookOpen,
  Users,
  BarChart3,
  Calendar,
  Sparkles,
  AlertTriangle,
  Megaphone,
  History,
  Eye,
  EyeOff,
  Star,
  ExternalLink,
  Newspaper,
  Upload,
  Linkedin,
  Github,
  Globe,
  Loader2,
  Video,
  PlayCircle,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Award,
  Cloud,
  CloudOff,
  RefreshCw,
  Sliders,
  Filter
} from 'lucide-react';
import { DEFAULT_ACTIVITY_CATEGORIES, DEFAULT_ACTIVITY_YEARS, DEFAULT_ACTIVITY_MODES } from '../data/initialData';
import { deriveEventAnnouncements } from '../utils/announcementsSync';
import { isSupabaseConfigured } from '../lib/supabase/client';
import { migrateLocalToSupabase, MigrationReport } from '../lib/supabase/migration';

import { 
  Activity, 
  LearningPath,
  LearningModule,
  ProjectShowcase, 
  Challenge, 
  CommunityResource, 
  SiteSettings, 
  User,
  UserRole,
  UserStatus,
  ActivityDraft,
  DraftStatus,
  AnalyticsEvent,
  CommunityStatistic,
  Announcement,
  TimelineMilestone,
  LeadershipMember,
  RosterCategory,
  Article
} from '../types';

import { 
  ROSTER_CATEGORIES, 
  getRosterBadgeConfig, 
  getMemberCategories,
  getMemberTenure, 
  getMemberInitials, 
  isMemberActive 
} from '../utils/rosterBadges';
import { uploadMemberAvatarImage } from '../lib/supabase/services';

import { UserManagementSection } from '../components/UserManagementSection';
import { AdminAnalyticsSection } from '../components/AdminAnalyticsSection';
import { CommunityImpactSection } from '../components/CommunityImpactSection';
import { EventEditorModal } from '../components/EventEditorModal';
import { ProjectEditorModal } from '../components/ProjectEditorModal';
import { ChallengeEditorModal } from '../components/ChallengeEditorModal';
import { LearningAcademyCMS } from '../components/academy/LearningAcademyCMS';

interface Props {
  activities: Activity[];
  learningPaths: LearningPath[];
  projects: ProjectShowcase[];
  challenges: Challenge[];
  resources: CommunityResource[];
  articles?: Article[];
  leadership?: LeadershipMember[];
  activityDrafts?: ActivityDraft[];
  users?: User[];
  analyticsEvents?: AnalyticsEvent[];
  completedModuleIds?: string[];
  settings: SiteSettings;
  currentUser: User;
  onSaveActivity: (act: Activity) => void;
  onDeleteActivity: (id: string) => void;
  onSaveProject: (proj: ProjectShowcase) => void;
  onDeleteProject: (id: string) => void;
  onSaveChallenge: (chal: Challenge) => void;
  onDeleteChallenge?: (id: string) => void;
  onSaveResource: (res: CommunityResource) => void;
  onDeleteResource: (id: string) => void;
  onSaveLeadership?: (member: LeadershipMember) => Promise<{ success: boolean; error?: string }> | Promise<boolean> | void;
  onDeleteLeadership?: (id: string) => Promise<{ success: boolean; error?: string }> | Promise<boolean> | void;
  onSaveLearningPath?: (path: LearningPath) => void;
  onDeleteLearningPath?: (id: string) => void;
  onSaveStatistic?: (stat: CommunityStatistic) => void;
  onDeleteStatistic?: (id: string) => void;
  onSaveAnnouncement?: (ann: Announcement) => void;
  onDeleteAnnouncement?: (id: string) => void;
  onSaveTimelineMilestone?: (milestone: TimelineMilestone) => void;
  onDeleteTimelineMilestone?: (id: string) => void;
  onSaveArticle?: (art: Article) => void;
  onDeleteArticle?: (id: string) => void;
  onReviewDraft?: (id: string, status: DraftStatus, notes?: string) => void;
  onPublishDraft?: (id: string) => void;
  onUpdateUserRole?: (userId: string, role: UserRole) => void;
  onUpdateUserStatus?: (userId: string, status: UserStatus) => void;
  onUpdateSettings: (newSettings: Partial<SiteSettings>) => void;
  onResetData: () => void;
  onExportJson: () => string;
  onImportJson: (json: string) => { success: boolean; error?: string };
  onNavigate: (view: string, detailId?: string) => void;
}

export const AdminPage: React.FC<Props> = ({
  activities,
  learningPaths,
  projects,
  challenges,
  resources,
  leadership = [],
  activityDrafts = [],
  users = [],
  analyticsEvents = [],
  completedModuleIds = [],
  settings,
  currentUser,
  onSaveActivity,
  onDeleteActivity,
  onSaveProject,
  onDeleteProject,
  onSaveChallenge,
  onDeleteChallenge,
  onSaveResource,
  onDeleteResource,
  onSaveLeadership,
  onDeleteLeadership,
  onSaveLearningPath,
  onDeleteLearningPath,
  onSaveStatistic,
  onDeleteStatistic,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onSaveTimelineMilestone,
  onDeleteTimelineMilestone,
  onSaveArticle,
  onDeleteArticle,
  onReviewDraft,
  onPublishDraft,
  onUpdateUserRole,
  onUpdateUserStatus,
  onUpdateSettings,
  onResetData,
  onExportJson,
  onImportJson,
  onNavigate,
  articles = []
}) => {
  const [activeTab, setActiveTab] = useState<
    'homepage' | 'about' | 'impact' | 'statistics' | 'events' | 'projects' | 'learning' | 'blogs' | 'hackathons' | 'resources' | 'timeline' | 'team' | 'announcements' | 'review_queue' | 'users' | 'analytics' | 'backup'
  >('homepage');

  const [articleFilter, setArticleFilter] = useState<'ALL' | 'PUBLISHED' | 'SCHEDULED' | 'DRAFT'>('ALL');
  const [articleSearch, setArticleSearch] = useState('');

  // Success toast state
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // 1. HOMEPAGE FORM STATE
  const [heroHeading, setHeroHeading] = useState(settings.heroHeading || 'ACE UiPath Community');
  const [heroTagline, setHeroTagline] = useState(settings.heroTagline || 'A student community at ACE Engineering College focused on learning, building and exploring automation.');
  const [heroSubheadline, setHeroSubheadline] = useState(settings.heroSubheadline || '');
  const [primaryCtaText, setPrimaryCtaText] = useState(settings.primaryCtaText || 'Explore the Community');
  const [primaryCtaLink, setPrimaryCtaLink] = useState(settings.primaryCtaLink || 'activities');
  const [secondaryCtaText, setSecondaryCtaText] = useState(settings.secondaryCtaText || 'Start Learning');
  const [secondaryCtaLink, setSecondaryCtaLink] = useState(settings.secondaryCtaLink || 'learn');
  const [featuredActivityId, setFeaturedActivityId] = useState(settings.featuredActivityId || activities[0]?.id || '');
  const [storyHeading, setStoryHeading] = useState(settings.communityStoryHeading || 'Built by Students, Powered by UiPath');
  const [storyText, setStoryText] = useState(settings.communityStoryText || '');
  const [storyHighlight, setStoryHighlight] = useState(settings.communityStoryHighlight || '');
  const [storyImageUrl, setStoryImageUrl] = useState(settings.communityStoryImageUrl || '/ace-campus.jpg');
  const [allianceId, setAllianceId] = useState(settings.uipathAllianceId || '');
  const [communityEmail, setCommunityEmail] = useState(settings.communityEmail || 'uipath.community@aceec.ac.in');
  const campusImageFileInputRef = useRef<HTMLInputElement | null>(null);
  const aboutImageFileInputRef = useRef<HTMLInputElement | null>(null);

  // Activity Filters & Categories CMS State
  const [showFilterConfig, setShowFilterConfig] = useState(false);
  const [newAdminCategory, setNewAdminCategory] = useState('');
  const [newAdminYear, setNewAdminYear] = useState('');
  const [newAdminMode, setNewAdminMode] = useState('');

  const adminCategories = (settings.activityCategories && settings.activityCategories.length > 0)
    ? settings.activityCategories
    : DEFAULT_ACTIVITY_CATEGORIES;

  const adminYears = (settings.activityYears && settings.activityYears.length > 0)
    ? settings.activityYears
    : DEFAULT_ACTIVITY_YEARS;

  const adminModes = (settings.activityModes && settings.activityModes.length > 0)
    ? settings.activityModes
    : DEFAULT_ACTIVITY_MODES;

  const handleAdminAddCategory = () => {
    const trimmed = newAdminCategory.trim();
    if (!trimmed) return;
    if (!adminCategories.includes(trimmed)) {
      const updated = [...adminCategories, trimmed];
      onUpdateSettings({ activityCategories: updated });
      showToast(`Category "${trimmed}" added to system.`);
    }
    setNewAdminCategory('');
  };

  const handleAdminRemoveCategory = (cat: string) => {
    if (adminCategories.length <= 1) {
      alert('At least one category must remain.');
      return;
    }
    const updated = adminCategories.filter((c) => c !== cat);
    onUpdateSettings({ activityCategories: updated });
    showToast(`Category "${cat}" removed.`);
  };

  const handleAdminAddYear = () => {
    const trimmed = newAdminYear.trim();
    if (!trimmed || !/^\d{4}$/.test(trimmed)) {
      alert('Please enter a valid 4-digit year (e.g., 2027)');
      return;
    }
    if (!adminYears.includes(trimmed)) {
      const updated = [trimmed, ...adminYears].sort((a, b) => Number(b) - Number(a));
      onUpdateSettings({ activityYears: updated });
      showToast(`Year "${trimmed}" added.`);
    }
    setNewAdminYear('');
  };

  const handleAdminRemoveYear = (yr: string) => {
    if (adminYears.length <= 1) {
      alert('At least one year must remain.');
      return;
    }
    const updated = adminYears.filter((y) => y !== yr);
    onUpdateSettings({ activityYears: updated });
    showToast(`Year "${yr}" removed.`);
  };

  const handleAdminAddMode = () => {
    const trimmed = newAdminMode.trim();
    if (!trimmed) return;
    if (!adminModes.includes(trimmed)) {
      const updated = [...adminModes, trimmed];
      onUpdateSettings({ activityModes: updated });
      showToast(`Mode "${trimmed}" added.`);
    }
    setNewAdminMode('');
  };

  const handleAdminRemoveMode = (m: string) => {
    if (adminModes.length <= 1) {
      alert('At least one mode must remain.');
      return;
    }
    const updated = adminModes.filter((item) => item !== m);
    onUpdateSettings({ activityModes: updated });
    showToast(`Mode "${m}" removed.`);
  };

  const handleAdminResetFilters = () => {
    if (!window.confirm('Reset all categories, years, and delivery modes back to system defaults?')) return;
    onUpdateSettings({
      activityCategories: DEFAULT_ACTIVITY_CATEGORIES,
      activityYears: DEFAULT_ACTIVITY_YEARS,
      activityModes: DEFAULT_ACTIVITY_MODES
    });
    showToast('Filters reset to default configuration.');
  };

  // ABOUT PAGE & STORY FORM STATE
  const [aboutBadge, setAboutBadge] = useState(settings.aboutBadge || 'Institutional Legacy & Leadership');
  const [aboutTitle, setAboutTitle] = useState(settings.aboutTitle || 'The Story of ACE UiPath Community');
  const [aboutDescription, setAboutDescription] = useState(settings.aboutDescription || 'Founded at ACE Engineering College, our mission is to cultivate world-class automation engineers, bridge academia with Fortune-500 enterprise RPA practices, and maintain a permanent institutional repository of student innovations.');
  const [aboutGenesisTitle, setAboutGenesisTitle] = useState(settings.aboutGenesisTitle || 'The Genesis (2022)');
  const [aboutGenesisParagraph1, setAboutGenesisParagraph1] = useState(settings.aboutGenesisParagraph1 || 'Recognizing the exponential rise of Robotic Process Automation in Fortune 500 enterprises, student visionary Siddharth Rao and faculty mentor Dr. S. K. Murthy established the ACE UiPath Student Chapter in 2022.');
  const [aboutGenesisParagraph2, setAboutGenesisParagraph2] = useState(settings.aboutGenesisParagraph2 || 'What began as an informal 20-student study circle quickly evolved into a campus-wide center of excellence, securing official recognition from the UiPath Academic Alliance.');
  const [aboutImpactTitle, setAboutImpactTitle] = useState(settings.aboutImpactTitle || 'Scaling to Enterprise Impact (2024-2026)');
  const [aboutImpactParagraph1, setAboutImpactParagraph1] = useState(settings.aboutImpactParagraph1 || 'Under the leadership of Kanchana Tejaswy and Rohit Varma, the community transitioned from basic script training to building real-world enterprise automations.');
  const [aboutImpactParagraph2, setAboutImpactParagraph2] = useState(settings.aboutImpactParagraph2 || 'Students engineered bots that automate college result calculations, Koha LMS library fines, and medical prescription parsing, saving thousands of faculty hours.');
  const [aboutAccreditationBadge, setAboutAccreditationBadge] = useState(settings.aboutAccreditationBadge || 'OFFICIAL ACCREDITATION');
  const [aboutAccreditationTitle, setAboutAccreditationTitle] = useState(settings.aboutAccreditationTitle || 'UiPath Academic Alliance Educator Partner');
  const [aboutAccreditationDescription, setAboutAccreditationDescription] = useState(settings.aboutAccreditationDescription || 'ACE Engineering College is an official member of the global UiPath Academic Alliance. Our curriculum aligns directly with the official UiPath Certified Associate & Advanced RPA Developer blueprints.');
  const [aboutAllianceIdLabel, setAboutAllianceIdLabel] = useState(settings.aboutAllianceIdLabel || 'ALLIANCE PARTNER ID');
  const [aboutAllianceId, setAboutAllianceId] = useState(settings.uipathAllianceId || 'ACE-UIPATH-EDU-ALLIANCE-9421');
  const [aboutLeadershipBadge, setAboutLeadershipBadge] = useState(settings.aboutLeadershipBadge || 'Community Stewards');
  const [aboutLeadershipTitle, setAboutLeadershipTitle] = useState(settings.aboutLeadershipTitle || 'Leadership & Core Team Wall');
  const [aboutLeadershipSubtitle, setAboutLeadershipSubtitle] = useState(settings.aboutLeadershipSubtitle || 'The dedicated students, faculty advisors, and alumni mentors who steer the ACE UiPath Community.');

  const handleSaveHomepage = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      heroHeading,
      heroTagline,
      heroSubheadline,
      primaryCtaText,
      primaryCtaLink,
      secondaryCtaText,
      secondaryCtaLink,
      featuredActivityId,
      communityStoryHeading: storyHeading,
      communityStoryText: storyText,
      communityStoryHighlight: storyHighlight,
      communityStoryImageUrl: storyImageUrl,
      communityEmail
    });
    showToast('Homepage & Community Story saved successfully! Changes are live.');
  };

  const handleSaveAboutPage = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      communityStoryHeading: storyHeading,
      communityStoryText: storyText,
      communityStoryHighlight: storyHighlight,
      communityStoryImageUrl: storyImageUrl,
      aboutBadge,
      aboutTitle,
      aboutDescription,
      aboutGenesisTitle,
      aboutGenesisParagraph1,
      aboutGenesisParagraph2,
      aboutImpactTitle,
      aboutImpactParagraph1,
      aboutImpactParagraph2,
      aboutAccreditationBadge,
      aboutAccreditationTitle,
      aboutAccreditationDescription,
      aboutAllianceIdLabel,
      aboutLeadershipBadge,
      aboutLeadershipTitle,
      aboutLeadershipSubtitle,
      uipathAllianceId: aboutAllianceId
    });
    showToast('About Page & Story content saved successfully! Changes are live.');
  };

  const handleResetAboutDefaults = () => {
    if (!window.confirm('Reset all About Page and Story texts back to the institutional defaults?')) return;
    setStoryHeading('Built by Students, Powered by UiPath');
    setStoryText('Founded in 2022 under the department of CSE & IT, the ACE UiPath Community started as a group of 15 students eager to automate routine campus processes. Today, it stands as one of the premier student automation hubs in the region.');
    setStoryHighlight('Recognized by UiPath Academic Alliance with 450+ students trained and 38 software bots deployed across college administration.');
    setStoryImageUrl('/ace-campus.jpg');
    setAboutBadge('Institutional Legacy & Leadership');
    setAboutTitle('The Story of ACE UiPath Community');
    setAboutDescription('Founded at ACE Engineering College, our mission is to cultivate world-class automation engineers, bridge academia with Fortune-500 enterprise RPA practices, and maintain a permanent institutional repository of student innovations.');
    setAboutGenesisTitle('The Genesis (2022)');
    setAboutGenesisParagraph1('Recognizing the exponential rise of Robotic Process Automation in Fortune 500 enterprises, student visionary Siddharth Rao and faculty mentor Dr. S. K. Murthy established the ACE UiPath Student Chapter in 2022.');
    setAboutGenesisParagraph2('What began as an informal 20-student study circle quickly evolved into a campus-wide center of excellence, securing official recognition from the UiPath Academic Alliance.');
    setAboutImpactTitle('Scaling to Enterprise Impact (2024-2026)');
    setAboutImpactParagraph1('Under the leadership of Kanchana Tejaswy and Rohit Varma, the community transitioned from basic script training to building real-world enterprise automations.');
    setAboutImpactParagraph2('Students engineered bots that automate college result calculations, Koha LMS library fines, and medical prescription parsing, saving thousands of faculty hours.');
    setAboutAccreditationBadge('OFFICIAL ACCREDITATION');
    setAboutAccreditationTitle('UiPath Academic Alliance Educator Partner');
    setAboutAccreditationDescription('ACE Engineering College is an official member of the global UiPath Academic Alliance. Our curriculum aligns directly with the official UiPath Certified Associate & Advanced RPA Developer blueprints.');
    setAboutAllianceIdLabel('ALLIANCE PARTNER ID');
    setAboutAllianceId('ACE-UIPATH-EDU-ALLIANCE-9421');
    setAboutLeadershipBadge('Community Stewards');
    setAboutLeadershipTitle('Leadership & Core Team Wall');
    setAboutLeadershipSubtitle('The dedicated students, faculty advisors, and alumni mentors who steer the ACE UiPath Community.');
  };

  // 2. STATISTICS STATE & MODAL
  const currentStatistics = settings.statistics || [
    { id: 'stat_1', title: 'Students Trained', value: '950+', description: 'Workshops across branches', visible: true, order: 1 },
    { id: 'stat_2', title: 'Automations Built', value: '140+', description: 'Real bots deployed for campus needs', visible: true, order: 2 },
    { id: 'stat_3', title: 'UiPath Certifications', value: '95+', description: 'Certified Associate developers', visible: true, order: 3 },
    { id: 'stat_4', title: 'Hours Automated', value: '3,800+', description: 'Saved in academic tasks', visible: true, order: 4 }
  ];

  const [editingStat, setEditingStat] = useState<CommunityStatistic | null>(null);
  const [isStatModalOpen, setIsStatModalOpen] = useState(false);

  const handleOpenStatModal = (stat?: CommunityStatistic) => {
    if (stat) {
      setEditingStat(stat);
    } else {
      setEditingStat({
        id: `stat_${Date.now()}`,
        title: '',
        value: '',
        description: '',
        visible: true,
        order: currentStatistics.length + 1
      });
    }
    setIsStatModalOpen(true);
  };

  const handleSaveStatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStat || !editingStat.title || !editingStat.value) return;
    if (onSaveStatistic) {
      onSaveStatistic(editingStat);
    } else {
      const idx = currentStatistics.findIndex((s) => s.id === editingStat.id);
      let updated: CommunityStatistic[];
      if (idx >= 0) {
        updated = [...currentStatistics];
        updated[idx] = editingStat;
      } else {
        updated = [...currentStatistics, editingStat];
      }
      onUpdateSettings({ statistics: updated });
    }
    setIsStatModalOpen(false);
    showToast(`Statistic "${editingStat.title}" updated.`);
  };

  const handleDeleteStat = (id: string) => {
    if (onDeleteStatistic) {
      onDeleteStatistic(id);
    } else {
      const updated = currentStatistics.filter((s) => s.id !== id);
      onUpdateSettings({ statistics: updated });
    }
    showToast('Statistic removed.');
  };

  // 3. EVENTS / ACTIVITIES STATE & MODAL
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  const handleOpenActivityModal = (act?: Activity) => {
    if (act) {
      setEditingActivity(act);
    } else {
      setEditingActivity({
        id: `act_${Date.now()}`,
        slug: `activity-${Date.now()}`,
        title: '',
        category: 'Workshop',
        eventType: 'Offline',
        date: new Date().toISOString().split('T')[0],
        timeStart: '10:00 AM',
        timeEnd: '01:00 PM',
        venue: 'ACE Engineering College',
        summary: '',
        fullDescriptionMd: '',
        objectives: [],
        agenda: [],
        uipathTopicsCovered: ['UiPath Studio'],
        learningOutcomes: [],
        bannerImage: '/uipath-session-1.png',
        galleryImages: [],
        status: 'Upcoming',
        isFeatured: false,
        registrationUrl: '',
        meetingUrl: '',
        capacity: '',
        targetAudience: '',
        speakers: [{ id: `spk_${Date.now()}`, name: '', roleTitle: '', organization: '', avatarUrl: '', linkedinUrl: '', bio: '' }]
      });
    }
    setIsActivityModalOpen(true);
  };

  const handleSaveActivityModal = (actToSave: Activity, makeFeatured: boolean) => {
    onSaveActivity(actToSave);
    if (makeFeatured) {
      setFeaturedActivityId(actToSave.id);
      onUpdateSettings({ featuredActivityId: actToSave.id });
    } else if (featuredActivityId === actToSave.id && !makeFeatured) {
      setFeaturedActivityId('');
      onUpdateSettings({ featuredActivityId: '' });
    }
    setIsActivityModalOpen(false);
    showToast(`Event "${actToSave.title}" saved successfully.`);
  };

  // 4. PROJECTS STATE & MODAL
  const [editingProject, setEditingProject] = useState<ProjectShowcase | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  const handleOpenProjectModal = (proj?: ProjectShowcase) => {
    if (proj) {
      setEditingProject(proj);
    } else {
      setEditingProject({
        id: `proj_${Date.now()}`,
        slug: `project-${Date.now()}`,
        title: '',
        tagline: '',
        summary: '',
        problemStatement: '',
        solutionDescription: '',
        workflowArchitecture: 'REFramework (Robotic Enterprise Framework)',
        automationType: ['Studio Desktop Automation'],
        uipathToolsUsed: ['UiPath Studio', 'REFramework'],
        roiMetrics: 'Saves 25 hours/month • 99.5% accuracy',
        repoUrl: '',
        packageDownloadUrl: '',
        videoDemoUrl: '',
        thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
        previewImages: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80'],
        authorName: currentUser.name || '',
        authorBranch: currentUser.branch || 'Computer Science & Engineering',
        authorRollNumber: currentUser.rollNumber || '',
        authorLinkedin: currentUser.linkedinUrl || '',
        contributors: [],
        status: 'Approved',
        downloadCount: 0,
        upvotes: 0,
        createdAt: new Date().toISOString().split('T')[0]
      });
    }
    setIsProjectModalOpen(true);
  };

  const handleSaveProjectModal = (projToSave: ProjectShowcase) => {
    onSaveProject(projToSave);
    setIsProjectModalOpen(false);
    showToast(`Project "${projToSave.title}" saved successfully.`);
  };

  // 5. TIMELINE MILESTONES STATE & MODAL
  const currentTimeline = settings.timelineMilestones || [];
  const [editingMilestone, setEditingMilestone] = useState<TimelineMilestone | null>(null);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);

  const handleOpenMilestoneModal = (milestone?: TimelineMilestone) => {
    if (milestone) {
      setEditingMilestone(milestone);
    } else {
      setEditingMilestone({
        id: `tm_${Date.now()}`,
        year: '2026',
        title: '',
        category: 'Milestone',
        description: '',
        imageUrl: '',
        date: '',
        order: currentTimeline.length + 1
      });
    }
    setIsMilestoneModalOpen(true);
  };

  const handleSaveMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone || !editingMilestone.title || !editingMilestone.year) return;
    if (onSaveTimelineMilestone) {
      onSaveTimelineMilestone(editingMilestone);
    } else {
      const idx = currentTimeline.findIndex((m) => m.id === editingMilestone.id);
      let updated: TimelineMilestone[];
      if (idx >= 0) {
        updated = [...currentTimeline];
        updated[idx] = editingMilestone;
      } else {
        updated = [...currentTimeline, editingMilestone];
      }
      onUpdateSettings({ timelineMilestones: updated });
    }
    setIsMilestoneModalOpen(false);
    showToast(`Timeline milestone for ${editingMilestone.year} saved.`);
  };

  const handleDeleteMilestone = (id: string) => {
    if (onDeleteTimelineMilestone) {
      onDeleteTimelineMilestone(id);
    } else {
      const updated = currentTimeline.filter((m) => m.id !== id);
      onUpdateSettings({ timelineMilestones: updated });
    }
    showToast('Milestone removed.');
  };

  // 6. ANNOUNCEMENTS STATE & MODAL
  const currentAnnouncements = settings.announcements || [];
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);

  const handleOpenAnnouncementModal = (ann?: Announcement) => {
    if (ann) {
      setEditingAnnouncement(ann);
    } else {
      setEditingAnnouncement({
        id: `ann_${Date.now()}`,
        title: '',
        message: '',
        date: new Date().toISOString().split('T')[0],
        link: 'activities',
        isActive: true
      });
    }
    setIsAnnouncementModalOpen(true);
  };

  const handleSaveAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnnouncement || !editingAnnouncement.title || !editingAnnouncement.message) return;
    if (onSaveAnnouncement) {
      onSaveAnnouncement(editingAnnouncement);
    } else {
      const idx = currentAnnouncements.findIndex((a) => a.id === editingAnnouncement.id);
      let updated: Announcement[];
      if (idx >= 0) {
        updated = [...currentAnnouncements];
        updated[idx] = editingAnnouncement;
      } else {
        updated = [editingAnnouncement, ...currentAnnouncements];
      }
      onUpdateSettings({ announcements: updated });
    }
    setIsAnnouncementModalOpen(false);
    showToast(`Announcement "${editingAnnouncement.title}" saved.`);
  };

  const handleDeleteAnnouncement = (id: string) => {
    if (onDeleteAnnouncement) {
      onDeleteAnnouncement(id);
    } else {
      const updated = currentAnnouncements.filter((a) => a.id !== id);
      onUpdateSettings({ announcements: updated });
    }
    showToast('Announcement deleted.');
  };

  // 7. TEAM / LEADERSHIP STATE & MODAL
  const [editingMember, setEditingMember] = useState<LeadershipMember | null>(null);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isSavingMember, setIsSavingMember] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenMemberModal = (member?: LeadershipMember) => {
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(null);
    setAvatarError(null);

    if (member) {
      const isAlum = member.category === 'Alumni Mentor' || (member.category as string) === 'Alumni';
      const parsedStart = member.startYear ?? (member.academicYear ? parseInt(member.academicYear.split('-')[0]) || new Date().getFullYear() : new Date().getFullYear());
      const parsedEnd = member.endYear ?? (member.academicYear && !member.academicYear.toLowerCase().includes('present') ? parseInt(member.academicYear.split('-')[1]) || undefined : undefined);
      const activeState = member.isActive ?? (!isAlum && (member.academicYear ? member.academicYear.toLowerCase().includes('present') : true));
      
      const roles = getMemberCategories(member);

      setEditingMember({
        ...member,
        category: roles[0] || 'Core Team Member',
        rosterCategories: roles,
        startYear: parsedStart,
        endYear: parsedEnd,
        isActive: activeState,
        department: member.department || '',
        uipathProfileUrl: member.uipathProfileUrl || '',
        bio: member.bio || '',
        avatarUrl: member.avatarUrl || ''
      });
    } else {
      const currentYear = new Date().getFullYear();
      setEditingMember({
        id: `ldr_${Date.now()}`,
        name: '',
        roleTitle: '',
        category: 'Core Team Member',
        rosterCategories: ['Core Team Member'],
        department: '',
        startYear: currentYear,
        endYear: undefined,
        isActive: true,
        academicYear: `${currentYear} - Present`,
        avatarUrl: '',
        linkedinUrl: '',
        githubUrl: '',
        uipathProfileUrl: '',
        bio: '',
        contributions: [],
        orderIndex: leadership.length + 1
      });
    }
    setIsMemberModalOpen(true);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setAvatarError('Image size exceeds 10MB limit.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      setAvatarError('Only JPG, PNG, WebP, or GIF images are supported.');
      return;
    }

    setSelectedAvatarFile(file);
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(objectUrl);
    setAvatarError(null);
    if (avatarFileInputRef.current) {
      avatarFileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(null);
    if (editingMember) {
      setEditingMember({ ...editingMember, avatarUrl: '' });
    }
    setAvatarError(null);
  };

  const handleSaveMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editingMember.name.trim() || !editingMember.roleTitle.trim()) {
      showToast('Please enter member name and role title.');
      return;
    }

    const roles = getMemberCategories(editingMember);
    if (!roles || roles.length === 0) {
      showToast('Please select at least one roster role / designation.');
      return;
    }

    if (editingMember.bio && editingMember.bio.length > 250) {
      showToast('Bio cannot exceed 250 characters.');
      return;
    }

    const start = editingMember.startYear || new Date().getFullYear();
    const isActive = editingMember.isActive ?? true;
    const computedAcademicYear = isActive
      ? `${start} - Present`
      : `${start} - ${editingMember.endYear || start}`;

    let finalAvatarUrl = editingMember.avatarUrl?.trim() || '';

    // If a new local image was selected, upload to Supabase Storage before database write
    if (selectedAvatarFile) {
      setIsSavingMember(true);
      setAvatarUploading(true);
      setAvatarError(null);
      try {
        const uploadRes = await uploadMemberAvatarImage(selectedAvatarFile, editingMember.id);
        if (uploadRes.error || !uploadRes.url) {
          const err = uploadRes.error || 'Failed to upload photo to Supabase storage.';
          setAvatarError(err);
          showToast(err);
          setIsSavingMember(false);
          setAvatarUploading(false);
          return;
        }
        finalAvatarUrl = uploadRes.url;
      } catch (uploadErr: any) {
        const err = uploadErr?.message || 'Error occurred during image upload.';
        setAvatarError(err);
        showToast(err);
        setIsSavingMember(false);
        setAvatarUploading(false);
        return;
      } finally {
        setAvatarUploading(false);
      }
    } else {
      // Disallow non-persistent transient URLs
      if (finalAvatarUrl.startsWith('blob:') || finalAvatarUrl.startsWith('data:') || finalAvatarUrl.startsWith('file:')) {
        finalAvatarUrl = '';
      }
    }

    const memberToSave: LeadershipMember = {
      ...editingMember,
      name: editingMember.name.trim(),
      roleTitle: editingMember.roleTitle.trim(),
      category: roles[0],
      rosterCategories: roles,
      department: editingMember.department?.trim() || undefined,
      startYear: start,
      endYear: isActive ? undefined : (editingMember.endYear || start),
      isActive,
      academicYear: computedAcademicYear,
      avatarUrl: finalAvatarUrl,
      bio: editingMember.bio?.trim() || '',
      linkedinUrl: editingMember.linkedinUrl?.trim() || undefined,
      githubUrl: editingMember.githubUrl?.trim() || undefined,
      uipathProfileUrl: editingMember.uipathProfileUrl?.trim() || undefined
    };

    if (onSaveLeadership) {
      setIsSavingMember(true);
      try {
        const res = await onSaveLeadership(memberToSave);
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          showToast(res.error || 'Failed to save team member to Supabase.');
          return;
        }
        setSelectedAvatarFile(null);
        setAvatarPreviewUrl(null);
        setIsMemberModalOpen(false);
        showToast(`Team member "${memberToSave.name}" saved.`);
      } catch (err: any) {
        showToast(err?.message || 'Error occurred while saving team member.');
      } finally {
        setIsSavingMember(false);
      }
    }
  };

  // 8. HACKATHONS STATE & MODAL
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [isChallengeModalOpen, setIsChallengeModalOpen] = useState(false);

  const handleOpenChallengeModal = (chal?: Challenge) => {
    if (chal) {
      setEditingChallenge(chal);
    } else {
      const today = new Date().toISOString().split('T')[0];
      const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const deadline = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setEditingChallenge({
        id: `chal_${Date.now()}`,
        slug: `hackathon-${Date.now()}`,
        title: '',
        theme: '',
        category: 'Hackathon',
        status: 'Active',
        startDate: today,
        endDate: nextMonth,
        startTime: '09:00',
        endTime: '18:00',
        registrationDeadline: deadline,
        registrationDeadlineTime: '23:59',
        registrationUrl: '',
        communityChannelUrl: '',
        bannerImage: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1920&auto=format&fit=crop&q=80',
        isFeatured: false,
        prizePool: '₹25,000 + UiPath Official Vouchers & Fast-Track Core Placement',
        descriptionMd: '### Challenge Objective\nBuild a real-world enterprise bot solving a critical problem in Education, Healthcare, Supply Chain, or Finance using UiPath Studio, Orchestrator, and Document Understanding.',
        rulesMd: '1. Teams can comprise 1 to 4 students.\n2. Workflows must be implemented in UiPath Studio.\n3. Exception handling is mandatory.',
        evaluationCriteria: [
          'Business Value & Practical ROI (30%)',
          'UiPath Architecture & REFramework Best Practices (30%)',
          'Robust Exception Handling & Auto-recovery (20%)',
          'Code Cleanliness, Annotations & Documentation (20%)'
        ],
        submissionCount: 0,
        recordings: [],
        useCases: [],
        referenceMaterials: []
      });
    }
    setIsChallengeModalOpen(true);
  };

  const handleSaveChallengeModal = (chalToSave: Challenge) => {
    onSaveChallenge(chalToSave);
    setIsChallengeModalOpen(false);
    showToast(`Hackathon "${chalToSave.title}" saved successfully.`);
  };

  // BACKUP & RESTORE
  const [backupJsonString, setBackupJsonString] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleDownloadBackupFile = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ace_uipath_content_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Database backup downloaded.');
  };

  const handleRestoreBackup = () => {
    if (!backupJsonString.trim()) return;
    const result = onImportJson(backupJsonString);
    if (result.success) {
      setImportStatus('Backup successfully restored! Reloading data...');
      showToast('Database successfully restored from JSON snapshot.');
      setBackupJsonString('');
    } else {
      setImportStatus(`Import Error: ${result.error}`);
    }
  };

  // CLOUD MIGRATION
  const [isMigratingToCloud, setIsMigratingToCloud] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationReport | null>(null);

  const handleMigrateToCloud = async () => {
    setIsMigratingToCloud(true);
    setMigrationResult(null);
    try {
      const res = await migrateLocalToSupabase();
      setMigrationResult(res);
      if (res.success) {
        showToast('All local data successfully synced to Supabase Cloud!');
      } else {
        showToast('Cloud migration completed with warnings.');
      }
    } catch (e: any) {
      showToast('Cloud migration failed: ' + (e?.message || 'Unknown error'));
    } finally {
      setIsMigratingToCloud(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '6rem' }}>
      {/* Toast Notification */}
      {saveSuccessMsg && (
        <div style={{
          position: 'fixed',
          top: '5rem',
          right: '2rem',
          zIndex: 100,
          background: '#059669',
          color: '#FFFFFF',
          padding: '0.85rem 1.5rem',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          boxShadow: 'var(--shadow-md)',
          fontWeight: 600,
          fontSize: '0.9rem'
        }}>
          <CheckCircle2 size={18} />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <span className="badge badge-orange">ACE Community Management</span>
            <span className="badge badge-slate">Admin Access Only</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.4rem)', fontWeight: 800 }}>
            Content Management System (CMS)
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.25rem' }}>
            Manage public website text, community statistics, events, student projects, hackathons, and timeline history.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => onNavigate('home')}
            className="btn btn-secondary btn-sm"
          >
            <Eye size={14} /> View Public Website
          </button>
        </div>
      </div>

      {/* Admin Layout: Left Navigation + Main Form / Content Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '240px minmax(0, 1fr)', gap: '1.75rem' }} className="admin-layout">
        {/* Navigation Sidebar */}
        <div className="admin-sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className="admin-sidebar-heading" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0.5rem 0.5rem 0.25rem 0.5rem' }}>
            PUBLIC CONTENT
          </div>

          {[
            { id: 'homepage', label: 'Homepage Content', icon: LayoutDashboard },
            { id: 'about', label: 'About & Story Page', icon: Sparkles },
            { id: 'impact', label: 'Community Impact', icon: Award },
            { id: 'statistics', label: `Statistics (${currentStatistics.length})`, icon: BarChart3 },
            { id: 'events', label: `Events & Meetups (${activities.length})`, icon: Calendar },
            { id: 'projects', label: `Student Projects (${projects.length})`, icon: Trophy },
            { id: 'learning', label: `Learning Tracks (${learningPaths.length})`, icon: BookOpen },
            { id: 'blogs', label: `Blogs & Articles (${articles.length})`, icon: Newspaper },
            { id: 'hackathons', label: `Hackathons (${challenges.length})`, icon: Trophy },
            { id: 'resources', label: `Resources Vault (${resources.length})`, icon: FileCode },
            { id: 'timeline', label: `Timeline & History (${currentTimeline.length})`, icon: History },
            { id: 'team', label: `Team & People (${leadership.length})`, icon: Users },
            { id: 'announcements', label: `Announcements (${currentAnnouncements.length})`, icon: Megaphone }
          ].map((item) => {
            const Icon = item.icon;
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: isCurrent ? '0.75rem' : 'var(--radius-sm)',
                  background: isCurrent ? '#FA4616' : 'var(--bg-secondary)',
                  color: isCurrent ? '#FFFFFF' : 'var(--text-secondary)',
                  border: isCurrent ? 'none' : '1px solid var(--border-subtle)',
                  fontWeight: isCurrent ? 500 : 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="admin-sidebar-heading" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '1rem 0.5rem 0.25rem 0.5rem' }}>
            SYSTEM & GOVERNANCE
          </div>

          {[
            { id: 'review_queue', label: 'Core Team Reviews', icon: Shield },
            { id: 'users', label: 'User Roles', icon: Users },
            { id: 'analytics', label: 'Analytics Telemetry', icon: BarChart3 },
            { id: 'backup', label: 'Disaster Recovery JSON', icon: Download }
          ].map((item) => {
            const Icon = item.icon;
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  background: isCurrent ? 'var(--uipath-orange)' : 'var(--bg-secondary)',
                  color: isCurrent ? '#FFFFFF' : 'var(--text-secondary)',
                  border: isCurrent ? 'none' : '1px solid var(--border-subtle)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Workspace */}
        <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
          
          {/* TAB 1: HOMEPAGE CMS */}
          {activeTab === 'homepage' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Homepage Content Settings</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Edit the public headline, introduction, primary call-to-actions, and featured session.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveHomepage} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>MAIN HERO HEADLINE</label>
                  <input
                    type="text"
                    required
                    value={heroHeading}
                    onChange={(e) => setHeroHeading(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.95rem' }}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Displays prominently at the top of the homepage.</span>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>HERO SUB-HEADLINE / COMMUNITY MISSION</label>
                  <textarea
                    rows={3}
                    required
                    value={heroTagline}
                    onChange={(e) => setHeroTagline(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.95rem' }}
                  />
                </div>

                <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>PRIMARY BUTTON TEXT</label>
                    <input
                      type="text"
                      value={primaryCtaText}
                      onChange={(e) => setPrimaryCtaText(e.target.value)}
                      style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>PRIMARY BUTTON TARGET PAGE</label>
                    <select
                      value={primaryCtaLink}
                      onChange={(e) => setPrimaryCtaLink(e.target.value)}
                      style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem' }}
                    >
                      <option value="activities">Timeline & Activities</option>
                      <option value="learn">Learning Academy</option>
                      <option value="projects">Student Projects</option>
                      <option value="challenges">Hackathons</option>
                      <option value="join">Join Community</option>
                    </select>
                  </div>
                </div>

                <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>SECONDARY BUTTON TEXT</label>
                    <input
                      type="text"
                      value={secondaryCtaText}
                      onChange={(e) => setSecondaryCtaText(e.target.value)}
                      style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>SECONDARY BUTTON TARGET PAGE</label>
                    <select
                      value={secondaryCtaLink}
                      onChange={(e) => setSecondaryCtaLink(e.target.value)}
                      style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem' }}
                    >
                      <option value="learn">Learning Academy</option>
                      <option value="activities">Timeline & Activities</option>
                      <option value="projects">Student Projects</option>
                      <option value="about">About & Legacy</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>FEATURED EVENT ON HOMEPAGE</label>
                  <select
                    value={featuredActivityId}
                    onChange={(e) => setFeaturedActivityId(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem' }}
                  >
                    {activities.map((act) => (
                      <option key={act.id} value={act.id}>
                        {act.title} ({act.date}) - [{act.status}]
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>This event is displayed with its visual poster on the homepage.</span>
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Community Story Section</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>STORY SECTION HEADING</label>
                      <input
                        type="text"
                        value={storyHeading}
                        onChange={(e) => setStoryHeading(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>STORY TEXT</label>
                      <textarea
                        rows={3}
                        value={storyText}
                        onChange={(e) => setStoryText(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>HIGHLIGHT BOX TEXT</label>
                      <input
                        type="text"
                        value={storyHighlight}
                        onChange={(e) => setStoryHighlight(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>STORY IMAGE (Campus / Community Visual)</label>
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={storyImageUrl}
                          onChange={(e) => setStoryImageUrl(e.target.value)}
                          placeholder="/ace-campus.jpg"
                          style={{ flex: 1, padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
                        />
                        <input
                          type="file"
                          ref={campusImageFileInputRef}
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) {
                                alert('Image exceeds 5MB limit.');
                                return;
                              }
                              const reader = new FileReader();
                              reader.onload = (evt) => {
                                const result = evt.target?.result as string;
                                if (result) {
                                  setStoryImageUrl(result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => campusImageFileInputRef.current?.click()}
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
                        >
                          <Upload size={14} /> Upload Image
                        </button>
                        <button
                          type="button"
                          onClick={() => setStoryImageUrl('/ace-campus.jpg')}
                          className="btn btn-secondary btn-sm"
                          title="Reset to default ACE Campus Photo"
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          Use Campus Default
                        </button>
                      </div>

                      {/* Live Image Preview */}
                      {storyImageUrl && (
                        <div style={{ marginTop: '0.75rem', maxWidth: '360px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                          <img
                            src={storyImageUrl}
                            alt="Campus Preview"
                            style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', display: 'block' }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/ace-campus.jpg';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ paddingTop: '1rem' }}>
                  <button type="submit" className="btn btn-primary">
                    <Save size={16} /> Save Homepage Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB: ABOUT & STORY PAGE CMS */}
          {activeTab === 'about' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span className="badge badge-orange">About Page CMS</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Public Story & Accreditation Control</span>
                  </div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>About & Institutional Story Settings</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Customize the public story, historical genesis cards, enterprise impact milestones, accreditation details, and leadership wall header.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handleResetAboutDefaults}
                    className="btn btn-secondary btn-sm"
                    title="Reset all fields to default institutional content"
                  >
                    Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <ExternalLink size={13} /> View Live About Page
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveAboutPage} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                
                {/* SECTION 1: COMMUNITY ORIGIN STORY & VISUAL MEDIA */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Sparkles size={18} style={{ color: 'var(--uipath-orange)' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>1. Community Story & Campus Visual</h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        STORY SECTION HEADING
                      </label>
                      <input
                        type="text"
                        required
                        value={storyHeading}
                        onChange={(e) => setStoryHeading(e.target.value)}
                        placeholder="Built by Students, Powered by UiPath"
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.95rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        STORY ORIGIN PARAGRAPH
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={storyText}
                        onChange={(e) => setStoryText(e.target.value)}
                        placeholder="Founded in 2022 under the department of CSE & IT..."
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem', lineHeight: 1.5 }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        HIGHLIGHT CALLOUT BOX TEXT
                      </label>
                      <input
                        type="text"
                        required
                        value={storyHighlight}
                        onChange={(e) => setStoryHighlight(e.target.value)}
                        placeholder="Recognized by UiPath Academic Alliance with 450+ students trained..."
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        CAMPUS / COMMUNITY IMAGE VISUAL
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={storyImageUrl}
                          onChange={(e) => setStoryImageUrl(e.target.value)}
                          placeholder="/ace-campus.jpg"
                          style={{ flex: 1, padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
                        />
                        <input
                          type="file"
                          ref={aboutImageFileInputRef}
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) {
                                alert('Image exceeds 5MB limit.');
                                return;
                              }
                              const reader = new FileReader();
                              reader.onload = (evt) => {
                                const result = evt.target?.result as string;
                                if (result) {
                                  setStoryImageUrl(result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => aboutImageFileInputRef.current?.click()}
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
                        >
                          <Upload size={14} /> Upload Image
                        </button>
                        <button
                          type="button"
                          onClick={() => setStoryImageUrl('/ace-campus.jpg')}
                          className="btn btn-secondary btn-sm"
                          title="Reset to default ACE Campus Photo"
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          Campus Default
                        </button>
                      </div>

                      {storyImageUrl && (
                        <div style={{ marginTop: '0.75rem', maxWidth: '400px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                          <img
                            src={storyImageUrl}
                            alt="Story Visual Preview"
                            style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', display: 'block' }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/ace-campus.jpg';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 2: HEADER & MISSION */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <BookOpen size={18} style={{ color: 'var(--uipath-orange)' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>2. Header & Institutional Mission</h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        TOP BADGE TEXT
                      </label>
                      <input
                        type="text"
                        required
                        value={aboutBadge}
                        onChange={(e) => setAboutBadge(e.target.value)}
                        placeholder="Institutional Legacy & Leadership"
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        MAIN PAGE HEADLINE (H1)
                      </label>
                      <input
                        type="text"
                        required
                        value={aboutTitle}
                        onChange={(e) => setAboutTitle(e.target.value)}
                        placeholder="The Story of ACE UiPath Community"
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.95rem', fontWeight: 600 }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        MISSION STATEMENT / INTRODUCTORY PARAGRAPH
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={aboutDescription}
                        onChange={(e) => setAboutDescription(e.target.value)}
                        placeholder="Founded at ACE Engineering College, our mission is..."
                        style={{ width: '100%', padding: '0.7rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem', lineHeight: 1.5 }}
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: HISTORY CARDS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                  
                  {/* Card 1: Genesis */}
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <History size={17} style={{ color: '#F97316' }} />
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>2. Genesis & Foundation Card</h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          CARD TITLE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutGenesisTitle}
                          onChange={(e) => setAboutGenesisTitle(e.target.value)}
                          placeholder="The Genesis (2022)"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          FIRST PARAGRAPH
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={aboutGenesisParagraph1}
                          onChange={(e) => setAboutGenesisParagraph1(e.target.value)}
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          SECOND PARAGRAPH
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={aboutGenesisParagraph2}
                          onChange={(e) => setAboutGenesisParagraph2(e.target.value)}
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Impact */}
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <Trophy size={17} style={{ color: '#38BDF8' }} />
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>3. Enterprise Scaling Card</h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          CARD TITLE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutImpactTitle}
                          onChange={(e) => setAboutImpactTitle(e.target.value)}
                          placeholder="Scaling to Enterprise Impact (2024-2026)"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.9rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          FIRST PARAGRAPH
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={aboutImpactParagraph1}
                          onChange={(e) => setAboutImpactParagraph1(e.target.value)}
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          SECOND PARAGRAPH
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={aboutImpactParagraph2}
                          onChange={(e) => setAboutImpactParagraph2(e.target.value)}
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: UIPATH ALLIANCE ACCREDITATION */}
                <div style={{ background: 'rgba(250, 70, 22, 0.04)', border: '1px solid rgba(250, 70, 22, 0.25)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Award size={18} style={{ color: 'var(--uipath-orange)' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#FED7AA' }}>
                      4. UiPath Academic Alliance Accreditation Box
                    </h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="admin-form-grid-1-2" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          ACCREDITATION BADGE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutAccreditationBadge}
                          onChange={(e) => setAboutAccreditationBadge(e.target.value)}
                          placeholder="OFFICIAL ACCREDITATION"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          PARTNER TITLE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutAccreditationTitle}
                          onChange={(e) => setAboutAccreditationTitle(e.target.value)}
                          placeholder="UiPath Academic Alliance Educator Partner"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        ACCREDITATION DESCRIPTION / CURRICULUM BLUEPRINT NOTE
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={aboutAccreditationDescription}
                        onChange={(e) => setAboutAccreditationDescription(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                      />
                    </div>

                    <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          PARTNER ID LABEL
                        </label>
                        <input
                          type="text"
                          value={aboutAllianceIdLabel}
                          onChange={(e) => setAboutAllianceIdLabel(e.target.value)}
                          placeholder="ALLIANCE PARTNER ID"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          ALLIANCE PARTNER ID CODE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutAllianceId}
                          onChange={(e) => setAboutAllianceId(e.target.value)}
                          placeholder="ACE-UIPATH-EDU-ALLIANCE-9421"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FA4616', fontFamily: 'monospace', fontWeight: 700, marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: LEADERSHIP DIRECTORY WALL HEADER */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Users size={18} style={{ color: 'var(--uipath-orange)' }} />
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>5. Leadership & Team Wall Section</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('team')}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Users size={14} /> Manage Team Members ({leadership.length})
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="admin-form-grid-1-2" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          SECTION BADGE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutLeadershipBadge}
                          onChange={(e) => setAboutLeadershipBadge(e.target.value)}
                          placeholder="Community Stewards"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          SECTION TITLE
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutLeadershipTitle}
                          onChange={(e) => setAboutLeadershipTitle(e.target.value)}
                          placeholder="Leadership & Core Team Wall"
                          style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        SECTION SUBTITLE / ROSTER INTRO
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={aboutLeadershipSubtitle}
                        onChange={(e) => setAboutLeadershipSubtitle(e.target.value)}
                        placeholder="The dedicated students, faculty advisors, and alumni mentors who steer the ACE UiPath Community."
                        style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.35rem', fontSize: '0.85rem', lineHeight: 1.5 }}
                      />
                    </div>
                  </div>
                </div>

                {/* SAVE BUTTONS */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.85rem 1.75rem', fontSize: '0.95rem' }}>
                    <Save size={16} /> Save About Page Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="btn btn-secondary"
                  >
                    Preview Public Page
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2A: COMMUNITY IMPACT MANAGEMENT */}
          {activeTab === 'impact' && (
            <CommunityImpactSection
              activities={activities}
              projects={projects}
              users={users}
              articles={articles}
              settings={settings}
              currentUser={currentUser}
              onOpenProjectsTab={() => setActiveTab('projects')}
              onEditProject={(proj) => handleOpenProjectModal(proj)}
              onUpdateSettings={onUpdateSettings}
              onSaveArticle={onSaveArticle}
              onDeleteArticle={onDeleteArticle}
              onNavigate={onNavigate}
              showToast={showToast}
            />
          )}

          {/* TAB 2: COMMUNITY STATISTICS CMS */}
          {activeTab === 'statistics' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Community Statistics</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Edit public counters. Do not hardcode numbers—modify real community values here.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenStatModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Statistic
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {currentStatistics.map((stat) => (
                  <div
                    key={stat.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--uipath-orange)' }}>
                          {stat.value}
                        </span>
                        <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                          {stat.title}
                        </strong>
                        {stat.visible === false && (
                          <span className="badge badge-slate" style={{ fontSize: '0.65rem' }}>Hidden</span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {stat.description}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleOpenStatModal(stat)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteStat(stat.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: EVENTS & ACTIVITIES CMS */}
          {activeTab === 'events' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Events & Community Sessions</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Manage upcoming and archived workshops, expert meetups, and hackathons.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setShowFilterConfig(!showFilterConfig)}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', borderColor: showFilterConfig ? 'var(--uipath-orange)' : undefined, color: showFilterConfig ? 'var(--uipath-orange)' : '#FFF' }}
                  >
                    <Sliders size={14} /> {showFilterConfig ? 'Hide Filter Config' : 'Configure Categories & Filters'}
                  </button>
                  <button
                    onClick={() => handleOpenActivityModal()}
                    className="btn btn-primary btn-sm"
                  >
                    <Plus size={14} /> Create Event
                  </button>
                </div>
              </div>

              {/* Filter Configuration Panel */}
              {showFilterConfig && (
                <div style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Sliders size={16} style={{ color: 'var(--uipath-orange)' }} />
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#FFF' }}>
                        Activity Categories, Years & Filter Configuration
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleAdminResetFilters}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      Reset to Defaults
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    {/* Column 1: Categories */}
                    <div style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                        Categories / Types ({adminCategories.length})
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem', maxHeight: '120px', overflowY: 'auto' }}>
                        {adminCategories.map((c) => (
                          <span
                            key={c}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-full)',
                              padding: '0.2rem 0.6rem',
                              fontSize: '0.78rem'
                            }}
                          >
                            <span>{c}</span>
                            <button
                              type="button"
                              onClick={() => handleAdminRemoveCategory(c)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
                              title={`Remove category "${c}"`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="text"
                          placeholder="e.g. Masterclass, Webinar..."
                          value={newAdminCategory}
                          onChange={(e) => setNewAdminCategory(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAdminAddCategory();
                            }
                          }}
                          style={{ flex: 1, padding: '0.4rem 0.6rem', background: '#000', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', fontSize: '0.8rem' }}
                        />
                        <button
                          type="button"
                          onClick={handleAdminAddCategory}
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                        >
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    </div>

                    {/* Column 2: Years */}
                    <div style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                        Event Years ({adminYears.length})
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
                        {adminYears.map((yr) => (
                          <span
                            key={yr}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-full)',
                              padding: '0.2rem 0.6rem',
                              fontSize: '0.78rem'
                            }}
                          >
                            <span>{yr}</span>
                            <button
                              type="button"
                              onClick={() => handleAdminRemoveYear(yr)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
                              title={`Remove year ${yr}`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="e.g. 2027"
                          value={newAdminYear}
                          onChange={(e) => setNewAdminYear(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAdminAddYear();
                            }
                          }}
                          style={{ flex: 1, padding: '0.4rem 0.6rem', background: '#000', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', fontSize: '0.8rem' }}
                        />
                        <button
                          type="button"
                          onClick={handleAdminAddYear}
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                        >
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    </div>

                    {/* Column 3: Delivery Modes */}
                    <div style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                        Delivery Modes ({adminModes.length})
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
                        {adminModes.map((m) => (
                          <span
                            key={m}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-full)',
                              padding: '0.2rem 0.6rem',
                              fontSize: '0.78rem'
                            }}
                          >
                            <span>{m}</span>
                            <button
                              type="button"
                              onClick={() => handleAdminRemoveMode(m)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
                              title={`Remove mode "${m}"`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="text"
                          placeholder="e.g. Self-Paced..."
                          value={newAdminMode}
                          onChange={(e) => setNewAdminMode(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAdminAddMode();
                            }
                          }}
                          style={{ flex: 1, padding: '0.4rem 0.6rem', background: '#000', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', fontSize: '0.8rem' }}
                        />
                        <button
                          type="button"
                          onClick={handleAdminAddMode}
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                        >
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {activities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        <span className="badge badge-orange">{act.category}</span>
                        <span className="badge badge-neutral">{act.eventType}</span>
                        <span className={`badge ${act.status === 'Upcoming' ? 'badge-green' : 'badge-slate'}`}>{act.status}</span>
                        {act.id === featuredActivityId && (
                          <span className="badge badge-orange" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <Star size={10} /> Homepage Featured
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                        {act.title}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Date: {act.date} • Venue: {act.venue} • Speaker: {act.speakers?.[0]?.name || 'Community Leader'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => {
                          setFeaturedActivityId(act.id);
                          onUpdateSettings({ featuredActivityId: act.id });
                          showToast(`"${act.title}" set as homepage featured event.`);
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        Feature on Home
                      </button>
                      <button
                        onClick={() => handleOpenActivityModal(act)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete event "${act.title}"?`)) {
                            onDeleteActivity(act.id);
                            showToast('Event removed.');
                          }
                        }}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: STUDENT PROJECTS CMS */}
          {activeTab === 'projects' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Student Projects Management</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Add and curate real automations developed by students and teams.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenProjectModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Project
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span className="badge badge-orange">{proj.uipathToolsUsed[0]}</span>
                        <span className="badge badge-green">{proj.status}</span>
                        <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{proj.title}</strong>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Author: <strong>{proj.authorName}</strong> ({proj.authorBranch || 'Student'}) • Impact: {proj.roiMetrics}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleOpenProjectModal(proj)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete project "${proj.title}"?`)) {
                            onDeleteProject(proj.id);
                            showToast('Project deleted.');
                          }
                        }}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: LEARNING ACADEMY HIERARCHICAL CMS */}
          {activeTab === 'learning' && (
            <LearningAcademyCMS
              learningPaths={learningPaths}
              onSaveLearningPath={onSaveLearningPath}
              onDeleteLearningPath={onDeleteLearningPath}
              onNavigate={onNavigate}
              showToast={showToast}
            />
          )}

          {/* TAB 5B: BLOGS & ARTICLES CMS */}
          {activeTab === 'blogs' && (
            <div>
              {/* Top bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Newspaper size={24} style={{ color: '#FA4616' }} />
                    Blogs & Technical Articles
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    Create, curate, schedule, and publish technical guides, architectural deep dives, and community write-ups.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('article_editor', 'new')}
                  style={{
                    background: '#FA4616',
                    color: '#FFFFFF',
                    fontWeight: 500,
                    fontSize: '0.875rem',
                    padding: '0.55rem 1.15rem',
                    borderRadius: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 14px rgba(250, 70, 22, 0.25)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Plus size={16} />
                  <span>+ Create Article</span>
                </button>
              </div>

              {/* Filters & Search Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {(['ALL', 'PUBLISHED', 'SCHEDULED', 'DRAFT'] as const).map((filterVal) => {
                    const count = filterVal === 'ALL'
                      ? articles.length
                      : articles.filter(a => a.status === filterVal).length;
                    const isActive = articleFilter === filterVal;
                    return (
                      <button
                        key={filterVal}
                        type="button"
                        onClick={() => setArticleFilter(filterVal)}
                        style={{
                          background: isActive ? 'rgba(250, 70, 22, 0.15)' : 'var(--bg-primary)',
                          color: isActive ? '#FA4616' : 'var(--text-secondary)',
                          border: `1px solid ${isActive ? 'rgba(250, 70, 22, 0.35)' : 'var(--border-subtle)'}`,
                          borderRadius: '0.5rem',
                          padding: '0.35rem 0.75rem',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {filterVal === 'ALL' ? 'All' : filterVal.charAt(0) + filterVal.slice(1).toLowerCase()} ({count})
                      </button>
                    );
                  })}
                </div>

                <div style={{ position: 'relative', minWidth: '240px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search articles..."
                    value={articleSearch}
                    onChange={(e) => setArticleSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.75rem 0.45rem 2.2rem',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '0.5rem',
                      color: '#FFF',
                      fontSize: '0.82rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Article Cards List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {articles
                  .filter((art) => {
                    if (articleFilter !== 'ALL' && art.status !== articleFilter) return false;
                    if (articleSearch.trim()) {
                      const q = articleSearch.toLowerCase();
                      return (
                        art.title.toLowerCase().includes(q) ||
                        art.excerpt.toLowerCase().includes(q) ||
                        art.authorName.toLowerCase().includes(q) ||
                        art.category.toLowerCase().includes(q)
                      );
                    }
                    return true;
                  })
                  .map((art) => {
                    const isPublished = art.status === 'PUBLISHED';
                    const isScheduled = art.status === 'SCHEDULED';
                    const isDraft = art.status === 'DRAFT';

                    return (
                      <div
                        key={art.id}
                        style={{
                          background: 'rgba(23, 23, 23, 0.5)',
                          border: '1px solid #262626',
                          borderRadius: '1rem',
                          padding: '1.25rem',
                          transition: 'border-color 0.2s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.75rem'
                        }}
                      >
                        {/* Badges & Meta top row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span className="badge badge-orange" style={{ fontSize: '0.7rem' }}>
                              {art.category}
                            </span>

                            {/* Status badge */}
                            {isPublished && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  color: '#34D399',
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  border: '1px solid rgba(52, 211, 153, 0.3)',
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '999px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem'
                                }}
                              >
                                <CheckCircle2 size={11} /> Published
                              </span>
                            )}
                            {isScheduled && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  color: '#60A5FA',
                                  background: 'rgba(59, 130, 246, 0.12)',
                                  border: '1px solid rgba(96, 165, 250, 0.3)',
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '999px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem'
                                }}
                              >
                                <Calendar size={11} /> Scheduled ({art.scheduledAt ? new Date(art.scheduledAt).toLocaleDateString() : 'Pending'})
                              </span>
                            )}
                            {isDraft && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  color: '#FBBF24',
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  border: '1px solid rgba(251, 191, 36, 0.3)',
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '999px'
                                }}
                              >
                                Draft
                              </span>
                            )}

                            {/* Homepage Featured Badge */}
                            {art.isFeatured && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  color: '#FA4616',
                                  background: 'rgba(250, 70, 22, 0.15)',
                                  border: '1px solid rgba(250, 70, 22, 0.35)',
                                  padding: '0.15rem 0.6rem',
                                  borderRadius: '999px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}
                              >
                                <Star size={11} style={{ fill: '#FA4616' }} /> HOMEPAGE FEATURED
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {art.views || art.viewsCount || 0} views • {art.readTimeMinutes || 5} min read
                          </div>
                        </div>

                        {/* Title & Excerpt */}
                        <div>
                          <h3
                            onClick={() => onNavigate('article_editor', art.slug || art.id)}
                            style={{
                              fontSize: '1.15rem',
                              fontWeight: 700,
                              color: '#FFFFFF',
                              cursor: 'pointer',
                              margin: 0,
                              marginBottom: '0.35rem'
                            }}
                          >
                            {art.title}
                          </h3>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                            {art.excerpt}
                          </p>
                        </div>

                        {/* Author, Date, and Actions row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            By <strong style={{ color: '#E5E7EB' }}>{art.authorName}</strong> ({art.authorRole}) • {new Date(art.publishedAt || art.createdAt).toLocaleDateString()}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {/* Feature toggle */}
                            <button
                              type="button"
                              onClick={() => {
                                if (onSaveArticle) {
                                  onSaveArticle({
                                    ...art,
                                    isFeatured: !art.isFeatured
                                  });
                                  showToast(art.isFeatured ? 'Article unfeatured from homepage' : 'Article set as Homepage Featured');
                                }
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{
                                fontSize: '0.75rem',
                                color: art.isFeatured ? '#FA4616' : 'var(--text-secondary)',
                                borderColor: art.isFeatured ? 'rgba(250, 70, 22, 0.4)' : undefined
                              }}
                              title="Toggle Homepage Feature"
                            >
                              <Star size={13} style={{ fill: art.isFeatured ? '#FA4616' : 'none' }} />
                              <span>{art.isFeatured ? 'Featured' : 'Feature on Home'}</span>
                            </button>

                            {/* View Live */}
                            {(isPublished || isScheduled) && (
                              <button
                                type="button"
                                onClick={() => onNavigate('blog_detail', art.slug || art.id)}
                                className="btn btn-secondary btn-sm"
                                style={{ fontSize: '0.75rem' }}
                                title="View Public Article"
                              >
                                <ExternalLink size={13} />
                                <span>View</span>
                              </button>
                            )}

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => onNavigate('article_editor', art.slug || art.id)}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.75rem' }}
                              title="Edit Article"
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete article "${art.title}"? This cannot be undone.`)) {
                                  if (onDeleteArticle) {
                                    onDeleteArticle(art.id);
                                    showToast('Article deleted.');
                                  }
                                }
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#EF4444', fontSize: '0.75rem' }}
                              title="Delete Article"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {articles.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '1rem', border: '1px dashed var(--border-subtle)' }}>
                    <Newspaper size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem', opacity: 0.5 }} />
                    <p style={{ fontSize: '0.95rem', fontWeight: 600, color: '#FFF', margin: '0 0 0.25rem' }}>No articles yet</p>
                    <p style={{ fontSize: '0.82rem', margin: '0 0 1rem' }}>Create your first technical article or guide for the ACE UiPath Community.</p>
                    <button
                      type="button"
                      onClick={() => onNavigate('article_editor', 'new')}
                      className="btn btn-primary btn-sm"
                    >
                      <Plus size={14} /> Create Article
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: HACKATHONS CMS */}
          {activeTab === 'hackathons' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Hackathons & Automation Sprints</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Configure annual campus competitions, timelines, and prize pools.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenChallengeModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Hackathon
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {challenges.map((chal) => {
                  const isActive = chal.status === 'Active';
                  const isUpcoming = chal.status === 'Upcoming';
                  const isCompleted = chal.status === 'Completed';

                  return (
                    <div
                      key={chal.id}
                      style={{
                        background: 'rgba(23, 23, 23, 0.6)',
                        border: '1px solid #262626',
                        borderRadius: '1rem',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        transition: 'border-color 0.2s ease'
                      }}
                    >
                      {/* Top Header with Badges */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span className={`badge ${
                            isActive ? 'badge-green' : isUpcoming ? 'badge-blue' : 'badge-slate'
                          }`}>
                            {chal.status}
                          </span>
                          <span className="badge badge-orange">{chal.category}</span>
                          {chal.isFeatured && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                color: '#FA4616',
                                background: 'rgba(250, 70, 22, 0.15)',
                                border: '1px solid rgba(250, 70, 22, 0.35)',
                                padding: '0.15rem 0.6rem',
                                borderRadius: '999px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                            >
                              <Star size={11} style={{ fill: '#FA4616' }} /> HOMEPAGE FEATURED
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenChallengeModal(chal)}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem' }}
                          >
                            <Edit3 size={13} /> Edit Details
                          </button>
                          {onDeleteChallenge && (
                            <button
                              onClick={() => {
                                if (confirm(`Delete hackathon "${chal.title}"?`)) {
                                  onDeleteChallenge(chal.id);
                                  showToast('Hackathon removed.');
                                }
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#EF4444', fontSize: '0.75rem' }}
                              title="Delete Hackathon"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Content Row with Thumbnail */}
                      <div style={{ display: 'grid', gridTemplateColumns: chal.bannerImage ? '140px 1fr' : '1fr', gap: '1.25rem', alignItems: 'center' }}>
                        {chal.bannerImage && (
                          <div style={{
                            width: '100%',
                            height: '84px',
                            borderRadius: '0.75rem',
                            overflow: 'hidden',
                            border: '1px solid #262626',
                            background: '#000'
                          }}>
                            <img
                              src={chal.bannerImage}
                              alt={chal.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        )}

                        <div>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FFF', margin: '0 0 0.35rem 0' }}>
                            {chal.title}
                          </h3>
                          <p style={{ fontSize: '0.85rem', color: '#FED7AA', margin: '0 0 0.5rem 0' }}>
                            Theme: {chal.theme}
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            <span><strong>Prize:</strong> {chal.prizePool}</span>
                            <span><strong>Dates:</strong> {chal.startDate} to {chal.endDate}</span>
                            {chal.useCases && chal.useCases.length > 0 && (
                              <span><strong>Tracks:</strong> {chal.useCases.length} use cases</span>
                            )}
                            {chal.recordings && chal.recordings.length > 0 && (
                              <span><strong>Recordings:</strong> {chal.recordings.length} videos</span>
                            )}
                            <span><strong>Submissions:</strong> {chal.submissionCount} teams</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {challenges.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '1rem', border: '1px dashed var(--border-subtle)' }}>
                    <Trophy size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem', opacity: 0.5 }} />
                    <p style={{ fontSize: '0.95rem', fontWeight: 600, color: '#FFF', margin: '0 0 0.25rem' }}>No hackathons configured</p>
                    <p style={{ fontSize: '0.82rem', margin: '0 0 1rem' }}>Create campus hackathons and sprint challenges with starter bots & scoring rubrics.</p>
                    <button
                      type="button"
                      onClick={() => handleOpenChallengeModal()}
                      className="btn btn-primary btn-sm"
                    >
                      <Plus size={14} /> Add Hackathon
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: RESOURCES VAULT CMS */}
          {activeTab === 'resources' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Resources & Templates Vault</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Downloadable starter workflows, cheat sheets, and architectural guides.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {resources.map((res) => (
                  <div
                    key={res.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span className="badge badge-orange">{res.fileType}</span>
                        <span className="badge badge-slate">{res.category}</span>
                        <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{res.title}</strong>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {res.description} • Downloads: {res.downloadCount}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (confirm(`Delete resource "${res.title}"?`)) {
                          onDeleteResource(res.id);
                          showToast('Resource deleted.');
                        }
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#EF4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: COMMUNITY TIMELINE CMS */}
          {activeTab === 'timeline' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Community Timeline & History</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Record yearly milestones from 2022 to present. Real history of the ACE chapter.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenMilestoneModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Milestone
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {currentTimeline.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--uipath-orange)' }}>{m.year}</span>
                        <span className="badge badge-slate">{m.category}</span>
                        <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{m.title}</strong>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{m.description}</p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleOpenMilestoneModal(m)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteMilestone(m.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 9: TEAM & LEADERSHIP CMS */}
          {activeTab === 'team' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Team & Leadership Roster</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Manage faculty advisors, student chapter leads, and alumni mentors.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenMemberModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> Add Member
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {[...leadership].sort((a, b) => a.orderIndex - b.orderIndex).map((mem) => {
                  const badge = getRosterBadgeConfig(mem.category);
                  const active = isMemberActive(mem);
                  const tenure = getMemberTenure(mem);
                  return (
                    <div
                      key={mem.id}
                      style={{
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                      }}
                      className="sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '50%',
                          border: '2px solid rgba(250, 70, 22, 0.35)',
                          overflow: 'hidden',
                          backgroundColor: '#262626',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#E5E5E5',
                          fontWeight: 700,
                          fontSize: '1.1rem'
                        }}>
                          {mem.avatarUrl ? (
                            <img
                              src={mem.avatarUrl}
                              alt={mem.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          ) : (
                            <span>{getMemberInitials(mem.name)}</span>
                          )}
                        </div>
                        <div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                            <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{mem.name}</strong>
                            {getMemberCategories(mem).map((cat) => {
                              const badge = getRosterBadgeConfig(cat, active);
                              return (
                                <span
                                  key={cat}
                                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${badge.bg} ${badge.text} ${badge.border}`}
                                  style={badge.customStyle}
                                >
                                  {badge.label}
                                </span>
                              );
                            })}
                            {active ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-950/70 text-emerald-400 border border-emerald-800/60">
                                Active Lead
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700">
                                Alumni / Former
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ color: '#FA4616', fontWeight: 600 }}>{mem.roleTitle}</span>
                            {mem.department && (
                              <>
                                <span>•</span>
                                <span>{mem.department}</span>
                              </>
                            )}
                            <span>•</span>
                            <span style={{ fontFamily: 'monospace' }}>{tenure}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', alignSelf: 'flex-end' }}>
                        {mem.linkedinUrl && (
                          <a
                            href={mem.linkedinUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.4rem 0.6rem' }}
                            title="LinkedIn Profile"
                          >
                            <Linkedin size={13} style={{ color: '#0A66C2' }} />
                          </a>
                        )}
                        {mem.githubUrl && (
                          <a
                            href={mem.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.4rem 0.6rem' }}
                            title="GitHub Profile"
                          >
                            <Github size={13} />
                          </a>
                        )}
                        {mem.uipathProfileUrl && (
                          <a
                            href={mem.uipathProfileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.4rem 0.6rem' }}
                            title="UiPath Profile"
                          >
                            <Globe size={13} style={{ color: '#FA4616' }} />
                          </a>
                        )}
                        <button
                          onClick={() => handleOpenMemberModal(mem)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Edit3 size={14} /> Edit
                        </button>
                        {onDeleteLeadership && (
                          <button
                            onClick={async () => {
                              if (confirm(`Remove "${mem.name}" from team?`)) {
                                const res = await onDeleteLeadership(mem.id);
                                if (res && typeof res === 'object' && 'success' in res && !res.success) {
                                  showToast(res.error || 'Failed to remove team member.');
                                  return;
                                }
                                showToast('Member removed.');
                              }
                            }}
                            className="btn btn-secondary btn-sm"
                            style={{ color: '#EF4444' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 10: ANNOUNCEMENTS CMS */}
          {activeTab === 'announcements' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Marquee & Top Announcements</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Upcoming and ongoing events automatically appear here and expire when completed. Manual announcements are preserved below.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenAnnouncementModal()}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} /> New Manual Announcement
                </button>
              </div>

              {/* Auto-Synced Event Announcements */}
              {(() => {
                const autoEventAnns = deriveEventAnnouncements(activities);
                return (
                  <div style={{ marginBottom: '1.75rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                      Auto-Synced from Active / Upcoming Events ({autoEventAnns.length})
                    </div>
                    {autoEventAnns.length === 0 ? (
                      <div style={{ padding: '1.1rem', background: 'var(--bg-primary)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        No upcoming or ongoing events right now. Completed events are automatically removed from active announcements while remaining in the Activities timeline.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {autoEventAnns.map((evAnn) => {
                          const linkedAct = activities.find((a) => a.id === evAnn.activityId);
                          return (
                            <div
                              key={evAnn.id}
                              style={{
                                background: 'var(--bg-primary)',
                                border: '1px solid rgba(250, 70, 22, 0.25)',
                                borderRadius: 'var(--radius-md)',
                                padding: '1rem 1.25rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '0.75rem'
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                                  <span className={`badge ${evAnn.statusLabel === 'ONGOING' ? 'badge-green' : 'badge-orange'}`}>
                                    {evAnn.statusLabel}
                                  </span>
                                  <span className="badge badge-slate" style={{ fontSize: '0.68rem' }}>Auto-Synced Event</span>
                                  <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>{evAnn.title}</strong>
                                </div>
                                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>{evAnn.message}</p>
                              </div>
                              {linkedAct && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenActivityModal(linkedAct)}
                                  className="btn btn-secondary btn-sm"
                                >
                                  <Edit3 size={14} /> Edit Event
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Manual Announcements ({currentAnnouncements.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {currentAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span className={`badge ${ann.isActive ? 'badge-green' : 'badge-slate'}`}>
                          {ann.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{ann.title}</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({ann.date})</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ann.message}</p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleOpenAnnouncementModal(ann)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 11: REVIEW QUEUE */}
          {activeTab === 'review_queue' && (
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1rem' }}>Core Team Draft Submissions</h2>
              {activityDrafts.filter((d) => d.status !== 'DRAFT').length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <Shield size={36} style={{ color: '#10B981', margin: '0 auto 0.5rem auto' }} />
                  <div style={{ fontWeight: 600, color: '#FFF' }}>All drafts reviewed</div>
                  <p style={{ fontSize: '0.85rem' }}>No pending Core Team submissions currently awaiting admin approval.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {activityDrafts.filter((d) => d.status !== 'DRAFT').map((draft) => (
                    <div key={draft.id} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span className="badge badge-orange">{draft.status}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Created by {draft.createdBy}</span>
                      </div>
                      <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>{draft.title}</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>{draft.summary}</p>
                      
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        {onPublishDraft && (
                          <button
                            onClick={() => {
                              onPublishDraft(draft.id);
                              showToast(`Draft "${draft.title}" published to public timeline!`);
                            }}
                            className="btn btn-primary btn-sm"
                          >
                            <CheckCircle2 size={14} /> Publish to Timeline
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 12: USER MANAGEMENT */}
          {activeTab === 'users' && (
            <UserManagementSection
              users={users}
              currentUser={currentUser}
              onUpdateRole={(userId, role) => {
                if (onUpdateUserRole) onUpdateUserRole(userId, role);
                showToast('User role updated.');
              }}
              onUpdateStatus={(userId, status) => {
                if (onUpdateUserStatus) onUpdateUserStatus(userId, status);
                showToast('User status updated.');
              }}
            />
          )}

          {/* TAB 13: ANALYTICS */}
          {activeTab === 'analytics' && (
            <AdminAnalyticsSection
              analyticsEvents={analyticsEvents}
              users={users}
              activities={activities}
              learningPaths={learningPaths}
              projects={projects}
              resources={resources}
              challenges={challenges}
              completedModuleIds={completedModuleIds}
            />
          )}

          {/* TAB 14: BACKUP & RECOVERY */}
          {activeTab === 'backup' && (
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>Disaster Recovery & JSON Backup</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                Export a full snapshot of all community content (settings, activities, projects, statistics, timeline) or restore from an existing JSON file.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {isSupabaseConfigured() ? <Cloud size={18} color="#10B981" /> : <CloudOff size={18} color="#F59E0B" />}
                      Supabase Cloud Sync & Migration
                    </h3>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      background: isSupabaseConfigured() ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                      color: isSupabaseConfigured() ? '#10B981' : '#F59E0B',
                      fontWeight: 600
                    }}>
                      {isSupabaseConfigured() ? 'Cloud Connected' : 'Local-First Mode'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                    Push and upsert your entire local dataset (activities, articles, projects, learning paths, hackathons, resources, leadership) into Supabase relational tables.
                  </p>
                  <button
                    onClick={handleMigrateToCloud}
                    disabled={isMigratingToCloud || !isSupabaseConfigured()}
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    {isMigratingToCloud ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Syncing to Supabase...
                      </>
                    ) : (
                      <>
                        <RefreshCw size={14} /> Push Local Data to Supabase
                      </>
                    )}
                  </button>

                  {migrationResult && (
                    <div style={{
                      marginTop: '1rem',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: migrationResult.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      border: `1px solid ${migrationResult.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                      fontSize: '0.85rem',
                      color: migrationResult.success ? '#10B981' : '#EF4444'
                    }}>
                      <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{migrationResult.message}</div>
                      {migrationResult.errors.length > 0 && (
                        <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem', fontSize: '0.8rem' }}>
                          {migrationResult.errors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Export Full Database Snapshot</h3>
                  <button onClick={handleDownloadBackupFile} className="btn btn-primary btn-sm">
                    <Download size={14} /> Download Backup JSON
                  </button>
                </div>

                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Restore Snapshot</h3>
                  <textarea
                    rows={4}
                    placeholder="Paste exported backup JSON here..."
                    value={backupJsonString}
                    onChange={(e) => setBackupJsonString(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', fontSize: '0.85rem', marginBottom: '0.75rem' }}
                  />
                  {importStatus && (
                    <div style={{ fontSize: '0.85rem', color: importStatus.includes('Error') ? '#EF4444' : '#10B981', marginBottom: '0.75rem' }}>
                      {importStatus}
                    </div>
                  )}
                  <button onClick={handleRestoreBackup} className="btn btn-secondary btn-sm">
                    Restore from JSON
                  </button>
                </div>

                <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#F87171', marginBottom: '0.5rem' }}>Factory Reset</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                    Reset all local data back to the default ACE community seed state.
                  </p>
                  <button
                    onClick={() => {
                      if (confirm('Reset all community content to default seed data? This cannot be undone.')) {
                        onResetData();
                        showToast('Database reset to defaults.');
                      }
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#F87171' }}
                  >
                    Reset to Default Data
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* MODAL: EDIT STATISTIC */}
      {isStatModalOpen && editingStat && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-secondary)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-md)', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFF' }}>{editingStat.id.startsWith('stat_') ? 'Edit Statistic' : 'Add Statistic'}</h3>
              <button onClick={() => setIsStatModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveStatSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>TITLE (e.g. Students Trained)</label>
                <input
                  type="text"
                  required
                  value={editingStat.title}
                  onChange={(e) => setEditingStat({ ...editingStat, title: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>VALUE (e.g. 950+)</label>
                <input
                  type="text"
                  required
                  value={editingStat.value}
                  onChange={(e) => setEditingStat({ ...editingStat, value: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>DESCRIPTION / SUBTEXT</label>
                <input
                  type="text"
                  value={editingStat.description}
                  onChange={(e) => setEditingStat({ ...editingStat, description: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="statVisible"
                  checked={editingStat.visible !== false}
                  onChange={(e) => setEditingStat({ ...editingStat, visible: e.target.checked })}
                />
                <label htmlFor="statVisible" style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Visible on Homepage</label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setIsStatModalOpen(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm">Save Statistic</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / CREATE EVENT (Upgraded CMS Modal) */}
      <EventEditorModal
        isOpen={isActivityModalOpen}
        activity={editingActivity}
        isFeaturedOnHome={editingActivity ? editingActivity.id === featuredActivityId : false}
        categories={settings.activityCategories}
        years={settings.activityYears}
        modes={settings.activityModes}
        onUpdateCategories={(newCats) => onUpdateSettings({ activityCategories: newCats })}
        onUpdateYears={(newYrs) => onUpdateSettings({ activityYears: newYrs })}
        onClose={() => setIsActivityModalOpen(false)}
        onSave={handleSaveActivityModal}
      />

      {/* MODAL: EDIT / CREATE PROJECT (Upgraded CMS Modal) */}
      <ProjectEditorModal
        isOpen={isProjectModalOpen}
        project={editingProject}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProjectModal}
      />

      {/* MODAL: EDIT TIMELINE MILESTONE */}
      {isMilestoneModalOpen && editingMilestone && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-secondary)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-md)', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFF' }}>Timeline Milestone</h3>
              <button onClick={() => setIsMilestoneModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveMilestoneSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="admin-form-grid-year" style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>YEAR *</label>
                  <input
                    type="text"
                    required
                    value={editingMilestone.year}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, year: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>TITLE *</label>
                  <input
                    type="text"
                    required
                    value={editingMilestone.title}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, title: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>CATEGORY</label>
                <input
                  type="text"
                  value={editingMilestone.category}
                  onChange={(e) => setEditingMilestone({ ...editingMilestone, category: e.target.value })}
                  placeholder="Foundation, Milestone, Infrastructure..."
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>DESCRIPTION</label>
                <textarea
                  rows={3}
                  required
                  value={editingMilestone.description}
                  onChange={(e) => setEditingMilestone({ ...editingMilestone, description: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setIsMilestoneModalOpen(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm">Save Milestone</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ANNOUNCEMENT */}
      {isAnnouncementModalOpen && editingAnnouncement && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-secondary)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-md)', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFF' }}>Announcement Banner</h3>
              <button onClick={() => setIsAnnouncementModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveAnnouncementSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>TITLE *</label>
                <input
                  type="text"
                  required
                  value={editingAnnouncement.title}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>MESSAGE *</label>
                <textarea
                  rows={2}
                  required
                  value={editingAnnouncement.message}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, message: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF', marginTop: '0.25rem' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="annActive"
                  checked={editingAnnouncement.isActive}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, isActive: e.target.checked })}
                />
                <label htmlFor="annActive" style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Active (Broadcast in Header)</label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setIsAnnouncementModalOpen(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm">Save Announcement</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT HACKATHON / COMPETITION COMMAND CENTER */}
      <ChallengeEditorModal
        isOpen={isChallengeModalOpen}
        challenge={editingChallenge}
        onClose={() => setIsChallengeModalOpen(false)}
        onSave={handleSaveChallengeModal}
      />

      {/* MODAL: EDIT/CREATE TEAM MEMBER */}
      {isMemberModalOpen && editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#121214] border border-neutral-800 rounded-2xl shadow-2xl p-6 md:p-8 text-neutral-100">
            {/* Close Button (✕) */}
            <button
              type="button"
              onClick={() => setIsMemberModalOpen(false)}
              className="absolute top-5 right-5 text-neutral-400 hover:text-white text-lg p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              aria-label="Close dialog"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div className="mb-6 pr-8">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#FA4616]"></span>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  {editingMember.name ? `Edit Member: ${editingMember.name}` : 'Add Leadership Member'}
                </h3>
              </div>
              <p className="text-xs text-neutral-400">
                Configure member profile, tenure, department, leadership role, and social presence.
              </p>
            </div>

            <form onSubmit={handleSaveMemberSubmit}>
              {/* Section 1: Avatar & Profile Photo */}
              <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-850 mb-5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Avatar & Profile Photo
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mt-2">
                  {/* Circular Preview Image */}
                  <div className="w-16 h-16 rounded-full object-cover border border-neutral-700 bg-neutral-800 flex-shrink-0 flex items-center justify-center text-neutral-300 font-bold text-lg overflow-hidden">
                    {(avatarPreviewUrl || (editingMember.avatarUrl && !editingMember.avatarUrl.startsWith('blob:'))) ? (
                      <img
                        src={avatarPreviewUrl || editingMember.avatarUrl}
                        alt={editingMember.name || 'Avatar Preview'}
                        className="w-full h-full object-cover rounded-full"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <span>{getMemberInitials(editingMember.name)}</span>
                    )}
                  </div>

                  {/* Image URL input & Action buttons */}
                  <div className="flex-1 w-full space-y-2.5">
                    <input
                      type="url"
                      value={avatarPreviewUrl ? '(New image selected from computer)' : (editingMember.avatarUrl || '')}
                      onChange={(e) => {
                        if (!avatarPreviewUrl) {
                          setEditingMember({ ...editingMember, avatarUrl: e.target.value });
                        }
                      }}
                      disabled={!!avatarPreviewUrl}
                      placeholder="Paste image URL (https://...)"
                      className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all disabled:opacity-60"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={avatarFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleAvatarFileChange}
                      />
                      <button
                        type="button"
                        onClick={() => avatarFileInputRef.current?.click()}
                        className="text-xs px-3 py-1.5 bg-neutral-850 hover:bg-neutral-800 border border-neutral-700 rounded-lg text-neutral-300 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Upload size={13} className="text-orange-500" />
                        <span>{selectedAvatarFile ? 'Change Photo' : 'Choose Photo'}</span>
                      </button>

                      {selectedAvatarFile && (
                        <span className="text-xs text-neutral-400 font-mono truncate max-w-[150px]">
                          {selectedAvatarFile.name}
                        </span>
                      )}

                      {(avatarPreviewUrl || editingMember.avatarUrl) && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="text-xs px-3 py-1.5 bg-neutral-850 hover:bg-neutral-800 border border-neutral-700 rounded-lg text-neutral-300 hover:text-red-300 transition-colors cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>

                    {avatarError && (
                      <p className="text-xs text-red-400">{avatarError}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Name, Role & Department */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                    Full Name <span className="text-[#FA4616]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                    placeholder="e.g. Aditi Sharma"
                    className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                    Role Title <span className="text-[#FA4616]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMember.roleTitle}
                    onChange={(e) => setEditingMember({ ...editingMember, roleTitle: e.target.value })}
                    placeholder="e.g. Chapter President, Technical Lead"
                    className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Department / Batch / Roll No.
                </label>
                <input
                  type="text"
                  value={editingMember.department || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, department: e.target.value })}
                  placeholder="e.g. CSE - 2024 Batch"
                  className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                />
              </div>

              {/* Roster Roles / Designations Multi-Select Pills */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Roster Roles / Designations <span className="text-[#FA4616]">*</span>
                  </label>
                  <span className="text-xs text-neutral-500 font-mono">
                    {getMemberCategories(editingMember).length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 p-3 bg-neutral-900/60 border border-neutral-850 rounded-xl">
                  {ROSTER_CATEGORIES.map((role) => {
                    const currentSelected = getMemberCategories(editingMember);
                    const isSelected = currentSelected.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          let updated: RosterCategory[];
                          if (isSelected) {
                            updated = currentSelected.filter((c) => c !== role);
                          } else {
                            updated = [...currentSelected, role];
                          }
                          setEditingMember({
                            ...editingMember,
                            category: updated[0] || role,
                            rosterCategories: updated
                          });
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-orange-950/40 border-orange-500 text-orange-400 shadow-sm shadow-orange-500/10 font-semibold'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-850'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] ${isSelected ? 'bg-orange-500 text-black font-bold' : 'border border-neutral-700 text-transparent'}`}>
                          ✓
                        </span>
                        <span>{role}</span>
                      </button>
                    );
                  })}
                </div>
                {getMemberCategories(editingMember).length === 0 && (
                  <p className="text-xs text-red-400 mt-1.5">At least one roster role / designation is required.</p>
                )}
              </div>

              {/* Section 3: Tenure Controls & Status Switch */}
              <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-850 space-y-3 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-neutral-200">Currently Serving / Active Lead</span>
                    <p className="text-xs text-neutral-400 mt-0.5">Toggle off for alumni, former leads, or completed tenures</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingMember.isActive ?? true}
                      onChange={(e) => {
                        const active = e.target.checked;
                        setEditingMember({
                          ...editingMember,
                          isActive: active,
                          endYear: active ? undefined : (editingMember.endYear || new Date().getFullYear())
                        });
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-850">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                      Start Year
                    </label>
                    <input
                      type="number"
                      min="2015"
                      max="2035"
                      value={editingMember.startYear || new Date().getFullYear()}
                      onChange={(e) => setEditingMember({ ...editingMember, startYear: parseInt(e.target.value) || new Date().getFullYear() })}
                      className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                      End Year {editingMember.isActive ? '(Active)' : ''}
                    </label>
                    <input
                      type="number"
                      min="2015"
                      max="2035"
                      disabled={editingMember.isActive ?? true}
                      value={editingMember.isActive ? '' : (editingMember.endYear || new Date().getFullYear())}
                      onChange={(e) => setEditingMember({ ...editingMember, endYear: parseInt(e.target.value) || undefined })}
                      placeholder={editingMember.isActive ? 'Present' : 'e.g. 2024'}
                      className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-neutral-400 font-medium">Tenure Preview:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono bg-neutral-850 border border-neutral-800 px-2.5 py-1 rounded-md text-orange-400">
                      {editingMember.startYear || new Date().getFullYear()} - {(editingMember.isActive ?? true) ? 'Present' : (editingMember.endYear || new Date().getFullYear())}
                    </span>
                    {(editingMember.isActive ?? true) ? (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-400 border border-emerald-800/60">
                        Active Lead
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                        Alumni / Former
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 4: Social Profiles */}
              <div className="space-y-3 mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Social & Professional Profiles
                </label>

                <div className="relative flex items-center">
                  <div className="absolute left-3.5 pointer-events-none text-neutral-400 flex items-center">
                    <Linkedin size={16} className="text-[#0A66C2]" />
                  </div>
                  <input
                    type="url"
                    value={editingMember.linkedinUrl || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full bg-neutral-900 border border-neutral-850 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

                <div className="relative flex items-center">
                  <div className="absolute left-3.5 pointer-events-none text-neutral-400 flex items-center">
                    <Github size={16} className="text-neutral-300" />
                  </div>
                  <input
                    type="url"
                    value={editingMember.githubUrl || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, githubUrl: e.target.value })}
                    placeholder="https://github.com/username"
                    className="w-full bg-neutral-900 border border-neutral-850 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

                <div className="relative flex items-center">
                  <div className="absolute left-3.5 pointer-events-none text-neutral-400 flex items-center">
                    <Globe size={16} className="text-[#FA4616]" />
                  </div>
                  <input
                    type="url"
                    value={editingMember.uipathProfileUrl || ''}
                    onChange={(e) => setEditingMember({ ...editingMember, uipathProfileUrl: e.target.value })}
                    placeholder="https://forum.uipath.com/u/username (UiPath Forum Profile)"
                    className="w-full bg-neutral-900 border border-neutral-850 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>
              </div>

              {/* Section 5: Short Bio */}
              <div className="mb-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Short Bio
                  </label>
                  <span className={`text-xs font-mono ${((editingMember.bio || '').length > 250) ? 'text-red-400 font-bold' : 'text-neutral-500'}`}>
                    {(editingMember.bio || '').length}/250
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={250}
                  value={editingMember.bio || ''}
                  onChange={(e) => {
                    if (e.target.value.length <= 250) {
                      setEditingMember({ ...editingMember, bio: e.target.value });
                    }
                  }}
                  placeholder="Brief summary of contributions, interests, and community role (max 250 characters)..."
                  className="w-full bg-neutral-900 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all resize-none"
                />
              </div>

              {/* Sticky Action Footer */}
              <div className="pt-5 mt-6 border-t border-neutral-850 flex items-center justify-end gap-3 sticky bottom-0 bg-[#121214] pb-1 z-10">
                <button
                  type="button"
                  onClick={() => setIsMemberModalOpen(false)}
                  className="px-4 py-2 text-sm text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-xl transition-all cursor-pointer border border-transparent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingMember || avatarUploading}
                  className="px-5 py-2 text-sm font-semibold bg-[#FA4616] hover:bg-[#ff5722] text-white rounded-xl shadow-lg shadow-orange-500/20 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={16} />
                  <span>{isSavingMember ? 'Saving...' : 'Save Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};





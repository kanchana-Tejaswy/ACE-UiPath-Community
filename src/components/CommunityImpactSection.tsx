import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  GraduationCap,
  Code,
  Award,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Calendar,
  Edit3,
  Users,
  Calculator,
  Newspaper,
  Save,
  Eye,
  EyeOff,
  Sparkles,
  SlidersHorizontal
} from 'lucide-react';
import { Activity, ProjectShowcase, User, Article, SiteSettings } from '../types';
import {
  TrainingSession,
  TrainingAttendanceRecord,
  UiPathCertificationRecord,
  AutomationImpactRecord,
  ImpactVerificationStatus,
  AttendanceStatus,
  MeasurementType,
  OFFICIAL_UIPATH_CERTIFICATIONS,
  isCertificationExpired,
  calculateHoursSaved,
  fetchTrainingSessions,
  saveTrainingSession,
  deleteTrainingSession,
  fetchTrainingAttendance,
  saveTrainingAttendance,
  verifyTrainingAttendance,
  deleteTrainingAttendance,
  fetchCertifications,
  saveCertification,
  verifyCertification,
  deleteCertification,
  fetchImpactRecords,
  saveImpactRecord,
  verifyImpactRecord,
  deleteImpactRecord
} from '../lib/supabase/impactService';

interface Props {
  activities: Activity[];
  projects: ProjectShowcase[];
  users: User[];
  articles?: Article[];
  settings: SiteSettings;
  currentUser: User;
  onOpenProjectsTab: () => void;
  onEditProject?: (proj: ProjectShowcase) => void;
  onUpdateSettings: (newSettings: Partial<SiteSettings>) => Promise<{ success: boolean; error?: string }> | void;
  onSaveArticle?: (article: Article) => Promise<{ success: boolean; error?: string }> | void;
  onDeleteArticle?: (id: string) => Promise<{ success: boolean; error?: string }> | void;
  onNavigate?: (view: string, detailId?: string) => void;
  showToast: (msg: string) => void;
}

type ImpactSubTab = 'training' | 'projects' | 'certifications' | 'hours' | 'blogs';

export const CommunityImpactSection: React.FC<Props> = ({
  activities,
  projects,
  users,
  articles = [],
  settings,
  currentUser,
  onOpenProjectsTab,
  onEditProject,
  onUpdateSettings,
  onSaveArticle,
  onDeleteArticle,
  onNavigate,
  showToast
}) => {
  const [subTab, setSubTab] = useState<ImpactSubTab>('training');
  const [loading, setLoading] = useState<boolean>(true);
  const [schemaNotice, setSchemaNotice] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [attendance, setAttendance] = useState<TrainingAttendanceRecord[]>([]);
  const [certifications, setCertifications] = useState<UiPathCertificationRecord[]>([]);
  const [impactRecords, setImpactRecords] = useState<AutomationImpactRecord[]>([]);

  // Form states — A. Training Session
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionActivityId, setSessionActivityId] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [sessionDuration, setSessionDuration] = useState('120');
  const [sessionInstructor, setSessionInstructor] = useState('');
  const [sessionEvidence, setSessionEvidence] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  // Form states — A2. Training Attendance
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [attSessionId, setAttSessionId] = useState('');
  const [attUserId, setAttUserId] = useState('');
  const [attStudentName, setAttStudentName] = useState('');
  const [attRollNumber, setAttRollNumber] = useState('');
  const [attEmail, setAttEmail] = useState('');
  const [attBranch, setAttBranch] = useState('CSE');
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('COMPLETED');
  const [attEvidence, setAttEvidence] = useState('');
  const [attVerifyNow, setAttVerifyNow] = useState(true);

  // Form states — C. Certification
  const [showCertForm, setShowCertForm] = useState(false);
  const [certStudentName, setCertStudentName] = useState('');
  const [certRollNumber, setCertRollNumber] = useState('');
  const [certEmail, setCertEmail] = useState('');
  const [certName, setCertName] = useState('UiPath Certified Professional Automation Developer Associate');
  const [certCredentialId, setCertCredentialId] = useState('');
  const [certIssuer, setCertIssuer] = useState('UiPath');
  const [certIssueDate, setCertIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [certExpiryDate, setCertExpiryDate] = useState('');
  const [certVerifyUrl, setCertVerifyUrl] = useState('');
  const [certEvidenceUrl, setCertEvidenceUrl] = useState('');
  const [certVerifyNow, setCertVerifyNow] = useState(false);
  const [certFilter, setCertFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'EXPIRED' | 'REJECTED'>('ALL');

  // Form states — D. Impact / Hours Saved
  const [showImpactForm, setShowImpactForm] = useState(false);
  const [impProjectId, setImpProjectId] = useState('');
  const [impProjectTitle, setImpProjectTitle] = useState('');
  const [impProcessDesc, setImpProcessDesc] = useState('');
  const [impManualMins, setImpManualMins] = useState('30');
  const [impAutoMins, setImpAutoMins] = useState('1');
  const [impFrequency, setImpFrequency] = useState('Weekly');
  const [impRunCount, setImpRunCount] = useState('0');
  const [impPeriod, setImpPeriod] = useState('2026-Q4');
  const [impType, setImpType] = useState<MeasurementType>('MEASURED');
  const [impEvidence, setImpEvidence] = useState('');

  // Form states — Static Students Trained
  const [manualStudentsInput, setManualStudentsInput] = useState<string>(
    settings.totalStudentsTrained !== undefined && settings.totalStudentsTrained !== null
      ? String(settings.totalStudentsTrained)
      : '0'
  );
  const [savingStaticStudents, setSavingStaticStudents] = useState(false);

  useEffect(() => {
    if (settings.totalStudentsTrained !== undefined && settings.totalStudentsTrained !== null) {
      setManualStudentsInput(String(settings.totalStudentsTrained));
    }
  }, [settings.totalStudentsTrained]);

  // Form states — Static UiPath Certifications
  const [manualCertsInput, setManualCertsInput] = useState<string>(
    settings.totalCertifications !== undefined && settings.totalCertifications !== null
      ? String(settings.totalCertifications)
      : '0'
  );
  const [savingStaticCerts, setSavingStaticCerts] = useState(false);

  // Homepage feature/metric visibility & custom metric management
  const [savingFeatureConfig, setSavingFeatureConfig] = useState(false);
  const [showAddMetricForm, setShowAddMetricForm] = useState(false);
  const [newMetricTitle, setNewMetricTitle] = useState('');
  const [newMetricValue, setNewMetricValue] = useState('');
  const [newMetricDesc, setNewMetricDesc] = useState('');
  const [newMetricIcon, setNewMetricIcon] = useState<'graduation' | 'code' | 'award' | 'clock' | 'newspaper' | 'sparkles'>('sparkles');

  const hiddenMetrics = settings.hiddenImpactMetrics || [];
  const customMetrics = settings.customImpactMetrics || [];

  const BUILTIN_HOMEPAGE_METRICS = [
    { id: 'students_trained', label: 'Students Trained', sub: 'Static admin-configured count' },
    { id: 'automations_built', label: 'Automations Built', sub: 'Approved & featured projects' },
    { id: 'uipath_certifications', label: 'UiPath Certifications', sub: 'Static admin-configured count' },
    { id: 'hours_automated', label: 'Hours Automated', sub: 'Verified impact records' },
    { id: 'uipath_blogs_published', label: 'UiPath Blogs Published', sub: 'Published UiPath blogs' }
  ];

  const handleToggleBuiltinMetric = async (metricId: string) => {
    setSavingFeatureConfig(true);
    try {
      const isHidden = hiddenMetrics.includes(metricId);
      const nextHidden = isHidden
        ? hiddenMetrics.filter((id) => id !== metricId)
        : [...hiddenMetrics, metricId];
      const res = await onUpdateSettings({ hiddenImpactMetrics: nextHidden });
      if (res && !res.success) {
        showToast(res.error || 'Failed to update homepage features.');
        return;
      }
      showToast(isHidden ? 'Feature added to homepage.' : 'Feature removed from homepage.');
    } finally {
      setSavingFeatureConfig(false);
    }
  };

  const handleAddCustomMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newMetricTitle.trim();
    const parsedVal = Number(newMetricValue);
    if (!title) {
      showToast('Please enter a feature title.');
      return;
    }
    if (!Number.isFinite(parsedVal) || parsedVal < 0) {
      showToast('Please enter a valid non-negative number.');
      return;
    }
    setSavingFeatureConfig(true);
    try {
      const newItem = {
        id: `custom_${Date.now()}`,
        title,
        value: Math.floor(parsedVal),
        description: newMetricDesc.trim() || 'Community impact highlight',
        icon: newMetricIcon
      };
      const res = await onUpdateSettings({
        customImpactMetrics: [...customMetrics, newItem]
      });
      if (res && !res.success) {
        showToast(res.error || 'Failed to add homepage feature.');
        return;
      }
      setNewMetricTitle('');
      setNewMetricValue('');
      setNewMetricDesc('');
      setNewMetricIcon('sparkles');
      setShowAddMetricForm(false);
      showToast('Custom homepage feature added.');
    } finally {
      setSavingFeatureConfig(false);
    }
  };

  const handleRemoveCustomMetric = async (id: string) => {
    setSavingFeatureConfig(true);
    try {
      const res = await onUpdateSettings({
        customImpactMetrics: customMetrics.filter((m) => m.id !== id)
      });
      if (res && !res.success) {
        showToast(res.error || 'Failed to remove homepage feature.');
        return;
      }
      showToast('Custom homepage feature removed.');
    } finally {
      setSavingFeatureConfig(false);
    }
  };

  useEffect(() => {
    if (settings.totalCertifications !== undefined && settings.totalCertifications !== null) {
      setManualCertsInput(String(settings.totalCertifications));
    }
  }, [settings.totalCertifications]);

  // Form states — E. UiPath Blogs
  const [showBlogForm, setShowBlogForm] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogSlugOrUrl, setBlogSlugOrUrl] = useState('');
  const [blogAuthor, setBlogAuthor] = useState(currentUser?.name || 'K.Tejaswy');
  const [blogPubDate, setBlogPubDate] = useState(new Date().toISOString().split('T')[0]);
  const [blogDescription, setBlogDescription] = useState('');
  const [blogStatus, setBlogStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');

  const actorName = currentUser?.name || currentUser?.email || 'Admin';

  const loadAllImpactData = useCallback(async () => {
    setLoading(true);
    setSchemaNotice(null);
    const [sessRes, attRes, certRes, impRes] = await Promise.all([
      fetchTrainingSessions(),
      fetchTrainingAttendance(),
      fetchCertifications(),
      fetchImpactRecords()
    ]);

    const firstErr = sessRes.error || attRes.error || certRes.error || impRes.error;
    if (firstErr) {
      if (firstErr.toLowerCase().includes('does not exist') || firstErr.toLowerCase().includes('schema cache')) {
        setSchemaNotice(
          'Impact tables are not yet applied in Supabase. Run supabase/migrations/20261225_community_impact_management.sql in the Supabase SQL Editor.'
        );
      } else {
        setSchemaNotice(firstErr);
      }
    }

    setSessions(sessRes.data);
    setAttendance(attRes.data);
    setCertifications(certRes.data);
    setImpactRecords(impRes.data);
    if (!attSessionId && sessRes.data.length > 0) {
      setAttSessionId(sessRes.data[0].id);
    }
    setLoading(false);
  }, [attSessionId]);

  useEffect(() => {
    loadAllImpactData();
  }, [loadAllImpactData]);

  // Analytics Summary (Verified vs Pending)
  const analytics = useMemo(() => {
    const verifiedAttendance = attendance.filter(
      (a) => a.verificationStatus === 'VERIFIED' && (a.attendanceStatus === 'PRESENT' || a.attendanceStatus === 'COMPLETED')
    );
    const uniqueStudents = new Set(verifiedAttendance.map((a) => a.studentIdentifier.trim().toLowerCase()));
    const approvedProjects = projects.filter((p) => p.status === 'Approved' || p.status === 'Featured');
    const pendingProjects = projects.filter((p) => p.status === 'Pending');
    const verifiedCerts = certifications.filter(
      (c) => c.verificationStatus === 'VERIFIED' && !isCertificationExpired(c.expirationDate)
    );
    const verifiedMeasuredImpact = impactRecords.filter(
      (r) => r.verificationStatus === 'VERIFIED' && r.measurementType === 'MEASURED'
    );
    const totalVerifiedHours = Math.round(
      verifiedMeasuredImpact.reduce((sum, r) => sum + (Number(r.calculatedHoursSaved) || 0), 0) * 10
    ) / 10;

    const pendingCount =
      attendance.filter((a) => a.verificationStatus === 'PENDING').length +
      certifications.filter((c) => c.verificationStatus === 'PENDING').length +
      impactRecords.filter((r) => r.verificationStatus === 'PENDING').length +
      pendingProjects.length;

    const publishedBlogsCount = articles.filter(
      (a) => a.status === 'PUBLISHED' && Boolean(a.slug && a.slug.trim())
    ).length;

    return {
      staticStudentsTrained: settings.totalStudentsTrained ?? 0,
      uniqueStudentsTrained: uniqueStudents.size,
      totalSessions: sessions.length,
      approvedProjectsCount: approvedProjects.length,
      verifiedCertsCount: verifiedCerts.length,
      totalVerifiedHours,
      publishedBlogsCount,
      pendingCount
    };
  }, [attendance, sessions, projects, certifications, impactRecords, articles, settings.totalStudentsTrained]);

  const previewCalculatedHours = useMemo(() => {
    return calculateHoursSaved(Number(impManualMins), Number(impAutoMins), Number(impRunCount));
  }, [impManualMins, impAutoMins, impRunCount]);

  // Handlers
  const handleSelectExistingStudent = (userId: string) => {
    setAttUserId(userId);
    const u = users.find((usr) => usr.id === userId);
    if (u) {
      setAttStudentName(u.name || '');
      setAttRollNumber(u.rollNumber || '');
      setAttEmail(u.email || '');
      setAttBranch(u.branch || 'CSE');
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveTrainingSession(
      {
        id: `ts_${Date.now()}`,
        title: sessionTitle,
        activityId: sessionActivityId || undefined,
        sessionDate,
        durationMinutes: Number(sessionDuration),
        instructor: sessionInstructor || undefined,
        evidenceUrl: sessionEvidence || undefined,
        notes: sessionNotes || undefined
      },
      actorName
    );
    if (!res.success) {
      showToast(res.error || 'Failed to save training session.');
      return;
    }
    showToast('Training session recorded.');
    setSessionTitle('');
    setSessionNotes('');
    setSessionEvidence('');
    setShowSessionForm(false);
    await loadAllImpactData();
  };

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = (attRollNumber || attEmail || attUserId || '').trim().toLowerCase();
    const res = await saveTrainingAttendance(
      {
        id: `ta_${Date.now()}`,
        sessionId: attSessionId,
        studentIdentifier: identifier,
        studentName: attStudentName,
        studentEmail: attEmail || undefined,
        rollNumber: attRollNumber || undefined,
        branch: attBranch || undefined,
        attendanceStatus: attStatus,
        evidenceUrl: attEvidence || undefined,
        verificationStatus: attVerifyNow ? 'VERIFIED' : 'PENDING'
      },
      actorName
    );
    if (!res.success) {
      showToast(res.error || 'Failed to save attendance record.');
      return;
    }
    showToast('Student training record saved.');
    setAttUserId('');
    setAttStudentName('');
    setAttRollNumber('');
    setAttEmail('');
    setAttEvidence('');
    setShowAttendanceForm(false);
    await loadAllImpactData();
  };

  const handleVerifyAttendance = async (id: string, status: ImpactVerificationStatus) => {
    const notes = window.prompt(`Optional verification note for setting status to ${status}:`, '') ?? '';
    setActionBusyId(id);
    const res = await verifyTrainingAttendance(id, status, notes, actorName);
    setActionBusyId(null);
    if (!res.success) {
      showToast(res.error || 'Failed to update attendance status.');
      return;
    }
    showToast(`Attendance marked ${status}.`);
    await loadAllImpactData();
  };

  const handleSaveCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = (certRollNumber || certEmail || certStudentName).trim().toLowerCase();
    const res = await saveCertification(
      {
        id: `cert_${Date.now()}`,
        studentIdentifier: identifier,
        studentName: certStudentName,
        studentEmail: certEmail || undefined,
        rollNumber: certRollNumber || undefined,
        certificationName: certName,
        credentialId: certCredentialId || undefined,
        issuingOrganization: certIssuer,
        issueDate: certIssueDate,
        expirationDate: certExpiryDate || undefined,
        verificationUrl: certVerifyUrl || undefined,
        evidenceUrl: certEvidenceUrl || undefined,
        verificationStatus: certVerifyNow ? 'VERIFIED' : 'PENDING'
      },
      actorName
    );
    if (!res.success) {
      showToast(res.error || 'Failed to save certification.');
      return;
    }
    showToast('UiPath certification record saved.');
    setCertStudentName('');
    setCertRollNumber('');
    setCertEmail('');
    setCertCredentialId('');
    setCertVerifyUrl('');
    setCertEvidenceUrl('');
    setShowCertForm(false);
    await loadAllImpactData();
  };

  const handleVerifyCert = async (cert: UiPathCertificationRecord, status: ImpactVerificationStatus) => {
    const promptMsg =
      status === 'REJECTED'
        ? 'Required rejection reason (will be logged in audit trail):'
        : 'Verification note (leave blank for "Manually verified by admin"):';
    const rawNotes = window.prompt(promptMsg, '');
    if (rawNotes === null) return;
    setActionBusyId(cert.id);
    const res = await verifyCertification(cert.id, status, rawNotes, actorName, {
      expirationDate: cert.expirationDate,
      credentialId: cert.credentialId,
      verificationUrl: cert.verificationUrl,
      evidenceUrl: cert.evidenceUrl
    });
    setActionBusyId(null);
    if (!res.success) {
      showToast(res.error || 'Failed to update certification status.');
      return;
    }
    showToast(`Certification marked ${status}.`);
    await loadAllImpactData();
  };

  const handleSaveImpact = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveImpactRecord(
      {
        id: `imp_${Date.now()}`,
        projectId: impProjectId || undefined,
        projectTitle: impProjectTitle,
        processDescription: impProcessDesc,
        manualMinutesPerRun: Number(impManualMins),
        automatedMinutesPerRun: Number(impAutoMins),
        executionFrequency: impFrequency,
        verifiedExecutionCount: Number(impRunCount),
        measurementPeriod: impPeriod,
        measurementType: impType,
        calculatedHoursSaved: previewCalculatedHours,
        evidenceUrl: impEvidence || undefined,
        verificationStatus: 'PENDING'
      },
      actorName
    );
    if (!res.success) {
      showToast(res.error || 'Failed to save automation impact record.');
      return;
    }
    showToast('Impact record saved as PENDING verification.');
    setImpProjectId('');
    setImpProjectTitle('');
    setImpProcessDesc('');
    setImpEvidence('');
    setShowImpactForm(false);
    await loadAllImpactData();
  };

  const handleVerifyImpact = async (id: string, status: ImpactVerificationStatus) => {
    const notes = window.prompt(`Verification note for marking impact record ${status}:`, '') ?? '';
    setActionBusyId(id);
    const res = await verifyImpactRecord(id, status, notes, actorName);
    setActionBusyId(null);
    if (!res.success) {
      showToast(res.error || 'Failed to update impact record.');
      return;
    }
    showToast(`Impact record marked ${status}.`);
    await loadAllImpactData();
  };

  // Static Students Trained handler
  const handleSaveStaticStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualStudentsInput.trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast('Please enter a valid non-negative number for Students Trained.');
      return;
    }
    setSavingStaticStudents(true);
    try {
      const res = await onUpdateSettings({ totalStudentsTrained: Math.floor(parsed) });
      if (res && typeof res === 'object' && !res.success) {
        showToast(res.error || 'Failed to update Students Trained.');
        return;
      }
      showToast(`Static homepage Students Trained updated to ${Math.floor(parsed).toLocaleString()}.`);
    } finally {
      setSavingStaticStudents(false);
    }
  };

  // Static UiPath Certifications handler
  const handleSaveStaticCerts = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualCertsInput.trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast('Please enter a valid non-negative number for UiPath Certifications.');
      return;
    }
    setSavingStaticCerts(true);
    try {
      const res = await onUpdateSettings({ totalCertifications: Math.floor(parsed) });
      if (res && typeof res === 'object' && !res.success) {
        showToast(res.error || 'Failed to update UiPath Certifications.');
        return;
      }
      showToast(`Static homepage UiPath Certifications updated to ${Math.floor(parsed).toLocaleString()}.`);
    } finally {
      setSavingStaticCerts(false);
    }
  };

  // E. UiPath Blogs handlers (reusing public.articles)
  const normalizeBlogSlug = (input: string, fallbackTitle: string): string => {
    const trimmed = input.trim();
    if (!trimmed) {
      return fallbackTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const u = new URL(trimmed);
        const parts = u.pathname.split('/').filter(Boolean);
        return (parts[parts.length - 1] || trimmed).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      } catch {
        return trimmed.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      }
    }
    return trimmed
      .replace(/^#?\/?blogs?\//i, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleOpenBlogForm = (art?: Article) => {
    if (art) {
      setEditingBlogId(art.id);
      setBlogTitle(art.title);
      setBlogSlugOrUrl(art.slug);
      setBlogAuthor(art.authorName);
      setBlogPubDate((art.publishedAt || art.createdAt || new Date().toISOString()).split('T')[0]);
      setBlogDescription(art.excerpt || '');
      setBlogStatus(art.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT');
    } else {
      setEditingBlogId(null);
      setBlogTitle('');
      setBlogSlugOrUrl('');
      setBlogAuthor(currentUser?.name || 'K.Tejaswy');
      setBlogPubDate(new Date().toISOString().split('T')[0]);
      setBlogDescription('');
      setBlogStatus('PUBLISHED');
    }
    setShowBlogForm(true);
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveArticle) return;
    const cleanTitle = blogTitle.trim();
    const cleanSlug = normalizeBlogSlug(blogSlugOrUrl, cleanTitle);
    if (!cleanTitle || !cleanSlug) {
      showToast('Blog title and a valid URL/slug are required.');
      return;
    }

    const existing = editingBlogId ? articles.find((a) => a.id === editingBlogId) : undefined;
    const nowIso = new Date().toISOString();
    const pubIso = blogPubDate ? new Date(`${blogPubDate}T00:00:00.000Z`).toISOString() : nowIso;

    const articlePayload: Article = existing
      ? {
          ...existing,
          title: cleanTitle,
          slug: cleanSlug,
          authorName: blogAuthor.trim() || existing.authorName,
          excerpt: blogDescription.trim() || existing.excerpt,
          status: blogStatus,
          publishedAt: blogStatus === 'PUBLISHED' ? (existing.publishedAt || pubIso) : existing.publishedAt,
          updatedAt: nowIso
        }
      : {
          id: `art_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          slug: cleanSlug,
          title: cleanTitle,
          excerpt: blogDescription.trim() || cleanTitle,
          content: `# ${cleanTitle}\n\n${blogDescription.trim() || 'Published UiPath community blog.'}`,
          category: 'Tutorial',
          authorName: blogAuthor.trim() || actorName,
          authorRole: 'ACE UiPath Community',
          status: blogStatus,
          publishedAt: blogStatus === 'PUBLISHED' ? pubIso : undefined,
          isFeatured: false,
          views: 0,
          createdAt: nowIso,
          updatedAt: nowIso
        };

    const res = await onSaveArticle(articlePayload);
    if (res && typeof res === 'object' && !res.success) {
      showToast(res.error || 'Failed to save blog.');
      return;
    }
    showToast(`Blog "${cleanTitle}" saved (${blogStatus}).`);
    setShowBlogForm(false);
    setEditingBlogId(null);
  };

  const handleToggleBlogPublish = async (art: Article) => {
    if (!onSaveArticle) return;
    const nextStatus = art.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const nowIso = new Date().toISOString();
    const res = await onSaveArticle({
      ...art,
      status: nextStatus,
      publishedAt: nextStatus === 'PUBLISHED' ? (art.publishedAt || nowIso) : art.publishedAt,
      updatedAt: nowIso
    });
    if (res && typeof res === 'object' && !res.success) {
      showToast(res.error || 'Failed to update blog status.');
      return;
    }
    showToast(`Blog "${art.title}" ${nextStatus === 'PUBLISHED' ? 'published' : 'unpublished'}.`);
  };

  const handleDeleteBlog = async (art: Article) => {
    if (!onDeleteArticle) return;
    if (!window.confirm(`Delete blog "${art.title}"?`)) return;
    const res = await onDeleteArticle(art.id);
    if (res && typeof res === 'object' && !res.success) {
      showToast(res.error || 'Failed to delete blog.');
      return;
    }
    showToast(`Blog "${art.title}" deleted.`);
  };

  const renderStatusBadge = (status: ImpactVerificationStatus) => {
    const styles: Record<ImpactVerificationStatus, { bg: string; color: string; border: string }> = {
      VERIFIED: { bg: 'rgba(16, 185, 129, 0.14)', color: '#34D399', border: 'rgba(16, 185, 129, 0.3)' },
      PENDING: { bg: 'rgba(245, 158, 11, 0.14)', color: '#FBBF24', border: 'rgba(245, 158, 11, 0.3)' },
      REJECTED: { bg: 'rgba(239, 68, 68, 0.14)', color: '#F87171', border: 'rgba(239, 68, 68, 0.3)' }
    };
    const s = styles[status];
    return (
      <span
        style={{
          fontSize: '0.7rem',
          fontWeight: 700,
          padding: '0.18rem 0.55rem',
          borderRadius: '999px',
          background: s.bg,
          color: s.color,
          border: `1px solid ${s.border}`
        }}
      >
        {status}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid var(--border-subtle)',
          paddingBottom: '1rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <ShieldCheck size={18} style={{ color: 'var(--uipath-orange)' }} />
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>Community Impact Management</h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Verify training attendance, approved projects, official UiPath certifications, and measured hours saved. Only VERIFIED records update the public homepage.
          </p>
        </div>

        <button onClick={loadAllImpactData} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Schema Notice */}
      {schemaNotice && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#FDE68A',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.65rem'
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>{schemaNotice}</div>
        </div>
      )}

      {/* Phase 5: Compact Admin Analytics Overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.9rem'
        }}
      >
        {[
          { label: 'Students Trained (Static)', val: analytics.staticStudentsTrained.toLocaleString(), sub: 'Admin-configured homepage metric', icon: GraduationCap, accent: '#FA4616' },
          { label: 'Training Sessions', val: analytics.totalSessions, sub: `${analytics.uniqueStudentsTrained} unique logged attendees`, icon: Calendar, accent: '#60A5FA' },
          { label: 'Approved Projects', val: analytics.approvedProjectsCount, sub: 'Approved & Featured bots', icon: Code, accent: '#FA4616' },
          { label: 'Verified Certifications', val: analytics.verifiedCertsCount, sub: 'Official UiPath credentials', icon: Award, accent: '#FBBF24' },
          { label: 'Verified Hours Saved', val: analytics.totalVerifiedHours, sub: 'Measured & approved only', icon: Clock, accent: '#34D399' },
          { label: 'UiPath Blogs Published', val: analytics.publishedBlogsCount, sub: 'Published with valid URL/slug', icon: Newspaper, accent: '#FA4616' },
          { label: 'Pending Verifications', val: analytics.pendingCount, sub: 'Awaiting admin review', icon: AlertTriangle, accent: '#F59E0B' }
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: kpi.accent, fontVariantNumeric: 'tabular-nums' }}>
                  {kpi.val}
                </span>
                <Icon size={16} style={{ color: kpi.accent }} />
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#FFF' }}>{kpi.label}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Homepage Statistics Subsection */}
      <div
        style={{
          background: 'var(--bg-primary)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '1.1rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.95rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.98rem', fontWeight: 700, color: '#FFF' }}>
              <SlidersHorizontal size={16} style={{ color: 'var(--uipath-orange)' }} />
              Homepage Statistics
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
              Configure static counts (Students Trained, UiPath Certifications), view dynamic totals (Automations Built, Hours Automated, UiPath Blogs Published), and show, hide, or add homepage cards.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddMetricForm((v) => !v)}
            className="btn btn-primary btn-sm"
            disabled={savingFeatureConfig}
          >
            <Plus size={14} /> {showAddMetricForm ? 'Cancel' : 'Add Statistic'}
          </button>
        </div>

        {/* Static Editable Homepage Statistics */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '0.85rem'
          }}
        >
          <form
            onSubmit={handleSaveStaticStudents}
            style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFF' }}>Students Trained (Static)</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Stored in site_settings</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="number"
                min={0}
                className="input"
                value={manualStudentsInput}
                onChange={(e) => setManualStudentsInput(e.target.value)}
                style={{ width: '96px', padding: '0.35rem 0.55rem', fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingStaticStudents}>
                <Save size={13} /> {savingStaticStudents ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleSaveStaticCerts}
            style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFF' }}>UiPath Certifications (Static)</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Stored in site_settings</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="number"
                min={0}
                className="input"
                value={manualCertsInput}
                onChange={(e) => setManualCertsInput(e.target.value)}
                style={{ width: '96px', padding: '0.35rem 0.55rem', fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingStaticCerts}>
                <Save size={13} /> {savingStaticCerts ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>

        {/* Built-in Metric Toggles */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          {BUILTIN_HOMEPAGE_METRICS.map((item) => {
            const isHidden = hiddenMetrics.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={savingFeatureConfig}
                onClick={() => handleToggleBuiltinMetric(item.id)}
                title={item.sub}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: savingFeatureConfig ? 'not-allowed' : 'pointer',
                  border: isHidden
                    ? '1px solid var(--border-subtle)'
                    : '1px solid rgba(52, 211, 153, 0.35)',
                  background: isHidden
                    ? 'rgba(255, 255, 255, 0.03)'
                    : 'rgba(16, 185, 129, 0.1)',
                  color: isHidden ? 'var(--text-muted)' : '#6EE7B7',
                  textDecoration: isHidden ? 'line-through' : 'none'
                }}
              >
                {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Added Features List */}
        {customMetrics.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', paddingTop: '0.25rem' }}>
            {customMetrics.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  background: 'rgba(250, 70, 22, 0.1)',
                  border: '1px solid rgba(250, 70, 22, 0.35)',
                  color: '#FFF'
                }}
              >
                <Sparkles size={13} style={{ color: 'var(--uipath-orange)' }} />
                <span style={{ fontWeight: 600 }}>{m.title}:</span>
                <span style={{ color: 'var(--uipath-orange)', fontWeight: 700 }}>{m.value.toLocaleString()}+</span>
                <button
                  type="button"
                  disabled={savingFeatureConfig}
                  onClick={() => handleRemoveCustomMetric(m.id)}
                  title="Remove feature"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#FCA5A5',
                    cursor: 'pointer',
                    padding: '2px',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add Custom Feature Form */}
        {showAddMetricForm && (
          <form
            onSubmit={handleAddCustomMetric}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '0.75rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--border-subtle)',
              alignItems: 'end'
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Feature Title *
              </label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Workshops Hosted"
                value={newMetricTitle}
                onChange={(e) => setNewMetricTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Count / Value *
              </label>
              <input
                type="number"
                min={0}
                className="input"
                placeholder="e.g., 45"
                value={newMetricValue}
                onChange={(e) => setNewMetricValue(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Short Description
              </label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Hands-on campus sessions"
                value={newMetricDesc}
                onChange={(e) => setNewMetricDesc(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Icon
              </label>
              <select
                className="input"
                value={newMetricIcon}
                onChange={(e) => setNewMetricIcon(e.target.value as typeof newMetricIcon)}
              >
                <option value="sparkles">Sparkles</option>
                <option value="graduation">Graduation Cap</option>
                <option value="code">Code / Bot</option>
                <option value="award">Award</option>
                <option value="clock">Clock</option>
                <option value="newspaper">Blog / News</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingFeatureConfig}>
              <Save size={14} /> {savingFeatureConfig ? 'Saving...' : 'Save Feature'}
            </button>
          </form>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
        {[
          { id: 'training', label: `A. Student Training (${attendance.length})`, icon: Users },
          { id: 'projects', label: `B. Automation Projects (${projects.length})`, icon: Code },
          { id: 'certifications', label: `C. UiPath Certifications (${certifications.length})`, icon: Award },
          { id: 'hours', label: `D. Hours Saved (${impactRecords.length})`, icon: Calculator },
          { id: 'blogs', label: `E. UiPath Blogs (${articles.length})`, icon: Newspaper }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as ImpactSubTab)}
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Icon size={14} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* A. STUDENT TRAINING MANAGEMENT                                        */}
      {/* ===================================================================== */}
      {subTab === 'training' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Static / Manual Homepage Counter for Students Trained */}
          <form
            onSubmit={handleSaveStaticStudents}
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid rgba(250, 70, 22, 0.3)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFF' }}>
                Homepage &ldquo;Students Trained&rdquo; (Static Admin-Configured Value)
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                Displayed directly on the homepage card. Training attendance records below are tracked independently and do not overwrite this value.
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="number"
                min={0}
                required
                value={manualStudentsInput}
                onChange={(e) => setManualStudentsInput(e.target.value)}
                aria-label="Static Students Trained Count"
                style={{
                  width: '120px',
                  padding: '0.5rem 0.65rem',
                  background: '#0B0B0E',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: '#FFF',
                  fontWeight: 700
                }}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingStaticStudents}>
                <Save size={14} /> {savingStaticStudents ? 'Saving...' : 'Save Count'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Record training sessions first, then log student attendance/completion. Duplicate attendance per session is blocked.
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setShowSessionForm((v) => !v)} className="btn btn-secondary btn-sm">
                <Plus size={14} /> New Training Session
              </button>
              <button
                type="button"
                onClick={() => setShowAttendanceForm((v) => !v)}
                className="btn btn-primary btn-sm"
                disabled={sessions.length === 0}
              >
                <Plus size={14} /> Record Student Attendance
              </button>
            </div>
          </div>

          {showSessionForm && (
            <form
              onSubmit={handleSaveSession}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem'
              }}
            >
              <input
                type="text"
                required
                placeholder="Session Title *"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <select
                value={sessionActivityId}
                onChange={(e) => setSessionActivityId(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="">Link to Activity (Optional)</option>
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.date})
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Duration (minutes) *"
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                placeholder="Instructor / Lead"
                value={sessionInstructor}
                onChange={(e) => setSessionInstructor(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="url"
                placeholder="Attendance Sheet / Evidence URL"
                value={sessionEvidence}
                onChange={(e) => setSessionEvidence(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowSessionForm(false)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Session
                </button>
              </div>
            </form>
          )}

          {showAttendanceForm && (
            <form
              onSubmit={handleSaveAttendance}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid rgba(250, 70, 22, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem'
              }}
            >
              <select
                required
                value={attSessionId}
                onChange={(e) => setAttSessionId(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="">Select Training Session *</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.sessionDate})
                  </option>
                ))}
              </select>
              <select
                value={attUserId}
                onChange={(e) => handleSelectExistingStudent(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="">Pick Registered Student (Optional)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.rollNumber || u.email})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Student Full Name *"
                value={attStudentName}
                onChange={(e) => setAttStudentName(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Roll Number (e.g. 22ACE05A01) *"
                value={attRollNumber}
                onChange={(e) => setAttRollNumber(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="email"
                placeholder="Student Email"
                value={attEmail}
                onChange={(e) => setAttEmail(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <select
                value={attStatus}
                onChange={(e) => setAttStatus(e.target.value as AttendanceStatus)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="PRESENT">PRESENT</option>
              </select>
              <input
                type="url"
                placeholder="Evidence URL (Optional)"
                value={attEvidence}
                onChange={(e) => setAttEvidence(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: '#D1D5DB' }}>
                <input type="checkbox" checked={attVerifyNow} onChange={(e) => setAttVerifyNow(e.target.checked)} />
                Verify immediately (Admin)
              </label>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowAttendanceForm(false)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Attendance Record
                </button>
              </div>
            </form>
          )}

          {/* Sessions List */}
          {sessions.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Training Sessions ({sessions.length})
              </div>
              {sessions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}
                >
                  <div>
                    <strong style={{ color: '#FFF', fontSize: '0.92rem' }}>{s.title}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {s.sessionDate} &bull; {s.durationMinutes} mins{s.instructor ? ` • ${s.instructor}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {s.evidenceUrl && (
                      <a href={s.evidenceUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                        <ExternalLink size={12} /> Evidence
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete training session "${s.title}" and its attendance records?`)) return;
                        const res = await deleteTrainingSession(s.id, s.title, actorName);
                        showToast(res.success ? 'Session deleted.' : res.error || 'Delete failed.');
                        await loadAllImpactData();
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#EF4444' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Attendance Records */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Student Training &amp; Attendance Records ({attendance.length})
            </div>
            {attendance.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-primary)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No training attendance records yet.
              </div>
            ) : (
              attendance.map((rec) => {
                const sess = sessions.find((s) => s.id === rec.sessionId);
                return (
                  <div
                    key={rec.id}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.85rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#FFF', fontSize: '0.9rem' }}>{rec.studentName}</strong>
                        <span className="badge badge-slate" style={{ fontSize: '0.68rem' }}>
                          {rec.rollNumber || rec.studentIdentifier}
                        </span>
                        <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                          {rec.attendanceStatus}
                        </span>
                        {renderStatusBadge(rec.verificationStatus)}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        Session: {sess ? `${sess.title} (${sess.sessionDate})` : rec.sessionId}
                        {rec.verificationNotes ? ` • Note: ${rec.verificationNotes}` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {rec.verificationStatus !== 'VERIFIED' && (
                        <button
                          type="button"
                          disabled={actionBusyId === rec.id}
                          onClick={() => handleVerifyAttendance(rec.id, 'VERIFIED')}
                          className="btn btn-secondary btn-sm"
                          style={{ color: '#34D399' }}
                        >
                          <CheckCircle2 size={13} /> Verify
                        </button>
                      )}
                      {rec.verificationStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          disabled={actionBusyId === rec.id}
                          onClick={() => handleVerifyAttendance(rec.id, 'REJECTED')}
                          className="btn btn-secondary btn-sm"
                          style={{ color: '#FBBF24' }}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove attendance record for ${rec.studentName}?`)) return;
                          const res = await deleteTrainingAttendance(rec.id, rec.studentName, actorName);
                          showToast(res.success ? 'Attendance removed.' : res.error || 'Delete failed.');
                          await loadAllImpactData();
                        }}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* B. AUTOMATION PROJECTS (REUSED EXISTING SYSTEM)                       */}
      {/* ===================================================================== */}
      {subTab === 'projects' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '1.15rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: '#FFF', fontSize: '0.95rem' }}>
                Existing Student Projects Workflow Reused
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Counting rule: <strong>Approved</strong> + <strong>Featured</strong> projects (Pending submissions excluded; status changes never double-count).
              </div>
            </div>
            <button type="button" onClick={onOpenProjectsTab} className="btn btn-primary btn-sm">
              <Edit3 size={14} /> Open Projects Manager
            </button>
          </div>

          {projects.map((p) => (
            <div
              key={p.id}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem 1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ color: '#FFF', fontSize: '0.9rem' }}>{p.title}</strong>
                  <span
                    className={`badge ${p.status === 'Pending' ? 'badge-slate' : 'badge-orange'}`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    {p.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Author: {p.authorName} &bull; {p.uipathToolsUsed?.join(', ')}
                </div>
              </div>
              {onEditProject && (
                <button type="button" onClick={() => onEditProject(p)} className="btn btn-secondary btn-sm">
                  <Edit3 size={13} /> Review / Edit
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ===================================================================== */}
      {/* C. UIPATH CERTIFICATION MANAGEMENT                                    */}
      {/* ===================================================================== */}
      {subTab === 'certifications' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Static / Manual Homepage Counter for UiPath Certifications */}
          <form
            onSubmit={handleSaveStaticCerts}
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid rgba(251, 191, 36, 0.3)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFF' }}>
                Homepage &ldquo;UiPath Certifications&rdquo; (Static Admin-Configured Value)
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                Displayed directly on the homepage card. Individual certification submissions &amp; verification records below remain tracked independently.
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="number"
                min={0}
                required
                value={manualCertsInput}
                onChange={(e) => setManualCertsInput(e.target.value)}
                aria-label="Static UiPath Certifications Count"
                style={{
                  width: '120px',
                  padding: '0.5rem 0.65rem',
                  background: '#0B0B0E',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: '#FFF',
                  fontWeight: 700
                }}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingStaticCerts}>
                <Save size={14} /> {savingStaticCerts ? 'Saving...' : 'Save Count'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Only <strong>VERIFIED</strong>, non-expired official UiPath certifications with evidence count on the homepage. Duplicate credential IDs are blocked.
            </div>
            <button type="button" onClick={() => setShowCertForm((v) => !v)} className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Certification Record
            </button>
          </div>

          {/* Pending Queue & Status Filters */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {(['ALL', 'PENDING', 'VERIFIED', 'EXPIRED', 'REJECTED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setCertFilter(f)}
                className={`btn btn-sm ${certFilter === f ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.74rem', padding: '0.32rem 0.65rem' }}
              >
                {f}
              </button>
            ))}
          </div>

          {showCertForm && (
            <form
              onSubmit={handleSaveCert}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid rgba(250, 70, 22, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem'
              }}
            >
              <input
                type="text"
                required
                placeholder="Student Name *"
                value={certStudentName}
                onChange={(e) => setCertStudentName(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Roll Number / Student ID *"
                value={certRollNumber}
                onChange={(e) => setCertRollNumber(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="email"
                placeholder="Student Email"
                value={certEmail}
                onChange={(e) => setCertEmail(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                list="official-uipath-cert-titles"
                placeholder="Official UiPath Certification Title *"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <datalist id="official-uipath-cert-titles">
                {OFFICIAL_UIPATH_CERTIFICATIONS.map((title) => (
                  <option key={title} value={title} />
                ))}
              </datalist>
              <input
                type="text"
                placeholder="Credential / Certificate ID"
                value={certCredentialId}
                onChange={(e) => setCertCredentialId(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Issuing Organization *"
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="date"
                required
                value={certIssueDate}
                onChange={(e) => setCertIssueDate(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="date"
                placeholder="Expiration Date (Optional)"
                value={certExpiryDate}
                onChange={(e) => setCertExpiryDate(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="url"
                placeholder="Official Credential Verification URL"
                value={certVerifyUrl}
                onChange={(e) => setCertVerifyUrl(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="url"
                placeholder="Certificate Evidence URL"
                value={certEvidenceUrl}
                onChange={(e) => setCertEvidenceUrl(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: '#D1D5DB' }}>
                <input type="checkbox" checked={certVerifyNow} onChange={(e) => setCertVerifyNow(e.target.checked)} />
                Manually verify immediately (requires ID/URL)
              </label>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowCertForm(false)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Certification
                </button>
              </div>
            </form>
          )}

          {(() => {
            const filteredCerts = certifications.filter((c) => {
              const expired = isCertificationExpired(c.expirationDate);
              if (certFilter === 'PENDING') return c.verificationStatus === 'PENDING';
              if (certFilter === 'VERIFIED') return c.verificationStatus === 'VERIFIED' && !expired;
              if (certFilter === 'EXPIRED') return expired;
              if (certFilter === 'REJECTED') return c.verificationStatus === 'REJECTED';
              return true;
            });

            if (filteredCerts.length === 0) {
              return (
                <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-primary)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No UiPath certification records match the selected filter ({certFilter}).
                </div>
              );
            }

            return filteredCerts.map((cert) => {
              const expired = isCertificationExpired(cert.expirationDate);
              return (
                <div
                  key={cert.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.9rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#FFF', fontSize: '0.92rem' }}>{cert.certificationName}</strong>
                      {renderStatusBadge(cert.verificationStatus)}
                      {expired && (
                        <span className="badge badge-slate" style={{ fontSize: '0.68rem', color: '#F87171' }}>
                          Expired (Excluded)
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      {cert.studentName} ({cert.rollNumber || cert.studentIdentifier}) &bull; {cert.issuingOrganization} &bull; Issued: {cert.issueDate}
                      {cert.expirationDate ? ` • Expires: ${cert.expirationDate}` : ''}
                      {cert.credentialId ? ` • ID: ${cert.credentialId}` : ''}
                    </div>
                    {cert.verifiedBy && (
                      <div style={{ fontSize: '0.74rem', color: '#34D399', marginTop: '0.15rem' }}>
                        Manually reviewed by {cert.verifiedBy}
                        {cert.verifiedAt ? ` on ${new Date(cert.verifiedAt).toLocaleDateString()}` : ''}
                        {cert.verificationNotes ? ` — ${cert.verificationNotes}` : ''}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {cert.verificationUrl && (
                      <a
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalLink size={12} /> Verify URL
                      </a>
                    )}
                    {cert.evidenceUrl && (
                      <a
                        href={cert.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalLink size={12} /> Evidence
                      </a>
                    )}
                    {cert.verificationStatus !== 'VERIFIED' && !expired && (
                      <button
                        type="button"
                        disabled={actionBusyId === cert.id}
                        onClick={() => handleVerifyCert(cert, 'VERIFIED')}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#34D399' }}
                      >
                        <CheckCircle2 size={13} /> Verify
                      </button>
                    )}
                    {cert.verificationStatus !== 'REJECTED' && (
                      <button
                        type="button"
                        disabled={actionBusyId === cert.id}
                        onClick={() => handleVerifyCert(cert, 'REJECTED')}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#FBBF24' }}
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete certification record "${cert.certificationName}"?`)) return;
                        const res = await deleteCertification(cert.id, cert.certificationName, actorName);
                        showToast(res.success ? 'Certification deleted.' : res.error || 'Delete failed.');
                        await loadAllImpactData();
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#EF4444' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      )}

      {/* ===================================================================== */}
      {/* D. AUTOMATION IMPACT / HOURS SAVED MANAGEMENT                         */}
      {/* ===================================================================== */}
      {subTab === 'hours' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Formula: <code>(Manual min − Automated min) × Verified runs ÷ 60</code>. Only <strong>VERIFIED + MEASURED</strong> records contribute to the homepage.
            </div>
            <button type="button" onClick={() => setShowImpactForm((v) => !v)} className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Impact Measurement
            </button>
          </div>

          {showImpactForm && (
            <form
              onSubmit={handleSaveImpact}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid rgba(250, 70, 22, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem'
              }}
            >
              <select
                value={impProjectId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setImpProjectId(pid);
                  const found = projects.find((p) => p.id === pid);
                  if (found) setImpProjectTitle(found.title);
                }}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="">Link to Approved Project (Optional)</option>
                {projects
                  .filter((p) => p.status === 'Approved' || p.status === 'Featured')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
              </select>
              <input
                type="text"
                required
                placeholder="Automation Project Name *"
                value={impProjectTitle}
                onChange={(e) => setImpProjectTitle(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Process Description *"
                value={impProcessDesc}
                onChange={(e) => setImpProcessDesc(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="number"
                required
                min={0}
                step="0.1"
                placeholder="Manual Time / Run (mins) *"
                value={impManualMins}
                onChange={(e) => setImpManualMins(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="number"
                required
                min={0}
                step="0.1"
                placeholder="Automated Time / Run (mins) *"
                value={impAutoMins}
                onChange={(e) => setImpAutoMins(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Verified Execution Count *"
                value={impRunCount}
                onChange={(e) => setImpRunCount(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Execution Frequency (e.g. Weekly)"
                value={impFrequency}
                onChange={(e) => setImpFrequency(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Measurement Period (e.g. Fall 2026) *"
                value={impPeriod}
                onChange={(e) => setImpPeriod(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <select
                value={impType}
                onChange={(e) => setImpType(e.target.value as MeasurementType)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="MEASURED">MEASURED (Counts when Verified)</option>
                <option value="ESTIMATED">ESTIMATED (Excluded from Verified Total)</option>
              </select>
              <input
                type="url"
                placeholder="Supporting Evidence / Orchestrator Log URL"
                value={impEvidence}
                onChange={(e) => setImpEvidence(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ fontSize: '0.85rem', color: '#34D399', fontWeight: 700 }}>
                  Calculated Time Saved: {previewCalculatedHours} hours
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setShowImpactForm(false)} className="btn btn-secondary btn-sm">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Submit for Verification
                  </button>
                </div>
              </div>
            </form>
          )}

          {impactRecords.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-primary)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No automation impact records yet.
            </div>
          ) : (
            impactRecords.map((rec) => (
              <div
                key={rec.id}
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ color: '#FFF', fontSize: '0.92rem' }}>{rec.projectTitle}</strong>
                    <span className="badge badge-orange" style={{ fontSize: '0.68rem' }}>
                      {rec.calculatedHoursSaved} hrs
                    </span>
                    <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                      {rec.measurementType}
                    </span>
                    {renderStatusBadge(rec.verificationStatus)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {rec.processDescription} &bull; {rec.manualMinutesPerRun}m manual → {rec.automatedMinutesPerRun}m auto × {rec.verifiedExecutionCount} runs ({rec.measurementPeriod})
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {rec.evidenceUrl && (
                    <a href={rec.evidenceUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      <ExternalLink size={12} /> Evidence
                    </a>
                  )}
                  {rec.verificationStatus !== 'VERIFIED' && (
                    <button
                      type="button"
                      disabled={actionBusyId === rec.id}
                      onClick={() => handleVerifyImpact(rec.id, 'VERIFIED')}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#34D399' }}
                    >
                      <CheckCircle2 size={13} /> Verify
                    </button>
                  )}
                  {rec.verificationStatus !== 'REJECTED' && (
                    <button
                      type="button"
                      disabled={actionBusyId === rec.id}
                      onClick={() => handleVerifyImpact(rec.id, 'REJECTED')}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#FBBF24' }}
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete impact record for "${rec.projectTitle}"?`)) return;
                      const res = await deleteImpactRecord(rec.id, rec.projectTitle, actorName);
                      showToast(res.success ? 'Impact record deleted.' : res.error || 'Delete failed.');
                      await loadAllImpactData();
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#EF4444' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* E. UIPATH BLOGS MANAGEMENT (REUSES public.articles)                   */}
      {/* ===================================================================== */}
      {subTab === 'blogs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Managed in <code>public.articles</code>. Only <strong>PUBLISHED</strong> blogs with a valid URL/slug count toward &ldquo;UiPath Blogs Published&rdquo;.
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('article_editor', 'new')}
                  className="btn btn-secondary btn-sm"
                >
                  <ExternalLink size={14} /> Full Article Editor
                </button>
              )}
              <button type="button" onClick={() => handleOpenBlogForm()} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add UiPath Blog
              </button>
            </div>
          </div>

          {showBlogForm && (
            <form
              onSubmit={handleSaveBlog}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid rgba(250, 70, 22, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.85rem'
              }}
            >
              <input
                type="text"
                required
                placeholder="Blog Title *"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Blog URL or Slug (e.g. my-uipath-guide) *"
                value={blogSlugOrUrl}
                onChange={(e) => setBlogSlugOrUrl(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="text"
                required
                placeholder="Author *"
                value={blogAuthor}
                onChange={(e) => setBlogAuthor(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <input
                type="date"
                required
                value={blogPubDate}
                onChange={(e) => setBlogPubDate(e.target.value)}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <select
                value={blogStatus}
                onChange={(e) => setBlogStatus(e.target.value as 'PUBLISHED' | 'DRAFT')}
                style={{ padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              >
                <option value="PUBLISHED">PUBLISHED (Counts on Homepage)</option>
                <option value="DRAFT">DRAFT (Unpublished)</option>
              </select>
              <input
                type="text"
                placeholder="Short Description / Excerpt"
                value={blogDescription}
                onChange={(e) => setBlogDescription(e.target.value)}
                style={{ gridColumn: '1 / -1', padding: '0.6rem', background: '#0B0B0E', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFF' }}
              />
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowBlogForm(false);
                    setEditingBlogId(null);
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingBlogId ? 'Update Blog' : 'Save Blog'}
                </button>
              </div>
            </form>
          )}

          {articles.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-primary)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No UiPath blog records yet.
            </div>
          ) : (
            articles.map((art) => {
              const isPublished = art.status === 'PUBLISHED';
              const hasValidUrl = Boolean(art.slug && art.slug.trim());
              return (
                <div
                  key={art.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.9rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ minWidth: '240px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#FFF', fontSize: '0.92rem' }}>{art.title}</strong>
                      <span
                        className={`badge ${isPublished ? 'badge-orange' : 'badge-slate'}`}
                        style={{ fontSize: '0.68rem' }}
                      >
                        {art.status}
                      </span>
                      {!hasValidUrl && (
                        <span className="badge badge-slate" style={{ fontSize: '0.68rem', color: '#F87171' }}>
                          Missing URL/Slug
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      By {art.authorName} &bull; /blogs/{art.slug} &bull; {(art.publishedAt || art.createdAt || '').split('T')[0]}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleBlogPublish(art)}
                      className="btn btn-secondary btn-sm"
                      style={{ color: isPublished ? '#FBBF24' : '#34D399' }}
                    >
                      {isPublished ? <><EyeOff size={13} /> Unpublish</> : <><Eye size={13} /> Publish</>}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenBlogForm(art)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Edit3 size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlog(art)}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#EF4444' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

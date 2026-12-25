import { supabase, isSupabaseConfigured } from './client';
import { saveAuditLogToSupabase } from './services';
import { localDatabase } from '../../data/local/localDatabase';

export type ImpactVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type AttendanceStatus = 'PRESENT' | 'COMPLETED';
export type MeasurementType = 'MEASURED' | 'ESTIMATED';

export interface TrainingSession {
  id: string;
  title: string;
  activityId?: string;
  sessionDate: string;
  durationMinutes: number;
  instructor?: string;
  evidenceUrl?: string;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrainingAttendanceRecord {
  id: string;
  sessionId: string;
  studentIdentifier: string;
  studentName: string;
  studentEmail?: string;
  rollNumber?: string;
  branch?: string;
  attendanceStatus: AttendanceStatus;
  completedAt?: string;
  evidenceUrl?: string;
  verificationStatus: ImpactVerificationStatus;
  verificationNotes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt?: string;
}

export interface UiPathCertificationRecord {
  id: string;
  studentIdentifier: string;
  studentName: string;
  studentEmail?: string;
  rollNumber?: string;
  certificationName: string;
  credentialId?: string;
  issuingOrganization: string;
  issueDate: string;
  expirationDate?: string;
  verificationUrl?: string;
  evidenceUrl?: string;
  verificationStatus: ImpactVerificationStatus;
  verificationNotes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  submittedBy?: string;
  createdAt?: string;
}

export interface AutomationImpactRecord {
  id: string;
  projectId?: string;
  projectTitle: string;
  processDescription: string;
  manualMinutesPerRun: number;
  automatedMinutesPerRun: number;
  executionFrequency: string;
  verifiedExecutionCount: number;
  measurementPeriod: string;
  measurementType: MeasurementType;
  calculatedHoursSaved?: number;
  evidenceUrl?: string;
  verificationStatus: ImpactVerificationStatus;
  verificationNotes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  submittedBy?: string;
  createdAt?: string;
}

export const OFFICIAL_UIPATH_CERTIFICATIONS: string[] = [
  'UiPath Certified Professional Automation Developer Associate',
  'UiPath Certified Professional Automation Developer Professional',
  'UiPath Certified Professional Specialized AI Associate',
  'UiPath Certified Professional Specialized AI Professional',
  'UiPath Certified Professional Automation Solution Architect Professional',
  'UiPath Certified Professional Automation Business Analyst Professional',
  'UiPath Certified Professional Software Testing Engineer Professional',
  'UiPath Certified Associate (UiRPA)',
  'UiPath Certified Advanced RPA Developer (UiARD)'
];

export function isCertificationExpired(expirationDate?: string | null): boolean {
  if (!expirationDate || !expirationDate.trim()) return false;
  const today = new Date().toISOString().split('T')[0];
  return expirationDate.trim() < today;
}

function isValidHttpUrl(url?: string): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function calculateHoursSaved(
  manualMinutesPerRun: number,
  automatedMinutesPerRun: number,
  verifiedExecutionCount: number
): number {
  const manual = Number.isFinite(manualMinutesPerRun) ? Math.max(0, manualMinutesPerRun) : 0;
  const automated = Number.isFinite(automatedMinutesPerRun) ? Math.max(0, automatedMinutesPerRun) : 0;
  const runs = Number.isFinite(verifiedExecutionCount) ? Math.max(0, Math.floor(verifiedExecutionCount)) : 0;
  const savedMinutesPerRun = Math.max(0, manual - automated);
  return Math.round(((savedMinutesPerRun * runs) / 60) * 100) / 100;
}

function notifyImpactUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ace_uipath_db_update'));
  }
}

async function recordImpactAudit(
  action: string,
  entityType: string,
  entityId: string,
  description: string,
  performedBy: string
) {
  localDatabase.addAuditLog({
    action,
    entityType,
    entityId,
    description,
    performedBy
  });
  await saveAuditLogToSupabase({
    action,
    entityType,
    entityId,
    description,
    performedBy
  });
}

function formatSupabaseError(err: any, duplicateFallback: string): string {
  const msg = String(err?.message || err || 'Database operation failed.');
  if (err?.code === '23505' || msg.toLowerCase().includes('duplicate key')) {
    return duplicateFallback;
  }
  return msg;
}

// ============================================================================
// A. TRAINING SESSIONS & ATTENDANCE
// ============================================================================

export async function fetchTrainingSessions(): Promise<{ data: TrainingSession[]; error?: string }> {
  if (!isSupabaseConfigured()) return { data: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('training_sessions')
    .select('*')
    .order('session_date', { ascending: false });

  if (error) return { data: [], error: error.message };
  return {
    data: (data || []).map((r: any) => ({
      id: r.id,
      title: r.title,
      activityId: r.activity_id || undefined,
      sessionDate: r.session_date,
      durationMinutes: Number(r.duration_minutes) || 0,
      instructor: r.instructor || undefined,
      evidenceUrl: r.evidence_url || undefined,
      notes: r.notes || undefined,
      createdBy: r.created_by || undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }))
  };
}

export async function saveTrainingSession(
  session: TrainingSession,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  if (!session.title.trim() || !session.sessionDate || session.durationMinutes <= 0) {
    return { success: false, error: 'Title, session date, and positive duration are required.' };
  }

  const row = {
    id: session.id,
    title: session.title.trim(),
    activity_id: session.activityId?.trim() || null,
    session_date: session.sessionDate,
    duration_minutes: Math.round(session.durationMinutes),
    instructor: session.instructor?.trim() || null,
    evidence_url: session.evidenceUrl?.trim() || null,
    notes: session.notes?.trim() || null,
    created_by: session.createdBy || actorName,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase.from('training_sessions').upsert(row);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_SAVED_TRAINING_SESSION',
    'TRAINING_SESSION',
    session.id,
    `Saved training session "${row.title}" (${row.session_date}, ${row.duration_minutes} mins)`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function deleteTrainingSession(
  id: string,
  title: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('training_sessions').delete().eq('id', id);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_DELETED_TRAINING_SESSION',
    'TRAINING_SESSION',
    id,
    `Deleted training session "${title}"`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function fetchTrainingAttendance(): Promise<{ data: TrainingAttendanceRecord[]; error?: string }> {
  if (!isSupabaseConfigured()) return { data: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('training_attendance')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return {
    data: (data || []).map((r: any) => ({
      id: r.id,
      sessionId: r.session_id,
      studentIdentifier: r.student_identifier,
      studentName: r.student_name,
      studentEmail: r.student_email || undefined,
      rollNumber: r.roll_number || undefined,
      branch: r.branch || undefined,
      attendanceStatus: r.attendance_status as AttendanceStatus,
      completedAt: r.completed_at || undefined,
      evidenceUrl: r.evidence_url || undefined,
      verificationStatus: r.verification_status as ImpactVerificationStatus,
      verificationNotes: r.verification_notes || undefined,
      verifiedBy: r.verified_by || undefined,
      verifiedAt: r.verified_at || undefined,
      createdAt: r.created_at
    }))
  };
}

export async function saveTrainingAttendance(
  record: TrainingAttendanceRecord,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const identifier = (record.rollNumber || record.studentEmail || record.studentIdentifier || '').trim().toLowerCase();
  if (!record.sessionId || !identifier || !record.studentName.trim()) {
    return { success: false, error: 'Session, student name, and roll number or email identifier are required.' };
  }

  const nowIso = new Date().toISOString();
  const row = {
    id: record.id,
    session_id: record.sessionId,
    student_identifier: identifier,
    student_name: record.studentName.trim(),
    student_email: record.studentEmail?.trim() || null,
    roll_number: record.rollNumber?.trim().toUpperCase() || null,
    branch: record.branch?.trim() || null,
    attendance_status: record.attendanceStatus,
    completed_at: record.attendanceStatus === 'COMPLETED' ? (record.completedAt || nowIso) : null,
    evidence_url: record.evidenceUrl?.trim() || null,
    verification_status: record.verificationStatus,
    verification_notes: record.verificationNotes?.trim() || null,
    verified_by: record.verificationStatus !== 'PENDING' ? (record.verifiedBy || actorName) : null,
    verified_at: record.verificationStatus !== 'PENDING' ? (record.verifiedAt || nowIso) : null,
    created_by: actorName,
    updated_at: nowIso
  };

  const { error } = await supabase.from('training_attendance').upsert(row);
  if (error) {
    return {
      success: false,
      error: formatSupabaseError(error, 'Duplicate attendance: this student already has a record for the selected session.')
    };
  }

  await recordImpactAudit(
    'ADMIN_SAVED_TRAINING_ATTENDANCE',
    'TRAINING_ATTENDANCE',
    record.id,
    `Recorded ${row.attendance_status} (${row.verification_status}) for "${row.student_name}" (${row.student_identifier})`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function verifyTrainingAttendance(
  id: string,
  status: ImpactVerificationStatus,
  notes: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('training_attendance')
    .update({
      verification_status: status,
      verification_notes: notes.trim() || null,
      verified_by: actorName,
      verified_at: nowIso,
      updated_at: nowIso
    })
    .eq('id', id);

  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    `ADMIN_${status}_TRAINING_ATTENDANCE`,
    'TRAINING_ATTENDANCE',
    id,
    `Set training attendance ${id} to ${status}${notes.trim() ? ` — ${notes.trim()}` : ''}`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function deleteTrainingAttendance(
  id: string,
  studentName: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('training_attendance').delete().eq('id', id);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_DELETED_TRAINING_ATTENDANCE',
    'TRAINING_ATTENDANCE',
    id,
    `Removed attendance record for "${studentName}"`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

// ============================================================================
// C. UIPATH CERTIFICATIONS
// ============================================================================

export async function fetchCertifications(): Promise<{ data: UiPathCertificationRecord[]; error?: string }> {
  if (!isSupabaseConfigured()) return { data: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('uipath_certifications')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return {
    data: (data || []).map((r: any) => ({
      id: r.id,
      studentIdentifier: r.student_identifier,
      studentName: r.student_name,
      studentEmail: r.student_email || undefined,
      rollNumber: r.roll_number || undefined,
      certificationName: r.certification_name,
      credentialId: r.credential_id || undefined,
      issuingOrganization: r.issuing_organization || 'UiPath',
      issueDate: r.issue_date,
      expirationDate: r.expiration_date || undefined,
      verificationUrl: r.verification_url || undefined,
      evidenceUrl: r.evidence_url || undefined,
      verificationStatus: r.verification_status as ImpactVerificationStatus,
      verificationNotes: r.verification_notes || undefined,
      verifiedBy: r.verified_by || undefined,
      verifiedAt: r.verified_at || undefined,
      submittedBy: r.submitted_by || undefined,
      createdAt: r.created_at
    }))
  };
}

export async function saveCertification(
  cert: UiPathCertificationRecord,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const identifier = (cert.rollNumber || cert.studentEmail || cert.studentIdentifier || '').trim().toLowerCase();
  if (!identifier || !cert.studentName.trim() || !cert.certificationName.trim() || !cert.issueDate) {
    return { success: false, error: 'Student identifier, name, certification name, and issue date are required.' };
  }
  if (cert.expirationDate && cert.expirationDate < cert.issueDate) {
    return { success: false, error: 'Expiration date cannot be earlier than issue date.' };
  }
  if (!isValidHttpUrl(cert.verificationUrl) || !isValidHttpUrl(cert.evidenceUrl)) {
    return { success: false, error: 'Verification URL and Evidence URL must be valid http(s) links.' };
  }
  const hasEvidence = Boolean(cert.credentialId?.trim() || cert.verificationUrl?.trim() || cert.evidenceUrl?.trim());
  if (cert.verificationStatus === 'VERIFIED') {
    if (!hasEvidence) {
      return { success: false, error: 'Cannot verify without a Credential ID, Verification URL, or Evidence URL.' };
    }
    if (isCertificationExpired(cert.expirationDate)) {
      return { success: false, error: 'Cannot mark an expired certification as VERIFIED.' };
    }
  }

  const nowIso = new Date().toISOString();
  const isVerifiedOrRejected = cert.verificationStatus !== 'PENDING';
  const row = {
    id: cert.id,
    student_identifier: identifier,
    student_name: cert.studentName.trim(),
    student_email: cert.studentEmail?.trim() || null,
    roll_number: cert.rollNumber?.trim().toUpperCase() || null,
    certification_name: cert.certificationName.trim(),
    credential_id: cert.credentialId?.trim() || null,
    issuing_organization: cert.issuingOrganization?.trim() || 'UiPath',
    issue_date: cert.issueDate,
    expiration_date: cert.expirationDate?.trim() || null,
    verification_url: cert.verificationUrl?.trim() || null,
    evidence_url: cert.evidenceUrl?.trim() || null,
    verification_status: cert.verificationStatus,
    verification_notes:
      cert.verificationNotes?.trim() ||
      (cert.verificationStatus === 'VERIFIED' ? 'Manually verified by admin' : null),
    verified_by: isVerifiedOrRejected ? (cert.verifiedBy || actorName) : null,
    verified_at: isVerifiedOrRejected ? (cert.verifiedAt || nowIso) : null,
    updated_at: nowIso
  };

  const { error } = await supabase.from('uipath_certifications').upsert(row);
  if (error) {
    return {
      success: false,
      error: formatSupabaseError(error, 'Duplicate credential: this credential ID or student certification already exists.')
    };
  }

  await recordImpactAudit(
    'ADMIN_SAVED_CERTIFICATION',
    'UIPATH_CERTIFICATION',
    cert.id,
    `Saved certification "${row.certification_name}" for "${row.student_name}" (${row.verification_status})`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function submitCertificationAsStudent(
  cert: Omit<UiPathCertificationRecord, 'verificationStatus' | 'verifiedBy' | 'verifiedAt' | 'verificationNotes'>,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const identifier = (cert.rollNumber || cert.studentEmail || cert.studentIdentifier || '').trim().toLowerCase();
  if (!identifier || !cert.studentName.trim() || !cert.certificationName.trim() || !cert.issueDate) {
    return { success: false, error: 'Student identifier, name, certification name, and issue date are required.' };
  }
  if (!cert.credentialId?.trim() && !cert.verificationUrl?.trim() && !cert.evidenceUrl?.trim()) {
    return { success: false, error: 'Please provide a Credential ID, Verification URL, or Evidence URL.' };
  }
  if (!isValidHttpUrl(cert.verificationUrl) || !isValidHttpUrl(cert.evidenceUrl)) {
    return { success: false, error: 'Verification URL and Evidence URL must be valid http(s) links.' };
  }
  if (cert.expirationDate && cert.expirationDate < cert.issueDate) {
    return { success: false, error: 'Expiration date cannot be earlier than issue date.' };
  }

  const { error } = await supabase.from('uipath_certifications').insert({
    id: cert.id,
    student_identifier: identifier,
    student_name: cert.studentName.trim(),
    student_email: cert.studentEmail?.trim() || null,
    roll_number: cert.rollNumber?.trim().toUpperCase() || null,
    certification_name: cert.certificationName.trim(),
    credential_id: cert.credentialId?.trim() || null,
    issuing_organization: cert.issuingOrganization?.trim() || 'UiPath',
    issue_date: cert.issueDate,
    expiration_date: cert.expirationDate?.trim() || null,
    verification_url: cert.verificationUrl?.trim() || null,
    evidence_url: cert.evidenceUrl?.trim() || null,
    verification_status: 'PENDING',
    verified_by: null,
    verified_at: null
  });

  if (error) {
    return {
      success: false,
      error: formatSupabaseError(error, 'Duplicate credential: this credential ID or student certification already exists.')
    };
  }

  await recordImpactAudit(
    'STUDENT_SUBMITTED_CERTIFICATION',
    'UIPATH_CERTIFICATION',
    cert.id,
    `Submitted certification "${cert.certificationName}" for admin verification`,
    actorName
  );
  return { success: true };
}

export async function verifyCertification(
  id: string,
  status: ImpactVerificationStatus,
  notes: string,
  actorName: string,
  certContext?: Pick<UiPathCertificationRecord, 'expirationDate' | 'credentialId' | 'verificationUrl' | 'evidenceUrl'>
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  if (status === 'REJECTED' && !notes.trim()) {
    return { success: false, error: 'Please provide a rejection reason in verification notes.' };
  }
  if (status === 'VERIFIED' && certContext) {
    if (isCertificationExpired(certContext.expirationDate)) {
      return { success: false, error: 'Cannot verify an expired certification.' };
    }
    const hasEvidence = Boolean(
      certContext.credentialId?.trim() || certContext.verificationUrl?.trim() || certContext.evidenceUrl?.trim()
    );
    if (!hasEvidence) {
      return { success: false, error: 'Cannot verify without Credential ID, Verification URL, or Evidence URL.' };
    }
  }

  const nowIso = new Date().toISOString();
  const effectiveNotes =
    notes.trim() || (status === 'VERIFIED' ? 'Manually verified by admin' : null);
  const { error } = await supabase
    .from('uipath_certifications')
    .update({
      verification_status: status,
      verification_notes: effectiveNotes,
      verified_by: actorName,
      verified_at: nowIso,
      updated_at: nowIso
    })
    .eq('id', id);

  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    `ADMIN_${status}_CERTIFICATION`,
    'UIPATH_CERTIFICATION',
    id,
    `Set certification ${id} to ${status}${effectiveNotes ? ` — ${effectiveNotes}` : ''}`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function deleteCertification(
  id: string,
  certName: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('uipath_certifications').delete().eq('id', id);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_DELETED_CERTIFICATION',
    'UIPATH_CERTIFICATION',
    id,
    `Deleted certification "${certName}"`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

// ============================================================================
// D. AUTOMATION IMPACT / HOURS SAVED
// ============================================================================

export async function fetchImpactRecords(): Promise<{ data: AutomationImpactRecord[]; error?: string }> {
  if (!isSupabaseConfigured()) return { data: [], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('automation_impact_records')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return {
    data: (data || []).map((r: any) => ({
      id: r.id,
      projectId: r.project_id || undefined,
      projectTitle: r.project_title,
      processDescription: r.process_description,
      manualMinutesPerRun: Number(r.manual_minutes_per_run) || 0,
      automatedMinutesPerRun: Number(r.automated_minutes_per_run) || 0,
      executionFrequency: r.execution_frequency,
      verifiedExecutionCount: Number(r.verified_execution_count) || 0,
      measurementPeriod: r.measurement_period,
      measurementType: (r.measurement_type || 'MEASURED') as MeasurementType,
      calculatedHoursSaved: Number(r.calculated_hours_saved) || 0,
      evidenceUrl: r.evidence_url || undefined,
      verificationStatus: r.verification_status as ImpactVerificationStatus,
      verificationNotes: r.verification_notes || undefined,
      verifiedBy: r.verified_by || undefined,
      verifiedAt: r.verified_at || undefined,
      createdAt: r.created_at
    }))
  };
}

export async function saveImpactRecord(
  record: AutomationImpactRecord,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  if (!record.projectTitle.trim() || !record.processDescription.trim() || !record.measurementPeriod.trim()) {
    return { success: false, error: 'Project title, process description, and measurement period are required.' };
  }
  if (record.manualMinutesPerRun < 0 || record.automatedMinutesPerRun < 0 || record.verifiedExecutionCount < 0) {
    return { success: false, error: 'Time and execution count values must be non-negative.' };
  }

  const computedHoursPreview = calculateHoursSaved(
    record.manualMinutesPerRun,
    record.automatedMinutesPerRun,
    record.verifiedExecutionCount
  );

  const nowIso = new Date().toISOString();
  const row = {
    id: record.id,
    project_id: record.projectId?.trim() || null,
    project_title: record.projectTitle.trim(),
    process_description: record.processDescription.trim(),
    manual_minutes_per_run: record.manualMinutesPerRun,
    automated_minutes_per_run: record.automatedMinutesPerRun,
    execution_frequency: record.executionFrequency.trim() || 'Recorded Batch',
    verified_execution_count: Math.floor(record.verifiedExecutionCount),
    measurement_period: record.measurementPeriod.trim(),
    measurement_type: record.measurementType,
    evidence_url: record.evidenceUrl?.trim() || null,
    verification_status: record.verificationStatus,
    verification_notes: record.verificationNotes?.trim() || null,
    verified_by: record.verificationStatus !== 'PENDING' ? (record.verifiedBy || actorName) : null,
    verified_at: record.verificationStatus !== 'PENDING' ? (record.verifiedAt || nowIso) : null,
    updated_at: nowIso
  };

  const { error } = await supabase.from('automation_impact_records').upsert(row);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_SAVED_IMPACT_RECORD',
    'AUTOMATION_IMPACT',
    record.id,
    `Saved impact record for "${row.project_title}" (${computedHoursPreview} hrs, ${row.measurement_type}, ${row.verification_status})`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function verifyImpactRecord(
  id: string,
  status: ImpactVerificationStatus,
  notes: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('automation_impact_records')
    .update({
      verification_status: status,
      verification_notes: notes.trim() || null,
      verified_by: actorName,
      verified_at: nowIso,
      updated_at: nowIso
    })
    .eq('id', id);

  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    `ADMIN_${status}_IMPACT_RECORD`,
    'AUTOMATION_IMPACT',
    id,
    `Set automation impact ${id} to ${status}${notes.trim() ? ` — ${notes.trim()}` : ''}`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

export async function deleteImpactRecord(
  id: string,
  projectTitle: string,
  actorName: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { success: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('automation_impact_records').delete().eq('id', id);
  if (error) return { success: false, error: error.message };

  await recordImpactAudit(
    'ADMIN_DELETED_IMPACT_RECORD',
    'AUTOMATION_IMPACT',
    id,
    `Deleted impact record for "${projectTitle}"`,
    actorName
  );
  notifyImpactUpdate();
  return { success: true };
}

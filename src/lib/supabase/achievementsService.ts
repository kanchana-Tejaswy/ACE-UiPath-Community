import { supabase, isSupabaseConfigured } from './client';
import { authService } from '../auth/authService';
import { hasPermission } from '../security';
import { ACHIEVEMENTS_RECOGNITIONS } from '../../data/achievementsData';
import { saveAuditLogToSupabase } from './services';

export type AchievementCategory =
  | 'Institutional Achievement'
  | 'Community Contribution'
  | 'Academic Partnership'
  | 'Competition & Hackathon'
  | 'Student Recognition';

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  'Institutional Achievement',
  'Community Contribution',
  'Academic Partnership',
  'Competition & Hackathon',
  'Student Recognition'
];

export interface CommunityAchievement {
  id: string;
  title: string;
  awardingOrganization: string;
  category: AchievementCategory | string;
  recipientLabel: string;
  description: string;
  imageUrl: string;
  originalImageUrl?: string;
  achievementDate?: string;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

const DB_CHANGE_EVENT = 'ace_uipath_db_update';

function notifyAchievementsChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(DB_CHANGE_EVENT));
  }
}

function mapRowToAchievement(row: any): CommunityAchievement {
  return {
    id: row.id,
    title: row.title || '',
    awardingOrganization: row.awarding_organization || '',
    category: row.category || 'Institutional Achievement',
    recipientLabel: row.recipient_label || 'ACE Engineering College',
    description: row.description || '',
    imageUrl: row.image_url || '',
    originalImageUrl: row.original_image_url || undefined,
    achievementDate: row.achievement_date || undefined,
    displayOrder: typeof row.display_order === 'number' ? row.display_order : 0,
    isPublished: row.is_published !== false,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString()
  };
}

export function getSeedAchievements(): CommunityAchievement[] {
  const now = new Date().toISOString();
  return ACHIEVEMENTS_RECOGNITIONS.map((item, idx) => ({
    id: item.id,
    title: item.title,
    awardingOrganization: item.awardingOrganization,
    category: item.scope,
    recipientLabel: item.recipientLabel,
    description: item.description,
    imageUrl: item.croppedImageUrl,
    originalImageUrl: item.originalImageUrl,
    achievementDate:
      item.id === 'ach_ict_academy_2023'
        ? '2023'
        : item.id === 'ach_skillathon_2024'
          ? 'May 2024'
          : item.id === 'ach_honeywell_coe_2022'
            ? '14 November 2022'
            : undefined,
    displayOrder: idx + 1,
    isPublished: true,
    createdAt: now,
    updatedAt: now
  }));
}

async function verifyPrivilegedWriteSession(
  requiredRole: 'CORE_TEAM' | 'ADMIN'
): Promise<{ ok: boolean; actorName: string; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, actorName: 'System', error: 'Supabase is not configured.' };
  }
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.user) {
    return { ok: false, actorName: 'System', error: 'Authentication required: Please sign in with an authorized account.' };
  }
  const authUser = await authService.getCurrentUser();
  if (!authUser || !hasPermission(authUser.role, requiredRole)) {
    return {
      ok: false,
      actorName: 'System',
      error:
        requiredRole === 'ADMIN'
          ? 'Access Restricted: Only Administrators can perform this action.'
          : 'Access Restricted: Core Team or Administrator role required.'
    };
  }
  return { ok: true, actorName: authUser.name || authUser.email || 'Admin' };
}

function extractOwnedUploadPath(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  const marker = '/storage/v1/object/public/leadership-media/';
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  const path = imageUrl.slice(idx + marker.length).split('?')[0];
  // Only delete files uploaded via Achievements Management; never remove original/cropped seed photos
  if (!path.startsWith('achievements/uploads/')) return null;
  return path;
}

async function removeUploadedAchievementImageIfOwned(imageUrl?: string | null): Promise<void> {
  const path = extractOwnedUploadPath(imageUrl);
  if (!path) return;
  try {
    await supabase.storage.from('leadership-media').remove([path]);
  } catch (err) {
    console.warn('Non-blocking achievement image cleanup notice:', err);
  }
}

export async function fetchAchievementsFromSupabase(
  includeUnpublished: boolean
): Promise<{ items: CommunityAchievement[]; schemaMissing: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { items: getSeedAchievements(), schemaMissing: true };
  }

  try {
    let query = supabase
      .from('community_achievements')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (!includeUnpublished) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error) {
      const msg = (error.message || '').toLowerCase();
      const isMissing =
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('does not exist') ||
        msg.includes('schema cache');
      if (isMissing) {
        return { items: getSeedAchievements(), schemaMissing: true, error: error.message };
      }
      return { items: [], schemaMissing: false, error: error.message };
    }

    return {
      items: (data || []).map(mapRowToAchievement),
      schemaMissing: false
    };
  } catch (err: any) {
    return {
      items: getSeedAchievements(),
      schemaMissing: true,
      error: err?.message || 'Failed to fetch achievements.'
    };
  }
}

export async function saveAchievementToSupabase(
  item: Omit<CommunityAchievement, 'createdAt' | 'updatedAt'> & { createdAt?: string },
  previousImageUrl?: string
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await verifyPrivilegedWriteSession('CORE_TEAM');
  if (!authCheck.ok) return { success: false, error: authCheck.error };

  try {
    const now = new Date().toISOString();
    const { error } = await supabase.from('community_achievements').upsert({
      id: item.id,
      title: item.title.trim(),
      awarding_organization: item.awardingOrganization.trim(),
      category: item.category || 'Institutional Achievement',
      recipient_label: item.recipientLabel.trim() || 'ACE Engineering College',
      description: item.description.trim(),
      image_url: item.imageUrl.trim(),
      original_image_url: item.originalImageUrl?.trim() || item.imageUrl.trim(),
      achievement_date: item.achievementDate?.trim() || null,
      display_order: item.displayOrder,
      is_published: item.isPublished,
      created_at: item.createdAt || now,
      updated_at: now
    });

    if (error) {
      return { success: false, error: error.message || 'Failed to save achievement.' };
    }

    if (previousImageUrl && previousImageUrl !== item.imageUrl.trim()) {
      await removeUploadedAchievementImageIfOwned(previousImageUrl);
    }

    saveAuditLogToSupabase({
      action: 'ADMIN_SAVED_ACHIEVEMENT',
      entityType: 'ACHIEVEMENT',
      entityId: item.id,
      description: `Saved achievement "${item.title.trim()}" (${item.isPublished ? 'Published' : 'Draft'})`,
      performedBy: authCheck.actorName
    }).catch(() => {});

    notifyAchievementsChange();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to save achievement.' };
  }
}

export async function deleteAchievementFromSupabase(
  id: string,
  imageUrlToCleanup?: string
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await verifyPrivilegedWriteSession('ADMIN');
  if (!authCheck.ok) return { success: false, error: authCheck.error };

  try {
    const { error } = await supabase.from('community_achievements').delete().eq('id', id);
    if (error) {
      return { success: false, error: error.message || 'Failed to delete achievement.' };
    }

    await removeUploadedAchievementImageIfOwned(imageUrlToCleanup);

    saveAuditLogToSupabase({
      action: 'ADMIN_DELETED_ACHIEVEMENT',
      entityType: 'ACHIEVEMENT',
      entityId: id,
      description: `Deleted achievement "${id}"`,
      performedBy: authCheck.actorName
    }).catch(() => {});

    notifyAchievementsChange();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete achievement.' };
  }
}

export async function reorderAchievementsInSupabase(
  orderedItems: CommunityAchievement[]
): Promise<{ success: boolean; error?: string }> {
  const authCheck = await verifyPrivilegedWriteSession('CORE_TEAM');
  if (!authCheck.ok) return { success: false, error: authCheck.error };

  try {
    const now = new Date().toISOString();
    const updates = orderedItems.map((item, idx) =>
      supabase
        .from('community_achievements')
        .update({ display_order: idx + 1, updated_at: now })
        .eq('id', item.id)
    );
    const results = await Promise.all(updates);
    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) {
      return { success: false, error: firstErr.message || 'Failed to reorder achievements.' };
    }

    saveAuditLogToSupabase({
      action: 'ADMIN_REORDERED_ACHIEVEMENTS',
      entityType: 'ACHIEVEMENT',
      entityId: 'community_achievements',
      description: `Reordered ${orderedItems.length} achievements`,
      performedBy: authCheck.actorName
    }).catch(() => {});

    notifyAchievementsChange();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to reorder achievements.' };
  }
}

export async function uploadAchievementImage(
  file: File
): Promise<{ url: string | null; error?: string }> {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!validTypes.includes(file.type)) {
    return { url: null, error: 'Unsupported format. Please upload PNG, JPEG, WEBP, or GIF.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { url: null, error: 'Image size must be 10 MB or smaller.' };
  }

  const authCheck = await verifyPrivilegedWriteSession('CORE_TEAM');
  if (!authCheck.ok) return { url: null, error: authCheck.error };

  try {
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]/g, '-');
    const filePath = `achievements/uploads/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from('leadership-media')
      .upload(filePath, file, { cacheControl: '3600', upsert: true });

    if (uploadError) {
      return { url: null, error: uploadError.message || 'Failed to upload achievement image.' };
    }

    const { data } = supabase.storage.from('leadership-media').getPublicUrl(filePath);
    if (!data?.publicUrl) {
      return { url: null, error: 'Uploaded image URL could not be resolved.' };
    }

    return { url: data.publicUrl };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Image upload failed.' };
  }
}

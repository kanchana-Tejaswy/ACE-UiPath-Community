import { Activity, Announcement } from '../types';
import { formatEventSchedule, ComputedLifecycleLabel } from './eventLifecycle';

export interface DerivedAnnouncement {
  id: string;
  title: string;
  message: string;
  date: string;
  link: string;
  detailId?: string;
  isActive: boolean;
  isEventDerived: boolean;
  activityId?: string;
  statusLabel?: ComputedLifecycleLabel;
  bannerImage?: string;
  venue?: string;
}

/**
 * Derives active announcements directly from UPCOMING and ONGOING events.
 * COMPLETED events are automatically excluded without deleting the event record.
 * Deduplicates by activity.id so duplicate announcements cannot be generated.
 */
export function deriveEventAnnouncements(
  activities: Activity[] = [],
  nowMs: number = Date.now()
): DerivedAnnouncement[] {
  const seenActivityIds = new Set<string>();
  const derived: DerivedAnnouncement[] = [];

  for (const act of activities) {
    if (!act || !act.id || seenActivityIds.has(act.id)) continue;
    seenActivityIds.add(act.id);

    const schedule = formatEventSchedule(act, nowMs);
    if (schedule.label === 'COMPLETED') {
      continue;
    }

    const prefix = schedule.label === 'ONGOING' ? 'LIVE NOW' : 'UPCOMING';
    const venuePart = act.venue ? ` @ ${act.venue}` : '';
    const message = `${prefix}: ${act.title} — ${schedule.dateDisplay}, ${schedule.timeDisplay} (${schedule.timezoneDisplay})${venuePart}`;

    derived.push({
      id: `evt_ann_${act.id}`,
      title: act.title,
      message,
      date: act.date,
      link: 'activity_detail',
      detailId: act.slug || act.id,
      isActive: true,
      isEventDerived: true,
      activityId: act.id,
      statusLabel: schedule.label,
      bannerImage: act.bannerImage,
      venue: act.venue
    });
  }

  // Prioritize ONGOING events first, then UPCOMING by earliest start timestamp
  return derived.sort((a, b) => {
    if (a.statusLabel === 'ONGOING' && b.statusLabel !== 'ONGOING') return -1;
    if (b.statusLabel === 'ONGOING' && a.statusLabel !== 'ONGOING') return 1;
    return String(a.date || '').localeCompare(String(b.date || ''));
  });
}

/**
 * Combines auto-derived event announcements with manually created announcements,
 * preventing duplicates and preserving non-event manual announcements.
 */
export function getActiveAnnouncements(
  activities: Activity[] = [],
  manualAnnouncements: Announcement[] = [],
  nowMs: number = Date.now()
): DerivedAnnouncement[] {
  const eventAnnouncements = deriveEventAnnouncements(activities, nowMs);
  const activeEventIds = new Set(eventAnnouncements.map((e) => e.activityId).filter(Boolean));
  const allEventIds = new Set(activities.map((a) => a.id));
  const allEventSlugs = new Set(activities.map((a) => (a.slug || '').toLowerCase()).filter(Boolean));

  const manualActive: DerivedAnnouncement[] = (manualAnnouncements || [])
    .filter((ann) => {
      if (!ann || !ann.isActive) return false;
      // Prevent duplicate announcements if a manual entry already mirrors an event
      if (ann.id.startsWith('evt_ann_')) {
        const linkedId = ann.id.replace(/^evt_ann_/, '');
        if (activeEventIds.has(linkedId) || allEventIds.has(linkedId)) return false;
      }
      const lowerLink = (ann.link || '').toLowerCase();
      if (lowerLink && allEventSlugs.has(lowerLink)) return false;
      return true;
    })
    .map((ann) => ({
      id: ann.id,
      title: ann.title,
      message: ann.message,
      date: ann.date,
      link: ann.link || 'activities',
      isActive: true,
      isEventDerived: false
    }));

  return [...eventAnnouncements, ...manualActive];
}

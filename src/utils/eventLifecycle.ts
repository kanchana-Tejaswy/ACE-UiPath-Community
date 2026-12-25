import { Activity, ActivityStatus } from '../types';

export const DEFAULT_EVENT_TIMEZONE = 'Asia/Kolkata';

export const EVENT_TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: 'Asia/Kolkata', label: 'IST — India Standard Time (Asia/Kolkata)' },
  { value: 'UTC', label: 'UTC — Coordinated Universal Time' },
  { value: 'America/New_York', label: 'ET — US Eastern (America/New_York)' },
  { value: 'America/Los_Angeles', label: 'PT — US Pacific (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'UK — London (Europe/London)' },
  { value: 'Asia/Singapore', label: 'SGT — Singapore (Asia/Singapore)' },
  { value: 'Australia/Sydney', label: 'AET — Sydney (Australia/Sydney)' }
];

export type ComputedLifecycleLabel = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export interface ComputedEventLifecycle {
  status: ActivityStatus;
  label: ComputedLifecycleLabel;
  isValidSchedule: boolean;
  startMs: number | null;
  endMs: number | null;
  timezone: string;
}

export function parseDateParts(dateStr?: string | null): { year: number; month: number; day: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  // YYYY-MM-DD
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
    return null;
  }
  // Legacy DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  return null;
}

export function parseTimeParts(timeStr?: string | null): { hour24: number; minute: number } | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const clean = timeStr.trim();
  if (!clean) return null;

  // 12-hour format e.g. "4:00 AM", "05:30 PM", "12:15 pm"
  const ampm = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let hour = Number(ampm[1]);
    const minute = Number(ampm[2]);
    const period = ampm[3].toUpperCase();
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (period === 'AM' && hour === 12) hour = 0;
    if (period === 'PM' && hour !== 12) hour += 12;
    return { hour24: hour, minute };
  }

  // 24-hour format e.g. "14:30", "09:05"
  const h24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    const hour = Number(h24[1]);
    const minute = Number(h24[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return { hour24: hour, minute };
  }

  return null;
}

export function toInputTime24(timeStr?: string | null): string {
  const parts = parseTimeParts(timeStr);
  if (!parts) return '';
  return `${String(parts.hour24).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
}

export function formatTimeAmPm(timeStr?: string | null): string {
  const parts = parseTimeParts(timeStr);
  if (!parts) return '';
  const period = parts.hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = parts.hour24 % 12 === 0 ? 12 : parts.hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')} ${period}`;
}

function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const parts = dtf.formatToParts(new Date(utcMs));
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
    return asUtc - utcMs;
  } catch {
    // Fallback to Asia/Kolkata (+05:30) if invalid timezone string
    return 5.5 * 60 * 60 * 1000;
  }
}

export function zonedDateTimeToUtcMs(
  dateStr?: string | null,
  timeStr?: string | null,
  timeZone: string = DEFAULT_EVENT_TIMEZONE
): number | null {
  const d = parseDateParts(dateStr);
  if (!d) return null;
  const t = parseTimeParts(timeStr);
  if (!t) return null;

  const naiveUtc = Date.UTC(d.year, d.month - 1, d.day, t.hour24, t.minute, 0);
  const offset1 = getTimeZoneOffsetMs(naiveUtc, timeZone);
  const candidate = naiveUtc - offset1;
  const offset2 = getTimeZoneOffsetMs(candidate, timeZone);
  return naiveUtc - offset2;
}

export function getTodayInTimeZone(timeZone: string = DEFAULT_EVENT_TIMEZONE, nowMs: number = Date.now()): string {
  try {
    const dtf = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return dtf.format(new Date(nowMs)); // YYYY-MM-DD
  } catch {
    return new Date(nowMs).toISOString().split('T')[0];
  }
}

export function computeEventStatus(
  activity: Pick<Activity, 'date' | 'endDate' | 'timeStart' | 'timeEnd' | 'timezone'>,
  nowMs: number = Date.now()
): ComputedEventLifecycle {
  const tz = activity.timezone?.trim() || DEFAULT_EVENT_TIMEZONE;
  const dStart = parseDateParts(activity.date);
  if (!dStart) {
    return {
      status: 'Completed',
      label: 'COMPLETED',
      isValidSchedule: false,
      startMs: null,
      endMs: null,
      timezone: tz
    };
  }

  const normalizedStartDate = `${dStart.year}-${String(dStart.month).padStart(2, '0')}-${String(dStart.day).padStart(2, '0')}`;
  const startTime = parseTimeParts(activity.timeStart) ? activity.timeStart : '00:00';
  const startMs = zonedDateTimeToUtcMs(normalizedStartDate, startTime, tz);

  if (startMs === null) {
    return {
      status: 'Completed',
      label: 'COMPLETED',
      isValidSchedule: false,
      startMs: null,
      endMs: null,
      timezone: tz
    };
  }

  const endDateStr = activity.endDate?.trim() || normalizedStartDate;
  const hasEndTime = Boolean(activity.timeEnd && parseTimeParts(activity.timeEnd));
  const endMs = hasEndTime ? zonedDateTimeToUtcMs(endDateStr, activity.timeEnd, tz) : null;

  if (endMs !== null) {
    if (nowMs < startMs) {
      return { status: 'Upcoming', label: 'UPCOMING', isValidSchedule: true, startMs, endMs, timezone: tz };
    }
    if (nowMs >= startMs && nowMs < endMs) {
      return { status: 'Ongoing', label: 'ONGOING', isValidSchedule: true, startMs, endMs, timezone: tz };
    }
    return { status: 'Completed', label: 'COMPLETED', isValidSchedule: true, startMs, endMs, timezone: tz };
  }

  // Missing end time: do not guess duration
  if (nowMs < startMs) {
    return { status: 'Upcoming', label: 'UPCOMING', isValidSchedule: true, startMs, endMs: null, timezone: tz };
  }
  const todayInTz = getTodayInTimeZone(tz, nowMs);
  if (todayInTz === normalizedStartDate) {
    return { status: 'Ongoing', label: 'ONGOING', isValidSchedule: true, startMs, endMs: null, timezone: tz };
  }
  return { status: 'Completed', label: 'COMPLETED', isValidSchedule: true, startMs, endMs: null, timezone: tz };
}

export function validateEventSchedule(
  startDate: string,
  timeStart: string,
  endDate: string,
  timeEnd: string,
  timeZone: string = DEFAULT_EVENT_TIMEZONE
): { valid: boolean; error?: string } {
  const startMs = zonedDateTimeToUtcMs(startDate, timeStart, timeZone);
  if (startMs === null) {
    return { valid: false, error: 'Please enter a valid start date and start time.' };
  }
  const effectiveEndDate = endDate?.trim() || startDate;
  const endMs = zonedDateTimeToUtcMs(effectiveEndDate, timeEnd, timeZone);
  if (endMs === null) {
    return { valid: false, error: 'Please enter a valid end date and end time.' };
  }
  if (endMs <= startMs) {
    return { valid: false, error: 'End date and time must be later than start date and time.' };
  }
  return { valid: true };
}

export function formatTimezoneShort(timeZone: string = DEFAULT_EVENT_TIMEZONE): string {
  if (timeZone === 'Asia/Kolkata') return 'IST (Asia/Kolkata)';
  return timeZone;
}

export function formatEventSchedule(
  activity: Pick<Activity, 'date' | 'endDate' | 'timeStart' | 'timeEnd' | 'timezone'>,
  nowMs: number = Date.now()
) {
  const lifecycle = computeEventStatus(activity, nowMs);
  const dStart = parseDateParts(activity.date);
  const dEnd = parseDateParts(activity.endDate);

  const fmtDate = (d: { year: number; month: number; day: number }) => {
    const dt = new Date(Date.UTC(d.year, d.month - 1, d.day));
    return dt.toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  let dateDisplay = activity.date || 'Date TBA';
  if (dStart) {
    const startFmt = fmtDate(dStart);
    if (dEnd && (dEnd.year !== dStart.year || dEnd.month !== dStart.month || dEnd.day !== dStart.day)) {
      dateDisplay = `${startFmt} – ${fmtDate(dEnd)}`;
    } else {
      dateDisplay = startFmt;
    }
  }

  const startAmPm = formatTimeAmPm(activity.timeStart);
  const endAmPm = formatTimeAmPm(activity.timeEnd);
  const timeDisplay = startAmPm
    ? (endAmPm ? `${startAmPm} – ${endAmPm}` : startAmPm)
    : 'Time TBA';

  return {
    ...lifecycle,
    dateDisplay,
    timeDisplay,
    timezoneDisplay: formatTimezoneShort(lifecycle.timezone)
  };
}

export function getEventStatusBadgeStyle(label: ComputedLifecycleLabel): {
  background: string;
  color: string;
  border: string;
} {
  switch (label) {
    case 'UPCOMING':
      return {
        background: 'rgba(59, 130, 246, 0.14)',
        color: '#60A5FA',
        border: '1px solid rgba(59, 130, 246, 0.35)'
      };
    case 'ONGOING':
      return {
        background: 'rgba(16, 185, 129, 0.14)',
        color: '#34D399',
        border: '1px solid rgba(16, 185, 129, 0.35)'
      };
    case 'COMPLETED':
    default:
      return {
        background: 'rgba(148, 163, 184, 0.12)',
        color: '#94A3B8',
        border: '1px solid rgba(148, 163, 184, 0.25)'
      };
  }
}

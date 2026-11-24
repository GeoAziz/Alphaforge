/**
 * ============================================================================
 * AlphaForge Calendar Workstation — Canonical Time Adapter (AF-UI-RE-002-FINAL)
 * Handles astronomical DST local-day intervals, canonical UTC formatting,
 * and half-open weekly boundaries [Monday 00:00, next Monday 00:00).
 * ============================================================================
 */

export interface DayBucketInterval {
  dateStr: string; // YYYY-MM-DD
  dayLabel: string; // Mon 23
  fullDayLabel: string; // Monday, November 23
  startUtc: string; // ISO 8601
  endUtc: string; // ISO 8601
  durationHours: number; // 23, 24, or 25 (DST aware)
  isToday: boolean;
}

export interface WeekWindow {
  weekLabel: string; // e.g. "Nov 23 — Nov 29, 2026"
  days: DayBucketInterval[];
  startUtc: string;
  endUtc: string;
}

/**
 * Convert local date string and time parts to a UTC timestamp in a specific timezone
 */
export function localToUtc(
  year: number,
  month: number,
  day: number,
  hour: number = 0,
  minute: number = 0,
  second: number = 0,
  timeZone: string = 'UTC'
): number {
  if (timeZone === 'UTC') {
    return Date.UTC(year, month - 1, day, hour, minute, second);
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  let guess = Date.UTC(year, month - 1, day, hour, minute, second);
  for (let i = 0; i < 4; i++) {
    const parts = formatter.formatToParts(new Date(guess));
    const p: Record<string, number> = {};
    for (const pt of parts) {
      if (pt.type !== 'literal') {
        p[pt.type] = Number(pt.value);
      }
    }
    const currentLocal = Date.UTC(p.year, p.month - 1, p.day, (p.hour || 0) % 24, p.minute || 0, p.second || 0);
    const targetLocal = Date.UTC(year, month - 1, day, hour, minute, second);
    const diff = targetLocal - currentLocal;
    guess += diff;
    if (diff === 0) break;
  }
  return guess;
}

/**
 * Calculate the half-open day bucket interval [00:00:00, next 00:00:00) in the user's timezone
 */
export function getDayBucketInterval(dateStr: string, timeZone: string = 'UTC'): DayBucketInterval {
  const [year, month, day] = dateStr.split('-').map(Number);

  const startUtcTs = localToUtc(year, month, day, 0, 0, 0, timeZone);

  // Compute next day
  const nextDateObj = new Date(Date.UTC(year, month - 1, day + 1));
  const nextY = nextDateObj.getUTCFullYear();
  const nextM = nextDateObj.getUTCMonth() + 1;
  const nextD = nextDateObj.getUTCDate();
  const endUtcTs = localToUtc(nextY, nextM, nextD, 0, 0, 0, timeZone);

  const durationHours = (endUtcTs - startUtcTs) / (1000 * 60 * 60);

  // Formatted labels
  const dateObj = new Date(startUtcTs);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekdayIndex = new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
  const dayLabel = `${dayNames[weekdayIndex]} ${day}`;
  const fullDayLabel = `${fullDayNames[weekdayIndex]}, ${monthNames[month - 1]} ${day}`;

  // Check if today
  const now = new Date();
  const todayStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
  const isToday = dateStr === todayStr;

  return {
    dateStr,
    dayLabel,
    fullDayLabel,
    startUtc: new Date(startUtcTs).toISOString(),
    endUtc: new Date(endUtcTs).toISOString(),
    durationHours,
    isToday,
  };
}

/**
 * Generate a 7-day Monday-to-Sunday week window around any given anchor date
 */
export function getWeekWindow(anchorDateStr: string = '2026-11-23', timeZone: string = 'UTC'): WeekWindow {
  const [year, month, day] = anchorDateStr.split('-').map(Number);
  const anchorDate = new Date(Date.UTC(year, month - 1, day, 12));

  // Find Monday of this week (0=Sun, 1=Mon, ..., 6=Sat)
  const currentDayOfWeek = anchorDate.getUTCDay();
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;

  const mondayDate = new Date(anchorDate);
  mondayDate.setUTCDate(anchorDate.getUTCDate() + diffToMonday);

  const days: DayBucketInterval[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mondayDate);
    d.setUTCDate(mondayDate.getUTCDate() + i);
    const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    days.push(getDayBucketInterval(dateStr, timeZone));
  }

  const startUtc = days[0].startUtc;
  const endUtc = days[6].endUtc;

  const monthShortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mStart = monthShortNames[Number(days[0].dateStr.split('-')[1]) - 1];
  const dStart = Number(days[0].dateStr.split('-')[2]);
  const mEnd = monthShortNames[Number(days[6].dateStr.split('-')[1]) - 1];
  const dEnd = Number(days[6].dateStr.split('-')[2]);
  const yEnd = days[6].dateStr.split('-')[0];

  const weekLabel = `${mStart} ${dStart} — ${mEnd} ${dEnd}, ${yEnd}`;

  return {
    weekLabel,
    days,
    startUtc,
    endUtc,
  };
}

/**
 * Format a canonical UTC timestamp to local display time HH:mm
 */
export function formatTimeInZone(utcIso: string, timeZone: string = 'UTC'): string {
  try {
    const date = new Date(utcIso);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '--:--';
  }
}

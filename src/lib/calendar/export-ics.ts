/**
 * Generate and trigger download of an .ics calendar file for an event
 */
export function exportToIcs(event: {
  title: string;
  description: string;
  startDateUtc: string; // ISO 8601 UTC
  durationMinutes?: number;
}) {
  const start = new Date(event.startDateUtc);
  const end = new Date(start.getTime() + (event.durationMinutes || 30) * 60000);

  const formatIcsTime = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const uid = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}@alphaforge.institutional`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AlphaForge Institutional//Financial Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsTime(new Date())}`,
    `DTSTART:${formatIcsTime(start)}`,
    `DTEND:${formatIcsTime(end)}`,
    `SUMMARY:${event.title.replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${event.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generate a Google Calendar web add URL
 */
export function getGoogleCalendarUrl(event: {
  title: string;
  description: string;
  startDateUtc: string;
  durationMinutes?: number;
}): string {
  const start = new Date(event.startDateUtc);
  const end = new Date(start.getTime() + (event.durationMinutes || 30) * 60000);

  const formatGoogleTime = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${formatGoogleTime(start)}/${formatGoogleTime(end)}`,
    details: event.description,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

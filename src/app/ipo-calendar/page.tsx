import { CalendarWorkstation } from '@/components/calendar/calendar-workstation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'IPO Calendar — Upcoming Listings & Deal Flow | AlphaForge',
  description: 'Primary capital market filings, upcoming listings, offer price ranges, and lead underwriters.',
};

export default function IPOCalendarPage() {
  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#131722]">
      <CalendarWorkstation initialDomain="ipo" />
    </main>
  );
}

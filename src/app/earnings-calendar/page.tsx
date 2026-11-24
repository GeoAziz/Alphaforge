import { CalendarWorkstation } from '@/components/calendar/calendar-workstation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Earnings Calendar — Consensus Estimates & Releases | AlphaForge',
  description: 'Institutional equity earnings calendar with consensus EPS, revenue forecasts, and reporting schedules.',
};

export default function EarningsCalendarPage() {
  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#131722]">
      <CalendarWorkstation initialDomain="earnings" />
    </main>
  );
}

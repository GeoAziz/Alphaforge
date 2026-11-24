import { CalendarWorkstation } from '@/components/calendar/calendar-workstation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dividend Calendar — Ex-Date, Yield, and Payout Schedules | AlphaForge',
  description: 'Global dividend schedule tracking ex-dividend dates, cash distributions, dividend yields, and payment dates.',
};

export default function DividendCalendarPage() {
  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#131722]">
      <CalendarWorkstation initialDomain="dividends" />
    </main>
  );
}

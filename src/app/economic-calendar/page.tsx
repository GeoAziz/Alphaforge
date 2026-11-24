import { CalendarWorkstation } from '@/components/calendar/calendar-workstation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Economic Calendar — World Economic Events | AlphaForge',
  description: 'Real-time macroeconomic calendar tracking central bank interest rates, CPI inflation, GDP, and PMI releases.',
};

export default function EconomicCalendarPage() {
  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#131722]">
      <CalendarWorkstation initialDomain="economic" />
    </main>
  );
}

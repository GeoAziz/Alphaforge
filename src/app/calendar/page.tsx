import { CalendarWorkstation } from '@/components/calendar/calendar-workstation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Financial Calendar | AlphaForge Institutional Intelligence Platform',
  description: 'Global Macroeconomic, Corporate Earnings, Dividend Distributions, and IPO Capital Market Calendar Workstation.',
};

export default function CalendarPage() {
  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#131722]">
      <CalendarWorkstation initialDomain="economic" />
    </main>
  );
}

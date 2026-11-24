import { Metadata } from 'next';
import { PortfolioWorkstation } from '@/components/portfolio/portfolio-workstation';

export const metadata: Metadata = {
  title: 'Portfolio Tracker & Multi-Asset Performance Visualizer | AlphaForge',
  description: 'Institutional-grade investment portfolio visualizer, multi-asset tracker, performance analytics, and FIFO ledger.',
};

export default function PortfolioPage() {
  return <PortfolioWorkstation initialPortfolioId="port-main" />;
}

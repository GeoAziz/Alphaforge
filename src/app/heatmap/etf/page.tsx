import { StandaloneHeatmapWorkstation } from '@/components/heatmap/standalone-heatmap-workstation';

export const metadata = {
  title: 'ETF Heatmap — AlphaForge Intelligence Workstation',
  description: 'Interactive real-time ETF heatmap categorized by asset class and issuer, colored by performance.',
};

export default function EtfHeatmapPage() {
  return <StandaloneHeatmapWorkstation initialType="etf" />;
}

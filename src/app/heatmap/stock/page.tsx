import { StandaloneHeatmapWorkstation } from '@/components/heatmap/standalone-heatmap-workstation';

export const metadata = {
  title: 'Stock Heatmap — AlphaForge Intelligence Workstation',
  description: 'Interactive real-time stock market heatmap grouped by sector, sized by market capitalization and colored by performance.',
};

export default function StockHeatmapPage() {
  return <StandaloneHeatmapWorkstation initialType="stock" />;
}

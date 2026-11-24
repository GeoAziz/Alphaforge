import { StandaloneHeatmapWorkstation } from '@/components/heatmap/standalone-heatmap-workstation';

export const metadata = {
  title: 'Crypto Coins Heatmap — AlphaForge Intelligence Workstation',
  description: 'Interactive real-time cryptocurrency treemap heatmap sized by market capitalization and colored by 24h performance.',
};

export default function CryptoHeatmapPage() {
  return <StandaloneHeatmapWorkstation initialType="crypto" />;
}

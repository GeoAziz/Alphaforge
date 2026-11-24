'use client';

import { useState } from 'react';
import { PortfolioGateway } from '@/components/portfolio/portfolio-gateway';
import { AddTransactionModal } from '@/components/portfolio/modals/add-transaction-modal';
import { CsvUploadModal } from '@/components/portfolio/modals/csv-upload-modal';
import { useRouter } from 'next/navigation';

export default function PortfoliosGatewayPage() {
  const router = useRouter();
  const [isAddTxOpen, setIsAddTxOpen] = useState(false);
  const [isCsvOpen, setIsCsvOpen] = useState(false);

  const handleSelectAction = (action: 'plaid' | 'csv' | 'manual' | 'watchlist' | 'paper') => {
    if (action === 'manual') {
      setIsAddTxOpen(true);
    } else if (action === 'csv') {
      setIsCsvOpen(true);
    } else {
      // Direct navigation to active terminal for Plaid/Watchlist/Paper demo
      router.push('/portfolio');
    }
  };

  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-black">
      <PortfolioGateway onSelectAction={handleSelectAction} />

      <AddTransactionModal
        isOpen={isAddTxOpen}
        onClose={() => setIsAddTxOpen(false)}
        onAddTransaction={() => router.push('/portfolio')}
      />
      <CsvUploadModal
        isOpen={isCsvOpen}
        onClose={() => setIsCsvOpen(false)}
        onImportSuccess={() => router.push('/portfolio')}
      />
    </main>
  );
}

'use client';

import React, { useState } from 'react';
import { Sparkles, ArrowRight, CornerDownLeft, X, Bot } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface AiFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPrompt: (prompt: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Tech stocks with P/E under 30 and YoY EPS growth over 20%',
  'Mega cap dividend stocks with yield over 2.5%',
  'Oversold stocks with RSI under 30 and positive 1-month return',
  'Semiconductor companies with market cap over $100B',
  'High momentum stocks gaining more than 5% today with heavy volume',
];

export function AiFilterModal({ isOpen, onClose, onApplyPrompt }: AiFilterModalProps) {
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setIsProcessing(true);
    setTimeout(() => {
      onApplyPrompt(prompt.trim());
      setIsProcessing(false);
      setPrompt('');
      onClose();
    }, 400);
  };

  const handleSelectExample = (ex: string) => {
    setPrompt(ex);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl border-[#2a2e39] bg-[#1e222d] text-white p-0 overflow-hidden shadow-2xl">
        <DialogHeader className="border-b border-[#2a2e39] px-6 py-4 bg-[#131722]/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#2962ff]/20 text-[#2962ff]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white">
                AlphaForge AI Screener Assistant
              </DialogTitle>
              <p className="text-xs text-[#787b86]">
                Describe your screening criteria in natural English. Our semantic AST parser will automatically configure your filters.
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-4">
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Find large-cap stocks with P/E < 25 and dividend yield > 1.5%..."
              rows={3}
              className="w-full resize-none rounded-lg border border-[#2a2e39] bg-[#131722] p-3.5 text-sm text-[#f0f3fa] placeholder-[#787b86] focus:border-[#2962ff] focus:outline-none focus:ring-1 focus:ring-[#2962ff] transition-all"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11px] text-[#787b86] flex items-center gap-1">
                <CornerDownLeft className="w-3 h-3" /> Press Enter to build filter
              </span>
              <button
                type="submit"
                disabled={!prompt.trim() || isProcessing}
                className="flex items-center gap-2 rounded-md bg-[#2962ff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2962ff]/90 disabled:opacity-50 disabled:pointer-events-none transition-colors shadow-lg shadow-[#2962ff]/20"
              >
                {isProcessing ? (
                  <>Processing...</>
                ) : (
                  <>
                    <span>Generate Filters</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#787b86] block mb-2">
              Suggested Screener Prompts
            </span>
            <div className="space-y-1.5">
              {EXAMPLE_PROMPTS.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectExample(ex)}
                  className="w-full text-left p-2 rounded-md border border-[#2a2e39]/60 bg-[#131722]/50 hover:bg-[#2a2e39] hover:border-[#434651] text-xs text-[#d1d4dc] hover:text-white transition-all flex items-center justify-between group"
                >
                  <span className="truncate">{ex}</span>
                  <ArrowRight className="w-3 h-3 text-[#787b86] group-hover:text-[#2962ff] opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

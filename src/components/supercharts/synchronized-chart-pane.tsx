'use client';

import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, MouseEventParams } from 'lightweight-charts';
import { asEpochMillis, toChartTimestamp } from '@/lib/charting/time-adapter';
import { OHLCVBar } from '@/lib/charting/types';
import { SyncBus, SyncBusEvent, SyncFlags } from '@/lib/charting/sync-bus';

export interface SyncInstrumentOption {
  symbol: string;
  ticker: string;
}

interface SynchronizedChartPaneProps {
  paneId: string;
  initialSymbol: string;
  initialInterval: string;
  instruments: SyncInstrumentOption[];
  syncBus: SyncBus;
  syncFlags: SyncFlags;
}

export function SynchronizedChartPane({
  paneId,
  initialSymbol,
  initialInterval,
  instruments,
  syncBus,
  syncFlags,
}: SynchronizedChartPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const barsRef = useRef<OHLCVBar[]>([]);
  const [symbol, setSymbol] = useState(initialSymbol);
  const [interval, setInterval] = useState(initialInterval);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth || 400,
      height: containerRef.current.clientHeight || 240,
      layout: { background: { color: '#131722' }, textColor: '#d1d4dc' },
      grid: {
        vertLines: { color: 'rgba(42, 46, 57, 0.4)' },
        horzLines: { color: 'rgba(42, 46, 57, 0.4)' },
      },
      timeScale: { timeVisible: true, secondsVisible: false },
      rightPriceScale: { borderColor: '#2a2e39' },
    });
    const series = chart.addCandlestickSeries({
      upColor: '#089981',
      downColor: '#f23645',
      borderUpColor: '#089981',
      borderDownColor: '#f23645',
      wickUpColor: '#089981',
      wickDownColor: '#f23645',
    });
    chartRef.current = chart;
    seriesRef.current = series;
    const observer = new ResizeObserver((entries) => {
      const bounds = entries[0]?.contentRect;
      if (bounds) chart.applyOptions({ width: bounds.width, height: bounds.height });
    });
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const loadBars = async () => {
      try {
        const query = new URLSearchParams({ symbol, interval, limit: '240' });
        const response = await fetch(`/api/market/bars?${query}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Pane data request failed (${response.status})`);
        const payload = await response.json() as {
          bars?: Array<{ time: number; open: number; high: number; low: number; close: number; volume: number }>;
        };
        if (!payload.bars?.length) throw new Error(`No bars are available for ${symbol}`);
        const bars = payload.bars.map((bar) => ({
          time: asEpochMillis(bar.time),
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
          volume: bar.volume,
        }));
        barsRef.current = bars;
        seriesRef.current?.setData(bars.map((bar) => ({
          time: toChartTimestamp(bar.time),
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
        })));
        setError(null);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      }
    };
    void loadBars();
    return () => controller.abort();
  }, [interval, symbol]);

  useEffect(() => {
    const unsubscribe = syncBus.subscribe(paneId, syncFlags, (event: SyncBusEvent) => {
      if (event.kind === 'symbol') setSymbol(event.symbol);
      if (event.kind === 'interval') setInterval(event.interval);
      if (event.kind === 'crosshair') {
        const chart = chartRef.current;
        const series = seriesRef.current;
        if (!chart || !series || barsRef.current.length === 0) return;
        const nearest = barsRef.current.reduce((best, bar) =>
          Math.abs(Number(bar.time) - event.time_utc_ms) < Math.abs(Number(best.time) - event.time_utc_ms)
            ? bar
            : best
        );
        chart.setCrosshairPosition(
          nearest.close,
          toChartTimestamp(nearest.time),
          series,
        );
      }
    });
    return unsubscribe;
  }, [paneId, syncBus, syncFlags]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const onCrosshairMove = (param: MouseEventParams) => {
      if (!param.point || !param.time || !seriesRef.current) return;
      const price = seriesRef.current.coordinateToPrice(param.point.y);
      if (price === null) return;
      syncBus.publish(paneId, {
        kind: 'crosshair',
        time_utc_ms: Number(param.time) * 1000,
        price,
      });
    };
    chart.subscribeCrosshairMove(onCrosshairMove);
    return () => chart.unsubscribeCrosshairMove(onCrosshairMove);
  }, [paneId, syncBus]);

  const publishSymbol = (nextSymbol: string) => {
    setSymbol(nextSymbol);
    syncBus.publish(paneId, { kind: 'symbol', symbol: nextSymbol });
  };
  const publishInterval = (nextInterval: string) => {
    setInterval(nextInterval);
    syncBus.publish(paneId, { kind: 'interval', interval: nextInterval });
  };

  return (
    <section className="relative flex min-h-0 min-w-0 flex-col overflow-hidden border border-[#2a2e39] bg-[#131722]">
      <header className="flex h-8 shrink-0 items-center gap-2 border-b border-[#2a2e39] px-2">
        <span className="text-[9px] text-[#787b86]">{paneId}</span>
        <select
          aria-label={`${paneId} symbol`}
          value={symbol}
          onChange={(event) => publishSymbol(event.target.value)}
          className="max-w-28 bg-transparent text-[10px] text-white"
        >
          {instruments.map((instrument) => (
            <option key={instrument.symbol} value={instrument.symbol}>{instrument.ticker}</option>
          ))}
        </select>
        <select
          aria-label={`${paneId} interval`}
          value={interval}
          onChange={(event) => publishInterval(event.target.value)}
          className="bg-transparent text-[10px] text-white"
        >
          {['1m', '5m', '15m', '1h', '4h', '1D'].map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
        {error && <span role="alert" className="truncate text-[9px] text-red-300">{error}</span>}
      </header>
      <div ref={containerRef} className="min-h-0 flex-1" />
    </section>
  );
}

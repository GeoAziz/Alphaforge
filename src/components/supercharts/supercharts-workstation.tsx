'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { MouseEventParams } from 'lightweight-charts';
import { SuperchartMultiPaneOrchestrator } from '@/lib/charting/multi-pane-orchestrator';
import { CanvasDrawingEngine } from '@/lib/charting/drawing-engine';
import { CalendarRangeCalculator, RangePreset } from '@/lib/charting/range-calculator';
import { getIntervalConfig } from '@/lib/charting/interval-config';
import { TRADINGVIEW_INTERVALS } from '@/lib/charting/interval-config';
import {
  aggregateOhlcvBars,
  getCustomIntervalSeconds,
  getIntervalBucketStart,
  isNativeBinanceInterval,
} from '@/lib/charting/market-interval-aggregation';
import { 
  OHLCVBar, 
  ChartStyleType, 
  ChartInstrument, 
  WatchlistSymbol, 
  DrawingToolType, 
  ChartDrawingEntity,
  CanonicalBar,
  CandleCorrectionEvent,
  MarketDataProvenance,
} from '@/lib/charting/types';
import { asEpochMillis } from '@/lib/charting/time-adapter';
import { reconcileCanonicalBars } from '@/lib/charting/candle-reconciliation';

// Workstation Subcomponents
import { TopToolbar } from '@/components/supercharts/top-toolbar';
import { DrawingToolbar } from '@/components/supercharts/drawing-toolbar';
import { BottomTimeBar } from '@/components/supercharts/bottom-time-bar';
import { InChartLegend } from '@/components/supercharts/in-chart-legend';
import { QuickExecutionWidget } from '@/components/supercharts/quick-execution-widget';
import { RightDock } from '@/components/supercharts/right-dock/right-dock';

const INSTRUMENTS: ChartInstrument[] = [
  { symbol: 'AAPL', ticker: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', type: 'stock', pricePrecision: 2, minMove: 0.01, feedClassification: 'live', sector: 'Electronic Technology' },
  { symbol: 'BTCUSDT', ticker: 'BTC/USDT', name: 'Bitcoin / TetherUS', exchange: 'Binance', type: 'crypto', pricePrecision: 2, minMove: 0.01, feedClassification: 'live' },
  { symbol: 'ETHUSDT', ticker: 'ETH/USDT', name: 'Ethereum / TetherUS', exchange: 'Binance', type: 'crypto', pricePrecision: 2, minMove: 0.01, feedClassification: 'live' },
  { symbol: 'SOLUSDT', ticker: 'SOL/USDT', name: 'Solana / TetherUS', exchange: 'Binance', type: 'crypto', pricePrecision: 2, minMove: 0.01, feedClassification: 'live' },
  { symbol: 'NVDA', ticker: 'NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', type: 'stock', pricePrecision: 2, minMove: 0.01, feedClassification: 'delayed_15m', sector: 'Semiconductors' },
  { symbol: 'SPX', ticker: 'SPX', name: 'S&P 500 Index Proxy', exchange: 'US Markets', type: 'index', pricePrecision: 2, minMove: 0.1, feedClassification: 'indicative' },
];

const WORKSPACE_SYNC_FLAGS: SyncFlags = { symbol: true, interval: true, crosshair: true };

const WATCHLIST_ITEMS: WatchlistSymbol[] = [
  { symbol: 'AAPL', name: 'Apple Inc', category: 'STOCKS', price: 349.21, change24h: -3.24, change24hPct: -0.92, volume24h: 40910230, isUp: false, preMarketPrice: 350.43, preMarketChangePct: 0.35, avgVolume30D: 45320000, keyFacts: 'Apple reported its highest fiscal quarter records for services and iPhone revenue with strong gross margins.' },
  { symbol: 'BTCUSDT', name: 'Bitcoin', category: 'CRYPTO', price: 68450.20, change24h: 2260.40, change24hPct: 3.42, volume24h: 34120000, isUp: true, keyFacts: 'Bitcoin network hash rate reached an all-time high amid institutional ETF inflows.' },
  { symbol: 'ETHUSDT', name: 'Ethereum', category: 'CRYPTO', price: 3540.80, change24h: -41.20, change24hPct: -1.15, volume24h: 18240000, isUp: false, keyFacts: 'Ethereum Layer 2 gas throughput surges following recent network blob space optimization.' },
  { symbol: 'SOLUSDT', name: 'Solana', category: 'CRYPTO', price: 184.60, change24h: 10.15, change24hPct: 5.82, volume24h: 9410000, isUp: true, keyFacts: 'Solana decentralized exchange trading volume surpasses major peers for the third consecutive week.' },
  { symbol: 'NVDA', name: 'NVIDIA Corp', category: 'STOCKS', price: 142.80, change24h: 3.05, change24hPct: 2.18, volume24h: 52100000, isUp: true, keyFacts: 'Data center AI chip architecture demand maintains robust momentum across hyperscalers.' },
  { symbol: 'SPX', name: 'S&P 500 Proxy', category: 'INDICES', price: 5885.20, change24h: 25.80, change24hPct: 0.44, volume24h: 421000000, isUp: true, keyFacts: 'Broad market benchmark approaches record highs led by technology and consumer discretionary.' },
];

function isChartDrawingEntity(value: unknown): value is ChartDrawingEntity {
  if (!value || typeof value !== 'object') return false;
  const drawing = value as Partial<ChartDrawingEntity>;
  return typeof drawing.id === 'string' &&
    typeof drawing.type === 'string' &&
    typeof drawing.instrument === 'string' &&
    Array.isArray(drawing.anchors) &&
    drawing.anchors.every((anchor) =>
      anchor && Number.isFinite(Number(anchor.time)) && Number.isFinite(anchor.price)
    ) &&
    Boolean(drawing.properties) &&
    typeof drawing.locked === 'boolean' &&
    typeof drawing.visible === 'boolean' &&
    Number.isFinite(drawing.zIndex) &&
    Number.isFinite(drawing.createdAt) &&
    Number.isFinite(drawing.updatedAt);
}

function cloneDrawings(items: ChartDrawingEntity[]): ChartDrawingEntity[] {
  return items.map((item) => ({
    ...item,
    anchors: item.anchors.map((anchor) => ({ ...anchor })),
    properties: {
      ...item.properties,
      customParams: item.properties.customParams ? { ...item.properties.customParams } : undefined,
    },
  }));
}

export function SuperchartsWorkstation() {
  const { user, isUserLoading } = useUser();
  const searchParams = useSearchParams();
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const rsiContainerRef = useRef<HTMLDivElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);

  const orchestratorRef = useRef<SuperchartMultiPaneOrchestrator | null>(null);
  const drawingEngineRef = useRef<CanvasDrawingEngine | null>(null);
  const syncBusRef = useRef<SyncBus>(new SyncBus());
  const signalOverlayAdapterRef = useRef<SignalOverlayAdapter | null>(null);

  // Initialize active instrument based on URL ?symbol= query parameter
  const initialInstrument = (() => {
    const symParam = searchParams.get('symbol')?.toUpperCase();
    if (symParam) {
      const match = INSTRUMENTS.find((i) => i.symbol === symParam || i.ticker === symParam);
      if (match) return match;
      return {
        symbol: symParam,
        ticker: symParam,
        name: `${symParam} Corporation`,
        exchange: 'NASDAQ',
        type: 'stock' as const,
        pricePrecision: 2,
        minMove: 0.01,
        feedClassification: 'live' as const,
        sector: 'Equities',
      };
    }
    return INSTRUMENTS[0];
  })();

  const [activeInstrument, setActiveInstrument] = useState<ChartInstrument>(initialInstrument);
  const [activeInterval, setActiveInterval] = useState('15m');
  const [activeStyle, setActiveStyle] = useState<ChartStyleType>('candlestick');
  const [activeRange, setActiveRange] = useState<RangePreset>('1D');
  const [scaleMode, setScaleMode] = useState<'normal' | 'log' | 'percentage'>('normal');
  const [activeTool, setActiveTool] = useState<DrawingToolType>('cursor_crosshair');
  const [magnetMode, setMagnetMode] = useState<'off' | 'weak' | 'strong'>('off');

  const [showRSI, setShowRSI] = useState(false);
  const [hoveredBar, setHoveredBar] = useState<OHLCVBar | null>(null);
  const [hoveredRsi, setHoveredRsi] = useState<number | undefined>(undefined);
  const [lastBar, setLastBar] = useState<OHLCVBar | null>(null);

  // Generate historical baseline based on active timeframe interval
  const generateHistoricalBars = useCallback((basePrice: number, intervalId: string, count = 240): OHLCVBar[] => {
    const bars: OHLCVBar[] = [];
    let current = basePrice;
    const now = Date.now();
    const config = getIntervalConfig(intervalId);
    const intervalMs = config.seconds * 1000;

    // Adjust volatility scale according to timeframe duration
    const volScale = Math.min(0.035, Math.max(0.003, Math.sqrt(config.seconds / 86400) * 0.025));

    for (let i = count; i >= 0; i--) {
      const time = asEpochMillis(now - i * intervalMs);
      const delta = (Math.random() - 0.49) * (current * volScale);
      const open = current;
      const close = Number((current + delta).toFixed(2));
      const high = Number((Math.max(open, close) + Math.random() * (current * volScale * 0.6)).toFixed(2));
      const low = Number((Math.min(open, close) - Math.random() * (current * volScale * 0.6)).toFixed(2));
      const volume = Math.floor(Math.random() * 5000 + 500) * (config.seconds >= 86400 ? 10 : 1);
      current = close;

      bars.push({ time, open, high, low, close, volume });
    }
    return bars;
  }, []);

  // Initialize Orchestrator & Drawing Engine
  useEffect(() => {
    if (!mainContainerRef.current) return;

    const orchestrator = new SuperchartMultiPaneOrchestrator({
      mainContainer: mainContainerRef.current,
      rsiContainer: showRSI && rsiContainerRef.current ? rsiContainerRef.current : undefined,
      chartStyle: activeStyle,
      theme: 'dark',
      onCrosshairMove: (bar, rsi) => {
        setHoveredBar(bar);
        setHoveredRsi(rsi);
      },
    });
    orchestratorRef.current = orchestrator;
    signalOverlayAdapterRef.current = new SignalOverlayAdapter(
      orchestrator.getMainSeries() as never,
    );

    const initialBars = generateHistoricalBars(
      activeInstrument.symbol === 'AAPL' ? 349.21 : 68450.20,
      activeInterval,
      220
    );
    orchestrator.setData(initialBars);
    drawingEngineRef.current?.setMarketBars(initialBars);
    setLastBar(initialBars[initialBars.length - 1]);

    // Initialize Drawing Engine Canvas
    if (drawingCanvasRef.current) {
      drawingEngineRef.current = new CanvasDrawingEngine(
        drawingCanvasRef.current,
        orchestrator.getChartApi(),
        orchestrator.getMainSeries()
      );
    }

    const handleResize = () => {
      if (mainContainerRef.current && orchestratorRef.current) {
        const width = mainContainerRef.current.clientWidth;
        const totalHeight = mainContainerRef.current.parentElement?.clientHeight || 600;
        const rsiH = showRSI ? 140 : 0;
        orchestratorRef.current.resize(width, totalHeight, rsiH);

        if (drawingCanvasRef.current && drawingEngineRef.current) {
          const mainH = Math.max(200, totalHeight - rsiH);
          drawingEngineRef.current.resize(width, mainH);
        }
      }
    };

    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    if (mainContainerRef.current.parentElement) resizeObserver.observe(mainContainerRef.current.parentElement);
    handleResize();

    // Live Streaming Simulator tailored to the active interval
    const interval = setInterval(() => {
      if (!orchestratorRef.current || !lastBar) return;
      const tickDelta = (Math.random() - 0.49) * (lastBar.close * 0.001);
      const newClose = Number((lastBar.close + tickDelta).toFixed(2));

      const updatedLiveBar: OHLCVBar = {
        time: asEpochMillis(Date.now()),
        open: lastBar.open,
        high: Math.max(lastBar.high, newClose),
        low: Math.min(lastBar.low, newClose),
        close: newClose,
        volume: lastBar.volume + Math.floor(Math.random() * 25),
      };
      setLastBar(updatedLiveBar);
      orchestratorRef.current.update(updatedLiveBar);
    }, 1500);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', handleResize);
      orchestrator.destroy();
      orchestratorRef.current = null;
      drawingEngineRef.current = null;
    };
  }, [activeInstrument, activeInterval, activeStyle, showRSI, generateHistoricalBars]);

  useEffect(() => {
    const orchestrator = orchestratorRef.current;
    if (!orchestrator) return;
    const bus = syncBusRef.current;
    const unsubscribe = bus.subscribe('main', WORKSPACE_SYNC_FLAGS, (event) => {
      if (event.kind === 'symbol') {
        const instrument = INSTRUMENTS.find((item) => item.symbol === event.symbol);
        if (instrument && instrument.symbol !== activeInstrument.symbol) setActiveInstrument(instrument);
      } else if (event.kind === 'interval' && event.interval !== activeInterval) {
        setActiveInterval(event.interval);
      } else if (event.kind === 'crosshair') {
        orchestrator.setCrosshairPosition(event.time_utc_ms, event.price);
      }
    });
    const chart = orchestrator.getChartApi();
    const onCrosshairMove = (param: MouseEventParams) => {
      if (!param.point || !param.time) return;
      const price = orchestrator.getMainSeries().coordinateToPrice(param.point.y);
      if (price === null) return;
      bus.publish('main', {
        kind: 'crosshair',
        time_utc_ms: Number(param.time) * 1000,
        price,
      });
    };
    chart.subscribeCrosshairMove(onCrosshairMove);
    return () => {
      unsubscribe();
      chart.unsubscribeCrosshairMove(onCrosshairMove);
    };
  }, [activeInstrument.symbol, activeInterval, layoutMode]);

  useEffect(() => {
    syncBusRef.current.publish('main', { kind: 'symbol', symbol: activeInstrument.symbol });
  }, [activeInstrument.symbol]);

  useEffect(() => {
    syncBusRef.current.publish('main', { kind: 'interval', interval: activeInterval });
  }, [activeInterval]);

  useEffect(() => {
    if (!compareInstrument) {
      orchestratorRef.current?.setCompareData(null);
      setCompareError(null);
      return;
    }

    const controller = new AbortController();
    const loadCompareSeries = async () => {
      try {
        const response = await fetch(
          `/api/market/bars?symbol=${encodeURIComponent(compareInstrument.symbol)}&interval=${encodeURIComponent(activeInterval)}&limit=240`,
          { signal: controller.signal, cache: 'no-store' },
        );
        if (!response.ok) throw new Error(`Compare data request failed (${response.status})`);
        const payload = await response.json() as { bars?: Array<{ time: number; open: number; high: number; low: number; close: number; volume: number }> };
        if (!Array.isArray(payload.bars) || payload.bars.length < 2) {
          throw new Error(`No comparable bars available for ${compareInstrument.ticker}`);
        }
        const bars = payload.bars.map((bar) => ({
          time: asEpochMillis(bar.time),
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
          volume: bar.volume,
        }));
        orchestratorRef.current?.setCompareData(bars, true);
        setCompareError(null);
      } catch (reason) {
        if (controller.signal.aborted) return;
        const message = reason instanceof Error ? reason.message : String(reason);
        setCompareError(message);
        orchestratorRef.current?.setCompareData(null);
      }
    };

    void loadCompareSeries();
    return () => controller.abort();
  }, [activeInterval, compareInstrument]);

  useEffect(() => {
    if (!showAIRange) {
      setAiRangeOverlay(null);
      orchestratorRef.current?.setAIRange(null);
      return;
    }

    const visibleBars = replayActive
      ? replayControllerRef.current?.getVisibleBars() ?? []
      : fullBarsRef.current;
    const overlay = computeAIRange(visibleBars, snapshotId, datasetSha256);
    setAiRangeOverlay(overlay);
    orchestratorRef.current?.setAIRange(overlay);
  }, [datasetSha256, lastBar, replayActive, replayIndex, showAIRange, snapshotId]);

  useEffect(() => {
    if (!signalEvaluation || !signalOverlayAdapterRef.current) {
      setSignalOverlayStatus(signalOverlayAdapterRef.current?.clear() ?? { status: 'hidden' });
      return;
    }
    const visibleBars = replayActive
      ? replayControllerRef.current?.getVisibleBars() ?? []
      : fullBarsRef.current;
    setSignalOverlayStatus(signalOverlayAdapterRef.current.render(
      signalEvaluation,
      visibleBars,
      replayActive ? replayControllerRef.current?.getCursorTimeUtcMs() ?? undefined : undefined,
    ));
  }, [lastBar, replayActive, replayIndex, signalEvaluation]);

  useEffect(() => {
    if (!replayActive || !replayPlaying) return;
    const timer = setInterval(() => {
      const controller = replayControllerRef.current;
      if (!controller) {
        setReplayPlaying(false);
        return;
      }
      if (!controller.stepForward()) {
        setReplayPlaying(false);
        return;
      }
      const visible = controller.getVisibleBars();
      setReplayIndex(visible.length);
      orchestratorRef.current?.setData(visible);
      drawingEngineRef.current?.setMarketBars(visible);
      setLastBar(visible.at(-1) ?? null);
    }, 1000 / replaySpeed);
    return () => clearInterval(timer);
  }, [replayActive, replayPlaying, replaySpeed]);

  // Handle Range Preset changes
  const handleSelectRange = (range: RangePreset) => {
    setActiveRange(range);
    if (!orchestratorRef.current || !lastBar) return;
    const boundaries = CalendarRangeCalculator.calculateRange(
      range,
      activeInstrument.type,
      { first: Math.floor(Date.now() / 1000) - 220 * 86400, last: Math.floor(Date.now() / 1000) }
    );
    orchestratorRef.current.setVisibleRange(boundaries.from, boundaries.to);
  };

  const handleToggleScale = (mode: 'normal' | 'log' | 'percentage') => {
    setScaleMode(mode);
    if (orchestratorRef.current) {
      orchestratorRef.current.setPriceScaleMode(mode);
    }
  };

  const handleEvaluateSignal = async () => {
    if (replayActive) {
      setSignalRequestError('Signal evaluation is disabled during replay.');
      return;
    }
    const bars = fullBarsRef.current;
    if (
      bars.length === 0 ||
      !marketProvenance ||
      !datasetSha256 ||
      snapshotId === 'unavailable'
    ) {
      setSignalRequestError('Signal evaluation requires authoritative chart bars and complete snapshot provenance.');
      return;
    }

    const closes = bars.map((bar) => bar.close);
    const rsiSeries = computeRSI(closes, 14);
    const rsi = [...rsiSeries].reverse().find((value): value is number => value !== null) ?? 50;
    const macd = computeMACD(closes);
    const macdHistogram = [...macd.histogram].reverse().find((value): value is number => value !== null) ?? 0;
    const regimeOverlay = computeAIRange(bars, snapshotId, datasetSha256);
    const snapshotRef = {
      market_data_snapshot_id: snapshotId,
      schema_version: '1.0.0' as const,
      canonical_instrument_id: activeInstrument.type === 'crypto'
        ? `af:cry:${activeInstrument.symbol}`
        : `af:eq:${activeInstrument.symbol}`,
      interval: activeInterval,
      start_utc_ms: Number(bars[0].time),
      end_utc_ms: Number(bars[bars.length - 1].time),
      dataset_sha256: datasetSha256,
      provenance: marketProvenance,
    };

    setSignalRequestError(null);
    setSignalOverlayStatus({ status: 'hidden' });
    try {
      const response = await fetch('/api/signals/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instrument: activeInstrument.symbol,
          price: bars[bars.length - 1].close,
          rsi,
          macdHistogram,
          market_snapshot_ref: snapshotRef,
          regime: regimeOverlay.regime ?? null,
        }),
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(`Signal evaluation failed (${response.status})`);
      const payload = await response.json() as {
        signal_id: string;
        entry_price: number | null;
        stop_loss: number | null;
        take_profit: number | null;
        narrative?: { confidence?: number };
        final_direction?: string;
        supervisory_action?: string;
        available_at_utc_ms?: number;
        generated_at?: string;
        market_snapshot_ref?: typeof snapshotRef;
        regime?: string | null;
      };
      if (!payload.signal_id || !payload.market_snapshot_ref) {
        throw new Error('Signal response omitted signal identity or market snapshot traceability');
      }
      const availableAt = payload.available_at_utc_ms ??
        (payload.generated_at ? Date.parse(payload.generated_at) : NaN);
      setSignalEvaluation({
        signal_id: payload.signal_id,
        canonical_instrument_id: snapshotRef.canonical_instrument_id,
        interval: activeInterval,
        available_at_utc_ms: availableAt,
        entry: payload.entry_price,
        stop_loss: payload.stop_loss,
        take_profit: payload.take_profit,
        confidence: payload.narrative?.confidence ?? null,
        regime: payload.regime ?? null,
        supervisory_decision: payload.supervisory_action ?? payload.final_direction ?? null,
        snapshot_ref: payload.market_snapshot_ref,
      });
    } catch (reason) {
      setSignalEvaluation(null);
      setSignalRequestError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const handleSelectTool = (tool: DrawingToolType) => {
    setActiveTool(tool);
    if (drawingEngineRef.current) {
      drawingEngineRef.current.setActiveTool(tool);
    }
  };

  const handleToggleMagnet = () => {
    const next = magnetMode === 'off' ? 'weak' : magnetMode === 'weak' ? 'strong' : 'off';
    setMagnetMode(next);
    if (drawingEngineRef.current) {
      drawingEngineRef.current.setMagnetMode(next);
    }
  };

  const exitReplay = async () => {
    setReplayPlaying(false);
    await recoverMarketDataRef.current?.();
    replayControllerRef.current = null;
    setReplayActive(false);
    const restoredBars = fullBarsRef.current;
    orchestratorRef.current?.setData(restoredBars);
    drawingEngineRef.current?.setMarketBars(restoredBars);
    setLastBar(restoredBars[restoredBars.length - 1] ?? null);
  };

  const toggleReplay = () => {
    if (replayActive) {
      void exitReplay();
      return;
    }
    if (fullBarsRef.current.length === 0) return;
    const controller = new ReplayController(fullBarsRef.current);
    replayControllerRef.current = controller;
    const visible = controller.getVisibleBars();
    setReplayIndex(visible.length);
    setReplayActive(true);
    orchestratorRef.current?.setData(visible);
    drawingEngineRef.current?.setMarketBars(visible);
    setLastBar(visible[visible.length - 1] ?? null);
  };

  const buildWorkspaceDraft = (): ChartWorkspaceDraft => ({
    name: 'Chart workspace',
    layout: {
      symbol: activeInstrument.symbol,
      interval: activeInterval,
      chartStyle: activeStyle,
      layoutMode,
      drawings,
      indicators: activeOverlays,
      showRSI,
      scaleMode,
    },
  });

  const handleSaveWorkspace = async () => {
    if (!user) {
      setWorkspaceSaveStatus('Sign in to save workspace');
      return;
    }
    setWorkspaceSaveStatus('Saving workspace…');
    try {
      const token = await user.getIdToken();
      const result = await saveChartWorkspace(buildWorkspaceDraft(), token, user.uid);
      if (result.status === 'conflict') {
        setWorkspaceConflict(result);
        setWorkspaceSaveStatus('Workspace conflict');
        return;
      }
      setWorkspaceSaveStatus(`Saved · v${result.workspace.version}`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setWorkspaceSaveStatus(`Save failed: ${message}`);
    }
  };

  const applyWorkspaceDraft = (draft: ChartWorkspaceDraft) => {
    const layout = draft.layout;
    if (typeof layout.symbol === 'string') {
      const instrument = INSTRUMENTS.find((item) => item.symbol === layout.symbol);
      if (instrument) setActiveInstrument(instrument);
    }
    if (typeof layout.interval === 'string') {
      try {
        setActiveInterval(getIntervalConfig(layout.interval).id === '15m' && layout.interval !== '15m'
          ? '15m'
          : getIntervalConfig(layout.interval).id);
      } catch {
        setWorkspaceSaveStatus('Server layout has an invalid interval');
      }
    }
    if (['candlestick', 'bar', 'area', 'line', 'baseline', 'heikin_ashi'].includes(String(layout.chartStyle))) {
      setActiveStyle(layout.chartStyle as ChartStyleType);
    }
    if (layout.layoutMode === '1' || layout.layoutMode === '2_split' || layout.layoutMode === '4_grid') {
      setLayoutMode(layout.layoutMode);
    }
    if (Array.isArray(layout.drawings)) {
      const restored = layout.drawings.filter(isChartDrawingEntity);
      drawingEngineRef.current?.setDrawings(restored);
      drawingsRef.current = restored;
      setDrawings(restored);
    }
    if (Array.isArray(layout.indicators)) {
      const restored = layout.indicators.filter((item): item is 'SMA' | 'EMA' | 'BB' | 'VWAP' =>
        item === 'SMA' || item === 'EMA' || item === 'BB' || item === 'VWAP'
      );
      setActiveOverlays(restored);
      orchestratorRef.current?.setOverlayIndicators(restored);
    }
    if (typeof layout.showRSI === 'boolean') setShowRSI(layout.showRSI);
    if (layout.scaleMode === 'normal' || layout.scaleMode === 'log' || layout.scaleMode === 'percentage') {
      setScaleMode(layout.scaleMode);
    }
  };

  const resolveConflict = async (resolution: 'keep_mine' | 'load_server') => {
    if (!workspaceConflict) return;
    if (!user) {
      setWorkspaceSaveStatus('Sign in again to resolve workspace conflict');
      return;
    }
    const draft = resolveWorkspaceConflict(resolution, workspaceConflict, user.uid);
    setWorkspaceConflict(null);
    if (resolution === 'load_server') {
      applyWorkspaceDraft(draft);
      setWorkspaceSaveStatus(`Loaded server version ${workspaceConflict.current.version}`);
      return;
    }
    setWorkspaceSaveStatus('Saving local draft…');
    try {
      const result = await saveChartWorkspace(draft, await user.getIdToken(), user.uid);
      if (result.status === 'conflict') {
        setWorkspaceConflict(result);
        setWorkspaceSaveStatus('Workspace changed again');
      } else {
        setWorkspaceSaveStatus(`Saved · v${result.workspace.version}`);
      }
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setWorkspaceSaveStatus(`Save failed: ${message}`);
    }
  };

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      if (workspaceLoadedUserRef.current !== null) {
        setDrawings([]);
        drawingsRef.current = [];
        drawingEngineRef.current?.setDrawings([]);
        setActiveInstrument(INSTRUMENTS[0]);
        setActiveInterval('15m');
        setActiveStyle('candlestick');
        setLayoutMode('1');
        setActiveOverlays([]);
        setShowRSI(false);
        setScaleMode('normal');
        setWorkspaceConflict(null);
      }
      workspaceLoadedUserRef.current = null;
      setWorkspaceHydrated(true);
      setWorkspaceSaveStatus('');
      return;
    }
    if (workspaceLoadedUserRef.current === user.uid) return;

    workspaceLoadedUserRef.current = user.uid;
    setWorkspaceHydrated(false);
    setDrawings([]);
    drawingsRef.current = [];
    drawingEngineRef.current?.setDrawings([]);
    setActiveInstrument(INSTRUMENTS[0]);
    setActiveInterval('15m');
    setActiveStyle('candlestick');
    setLayoutMode('1');
    setActiveOverlays([]);
    setShowRSI(false);
    setScaleMode('normal');
    let cancelled = false;

    const hydrateWorkspace = async () => {
      try {
        const metadata = readWorkspaceMetadata(user.uid);
        if (metadata) {
          const workspace = await loadChartWorkspace(
            metadata.id,
            await user.getIdToken(),
            user.uid,
          );
          if (cancelled) return;
          const offlineDraft = readOfflineWorkspaceDraft(user.uid);
          if (offlineDraft) {
            setWorkspaceConflict({ status: 'conflict', current: workspace, draft: offlineDraft });
            setWorkspaceSaveStatus('Unsynced local draft needs reconciliation');
          } else {
            applyWorkspaceDraft({ name: workspace.name, layout: workspace.layout });
            setWorkspaceSaveStatus(`Loaded workspace · v${workspace.version}`);
          }
        } else {
          const offlineDraft = readOfflineWorkspaceDraft(user.uid);
          if (offlineDraft) {
            if (cancelled) return;
            applyWorkspaceDraft(offlineDraft);
            setWorkspaceSaveStatus('Restored local draft · save to sync');
          }
        }
      } catch (reason) {
        if (!cancelled) {
          const message = reason instanceof Error ? reason.message : String(reason);
          setWorkspaceSaveStatus(`Workspace load failed: ${message}`);
        }
      } finally {
        if (!cancelled) setWorkspaceHydrated(true);
      }
    };

    void hydrateWorkspace();
    return () => {
      cancelled = true;
    };
  }, [user, isUserLoading]);

  useEffect(() => {
    if (!user || !workspaceHydrated || workspaceConflict || !readWorkspaceMetadata(user.uid)) return;
    const timer = window.setTimeout(() => {
      void handleSaveWorkspace();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    activeInstrument,
    activeInterval,
    activeStyle,
    activeOverlays,
    drawings,
    layoutMode,
    scaleMode,
    showRSI,
    user,
    workspaceHydrated,
    workspaceConflict,
  ]);

  return (
    <div className="flex flex-col h-screen w-full bg-[#131722] text-[#d1d4dc] select-none overflow-hidden font-[-apple-system,BlinkMacSystemFont,'Trebuchet_MS',Roboto,Ubuntu,sans-serif]">
      {/* 1. TOP INTERACTION & INTERVAL BAR */}
      <TopToolbar
        activeInstrument={activeInstrument}
        activeInterval={activeInterval}
        activeStyle={activeStyle}
        showRSI={showRSI}
        onSymbolClick={() => {
          const nextIdx = (INSTRUMENTS.findIndex(i => i.symbol === activeInstrument.symbol) + 1) % INSTRUMENTS.length;
          setActiveInstrument(INSTRUMENTS[nextIdx]);
        }}
        onIntervalChange={setActiveInterval}
        onStyleChange={setActiveStyle}
        onToggleRSI={() => setShowRSI(!showRSI)}
        onOpenAlertModal={() => alert(`Create alert for ${activeInstrument.ticker}`)}
        onToggleReplay={() => alert('Bar Replay mode activated: click on historical bar to truncate')}
        onOpenSettings={() => alert('Chart Properties & Theme Settings')}
        onFullscreen={() => {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen();
          else document.exitFullscreen();
        }}
        onTakeScreenshot={() => alert('Screenshot captured & copied to clipboard!')}
      />
      {workspaceConflict && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="workspace-conflict-title" className="w-full max-w-md rounded-lg border border-[#2a2e39] bg-[#1e222d] p-5 text-[#d1d4dc] shadow-2xl">
            <h2 id="workspace-conflict-title" className="text-sm font-semibold text-white">Workspace changed elsewhere</h2>
            <p className="mt-2 text-xs text-[#b2b5be]">
              Your draft is preserved on this device. Choose which version to continue with.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded border border-[#363a45] p-3">
                <strong className="text-white">Your draft</strong>
                <p className="mt-1 break-all text-[#787b86]">{workspaceConflict.draft.name}</p>
              </div>
              <div className="rounded border border-[#363a45] p-3">
                <strong className="text-white">Server v{workspaceConflict.current.version}</strong>
                <p className="mt-1 break-all text-[#787b86]">{workspaceConflict.current.name}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => void resolveConflict('load_server')} className="rounded border border-[#363a45] px-3 py-2 hover:bg-[#2a2e39]">
                Load Server
              </button>
              <button type="button" onClick={() => void resolveConflict('keep_mine')} className="rounded bg-[#2962ff] px-3 py-2 text-white hover:bg-[#1e53e5]">
                Keep Mine
              </button>
            </div>
          </section>
        </div>
      )}
      <StickerPickerDialog
        open={stickerPickerOpen}
        onClose={() => setStickerPickerOpen(false)}
        onPick={(asset: StickerAsset) => {
          drawingEngineRef.current?.setNextSticker(asset.id);
          setActiveTool('sticker');
        }}
      />

      {/* 2. MAIN WORKSPACE VIEWPORT */}
      <div className="flex-1 flex w-full relative overflow-hidden">
        {/* Left 28-Tool Drawing Palette */}
        <DrawingToolbar
          activeTool={activeTool}
          magnetMode={magnetMode}
          onSelectTool={handleSelectTool}
          onToggleMagnet={handleToggleMagnet}
          onDeleteSelected={() => drawingEngineRef.current?.deleteSelected()}
          onClearAll={() => drawingEngineRef.current?.clearAll()}
        />

        {/* Center Multi-Pane Canvas Container */}
        <div className="flex-1 flex flex-col h-full bg-[#131722] overflow-hidden relative">
          {/* Main Chart Pane with Overlays */}
          <div className="flex-1 w-full relative overflow-hidden">
            {/* IN-CHART LEGEND */}
            <InChartLegend
              instrument={activeInstrument}
              interval={activeInterval}
              currentBar={hoveredBar}
              lastBar={lastBar}
              rsiValue={hoveredRsi}
            />

            {/* QUICK BUY / SELL EXECUTION WIDGET */}
            <QuickExecutionWidget
              symbol={activeInstrument.ticker}
              bidPrice={lastBar ? lastBar.close - 0.15 : 349.00}
              askPrice={lastBar ? lastBar.close + 0.15 : 349.30}
              onTradeExecuted={(side, price, qty) => {
                alert(`[PAPER TRADING ORDER CONFIRMED]\nSide: ${side}\nPrice: $${price.toFixed(2)}\nQty: ${qty}\nStatus: FILLED via AlphaForge Engine`);
              }}
            />

            {/* LIGHTWEIGHT CHARTS MAIN CANVAS CONTAINER */}
            <div ref={mainContainerRef} className="w-full h-full relative" />
            <div className="absolute right-3 top-3 z-20 flex items-center gap-2 text-[10px]">
              <span className={cn(
                'rounded px-2 py-1',
                feedHealth === 'connected' ? 'bg-emerald-950/90 text-emerald-300'
                  : feedHealth === 'reconciling' ? 'bg-amber-950/90 text-amber-300'
                    : 'bg-red-950/90 text-red-300'
              )}>
                {feedHealth.replace('_', ' ')}
              </span>
              {correctionEventCount > 0 && (
                <span
                  title={correctionEventsRef.current.map((event) => event.event_id).join('\n')}
                  className="rounded bg-orange-950/90 px-2 py-1 text-orange-300"
                >
                  {correctionEventCount} candle correction{correctionEventCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            {compareError && (
              <div role="alert" className="absolute left-3 top-3 z-20 rounded bg-red-950/90 px-3 py-2 text-[11px] text-red-200">
                Compare unavailable: {compareError}
              </div>
            )}
            {signalOverlayStatus.status !== 'hidden' && (
              <div
                role={signalOverlayStatus.status === 'VISIBLE' ? 'status' : 'alert'}
                className="absolute left-3 top-20 z-20 max-w-[min(90%,420px)] rounded border border-violet-500/40 bg-[#1e222d]/95 px-3 py-2 text-[10px] shadow-lg"
              >
                {signalOverlayStatus.status === 'VISIBLE' ? (
                  <>
                    <div className="font-semibold text-violet-300">
                      Read-only signal · {signalOverlayStatus.signal_id}
                    </div>
                    <div className="mt-1 break-all text-[#b2b5be]">
                      MarketSnapshotRef: {signalOverlayStatus.snapshot_ref.market_data_snapshot_id}
                      {' · '}SHA-256 {signalOverlayStatus.snapshot_ref.dataset_sha256}
                    </div>
                  </>
                ) : signalOverlayStatus.status === 'REPRODUCIBILITY_INCOMPLETE' ? (
                  <span className="text-amber-300">
                    Signal {signalOverlayStatus.signal_id} hidden: {signalOverlayStatus.reasons.join(', ')}
                  </span>
                ) : (
                  <span className="text-amber-300">
                    Signal {signalOverlayStatus.signal_id} is not available at this replay cursor.
                  </span>
                )}
              </div>
            )}
            {signalRequestError && (
              <div role="alert" className="absolute left-3 top-3 z-30 rounded bg-red-950/95 px-3 py-2 text-[10px] text-red-200">
                {signalRequestError}
              </div>
            )}

            {showAIRange && (
              <div
                role="status"
                aria-label="AI Range overlay"
                className="absolute left-3 top-12 z-20 rounded border border-violet-500/40 bg-[#1e222d]/95 px-3 py-2 text-[11px] shadow-lg"
              >
                <div className="font-semibold text-violet-300">AI Range · read-only</div>
                {aiRangeOverlay?.status === 'READY' ? (
                  <div className="mt-1 text-[#d1d4dc]">
                    {aiRangeOverlay.regime} · {aiRangeOverlay.range_low?.toFixed(activeInstrument.pricePrecision)}–{aiRangeOverlay.range_high?.toFixed(activeInstrument.pricePrecision)}
                  </div>
                ) : (
                  <div className="mt-1 text-[#b2b5be]">INSUFFICIENT_DATA · 20 bars required</div>
                )}
                <div className="mt-1 text-[9px] text-[#787b86]">
                  Snapshot: {aiRangeOverlay?.market_data_snapshot_id ?? snapshotId}
                  {datasetSha256 ? ` · ${datasetSha256.slice(0, 12)}` : ' · provenance incomplete'}
                </div>
              </div>
            )}

            {/* TRANSPARENT HTML5 DRAWING CANVAS OVERLAY */}
            <canvas
              ref={drawingCanvasRef}
              className="absolute inset-0 pointer-events-auto z-10"
              style={{ cursor: activeTool === 'cursor_crosshair' ? 'crosshair' : 'default' }}
            />
          </div>

          {/* RSI SUB-PANE */}
          {showRSI && (
            <div className={cn(
              'border-t border-[#2a2e39] bg-[#131722] relative',
              layoutMode === '1' ? 'h-[140px] shrink-0' : 'absolute bottom-1 left-1 z-20 h-20 w-1/3 shadow-lg'
            )}>
              <div className="absolute top-1 left-3 z-10 text-[10px] font-bold uppercase tracking-wider text-[#787b86] flex items-center gap-2">
                <span>RSI (14)</span>
                <span className="text-[#b39ddb]">{hoveredRsi ? hoveredRsi.toFixed(2) : '54.21'}</span>
              </div>
              <div ref={rsiContainerRef} className="w-full h-full" />
            </div>
          )}
          {layoutMode !== '1' && Array.from(
            { length: layoutMode === '2_split' ? 1 : 3 },
            (_, index) => (
              <SynchronizedChartPane
                key={`pane-${index + 2}`}
                paneId={`pane-${index + 2}`}
                initialSymbol={activeInstrument.symbol}
                initialInterval={activeInterval}
                instruments={INSTRUMENTS}
                syncBus={syncBusRef.current}
                syncFlags={WORKSPACE_SYNC_FLAGS}
              />
            )
          )}
        </div>

        {/* Right Collapsible Intelligence Dock (Watchlist, Alerts, News, Data Window, Hotlists, Calendar) */}
        <RightDock
          activeSymbol={activeInstrument.symbol}
          instruments={INSTRUMENTS}
          watchlistItems={WATCHLIST_ITEMS}
          activeInstrument={activeInstrument}
          onSelectSymbol={(sym) => {
            const found = INSTRUMENTS.find(i => i.symbol === sym);
            if (found) setActiveInstrument(found);
          }}
        />
      </div>

      {/* 3. BOTTOM PRESET RANGE & SCALE BAR */}
      <BottomTimeBar
        activeRange={activeRange}
        timezone="11:08:24 UTC"
        scaleMode={scaleMode}
        onSelectRange={handleSelectRange}
        onToggleScaleMode={handleToggleScale}
        onSelectTimezone={() => alert('Timezone selector: UTC, New York (EDT), London (BST)')}
      />
    </div>
  );
}

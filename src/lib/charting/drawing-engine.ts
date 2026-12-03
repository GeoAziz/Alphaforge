import { IChartApi, ISeriesApi, UTCTimestamp } from 'lightweight-charts';
import { ChartDrawingEntity, DrawingToolType } from '@/lib/charting/types';

export class CanvasDrawingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private chart: IChartApi;
  private series: ISeriesApi<any>;
  private drawings: ChartDrawingEntity[] = [];
  private marketBars: OHLCVBar[] = [];
  private nextStickerAssetId: string | null = null;

  private activeTool: DrawingToolType = 'cursor_crosshair';
  private magnetMode: 'off' | 'weak' | 'strong' = 'off';
  private isDrawing = false;
  private currentAnchors: Array<{ time: UTCTimestamp; price: number }> = [];
  private selectedDrawingId: string | null = null;
  private onDrawingsUpdated?: (drawings: ChartDrawingEntity[]) => void;

  constructor(
    canvas: HTMLCanvasElement,
    chart: IChartApi,
    series: ISeriesApi<any>,
    initialDrawings: ChartDrawingEntity[] = [],
    onDrawingsUpdated?: (drawings: ChartDrawingEntity[]) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.chart = chart;
    this.series = series;
    this.drawings = initialDrawings;
    this.onDrawingsUpdated = onDrawingsUpdated;

    this.bindEvents();
    this.render();
  }

  public setActiveTool(tool: DrawingToolType) {
    this.activeTool = tool;
    this.isDrawing = false;
    this.currentAnchors = [];
    this.render();
  }

  public setMagnetMode(mode: 'off' | 'weak' | 'strong') {
    this.magnetMode = mode;
  }

  public setDrawings(drawings: ChartDrawingEntity[]) {
    this.drawings = drawings;
    this.render();
  }

  public setMarketBars(bars: OHLCVBar[]) {
    this.marketBars = bars;
    this.render();
  }

  public setNextSticker(assetId: string) {
    this.nextStickerAssetId = resolveStickerAsset(assetId).id;
    this.setActiveTool('sticker');
  }

  public deleteSelected() {
    if (this.selectedDrawingId) {
      this.drawings = this.drawings.filter(d => d.id !== this.selectedDrawingId);
      this.selectedDrawingId = null;
      if (this.onDrawingsUpdated) this.onDrawingsUpdated(this.drawings);
      this.render();
    }
  }

  public clearAll() {
    this.drawings = [];
    this.selectedDrawingId = null;
    if (this.onDrawingsUpdated) this.onDrawingsUpdated(this.drawings);
    this.render();
  }

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
    this.canvas.addEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.addEventListener('pointerup', this.onPointerUpBound);
    this.canvas.addEventListener('pointercancel', this.onPointerUpBound);
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.activeTool.startsWith('cursor_')) {
      // Hit testing for selection
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (this.selectedDrawingId && !this.globalLockAll) {
        const selected = this.drawings.find((drawing) => drawing.id === this.selectedDrawingId && !drawing.locked);
        const anchorIndex = selected?.anchors.findIndex((anchor) => {
          const point = this.domainToScreen(anchor);
          return point !== null && Math.hypot(x - point.x, y - point.y) <= 10;
        }) ?? -1;
        if (selected && anchorIndex >= 0) {
          this.draggingAnchor = { drawingId: selected.id, anchorIndex };
          this.canvas.setPointerCapture?.((e as PointerEvent).pointerId);
          return;
        }
      }

      let foundId: string | null = null;
      for (const d of [...this.drawings].reverse()) {
        if (!d.visible || d.anchors.length === 0) continue;
        const points = d.anchors.map((anchor) => this.domainToScreen(anchor));
        if (points.some((point) => point === null)) continue;
        const screenPoints = points as Array<{ x: number; y: number }>;
        if (screenPoints.length === 1 && Math.hypot(x - screenPoints[0].x, y - screenPoints[0].y) <= 10) {
          foundId = d.id;
          break;
        }
        for (let index = 1; index < screenPoints.length; index += 1) {
          const previous = screenPoints[index - 1];
          const current = screenPoints[index];
          if (this.pointToSegmentDistance(x, y, previous.x, previous.y, current.x, current.y) <= 8) {
            foundId = d.id;
            break;
          }
        }
        if (foundId) break;
      }
      this.selectedDrawingId = foundId;
      this.render();
      return;
    }

    const domainPoint = this.screenToDomain(e);
    if (!domainPoint) return;

    if (!this.isDrawing) {
      this.isDrawing = true;
      this.currentAnchors = [domainPoint];
    } else {
      this.currentAnchors.push(domainPoint);
    }

    if (this.currentAnchors.length >= getMinimumAnchorCount(this.activeTool)) {
      this.commitCurrentDrawing();
    } else {
      this.render();
    }
  }

  private commitCurrentDrawing() {
    const now = Date.now();
    const customParams = this.activeTool === 'sticker' && this.nextStickerAssetId
      ? { stickerAssetId: this.nextStickerAssetId }
      : undefined;
    const newEntity: ChartDrawingEntity = {
      id: `draw_${now}_${Math.random().toString(36).slice(2, 8)}`,
      type: this.activeTool,
      instrument: 'ACTIVE',
      anchors: [...this.currentAnchors],
      properties: {
        color: '#2962ff',
        lineWidth: 2,
        lineStyle: 'solid',
        fillColor: 'rgba(41, 98, 255, 0.1)',
        ...(customParams ? { customParams } : {}),
      },
      locked: false,
      visible: true,
      zIndex: this.drawings.length + 1,
      createdAt: now,
      updatedAt: now,
    };

    this.drawings.push(newEntity);
    this.isDrawing = false;
    this.currentAnchors = [];
    if (this.activeTool === 'sticker') this.nextStickerAssetId = null;
    this.onDrawingsUpdated?.(this.drawings);
    this.render();
  }

  private handleMouseMove(e: MouseEvent) {
    if (this.draggingAnchor) {
      const domainPoint = this.screenToDomain(e);
      if (!domainPoint) return;
      const { drawingId, anchorIndex } = this.draggingAnchor;
      this.drawings = this.drawings.map((drawing) => {
        if (drawing.id !== drawingId) return drawing;
        const anchors = drawing.anchors.map((anchor, index) => index === anchorIndex ? domainPoint : anchor);
        return { ...drawing, anchors, updatedAt: Date.now() };
      });
      this.onSelectionChange?.(this.drawings.find((drawing) => drawing.id === drawingId) ?? null);
      this.render();
      return;
    }
    if (!this.isDrawing) return;
    const domainPoint = this.screenToDomain(e);
    if (!domainPoint) return;

    this.render();
    // Render preview line
    const p1 = this.domainToScreen(this.currentAnchors[0]);
    const rect = this.canvas.getBoundingClientRect();
    const x2 = e.clientX - rect.left;
    const y2 = e.clientY - rect.top;

    if (p1) {
      this.ctx.beginPath();
      this.ctx.strokeStyle = '#2962ff';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.moveTo(p1.x, p1.y);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (this.draggingAnchor) {
      this.draggingAnchor = null;
      const pointerId = (e as PointerEvent).pointerId;
      if (this.canvas.hasPointerCapture?.(pointerId)) this.canvas.releasePointerCapture(pointerId);
      this.onDrawingsUpdated?.(this.drawings);
      this.render();
    }
  }

  private screenToDomain(e: MouseEvent): { time: UTCTimestamp; price: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const time = this.chart.timeScale().coordinateToTime(x) as UTCTimestamp | null;
    const price = this.series.coordinateToPrice(y);

    if (!time || price === null) return null;
    return { time, price };
  }

  private domainToScreen(anchor: { time: UTCTimestamp; price: number }): { x: number; y: number } | null {
    const x = this.chart.timeScale().timeToCoordinate(anchor.time);
    const y = this.series.priceToCoordinate(anchor.price);
    if (x === null || y === null) return null;
    return { x, y };
  }

  private pointToSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  public render() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const d of this.drawings) {
      if (!d.visible || d.anchors.length < 2) continue;
      const p1 = this.domainToScreen(d.anchors[0]);
      const p2 = this.domainToScreen(d.anchors[1]);
      if (!p1 || !p2) continue;

      const isSelected = d.id === this.selectedDrawingId;
      this.ctx.beginPath();
      this.ctx.strokeStyle = isSelected ? '#ff9800' : d.properties.color;
      this.ctx.lineWidth = d.properties.lineWidth || 2;

      if (d.type === 'horizontal_line' || d.type === 'horizontal_ray') {
        this.ctx.moveTo(0, p1.y);
        this.ctx.lineTo(this.canvas.width, p1.y);
      } else if (d.type === 'rectangle') {
        this.ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        this.ctx.fillStyle = d.properties.fillColor || 'rgba(41, 98, 255, 0.1)';
        this.ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      } else if (p2) {
        // Trendline / default
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p2.x, p2.y);
      }
      this.ctx.stroke();

      // Render anchor handles if selected
      if (isSelected) {
        d.anchors.forEach((anchor) => {
          const point = this.domainToScreen(anchor);
          if (point) this.drawAnchorHandle(point.x, point.y);
        });
      }
    }
  }

  private renderPattern(drawing: ChartDrawingEntity, isSelected: boolean) {
    const points = drawing.anchors.map((anchor) => this.domainToScreen(anchor));
    if (points.some((point) => point === null)) return;
    const resolved = points as Array<{ x: number; y: number }>;
    this.ctx.beginPath();
    this.ctx.strokeStyle = isSelected ? '#ff9800' : drawing.properties.color;
    this.ctx.moveTo(resolved[0].x, resolved[0].y);
    resolved.slice(1).forEach((point) => this.ctx.lineTo(point.x, point.y));
    this.ctx.stroke();
    this.ctx.font = '10px sans-serif';
    resolved.forEach((point, index) => {
      this.ctx.fillText(`${'XABCD'[index]}`, point.x + 4, point.y - 5);
    });
  }

  private renderPitchfork(drawing: ChartDrawingEntity, isSelected: boolean) {
    const points = drawing.anchors.slice(0, 3).map((anchor) => this.domainToScreen(anchor));
    if (points.length !== 3 || points.some((point) => point === null)) return;
    const [a, b, c] = points as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
    const midpoint = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    const color = isSelected ? '#ff9800' : drawing.properties.color;
    this.ctx.strokeStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(a.x, a.y);
    this.ctx.lineTo(midpoint.x, midpoint.y);
    this.ctx.moveTo(b.x, b.y);
    this.ctx.lineTo(b.x + midpoint.x - a.x, b.y + midpoint.y - a.y);
    this.ctx.moveTo(c.x, c.y);
    this.ctx.lineTo(c.x + midpoint.x - a.x, c.y + midpoint.y - a.y);
    this.ctx.stroke();
  }

  private renderGann(drawing: ChartDrawingEntity, p1: { x: number; y: number }, p2: { x: number; y: number }, isSelected: boolean) {
    this.ctx.strokeStyle = isSelected ? '#ff9800' : drawing.properties.color;
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    if (drawing.type === 'gann_fan') {
      const width = right - left;
      const height = bottom - top;
      this.ctx.beginPath();
      for (const ratio of [0.25, 0.5, 1, 2, 4]) {
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p1.x + width, p1.y + height * ratio);
      }
      this.ctx.stroke();
      return;
    }
    this.ctx.strokeRect(left, top, right - left, bottom - top);
    for (let fraction = 0.25; fraction < 1; fraction += 0.25) {
      this.ctx.beginPath();
      this.ctx.moveTo(left + (right - left) * fraction, top);
      this.ctx.lineTo(left + (right - left) * fraction, bottom);
      this.ctx.moveTo(left, top + (bottom - top) * fraction);
      this.ctx.lineTo(right, top + (bottom - top) * fraction);
      this.ctx.stroke();
    }
    if (drawing.type !== 'gann_box') {
      this.ctx.beginPath();
      this.ctx.moveTo(left, bottom);
      this.ctx.lineTo(right, top);
      this.ctx.stroke();
    }
  }

  private renderTable(p1: { x: number; y: number }, p2: { x: number; y: number }, color: string) {
    const left = Math.min(p1.x, p2.x);
    const top = Math.min(p1.y, p2.y);
    const width = Math.max(48, Math.abs(p2.x - p1.x));
    const height = Math.max(32, Math.abs(p2.y - p1.y));
    this.ctx.strokeStyle = color;
    this.ctx.strokeRect(left, top, width, height);
    this.ctx.beginPath();
    this.ctx.moveTo(left + width / 2, top);
    this.ctx.lineTo(left + width / 2, top + height);
    this.ctx.moveTo(left, top + height / 2);
    this.ctx.lineTo(left + width, top + height / 2);
    this.ctx.stroke();
  }

  private renderAnchoredVwap(drawing: ChartDrawingEntity, isSelected: boolean) {
    const startTime = Number(drawing.anchors[0].time) * 1000;
    const bars = this.marketBars.filter((bar) => Number(bar.time) >= startTime);
    if (!bars.length) return;
    let weightedPrice = 0;
    let totalVolume = 0;
    this.ctx.beginPath();
    this.ctx.strokeStyle = isSelected ? '#ff9800' : drawing.properties.color;
    let started = false;
    for (const bar of bars) {
      if (!Number.isFinite(bar.volume) || bar.volume <= 0) continue;
      const typicalPrice = (bar.high + bar.low + bar.close) / 3;
      weightedPrice += typicalPrice * bar.volume;
      totalVolume += bar.volume;
      const point = this.domainToScreen({
        time: (Number(bar.time) / 1000) as UTCTimestamp,
        price: weightedPrice / totalVolume,
      });
      if (!point) continue;
      if (!started) {
        this.ctx.moveTo(point.x, point.y);
        started = true;
      } else {
        this.ctx.lineTo(point.x, point.y);
      }
    }
    if (started) this.ctx.stroke();
  }

  private renderVolumeProfile(drawing: ChartDrawingEntity, p1: { x: number; y: number }, p2: { x: number; y: number }, isSelected: boolean) {
    const startTime = Math.min(Number(drawing.anchors[0].time), Number(drawing.anchors[1].time)) * 1000;
    const endTime = Math.max(Number(drawing.anchors[0].time), Number(drawing.anchors[1].time)) * 1000;
    const bars = this.marketBars.filter((bar) => Number(bar.time) >= startTime && Number(bar.time) <= endTime);
    if (!bars.length) return;
    const low = Math.min(...bars.map((bar) => bar.low));
    const high = Math.max(...bars.map((bar) => bar.high));
    if (high <= low) return;
    const binCount = 12;
    const bins = Array.from({ length: binCount }, () => 0);
    for (const bar of bars) {
      const index = Math.min(binCount - 1, Math.floor(((bar.close - low) / (high - low)) * binCount));
      bins[index] += Math.max(0, bar.volume);
    }
    const maxVolume = Math.max(...bins);
    if (maxVolume <= 0) return;
    const edgeX = Math.max(p1.x, p2.x);
    const maxWidth = Math.max(20, Math.min(120, Math.abs(p2.x - p1.x)));
    const binHeight = Math.max(2, Math.abs(p2.y - p1.y) / binCount);
    bins.forEach((volume, index) => {
      const width = (volume / maxVolume) * maxWidth;
      const y = Math.max(p1.y, p2.y) - (index + 1) * binHeight;
      this.ctx.fillStyle = isSelected ? 'rgba(255, 152, 0, 0.55)' : 'rgba(41, 98, 255, 0.45)';
      this.ctx.fillRect(edgeX - width, y, width, binHeight - 1);
    });
  }

  private drawAnchorHandle(x: number, y: number) {
    this.ctx.beginPath();
    this.ctx.arc(x, y, 4, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fill();
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeStyle = '#2962ff';
    this.ctx.stroke();
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.render();
  }

  public destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    this.canvas.removeEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.removeEventListener('pointerup', this.onPointerUpBound);
    this.canvas.removeEventListener('pointercancel', this.onPointerUpBound);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.draggingAnchor = null;
    this.isDrawing = false;
  }
}

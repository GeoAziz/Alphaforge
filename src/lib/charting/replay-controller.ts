import type { OHLCVBar } from '@/lib/charting/types';

export class ReplayController {
  private fullBars: OHLCVBar[];
  private cursorIndex: number;

  constructor(bars: OHLCVBar[], initialCursorIndex?: number) {
    this.fullBars = [...bars];
    if (this.fullBars.length === 0) {
      this.cursorIndex = -1;
    } else {
      const idx = initialCursorIndex ?? Math.max(0, Math.floor(this.fullBars.length * 0.75) - 1);
      this.cursorIndex = Math.min(Math.max(0, idx), this.fullBars.length - 1);
    }
  }

  public getVisibleBars(): OHLCVBar[] {
    if (this.cursorIndex < 0) return [];
    return this.fullBars.slice(0, this.cursorIndex + 1);
  }

  public getCursorIndex(): number {
    return this.cursorIndex;
  }

  public getTotalBars(): number {
    return this.fullBars.length;
  }

  public stepForward(): boolean {
    if (this.cursorIndex < this.fullBars.length - 1) {
      this.cursorIndex += 1;
      return true;
    }
    return false;
  }

  public stepBackward(): boolean {
    if (this.cursorIndex > 0) {
      this.cursorIndex -= 1;
      return true;
    }
    return false;
  }

  public jumpTo(index: number): void {
    if (this.fullBars.length === 0) return;
    this.cursorIndex = Math.min(Math.max(0, index), this.fullBars.length - 1);
  }

  public jumpToTime(timeUtcMs: number): void {
    if (!Number.isFinite(timeUtcMs) || this.fullBars.length === 0) return;
    let low = 0;
    let high = this.fullBars.length - 1;
    while (low < high) {
      const mid = Math.floor((low + high + 1) / 2);
      if (Number(this.fullBars[mid].time) <= timeUtcMs) low = mid;
      else high = mid - 1;
    }
    this.cursorIndex = Number(this.fullBars[low].time) > timeUtcMs ? 0 : low;
  }

  public getCursorTimeUtcMs(): number | null {
    return this.cursorIndex < 0 ? null : Number(this.fullBars[this.cursorIndex].time);
  }
}

import type { Rect, Vec } from './detection';

/** Grid A* over the room. Cells whose center is inside a padded solid are blocked. */
export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
  private temporary?: [number, number];

  constructor(width: number, height: number, readonly cell: number, solids: Rect[], pad: number) {
    this.cols = Math.ceil(width / cell);
    this.rows = Math.ceil(height / cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const { x, y } = this.center(c, r);
        if (solids.some((s) => x > s.x - pad && x < s.x + s.w + pad && y > s.y - pad && y < s.y + s.h + pad)) {
          this.blocked[r * this.cols + c] = 1;
        }
      }
    }
  }

  center(c: number, r: number): Vec {
    return { x: (c + 0.5) * this.cell, y: (r + 0.5) * this.cell };
  }

  cellOf(p: Vec): [number, number] {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor(p.x / this.cell)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor(p.y / this.cell)));
    return [c, r];
  }

  isFree(c: number, r: number): boolean {
    return c >= 0 && r >= 0 && c < this.cols && r < this.rows && !this.blocked[r * this.cols + c]
      && !(this.temporary && Math.abs(c - this.temporary[0]) <= 1 && Math.abs(r - this.temporary[1]) <= 1);
  }

  blockAt(point?: Vec) { this.temporary = point && this.cellOf(point); }

  /** Closest free cell by expanding rings. */
  nearestFree(c: number, r: number): [number, number] | null {
    if (this.isFree(c, r)) return [c, r];
    for (let k = 1; k < 12; k++) {
      for (let dr = -k; dr <= k; dr++) {
        for (let dc = -k; dc <= k; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) === k && this.isFree(c + dc, r + dr)) return [c + dc, r + dr];
        }
      }
    }
    return null;
  }

  /** World-space waypoints from `from` to `to` (excluding start), or null if unreachable. */
  findPath(from: Vec, to: Vec): Vec[] | null {
    const s = this.nearestFree(...this.cellOf(from));
    const g = this.nearestFree(...this.cellOf(to));
    if (!s || !g) return null;
    const idx = (c: number, r: number) => r * this.cols + c;
    const start = idx(s[0], s[1]), goal = idx(g[0], g[1]);
    const n = this.cols * this.rows;
    const gScore = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const h = (i: number) => {
      const dx = Math.abs((i % this.cols) - g[0]), dy = Math.abs(Math.floor(i / this.cols) - g[1]);
      return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    gScore[start] = 0;
    const open: number[] = [start];
    const f = new Float32Array(n).fill(Infinity);
    f[start] = h(start);

    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goal) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cc = cur % this.cols, cr = Math.floor(cur / this.cols);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dc && !dr) continue;
          const nc = cc + dc, nr = cr + dr;
          if (!this.isFree(nc, nr)) continue;
          if (dc && dr && (!this.isFree(cc + dc, cr) || !this.isFree(cc, cr + dr))) continue; // no corner cutting
          const ni = idx(nc, nr);
          const cost = gScore[cur] + (dc && dr ? Math.SQRT2 : 1);
          if (cost < gScore[ni]) {
            gScore[ni] = cost;
            came[ni] = cur;
            f[ni] = cost + h(ni);
            open.push(ni);
          }
        }
      }
    }
    if (start !== goal && came[goal] === -1) return null;

    const out: Vec[] = [];
    for (let i = goal; i !== start; i = came[i]) out.push(this.center(i % this.cols, Math.floor(i / this.cols)));
    out.reverse();
    const [tc, tr] = this.cellOf(to);
    if (this.isFree(tc, tr)) out.push({ x: to.x, y: to.y });
    return out;
  }
}

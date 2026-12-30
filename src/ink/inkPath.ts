// 真正的变宽手绘铅笔/墨水笔触引擎（完整移植自 family-menu/app/lib/ink/ink_line.dart + ink_shape.dart）
// 不再使用均匀等宽的 SVG stroke，而是为每一笔计算左右边缘，生成「起笔收笔细、右下吃墨重、左上轻、带手颤与首尾交叠」的闭合多边形来填充。

export interface Point {
  x: number;
  y: number;
}

/** 二维平滑梯度噪点（对齐 family-menu 的 InkNoise） */
class InkNoise {
  private p = new Uint8Array(256);
  private gx = new Float64Array(512);
  private gy = new Float64Array(512);

  constructor(seed: number) {
    let s = (Math.abs(Math.floor(seed)) * 7919 + 13) >>> 0;
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 256; i += 1) this.p[i] = i;
    for (let i = 255; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      const t = this.p[i];
      this.p[i] = this.p[j];
      this.p[j] = t;
    }
    for (let i = 0; i < 512; i += 1) {
      const a = next() * Math.PI * 2;
      this.gx[i] = Math.cos(a);
      this.gy[i] = Math.sin(a);
    }
  }

  at(ch: number, x: number, y: number): number {
    const xx = x + 4096;
    const yy = y + 4096;
    const xi = Math.floor(xx);
    const yi = Math.floor(yy);
    const fx = xx - xi;
    const fy = yy - yi;

    const dot = (i: number, j: number, rx: number, ry: number) => {
      const k = this.p[(this.p[i & 255] + j) & 255] + (ch & 1) * 256;
      return this.gx[k] * rx + this.gy[k] * ry;
    };

    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = dot(xi, yi, fx, fy) * (1 - u) + dot(xi + 1, yi, fx - 1, fy) * u;
    const b =
      dot(xi, yi + 1, fx, fy - 1) * (1 - u) +
      dot(xi + 1, yi + 1, fx - 1, fy - 1) * u;
    return a * (1 - v) + b * v;
  }
}

const noisePool = new Map<number, InkNoise>();
function getNoise(seed: number): InkNoise {
  const key = Math.abs(Math.floor(seed)) % 128;
  let n = noisePool.get(key);
  if (!n) {
    n = new InkNoise(key + 1);
    noisePool.set(key, n);
  }
  return n;
}

function seededRand(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fmt(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

export function hashSeed(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 9973;
  }
  return h;
}

function resample(pts: Point[], step = 4): Point[] {
  if (pts.length < 2) return pts;
  const out: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.round(dist / step));
    for (let k = 1; k <= n; k += 1) {
      const t = k / n;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function polygonToSvg(left: Point[], right: Point[]): string {
  if (left.length < 2) return '';
  const parts: string[] = [`M${fmt(left[0].x)} ${fmt(left[0].y)}`];
  for (let i = 1; i < left.length; i += 1) {
    parts.push(`L${fmt(left[i].x)} ${fmt(left[i].y)}`);
  }
  for (let i = right.length - 1; i >= 0; i -= 1) {
    parts.push(`L${fmt(right[i].x)} ${fmt(right[i].y)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function pointsToClosedSvg(pts: Point[]): string {
  if (pts.length < 2) return '';
  return (
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`)
      .join(' ') + ' Z'
  );
}

/**
 * 变宽铅笔/钢笔单笔画：起笔收笔细、中段饱满、边缘随手颤与纸纹粗细不均。
 * 返回闭合填充路径（用 fill 画，不用 stroke）。
 */
export function buildPenStrokePath(
  pts: Point[],
  width = 2.1,
  seed = 1,
  options?: { head?: number; tail?: number; wobble?: number; step?: number }
): string {
  const q = resample(pts, options?.step ?? 4);
  if (q.length < 2) return '';
  const noise = getNoise(seed);
  const head = options?.head ?? 0.36;
  const tail = options?.tail ?? 0.28;
  const wobble = options?.wobble ?? 0.85;
  const left: Point[] = [];
  const right: Point[] = [];

  for (let i = 0; i < q.length; i += 1) {
    const prev = q[Math.max(0, i - 1)];
    const next = q[Math.min(q.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.max(1e-5, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;

    const t = i / (q.length - 1);
    const taper = Math.pow(Math.sin(t * Math.PI), 0.5);
    const endMin = t < 0.5 ? head : tail;

    const ox = q[i].x + noise.at(0, q[i].x * 0.024, q[i].y * 0.024 + seed) * wobble;
    const oy = q[i].y + noise.at(1, q[i].x * 0.024, q[i].y * 0.024 + seed) * wobble;

    const grain = 1 + 0.44 * noise.at(0, q[i].x * 0.09 + 7, q[i].y * 0.09);
    const half = Math.max(0.28, (width * (endMin + (1 - endMin) * taper) * grain) / 2);

    left.push({ x: ox + nx * half, y: oy + ny * half });
    right.push({ x: ox - nx * half, y: oy - ny * half });
  }

  return polygonToSvg(left, right);
}

/**
 * 带受光轻重的闭合框变宽笔触（对齐 family-menu 的 inkSwell）：
 * 光从左上方来，右边和下边吃墨重（明显更粗），左上角轻盈（更细），起笔收笔收尖，带铅笔纸面颗粒起伏。
 */
export function buildInkSwellPath(
  pts: Point[],
  width = 2.1,
  seed = 1,
  options?: { head?: number; tail?: number; variance?: number; part?: number }
): string {
  const q = resample(pts, 4);
  if (q.length < 2) return '';
  const part = options?.part ?? 1;
  const count = Math.max(2, Math.min(q.length, Math.round(q.length * part)));
  const noise = getNoise(seed);
  const head = options?.head ?? 0.34;
  const tail = options?.tail ?? 0.26;
  const variance = options?.variance ?? 0.52;

  const litX = 0.62;
  const litY = 0.78;
  let press = 0;
  const left: Point[] = [];
  const right: Point[] = [];

  const ease = (t: number, minVal: number) => {
    if (t >= 1) return 1;
    return minVal + (1 - minVal) * t * t * (3 - 2 * t);
  };

  for (let i = 0; i < count; i += 1) {
    const prev = q[Math.max(0, i - 1)];
    const next = q[Math.min(q.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.max(1e-5, Math.hypot(dx, dy));
    // 顺时针路径的外法线
    const outX = dy / len;
    const outY = -dx / len;
    const k = outX * litX + outY * litY;
    press = i === 0 ? k : press + (k - press) * 0.18;

    const e =
      ease((i * 4) / 28, head) * ease(((count - 1 - i) * 4) / 32, tail);
    const rough = 0.62 * noise.at(0, i * 0.085, seed * 0.9);
    const half = Math.max(
      0.28,
      (width / 2) * (1 + variance * press + rough) * e
    );

    // 轻微铅笔微颤偏移
    const jx = noise.at(0, q[i].x * 0.03, q[i].y * 0.03 + seed) * 0.45;
    const jy = noise.at(1, q[i].x * 0.03, q[i].y * 0.03 + seed) * 0.45;
    const cx = q[i].x + jx;
    const cy = q[i].y + jy;

    left.push({ x: cx + outX * half, y: cy + outY * half });
    right.push({ x: cx - outX * half, y: cy - outY * half });
  }

  return polygonToSvg(left, right);
}

/** 沿着圆角框生成有机手绘点集（四角大小不一，边线微微起伏） */
export function buildInkRingPoints(
  width: number,
  height: number,
  radius = 14,
  seed = 1,
  bow = 1.9,
  inset = 3
): Point[] {
  const w = Math.max(10, width - inset * 2);
  const h = Math.max(10, height - inset * 2);
  const x0 = inset;
  const y0 = inset;
  const rnd = seededRand(seed * 131 + 7);
  const m = Math.min(w, h) / 2;
  const j = (k: number) => (rnd() * 2 - 1) * k;

  const rr = [0, 1, 2, 3].map(() =>
    Math.min(m, Math.max(3, radius * (0.78 + rnd() * 0.44)))
  );

  const corners: Point[] = [
    { x: x0 + j(bow * 0.75), y: y0 + j(bow * 0.75) },
    { x: x0 + w + j(bow * 0.75), y: y0 + j(bow * 0.75) },
    { x: x0 + w + j(bow * 0.75), y: y0 + h + j(bow * 0.75) },
    { x: x0 + j(bow * 0.75), y: y0 + h + j(bow * 0.75) },
  ];

  const pts: Point[] = [];
  const pushEdge = (a: Point, b: Point, steps: number) => {
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  };
  const pushCorner = (idx: number, a0: number) => {
    const r = rr[idx];
    const cx = corners[idx].x + (idx === 0 || idx === 3 ? r : -r);
    const cy = corners[idx].y + (idx < 2 ? r : -r);
    for (let k = 0; k <= 4; k += 1) {
      const a = a0 + (Math.PI / 2) * (k / 4);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };

  const start: Point = {
    x: corners[0].x + rr[0] + (w - rr[0] - rr[1]) * (0.06 + rnd() * 0.14),
    y: corners[0].y,
  };
  pts.push(start);
  pushEdge(start, { x: corners[1].x - rr[1], y: corners[1].y }, 6);
  pushCorner(1, -Math.PI / 2);
  pushEdge(
    { x: corners[1].x, y: corners[1].y + rr[1] },
    { x: corners[2].x, y: corners[2].y - rr[2] },
    5
  );
  pushCorner(2, 0);
  pushEdge(
    { x: corners[2].x - rr[2], y: corners[2].y },
    { x: corners[3].x + rr[3], y: corners[3].y },
    6
  );
  pushCorner(3, Math.PI / 2);
  pushEdge(
    { x: corners[3].x, y: corners[3].y - rr[3] },
    { x: corners[0].x, y: corners[0].y + rr[0] },
    5
  );
  pushCorner(0, Math.PI);
  pushEdge({ x: corners[0].x + rr[0], y: corners[0].y }, start, 2);

  const cx = x0 + w / 2;
  const cy = y0 + h / 2;
  const noise = getNoise(seed);
  const k = ((w + h) * 2) / (2 * Math.PI * 58);

  return pts.map((pt, i) => {
    const a = (2 * Math.PI * i) / pts.length;
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const len = Math.max(1e-4, Math.hypot(dx, dy));
    const push =
      bow * 1.45 * noise.at(0, Math.cos(a) * k + 3, Math.sin(a) * k + seed * 1.7);
    return {
      x: pt.x + (dx / len) * push,
      y: pt.y + (dy / len) * push,
    };
  });
}

/** 首尾微微交叠飘出的一圈，像真的拿铅笔随手圈过去（对齐 family-menu 的 _over） */
function overlapRing(ring: Point[], seed: number, cx: number, cy: number): Point[] {
  const n = ring.length;
  const extra = Math.max(2, Math.round(n * 0.055));
  if (seed % 3 === 1) {
    return ring.slice(0, Math.max(3, n - 1));
  }
  const tail: Point[] = [];
  for (let i = 1; i <= extra; i += 1) {
    const p = ring[i % n];
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.max(1, Math.hypot(dx, dy));
    const drift = (2.8 * i) / extra;
    tail.push({ x: p.x + (dx / len) * drift, y: p.y + (dy / len) * drift });
  }
  return [...ring, ...tail];
}

/** 徒手画圆的点集 */
export function buildInkDiscPoints(
  size: number,
  seed = 1,
  bow = 1.8,
  inset = 3
): Point[] {
  const r = Math.max(4, size / 2 - inset);
  const cx = size / 2;
  const cy = size / 2;
  const noise = getNoise(seed);
  const steps = 28;
  const a0 = -2.3 + (seed % 7) * 0.14;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + (Math.PI * 2 * i) / steps;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const g = bow * 1.45 * noise.at(0, c * 0.9 + seed * 1.7, s * 0.9 + 4);
    pts.push({
      x: cx + c * (r + g),
      y: cy + s * (r + g * 0.85),
    });
  }
  return pts;
}

/** 色块填充路径（带微弱剪纸纸毛） */
export function buildInkRingPath(
  width: number,
  height: number,
  radius = 14,
  seed = 1,
  bow = 1.8,
  inset = 3
): string {
  const ring = buildInkRingPoints(width, height, radius, seed, bow, inset);
  const noise = getNoise(seed + 3);
  const roughPts = ring.map((p, i) => ({
    x: p.x + noise.at(0, i * 0.65, 1) * 0.9,
    y: p.y + noise.at(1, i * 0.65, 5) * 0.9,
  }));
  return pointsToClosedSvg(roughPts);
}

/** 真正粗细不均的铅笔/墨线外框填充路径（用于 InkBox 边框） */
export function buildInkBoxBorderPath(
  width: number,
  height: number,
  strokeWidth = 2.0,
  radius = 14,
  seed = 1,
  bow = 1.8,
  inset = 3
): string {
  const ring = buildInkRingPoints(width, height, radius, seed, bow, inset);
  const over = overlapRing(ring, seed, width / 2, height / 2);
  return buildInkSwellPath(over, strokeWidth, seed, { variance: 0.54 });
}

/** 徒手画圆填充路径 */
export function buildInkDiscPath(
  size: number,
  seed = 1,
  bow = 1.8,
  inset = 3
): string {
  return pointsToClosedSvg(buildInkDiscPoints(size, seed, bow, inset));
}

/** 真正粗细不均的手绘圆框填充路径 */
export function buildInkDiscBorderPath(
  size: number,
  strokeWidth = 2.0,
  seed = 1,
  bow = 1.8,
  inset = 3
): string {
  const ring = buildInkDiscPoints(size, seed, bow, inset);
  const over = overlapRing(ring, seed, size / 2, size / 2);
  return buildInkSwellPath(over, strokeWidth, seed, { variance: 0.5 });
}

/** 一刷子颜料底：左边钝头，右边刷毛，适合主按钮和进度条填充 */
export function buildInkBrushPath(
  width: number,
  height: number,
  seed = 1
): string {
  const w = Math.max(16, width);
  const h = Math.max(10, height);
  const noise = getNoise(seed);
  const rnd = seededRand(seed * 97 + 5);
  const l = 4.5 + rnd() * 2.5;
  const edge = (x: number, ch: number) =>
    noise.at(ch, x * 0.02 + 2, seed * 1.3) * 3.1 +
    noise.at(ch, x * 0.2, seed * 2.1) * 0.85;

  const cmds: string[] = [];
  cmds.push(`M${fmt(l)} ${fmt(1.8 + edge(0, 0))}`);
  for (let x = l + 6; x < w - 9; x += 6) {
    cmds.push(`L${fmt(x)} ${fmt(1.5 + edge(x, 0))}`);
  }

  const bristles = 6;
  let y = 1.5 + edge(w, 0);
  const dy = (h - 3) / bristles;
  for (let i = 0; i < bristles; i += 1) {
    const tip = w - 1 - rnd() * 2.4 + (i % 2 === 0 ? 0.9 : -0.7);
    const gap = w - 3.5 - rnd() * 4.2;
    cmds.push(`L${fmt(tip)} ${fmt(y + dy * 0.3)}`);
    cmds.push(`L${fmt(tip - 0.9)} ${fmt(y + dy * 0.62)}`);
    if (i < bristles - 1) cmds.push(`L${fmt(gap)} ${fmt(y + dy * 0.92)}`);
    y += dy;
  }

  for (let x = w - 9; x > l + 4; x -= 6) {
    cmds.push(`L${fmt(x)} ${fmt(h - 1.6 + edge(x, 1))}`);
  }
  cmds.push(`L${fmt(l * 0.7)} ${fmt(h - 2.5)}`);
  cmds.push(`L${fmt(1 + rnd() * 1.8)} ${fmt(h * 0.7)}`);
  cmds.push(`L${fmt(2.5 + rnd() * 1.8)} ${fmt(h * 0.48)}`);
  cmds.push(`L${fmt(0.6 + rnd() * 1.5)} ${fmt(h * 0.25)}`);
  cmds.push('Z');
  return cmds.join(' ');
}

/** 变宽手绘细分割线（两头尖、中间略重、自然弯曲） */
export function buildInkRulePath(width: number, seed = 1): string {
  const w = Math.max(16, width);
  const noise = getNoise(seed);
  const a = 2 + Math.abs(noise.at(0, seed * 0.7, 2)) * 4;
  const b = w - 2 - Math.abs(noise.at(1, seed * 0.7, 2)) * 10;
  const tilt = noise.at(0, 3, seed * 0.9) * 1.6;
  const pts: Point[] = [];
  for (let x = a; x < b; x += 8) {
    const t = (x - a) / Math.max(1, b - a);
    pts.push({
      x,
      y: 3.5 - tilt + 2 * tilt * t + noise.at(1, x * 0.014, seed * 1.3) * 1.4,
    });
  }
  pts.push({ x: b, y: 3.5 + tilt });
  return buildPenStrokePath(pts, 1.55, seed, { head: 0.3, tail: 0.2, wobble: 0.5 });
}

/** 标签底下一笔手画的赤陶变宽短线 */
export function buildInkUnderPath(width: number, seed = 1): string {
  const w = Math.max(14, width);
  const pts: Point[] = [
    { x: 2, y: 4.2 },
    { x: w * 0.5, y: 3.1 },
    { x: w - 2, y: 3.9 },
  ];
  return buildPenStrokePath(pts, 3.3, seed, { head: 0.45, tail: 0.32, wobble: 0.55 });
}

/** 选中标签外面的赤陶变宽手绘圈（首尾错开） */
export function buildInkLoopPath(
  width: number,
  height: number,
  seed = 1
): string {
  const ring = buildInkRingPoints(
    width,
    height,
    Math.min(18, height / 2),
    seed,
    1.7,
    2
  );
  const over = overlapRing(ring, seed + 2, width / 2, height / 2);
  return buildInkSwellPath(over, 2.35, seed + 4, {
    head: 0.35,
    tail: 0.25,
    variance: 0.48,
  });
}

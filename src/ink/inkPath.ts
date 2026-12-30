// 程序化手绘墨线路径生成器（致敬 family-menu 的手绘纸墨引擎）
// 每一条边、每一个角都带一点轻微的呼吸感与笔触起伏，换 seed 就像重画一遍。

export interface Point {
  x: number;
  y: number;
}

function seededRand(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothWave(t: number, seed: number): number {
  const s = seed * 1.37;
  return (
    Math.sin(t * 2.1 + s) * 0.55 +
    Math.cos(t * 4.7 - s * 1.9) * 0.3 +
    Math.sin(t * 8.3 + s * 0.7) * 0.15
  );
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

export function hashSeed(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 9973;
  }
  return h;
}

/** 沿着圆角框走一圈的手绘点，四角半径略有差异，边线微微鼓凹 */
export function buildInkRingPath(
  width: number,
  height: number,
  radius = 14,
  seed = 1,
  bow = 1.4,
  inset = 2
): string {
  const w = Math.max(8, width - inset * 2);
  const h = Math.max(8, height - inset * 2);
  const x0 = inset;
  const y0 = inset;
  const rnd = seededRand(seed * 131 + 7);
  const m = Math.min(w, h) / 2;
  const j = (k: number) => (rnd() * 2 - 1) * k;

  const rr = [0, 1, 2, 3].map(() =>
    Math.min(m, Math.max(3, radius * (0.84 + rnd() * 0.34)))
  );

  const corners: Point[] = [
    { x: x0 + j(bow * 0.55), y: y0 + j(bow * 0.55) },
    { x: x0 + w + j(bow * 0.55), y: y0 + j(bow * 0.55) },
    { x: x0 + w + j(bow * 0.55), y: y0 + h + j(bow * 0.55) },
    { x: x0 + j(bow * 0.55), y: y0 + h + j(bow * 0.55) },
  ];

  const pts: Point[] = [];
  const pushEdge = (a: Point, b: Point, steps: number) => {
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      pts.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }
  };

  const pushCorner = (idx: number, a0: number) => {
    const r = rr[idx];
    const cx = corners[idx].x + (idx === 0 || idx === 3 ? r : -r);
    const cy = corners[idx].y + (idx < 2 ? r : -r);
    const steps = 4;
    for (let k = 0; k <= steps; k += 1) {
      const a = a0 + (Math.PI / 2) * (k / steps);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };

  const start: Point = {
    x: corners[0].x + rr[0] + (w - rr[0] - rr[1]) * (0.08 + rnd() * 0.1),
    y: corners[0].y,
  };
  pts.push(start);
  pushEdge(start, { x: corners[1].x - rr[1], y: corners[1].y }, 5);
  pushCorner(1, -Math.PI / 2);
  pushEdge(
    { x: corners[1].x, y: corners[1].y + rr[1] },
    { x: corners[2].x, y: corners[2].y - rr[2] },
    4
  );
  pushCorner(2, 0);
  pushEdge(
    { x: corners[2].x - rr[2], y: corners[2].y },
    { x: corners[3].x + rr[3], y: corners[3].y },
    5
  );
  pushCorner(3, Math.PI / 2);
  pushEdge(
    { x: corners[3].x, y: corners[3].y - rr[3] },
    { x: corners[0].x, y: corners[0].y + rr[0] },
    4
  );
  pushCorner(0, Math.PI);
  pushEdge({ x: corners[0].x + rr[0], y: corners[0].y }, start, 2);

  const cx = x0 + w / 2;
  const cy = y0 + h / 2;
  const warped = pts.map((pt, i) => {
    const t = (i / pts.length) * Math.PI * 2;
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const len = Math.max(1e-4, Math.hypot(dx, dy));
    const offset = bow * 0.85 * smoothWave(t, seed);
    return {
      x: pt.x + (dx / len) * offset,
      y: pt.y + (dy / len) * offset,
    };
  });

  return warped
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`)
    .join(' ') + ' Z';
}

/** 徒手画的一个圆：不太规整，带一点颜料晕染与落笔感 */
export function buildInkDiscPath(
  size: number,
  seed = 1,
  bow = 1.6,
  inset = 2.5
): string {
  const r = Math.max(4, size / 2 - inset);
  const cx = size / 2;
  const cy = size / 2;
  const steps = 28;
  const a0 = -2.3 + (seed % 7) * 0.14;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + (Math.PI * 2 * i) / steps;
    const wobble = bow * 0.9 * smoothWave(a, seed);
    pts.push({
      x: cx + Math.cos(a) * (r + wobble),
      y: cy + Math.sin(a) * (r + wobble * 0.85),
    });
  }
  return (
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`).join(' ') +
    ' Z'
  );
}

/** 一刷子颜料底：左边钝头起笔，右边略带刷毛，适合主按钮和进度条填充 */
export function buildInkBrushPath(
  width: number,
  height: number,
  seed = 1
): string {
  const w = Math.max(16, width);
  const h = Math.max(10, height);
  const rnd = seededRand(seed * 97 + 5);
  const l = 4 + rnd() * 2.5;
  const edge = (x: number, phase: number) =>
    smoothWave(x * 0.03 + phase, seed) * 1.4;

  const cmds: string[] = [];
  cmds.push(`M${fmt(l)} ${fmt(1.8 + edge(0, 0))}`);
  for (let x = l + 8; x < w - 8; x += 8) {
    cmds.push(`L${fmt(x)} ${fmt(1.6 + edge(x, 0))}`);
  }

  // 右侧轻微刷毛感
  const bristles = 5;
  let y = 1.6 + edge(w, 0);
  const dy = (h - 3.2) / bristles;
  for (let i = 0; i < bristles; i += 1) {
    const tip = w - 1 - rnd() * 2.6 + (i % 2 === 0 ? 0.8 : -0.6);
    const notch = w - 3.2 - rnd() * 3.2;
    cmds.push(`L${fmt(tip)} ${fmt(y + dy * 0.32)}`);
    cmds.push(`L${fmt(tip - 0.8)} ${fmt(y + dy * 0.65)}`);
    if (i < bristles - 1) {
      cmds.push(`L${fmt(notch)} ${fmt(y + dy * 0.92)}`);
    }
    y += dy;
  }

  for (let x = w - 8; x > l + 4; x -= 8) {
    cmds.push(`L${fmt(x)} ${fmt(h - 1.8 + edge(x, 2))}`);
  }

  cmds.push(`L${fmt(l * 0.7)} ${fmt(h - 2.4)}`);
  cmds.push(`L${fmt(1.2 + rnd() * 1.8)} ${fmt(h * 0.68)}`);
  cmds.push(`L${fmt(2.5 + rnd() * 1.6)} ${fmt(h * 0.46)}`);
  cmds.push(`L${fmt(0.9 + rnd() * 1.5)} ${fmt(h * 0.24)}`);
  cmds.push('Z');
  return cmds.join(' ');
}

/** 一道手画的细分割线，微微起伏不僵直 */
export function buildInkRulePath(width: number, seed = 1): string {
  const w = Math.max(12, width);
  const steps = Math.max(6, Math.min(20, Math.round(w / 22)));
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = t * w;
    const y = 3 + smoothWave(t * 4.5, seed) * 0.95;
    pts.push({ x, y });
  }
  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`)
    .join(' ');
}

/** 标签底下一笔手画的赤陶短线 */
export function buildInkUnderPath(width: number, seed = 1): string {
  const w = Math.max(16, width);
  const midY = 3.5 + smoothWave(1.2, seed) * 0.8;
  return `M2 ${fmt(4.2)} Q${fmt(w * 0.5)} ${fmt(midY - 1.1)} ${fmt(w - 2)} ${fmt(3.8)}`;
}

/** 选中的标签外面随手用橙笔圈一圈（起尾略微交错） */
export function buildInkLoopPath(
  width: number,
  height: number,
  seed = 1
): string {
  const base = buildInkRingPath(width, height, Math.min(18, height / 2), seed, 1.5, 1.5);
  return base.replace(/ Z$/, '');
}

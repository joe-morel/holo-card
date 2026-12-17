// Each face is drawn twice: a color pass and a foil mask pass.
// Mask channels: R = foil, G = gold metal, B = glitter density.

export const ART = { width: 1000, height: 1400, radius: 50 } as const;

export type Ctx = CanvasRenderingContext2D;
export type Pass = 'color' | 'mask';

export const FONT_DISPLAY = '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif';
export const FONT_TEXT = '"Saira Semi Condensed", "Arial Narrow", sans-serif';

export const MASK = {
  gold: 'rgb(255,255,60)',
  frame: 'rgb(255,255,110)',
  photo: 'rgb(255,0,230)',
  panel: 'rgb(18,0,0)',
  name: 'rgb(200,0,40)',
  statValue: 'rgb(120,0,0)',
  bodyText: 'rgb(10,0,0)',
  backGround: 'rgb(110,0,170)',
  guilloche: 'rgb(255,255,90)',
  shield: 'rgb(30,0,0)',
  emblemText: 'rgb(200,0,0)',
} as const;

export const inkFor = (pass: Pass) => <A, B>(color: A, mask: B): A | B => (pass === 'mask' ? mask : color);

export function setLetterSpacing(c: Ctx, px: number) {
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;
}

export function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number, newPath = true) {
  if (newPath) c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const GOLD_STOPS = [
  ['#7a4c0c', 0],
  ['#f7d774', 0.18],
  ['#b8862b', 0.34],
  ['#fff3c2', 0.5],
  ['#a8741f', 0.66],
  ['#f3cd62', 0.82],
  ['#7a4c0c', 1],
] as const;

export function goldGradient(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const gradient = c.createLinearGradient(x0, y0, x1, y1);
  for (const [color, offset] of GOLD_STOPS) gradient.addColorStop(offset, color);
  return gradient;
}

// If even the minimum size does not fit, returns a factor to squeeze the text horizontally.
function fitFont(c: Ctx, text: string, weight: number, family: string, size: number, maxW: number, min: number) {
  let current = size;
  c.font = `${weight} ${current}px ${family}`;
  while (c.measureText(text).width > maxW && current > min) {
    current -= 1;
    c.font = `${weight} ${current}px ${family}`;
  }
  const width = c.measureText(text).width;
  return width > maxW ? maxW / width : 1;
}

interface LineStyle {
  weight: number;
  family: string;
  size: number;
  align?: CanvasTextAlign;
  min?: number;
}

export function drawLine(c: Ctx, text: string, x: number, cy: number, maxW: number, style: LineStyle) {
  const { weight, family, size, align = 'left', min = size * 0.55 } = style;
  const squeeze = fitFont(c, text, weight, family, size, maxW, min);
  const metrics = c.measureText(text);
  const y = cy + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  c.save();
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.translate(x, y);
  c.scale(squeeze, 1);
  c.fillText(text, 0, 0);
  c.restore();
}

export function wrapText(c: Ctx, text: string, maxW: number) {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (c.measureText(candidate).width > maxW && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function starPath(c: Ctx, x: number, y: number, r: number, innerRatio = 0.45) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? r * innerRatio : r;
    c.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  c.closePath();
}

// Covers the whole canvas, corners included: the 3D geometry cuts the rounded shape,
// so the photo or a transparent edge never shows at the corners.
export function drawFrame(c: Ctx, pass: Pass, inset = 34) {
  const { width: W, height: H, radius } = ART;
  const ink = inkFor(pass);
  const innerRadius = radius - inset * 0.55;

  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  roundRect(c, inset, inset, W - 2 * inset, H - 2 * inset, innerRadius, false);
  c.fillStyle = ink(goldGradient(c, 0, 0, W, H), MASK.frame);
  c.fill('evenodd');
  if (pass === 'color') {
    c.clip('evenodd');
    c.lineWidth = 2;
    for (let i = -H; i < W + H; i += 7) {
      c.strokeStyle = i % 14 ? 'rgba(255,255,255,.13)' : 'rgba(60,30,0,.16)';
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i - H, H);
      c.stroke();
    }
  }
  c.restore();

  c.save();
  roundRect(c, inset, inset, W - 2 * inset, H - 2 * inset, innerRadius);
  c.lineWidth = 5;
  c.strokeStyle = ink('#3a2304', MASK.gold);
  c.stroke();
  roundRect(c, inset + 6, inset + 6, W - 2 * inset - 12, H - 2 * inset - 12, innerRadius - 5);
  c.lineWidth = 2;
  c.strokeStyle = ink('rgba(255,236,170,.7)', MASK.gold);
  c.stroke();
  roundRect(c, 6, 6, W - 12, H - 12, radius - 6);
  c.lineWidth = 2;
  c.strokeStyle = ink('rgba(80,45,0,.45)', MASK.gold);
  c.stroke();
  c.restore();
}

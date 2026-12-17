import type { CardData } from '../types';
import { drawChileFlag } from './flag';
import {
  ART,
  FONT_DISPLAY,
  FONT_TEXT,
  MASK,
  drawFrame,
  drawLine,
  goldGradient,
  inkFor,
  roundRect,
  setLetterSpacing,
  starPath,
  wrapText,
  type Ctx,
  type Pass,
} from './primitives';

const { width: W, height: H } = ART;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const NAME_PLATE: Rect = { x: 58, y: 58, w: W - 116, h: 112 };
const INFO_PANEL: Rect = { x: 58, y: 1028, w: W - 116, h: 314 };
const NAME_PLATE_FILL = ['rgba(16,36,82,.9)', 'rgba(4,10,28,.93)'] as const;
const INFO_PANEL_FILL = ['rgba(10,24,58,.88)', 'rgba(3,8,22,.94)'] as const;
const MEDAL = { radius: 40, offsetFromRight: 58 };
const MAX_STARS = 12;
const FLAG_WIDTH = 44;
const FLAG_GAP = 14;
const MAX_TEXT_LINES = 4;

export function drawFront(c: Ctx, pass: Pass, data: CardData) {
  c.clearRect(0, 0, W, H);
  setLetterSpacing(c, 0);

  drawPhotoWash(c, pass);
  drawFrame(c, pass);
  drawNamePlate(c, pass, data);
  drawStars(c, pass, data.stars);
  drawInfoPanel(c, pass, data);
  drawEditionLegend(c, pass);
}

// The shader paints the photo. Only the gradients that darken its edges are drawn here.
function drawPhotoWash(c: Ctx, pass: Pass) {
  if (pass === 'mask') {
    roundRect(c, 34, 34, W - 68, H - 68, 28);
    c.fillStyle = MASK.photo;
    c.fill();
    return;
  }
  const top = c.createLinearGradient(0, 34, 0, 330);
  top.addColorStop(0, 'rgba(3,8,22,.55)');
  top.addColorStop(1, 'rgba(3,8,22,0)');
  c.fillStyle = top;
  c.fillRect(34, 34, W - 68, 300);

  const bottom = c.createLinearGradient(0, 860, 0, 1100);
  bottom.addColorStop(0, 'rgba(3,8,22,0)');
  bottom.addColorStop(1, 'rgba(3,8,22,.55)');
  c.fillStyle = bottom;
  c.fillRect(34, 860, W - 68, 240);
}

function drawPlate(c: Ctx, pass: Pass, { x, y, w, h }: Rect, [top, bottom]: readonly [string, string]) {
  roundRect(c, x, y, w, h, 20);
  if (pass === 'mask') {
    c.fillStyle = MASK.panel;
  } else {
    const fill = c.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    c.fillStyle = fill;
  }
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = inkFor(pass)(goldGradient(c, x, y, x + w, y + h), MASK.gold);
  c.stroke();
}

function drawNamePlate(c: Ctx, pass: Pass, { name, num }: CardData) {
  const ink = inkFor(pass);
  const { x, y, w, h } = NAME_PLATE;

  drawPlate(c, pass, NAME_PLATE, NAME_PLATE_FILL);

  const mx = x + w - MEDAL.offsetFromRight;
  const my = y + h / 2;
  const mr = MEDAL.radius;
  c.beginPath();
  c.arc(mx, my, mr, 0, Math.PI * 2);
  c.fillStyle = ink(goldGradient(c, mx - mr, my - mr, mx + mr, my + mr), MASK.gold);
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = ink('#3a2304', MASK.gold);
  c.stroke();
  c.fillStyle = ink('#0b1630', MASK.gold);
  drawLine(c, num, mx, my, 58, { weight: 900, family: FONT_DISPLAY, size: 56, align: 'center' });

  const nameMaxWidth = mx - mr - 22 - (x + 26);
  if (pass === 'color') {
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
  }
  c.fillStyle = ink('#ffffff', MASK.name);
  setLetterSpacing(c, 1);
  drawLine(c, name.toUpperCase(), x + 26, y + h / 2 + 2, nameMaxWidth, {
    weight: 900,
    family: FONT_DISPLAY,
    size: 82,
    min: 44,
  });
  setLetterSpacing(c, 0);
  c.shadowColor = 'transparent';
  c.shadowOffsetY = 0;
}

function drawStars(c: Ctx, pass: Pass, stars: number) {
  const ink = inkFor(pass);
  const { x, y, w, h } = NAME_PLATE;
  const count = Math.max(1, Math.min(MAX_STARS, stars | 0));

  for (let i = 0; i < count; i++) {
    const sx = x + w - 22 - i * 44;
    const sy = y + h + 38;
    starPath(c, sx, sy, 18);
    if (pass === 'color') {
      c.shadowColor = 'rgba(0,0,0,.55)';
      c.shadowBlur = 6;
    }
    c.fillStyle = ink(goldGradient(c, sx - 18, sy - 18, sx + 18, sy + 18), MASK.gold);
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 2.5;
    c.strokeStyle = ink('#3a2304', MASK.gold);
    c.stroke();
  }
}

function drawInfoPanel(c: Ctx, pass: Pass, data: CardData) {
  const ink = inkFor(pass);
  const { x, y, w } = INFO_PANEL;
  const innerX = x + 30;
  const innerW = w - 60;
  const rule = () => ink(goldGradient(c, innerX, 0, innerX + innerW, 0), MASK.gold);

  drawPlate(c, pass, INFO_PANEL, INFO_PANEL_FILL);

  c.fillStyle = ink('#f2c65a', MASK.gold);
  setLetterSpacing(c, 2.5);
  drawLine(c, data.type.toUpperCase(), innerX, y + 44, innerW, { weight: 700, family: FONT_TEXT, size: 30, min: 20 });
  setLetterSpacing(c, 0);
  c.fillStyle = rule();
  c.fillRect(innerX, y + 70, innerW, 2);

  drawBodyText(c, pass, data.text, innerX, y + 112, innerW);

  c.fillStyle = rule();
  c.fillRect(innerX, y + 252, innerW, 2);
  drawStats(c, pass, data, innerX, innerW, y + 288);
}

function drawBodyText(c: Ctx, pass: Pass, text: string, x: number, y: number, maxWidth: number) {
  c.fillStyle = inkFor(pass)('#e3e9f7', MASK.bodyText);
  let size = 31;
  let lines: string[] = [];
  for (; size >= 22; size--) {
    c.font = `500 ${size}px ${FONT_TEXT}`;
    lines = wrapText(c, text, maxWidth);
    if (lines.length <= MAX_TEXT_LINES) break;
  }
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const lineHeight = Math.round(size * 1.26);
  lines.slice(0, MAX_TEXT_LINES).forEach((line, i) => c.fillText(line, x, y + i * lineHeight));
}

function drawStats(c: Ctx, pass: Pass, data: CardData, innerX: number, innerW: number, baseline: number) {
  const ink = inkFor(pass);

  // Returns where the block ends on the left, to chain the next one.
  const stat = (label: string, value: string, right: number) => {
    c.textAlign = 'right';
    c.textBaseline = 'alphabetic';
    c.font = `800 46px ${FONT_DISPLAY}`;
    const valueWidth = Math.min(c.measureText(value).width, 150);
    c.fillStyle = ink('#ffffff', MASK.statValue);
    drawLine(c, value, right, baseline, 150, { weight: 800, family: FONT_DISPLAY, size: 46, align: 'right' });
    c.fillStyle = ink('#f2c65a', MASK.gold);
    setLetterSpacing(c, 2);
    drawLine(c, label, right - valueWidth - 10, baseline + 3, 70, { weight: 700, family: FONT_TEXT, size: 20, align: 'right' });
    setLetterSpacing(c, 0);
    c.font = `700 20px ${FONT_TEXT}`;
    return right - valueWidth - 10 - c.measureText(label).width - 34;
  };

  const defEnd = stat('DEF', data.def, innerX + innerW);
  stat('ATQ', data.atk, defEnd);

  drawChileFlag(c, pass, innerX, baseline, FLAG_WIDTH);
  c.fillStyle = ink('#8fa3cf', MASK.bodyText);
  setLetterSpacing(c, 1.5);
  drawLine(c, `SBT-0${data.num.padStart(2, '0')} · 001/100`, innerX + FLAG_WIDTH + FLAG_GAP, baseline, 250, {
    weight: 600,
    family: FONT_TEXT,
    size: 20,
  });
  setLetterSpacing(c, 0);
}

function drawEditionLegend(c: Ctx, pass: Pass) {
  c.fillStyle = inkFor(pass)('#3a2304', MASK.gold);
  setLetterSpacing(c, 3);
  drawLine(c, 'EDICIÓN HOLOGRÁFICA · COLECCIÓN PRIMERA ADULTA', W / 2, H - 17, W - 200, {
    weight: 700,
    family: FONT_TEXT,
    size: 16,
    align: 'center',
  });
  setLetterSpacing(c, 0);
}

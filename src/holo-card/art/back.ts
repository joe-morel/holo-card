import type { CardData } from '../types';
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
  type Ctx,
  type Pass,
} from './primitives';

const { width: W, height: H } = ART;

export function drawBack(c: Ctx, pass: Pass, data: CardData) {
  c.clearRect(0, 0, W, H);
  setLetterSpacing(c, 0);

  drawBackground(c, pass);
  drawGuilloche(c, pass);
  drawFrame(c, pass);
  drawShield(c, pass, data);
  drawCaptions(c, pass, data);
}

function drawBackground(c: Ctx, pass: Pass) {
  c.beginPath();
  c.rect(0, 0, W, H);
  if (pass === 'mask') {
    c.fillStyle = MASK.backGround;
  } else {
    const fill = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 820);
    fill.addColorStop(0, '#1d4f9c');
    fill.addColorStop(0.55, '#0b1f48');
    fill.addColorStop(1, '#040a1c');
    c.fillStyle = fill;
  }
  c.fill();
}

function drawGuilloche(c: Ctx, pass: Pass) {
  const ink = inkFor(pass);
  c.save();
  roundRect(c, 34, 34, W - 68, H - 68, 28);
  c.clip();
  c.translate(W / 2, H / 2);
  c.lineWidth = pass === 'mask' ? 3 : 1.6;
  for (let k = 0; k < 26; k++) {
    c.beginPath();
    const baseRadius = 140 + k * 22;
    const amplitude = 18 + k * 0.6;
    const phase = k * 0.37;
    for (let t = 0; t <= 360; t++) {
      const angle = (t * Math.PI) / 180;
      const radius = baseRadius + amplitude * Math.sin(12 * angle + phase);
      c.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 1.25);
    }
    c.strokeStyle = ink(`rgba(242,198,90,${0.42 - k * 0.012})`, MASK.guilloche);
    c.stroke();
  }
  c.restore();
}

function drawShield(c: Ctx, pass: Pass, { name, num }: CardData) {
  const ink = inkFor(pass);
  c.save();
  c.translate(W / 2, H / 2 - 30);
  c.beginPath();
  c.moveTo(0, -250);
  c.bezierCurveTo(120, -200, 190, -215, 220, -230);
  c.lineTo(220, 20);
  c.bezierCurveTo(220, 170, 110, 240, 0, 290);
  c.bezierCurveTo(-110, 240, -220, 170, -220, 20);
  c.lineTo(-220, -230);
  c.bezierCurveTo(-190, -215, -120, -200, 0, -250);
  c.closePath();
  c.fillStyle = ink('rgba(4,10,28,.9)', MASK.shield);
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = ink(goldGradient(c, -220, -250, 220, 290), MASK.gold);
  c.stroke();

  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'ST';
  c.fillStyle = ink(goldGradient(c, -150, -150, 150, 100), MASK.gold);
  drawLine(c, initials, 0, -50, 340, { weight: 900, family: FONT_DISPLAY, size: 230, align: 'center' });
  c.fillStyle = ink('#ffffff', MASK.emblemText);
  drawLine(c, num, 0, 150, 200, { weight: 900, family: FONT_DISPLAY, size: 96, align: 'center' });
  c.restore();
}

function drawCaptions(c: Ctx, pass: Pass, { name }: CardData) {
  const ink = inkFor(pass);

  c.fillStyle = ink('#f2c65a', MASK.gold);
  setLetterSpacing(c, 4);
  drawLine(c, 'COLECCIÓN · PRIMERA ADULTA', W / 2, 170, W - 220, {
    weight: 700,
    family: FONT_TEXT,
    size: 34,
    align: 'center',
  });

  setLetterSpacing(c, 1);
  c.fillStyle = ink('#ffffff', MASK.emblemText);
  drawLine(c, name.toUpperCase(), W / 2, 1200, W - 200, {
    weight: 900,
    family: FONT_DISPLAY,
    size: 92,
    align: 'center',
    min: 48,
  });

  setLetterSpacing(c, 2);
  c.fillStyle = ink('#9fb0d8', MASK.bodyText);
  drawLine(c, 'CARTA HOLOGRÁFICA · EDICIÓN 001/100', W / 2, 1262, W - 240, {
    weight: 600,
    family: FONT_TEXT,
    size: 26,
    align: 'center',
  });
  setLetterSpacing(c, 0);
}

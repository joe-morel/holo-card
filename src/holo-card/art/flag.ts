import { MASK, inkFor, starPath, type Ctx, type Pass } from './primitives';

const BLUE = '#0039A6';
const RED = '#D52B1E';
const WHITE = '#ffffff';
const FLAG_RATIO = 2 / 3;
// A regular pentagram, unlike the stars of the rating, which are fatter.
const PENTAGRAM_INNER_RATIO = 0.382;

// The blue canton is a square as tall as half the flag, with the star at its center.
export function drawChileFlag(c: Ctx, pass: Pass, x: number, cy: number, width: number) {
  const ink = inkFor(pass);
  const height = width * FLAG_RATIO;
  const half = height / 2;
  const y = cy - half;

  c.save();
  c.fillStyle = ink(WHITE, MASK.panel);
  c.fillRect(x, y, width, half);
  c.fillStyle = ink(RED, MASK.panel);
  c.fillRect(x, y + half, width, half);
  c.fillStyle = ink(BLUE, MASK.panel);
  c.fillRect(x, y, half, half);

  c.fillStyle = ink(WHITE, MASK.panel);
  starPath(c, x + half / 2, y + half / 2, half / 4, PENTAGRAM_INNER_RATIO);
  c.fill();

  c.lineWidth = 1.5;
  c.strokeStyle = ink('rgba(242,198,90,.85)', MASK.gold);
  c.strokeRect(x, y, width, height);
  c.restore();
}

// Map geometry: projects Indian city coordinates into a 600×660 SVG frame and draws route arcs.
import { CITIES } from './model.js';

export const MAP = { W: 600, H: 660, pad: 24, lon0: 68, lon1: 97.5, lat0: 6.5, lat1: 37.5 };

const toXY = (lon, lat) => ({
  x: MAP.pad + (lon - MAP.lon0) / (MAP.lon1 - MAP.lon0) * (MAP.W - 2 * MAP.pad),
  y: MAP.pad + (MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0) * (MAP.H - 2 * MAP.pad)
});

export const project = i => toXY(CITIES[i].lon, CITIES[i].lat);

// shortcut: simplified outline of India (~70 points), fine as a backdrop; swap for GeoJSON if exact borders matter
const OUTLINE = [
  [68.4, 23.6], [69.1, 22.4], [70.3, 20.9], [71.6, 20.9], [72.4, 21.6], [72.7, 21.1], [72.8, 19.0], [73.3, 16.6],
  [74.1, 14.8], [74.8, 12.9], [75.8, 11.2], [76.3, 9.9], [77.5, 8.1], [78.2, 8.9], [79.3, 10.3], [79.8, 11.9],
  [80.3, 13.1], [80.1, 15.5], [82.3, 16.6], [83.3, 17.7], [85.1, 19.3], [86.8, 20.5], [87.0, 21.5], [88.2, 21.6],
  [88.9, 21.7], [88.9, 23.2], [88.6, 24.3], [88.0, 24.7], [88.4, 25.4], [89.0, 26.2], [89.9, 25.3], [92.0, 25.1],
  [92.4, 24.3], [91.6, 24.0], [91.2, 23.3], [91.7, 22.9], [92.6, 21.95], [93.2, 22.4], [93.4, 23.8], [94.1, 23.9],
  [94.6, 25.2], [95.2, 26.0], [95.3, 26.7], [96.2, 27.3], [97.3, 27.9], [97.0, 28.4], [96.0, 29.4], [94.5, 29.2],
  [92.6, 27.9], [91.6, 27.9], [91.6, 26.8], [89.8, 26.7], [88.9, 27.3], [88.8, 28.1], [88.1, 27.9], [88.0, 26.5],
  [86.0, 26.6], [84.1, 27.4], [83.3, 27.4], [81.0, 28.4], [80.1, 28.8], [81.0, 30.2], [79.0, 31.2], [78.4, 32.5],
  [79.5, 33.2], [77.8, 35.5], [75.8, 36.8], [74.4, 37.0], [72.6, 36.0], [73.7, 34.4], [74.3, 32.8], [74.7, 32.0],
  [74.6, 31.1], [74.0, 30.3], [72.9, 29.0], [71.0, 27.9], [69.6, 26.7], [70.2, 25.7], [71.0, 24.7], [70.0, 24.3],
  [68.8, 24.0]
];
export const INDIA_D = OUTLINE.map(([lon, lat], i) => {
  const { x, y } = toXY(lon, lat);
  return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
}).join('') + 'Z';

// Quadratic arc between two hubs, bowed to the left of travel
function control(a, b) {
  const p = project(a), q = project(b), dx = q.x - p.x, dy = q.y - p.y;
  return { p, q, c: { x: (p.x + q.x) / 2 + dy * 0.18, y: (p.y + q.y) / 2 - dx * 0.18 } };
}
export function routeD(a, b) {
  const { p, q, c } = control(a, b);
  return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
}
// Point at fraction t along the same arc (no DOM measuring needed)
export function pointOnRoute(a, b, t) {
  const { p, q, c } = control(a, b), u = 1 - t;
  return { x: u * u * p.x + 2 * u * t * c.x + t * t * q.x, y: u * u * p.y + 2 * u * t * c.y + t * t * q.y };
}

// View box that frames one route with margin, keeping the map's aspect ratio
export function fitRoute(a, b) {
  const p = project(a), q = project(b), R = MAP.W / MAP.H;
  let x0 = Math.min(p.x, q.x) - 80, w = Math.abs(p.x - q.x) + 160, y0 = Math.min(p.y, q.y) - 70, h = Math.abs(p.y - q.y) + 140;
  if (w < 240) { x0 -= (240 - w) / 2; w = 240; }
  if (w / h < R) { x0 -= (h * R - w) / 2; w = h * R; } else { y0 -= (w / R - h) / 2; h = w / R; }
  return { x: x0, y: y0, w, h };
}

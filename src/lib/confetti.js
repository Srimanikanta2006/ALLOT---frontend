// Brand-coloured confetti burst from an element, drawn on a temporary full-screen canvas.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function confetti(origin) {
  if (reduced()) return;
  const r = origin?.getBoundingClientRect?.();
  const ox = r ? r.left + r.width / 2 : innerWidth / 2, oy = r ? r.top + r.height / 2 : innerHeight * 0.6;
  const c = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2);
  c.className = 'confetti';
  c.setAttribute('aria-hidden', 'true');
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  document.body.append(c);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const colors = ['#2f63ff', '#8fa9ff', '#ffffff', '#111111', '#e9e9e9'];
  const bits = Array.from({ length: 150 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95, v = 7 + Math.random() * 10;
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 5 + Math.random() * 6, h: 8 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, color: colors[i % colors.length] };
  });
  const LIFE = 2400, start = performance.now();
  (function step(now) {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = Math.min(1, Math.max(0, 1 - (t - LIFE * 0.6) / (LIFE * 0.4)));
    for (const b of bits) {
      b.vy += 0.3; b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx; b.y += b.vy; b.rot += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.rot * 1.7)) + 1);
      ctx.restore();
    }
    if (t < LIFE) requestAnimationFrame(step); else c.remove();
  })(start);
}

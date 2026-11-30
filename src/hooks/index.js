// Reusable hooks shared by the site and the console.
import { useEffect, useRef, useState } from 'react';

// Throttled animation-frame timestamp (defaults to ~5 fps) so telemetry updates smoothly without 60 fps tree re-renders.
export function useFrame(active = true, intervalMs = 200) {
  const [t, setT] = useState(() => performance.now());
  useEffect(() => {
    if (!active) return;
    let id;
    let last = performance.now();
    const loop = now => {
      if (now - last >= intervalMs) {
        last = now;
        setT(now);
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active, intervalMs]);
  return t;
}

// True while the element is on screen (used to pause animations off screen).
export function useInView(ref) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

// Rendered size of an element, kept current on resize.
export function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ width: e.contentRect.width, height: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

// Follows the user's "reduce motion" system setting.
export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const onChange = e => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

// Sets the browser tab title for the current page.
export function useTitle(title) {
  useEffect(() => { document.title = title; }, [title]);
}

// Adds the class "in" to every .reveal element inside `ref` the first time it scrolls into view.
export function useReveal(ref) {
  useEffect(() => {
    if (!ref.current) return;
    const els = [...ref.current.querySelectorAll('.reveal')];
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [ref]);
}

// Counts up to `target` once `start` is true (eased, ~1.2 s); later changes animate from the current value.
export function useCountUp(target, start) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  from.current = value;
  useEffect(() => {
    if (!start) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(target); return; }
    let id;
    const t0 = performance.now(), v0 = from.current;
    const step = now => {
      const k = Math.min(1, (now - t0) / 1200);
      setValue(Math.round(v0 + (target - v0) * (1 - (1 - k) ** 3)));
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, start]);
  return value;
}

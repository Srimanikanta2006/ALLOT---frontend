// India map building blocks: the base map with hubs, a route with progress, and a truck marker.
import { useRef } from 'react';
import { CITIES, STOPS } from '../../lib/model.js';
import { MAP, INDIA_D, project, routeD, pointOnRoute } from '../../lib/map.js';
import { useElementSize } from '../../hooks/index.js';

// children is a function of z (screen pixels per map unit) so marks keep one on-screen size
export function IndiaMap({ box, ends = [], labels = 'all', label, className, children }) {
  const ref = useRef(null);
  const { width, height } = useElementSize(ref);
  const vb = box ?? { x: 0, y: 0, w: MAP.W, h: MAP.H };
  // the viewBox is letterboxed into the element, so the smaller ratio is the real scale
  const z = width && height ? Math.min(width / vb.w, height / vb.h) : 1;
  return (
    <svg ref={ref} className={className} viewBox={`${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`}
      style={{ '--z': z }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path className="india" d={INDIA_D} />
      {CITIES.map((c, i) => {
        const { x, y } = project(i), end = ends.includes(i);
        return (
          <g key={c.code}>
            <circle className={`hub${end ? ' end' : ''}`} cx={x} cy={y} r={(end ? 4 : 2.5) / z} />
            {(labels === 'all' || end) && labels !== 'none' &&
              <text className={`hub-label${end ? ' end' : ''}`} x={x + 8 / z} y={y + 4 / z}>{end ? c.name.toUpperCase() : c.code}</text>}
          </g>
        );
      })}
      {children?.(z)}
    </svg>
  );
}

// A route arc with its travelled part highlighted; `stops` adds checkpoint nodes
export function RouteLine({ from, to, p, z, stops = false }) {
  const d = routeD(from, to);
  return (
    <>
      <path className="route-base" d={d} />
      <path className="route-done" d={d} pathLength="1" strokeDasharray="1" strokeDashoffset={1 - p} />
      {stops && STOPS.map(([at]) => {
        const pt = pointOnRoute(from, to, at);
        return <circle key={at} className={`node${p >= at ? ' on' : ''}`} cx={pt.x} cy={pt.y} r={5 / z} />;
      })}
    </>
  );
}

export function TruckDot({ from, to, p, z, selected = false, size = 1, ...rest }) {
  const pt = pointOnRoute(from, to, p);
  return (
    <g className={`truck${selected ? ' sel' : ''}`} transform={`translate(${pt.x} ${pt.y})`} {...rest}>
      <circle className="truck-halo" r={(selected ? 18 : 13) * size / z} />
      <circle className="truck-dot" r={(selected ? 6 : 5) * size / z} />
    </g>
  );
}

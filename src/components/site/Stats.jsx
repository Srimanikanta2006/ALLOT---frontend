// Four headline numbers, read from the live fleet and counted up when they scroll into view.
import { useEffect, useRef, useState } from 'react';
import { useFleet } from '../../context/FleetContext.jsx';
import { CITIES } from '../../lib/model.js';
import { useCountUp, useInView } from '../../hooks/index.js';

function Stat({ value, suffix = '', label, start }) {
  const n = useCountUp(value, start);
  return <div className="stat"><b>{n}{suffix}</b><span>{label}</span></div>;
}

export default function Stats() {
  const { state } = useFleet();
  const ref = useRef(null);
  const inView = useInView(ref);
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (inView) setSeen(true); }, [inView]); // count up once, not on every scroll past
  const moving = state.orders.filter(o => o.status === 'in_motion').length;
  const onTime = Math.round(state.vehicles.reduce((s, v) => s + v.onTime, 0) / state.vehicles.length);
  return (
    <section className="stats wrap reveal" ref={ref} aria-label="Network in numbers">
      <Stat value={state.vehicles.length} label="Trucks on the network" start={seen} />
      <Stat value={CITIES.length} label="Cities connected" start={seen} />
      <Stat value={moving} label="Loads moving now" start={seen} />
      <Stat value={onTime} suffix="%" label="Average on-time record" start={seen} />
    </section>
  );
}

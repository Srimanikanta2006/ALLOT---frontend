// Tagline with route-arrow artwork, beside the "Track your load" card (find a load by ID or truck number).
import { useState } from 'react';
import { useFleet } from '../../context/FleetContext.jsx';
import { findLoad } from '../../lib/model.js';

const MODES = { id: { label: 'Load ID', placeholder: 'e.g. LD-20418' }, plate: { label: 'Truck number', placeholder: 'e.g. TS 09 UA 4471' } };

export default function TrackLoad({ onTrack }) {
  const { state } = useFleet();
  const [mode, setMode] = useState('id');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    if (!query.trim()) { setError(`Enter a ${MODES[mode].label.toLowerCase()}.`); return; }
    const o = findLoad(state, mode, query);
    if (!o) { setError(mode === 'id' ? 'No load found with that ID.' : 'That truck is not carrying a load right now.'); return; }
    if (o.status === 'waiting') { setError(`${o.id} is still waiting for a truck.`); return; }
    setError('');
    onTrack(o.id);
  };

  return (
    <section className="intro wrap" id="track">
      <div className="intro-lead reveal">
        <svg className="arrows" viewBox="0 0 220 200" aria-hidden="true">
          <path d="M-10 190C40 150 60 120 70 90S90 40 120 20" /><path d="M110 18l14-4-2 14" />
          <path d="M20 200C70 160 90 130 104 100S126 52 160 34" /><path d="M150 30l14-2-4 14" />
          <path d="M50 210C100 170 124 144 140 116S166 70 200 52" /><path d="M190 48l14 0-6 13" />
        </svg>
        <div>
          <h2>One request. The right truck. Tracked to the dock.</h2>
          <p>No phone chains, no forwarded voice notes, no markup you can't see.</p>
        </div>
      </div>

      <form className="track-card dark reveal" onSubmit={submit} noValidate>
        <h3>Track your load</h3>
        <div className="seg" role="group" aria-label="Search by">
          {Object.entries(MODES).map(([key, m]) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => { setMode(key); setError(''); }}>{m.label}</button>
          ))}
        </div>
        <label className="sr" htmlFor="track-q">{MODES[mode].label}</label>
        <input className="input" id="track-q" value={query} placeholder={MODES[mode].placeholder} autoComplete="off"
          onChange={e => { setQuery(e.target.value); setError(''); }} aria-invalid={error ? 'true' : undefined} aria-describedby="track-err" />
        <p className="err" id="track-err" role="alert">{error}</p>
        <button className="btn" type="submit">Track load</button>
      </form>
    </section>
  );
}

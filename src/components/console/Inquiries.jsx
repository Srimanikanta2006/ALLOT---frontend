// Inquiries desk: manages callback requests and carrier fleet applications submitted from the public website.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CITIES, VEHICLES, ago } from '../../lib/model.js';
import { useTitle } from '../../hooks/index.js';

const FILTERS = [['all', 'All'], ['new', 'New'], ['callback', 'Callbacks'], ['fleet', 'Fleet apps']];

export default function Inquiries() {
  useTitle('Inquiries · Allot Console');
  const { state, markLeadContacted } = useFleet();
  const toast = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');

  const leads = state.leads || [];
  const filtered = leads.filter(l => {
    if (filter === 'new') return l.status === 'new';
    if (filter === 'callback' || filter === 'fleet') return l.kind === filter;
    return true;
  });

  return (
    <section aria-labelledby="inq-h">
      <div className="view-head">
        <div>
          <h1 id="inq-h">Inquiries</h1>
          <p>Callback requests and carrier fleet applications captured from the public website.</p>
        </div>
        <div className="seg" role="group" aria-label="Filter inquiries">
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <ul className="inq-grid">
          {filtered.map(l => (
            <li key={l.id} className="panel inq-card">
              <div className="row">
                <span className="mono">{l.id} · {ago(l.createdAt)}</span>
                <span className={`tag${l.status === 'new' ? ' waiting' : ' done'}`}>{l.status === 'new' ? 'New' : 'Contacted'}</span>
              </div>
              <h3>{l.company || l.name}</h3>
              <p className="inq-meta">
                {l.name} · {l.role || (l.kind === 'fleet' ? 'Fleet owner' : 'Shipper')} ·{' '}
                {l.mobile ? <a className="tel-link" href={`tel:+91${l.mobile}`}>+91 {l.mobile}</a> : 'No mobile'}
              </p>
              {l.kind === 'fleet' && (
                <p className="inq-spec mono">
                  {l.truckCount || 1} × {l.vehicleType ? VEHICLES[l.vehicleType].name : 'Trucks'}
                  {Number.isInteger(l.city) && CITIES[l.city] ? ` · Hub: ${CITIES[l.city].name}` : ''}
                </p>
              )}
              {l.notes && <p className="inq-notes">{l.notes}</p>}
              <div className="inq-actions">
                <button type="button" className="btn ghost small" onClick={() => {
                  const next = l.status === 'new' ? 'contacted' : 'new';
                  markLeadContacted(l.id, next);
                  toast(`${l.id} marked ${next}`);
                }}>
                  {l.status === 'new' ? 'Mark contacted' : 'Reopen'}
                </button>
                {l.kind === 'fleet'
                  ? <button type="button" className="btn small" onClick={() => navigate('/console/fleet', { state: { newTruck: l } })}>Add to fleet →</button>
                  : <button type="button" className="btn small" onClick={() => navigate('/console/request', { state: { prefill: l } })}>Create load →</button>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel pad empty">No inquiries match this filter yet. Callback requests and carrier applications from the homepage appear here immediately.</div>
      )}
    </section>
  );
}

// Dispatch: load queue on the left; selected load with pricing, E-Way Bill entry, matching trucks, cancel and manual e-POD on the right.
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CITIES, VEHICLES, URGENCY, money, ago, duration, km, matchVehicles, progress, routeName, loadLine, vehicleName } from '../../lib/model.js';
import { cleanEway } from '../../lib/validate.js';
import { printConsignmentSlip } from '../../lib/export.js';
import { confetti } from '../../lib/confetti.js';
import { useTitle } from '../../hooks/index.js';
import { PriceSummary, MatchList } from '../shared/Form.jsx';
import { StatusTag } from '../shared/Telemetry.jsx';

const FILTERS = [['waiting', 'Waiting'], ['in_motion', 'In motion'], ['delivered', 'Delivered'], ['all', 'All']];

export default function Dispatch() {
  useTitle('Dispatch · Allot Console');
  const { state, dispatchTruck, cancelOrder, deliverOrder, setOrderEway } = useFleet();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('waiting');

  const count = f => f === 'all' ? state.orders.length : state.orders.filter(o => o.status === f).length;
  const list = state.orders.filter(o => filter === 'all' || o.status === filter);
  const sel = state.orders.find(o => o.id === params.get('order')) ?? list[0] ?? null;
  const select = id => setParams(id ? { order: id } : {}, { replace: true });

  const allot = (vehicleId, button) => {
    if (!sel) return;
    if (!dispatchTruck(sel.id, vehicleId)) { toast('That load or truck is no longer free.'); return; }
    select(sel.id);
    confetti(button);
    toast(`${sel.id} dispatched with ${state.vehicles.find(v => v.id === vehicleId).plate}`);
  };

  const onCancel = orderId => {
    if (!confirm(`Cancel waiting load ${orderId}?`)) return;
    if (cancelOrder(orderId)) toast(`${orderId} cancelled`);
  };

  const onDeliver = (orderId, podReceiver, button) => {
    if (!deliverOrder(orderId, podReceiver)) return;
    confetti(button);
    toast(`${orderId} marked delivered · truck freed at destination`);
  };

  return (
    <section aria-labelledby="dp-h">
      <div className="view-head">
        <h1 id="dp-h">Dispatch</h1>
        <div className="seg" role="group" aria-label="Filter loads">
          {FILTERS.map(([f, label]) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); select(null); }}>{label} ({count(f)})</button>
          ))}
        </div>
      </div>

      <div className="dp-grid">
        <ol className="queue" aria-label="Loads">
          {list.length ? list.map(o => (
            <li key={o.id}>
              <button type="button" className="q-item" aria-current={o.id === sel?.id} onClick={() => select(o.id)}>
                <span className="row"><span className="id">{o.id} · {ago(o.createdAt)}</span><StatusTag status={o.status} /></span>
                <strong>{o.client}</strong>
                <span className="row"><span className="meta">{CITIES[o.from].code} → {CITIES[o.to].code} · {km(o.km)}<br />{loadLine(o)}</span><span className="price">{money(o.total)}</span></span>
              </button>
            </li>
          )) : <li className="panel empty pad">{filter === 'waiting' ? 'Queue is clear. New requests land here.' : 'Nothing here yet.'}</li>}
        </ol>

        <div className="panel dp-detail" aria-live="polite">
          {!sel ? <p className="detail-empty">Select a load to inspect or match trucks.</p> : (
            <Detail
              order={sel}
              state={state}
              onAllot={allot}
              onCancel={() => onCancel(sel.id)}
              onDeliver={onDeliver}
              onSaveEway={eway => {
                setOrderEway(sel.id, eway);
                toast(eway ? `E-Way Bill ${eway} saved on ${sel.id}` : `E-Way Bill cleared on ${sel.id}`);
              }}
              onTrack={() => navigate(`/console/overview?order=${sel.id}`)}
              onCopyLink={async () => {
                const url = `${window.location.origin}/?track=${encodeURIComponent(sel.id)}#live`;
                try { await navigator.clipboard.writeText(url); toast(`Tracking link copied for ${sel.id}`); }
                catch { toast(`Share URL: /?track=${sel.id}#live`); }
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function Detail({ order: o, state, onAllot, onCancel, onDeliver, onSaveEway, onTrack, onCopyLink }) {
  const v = state.vehicles.find(x => x.id === o.vehicleId);
  const p = progress(o);
  const specs = [VEHICLES[o.vehicle].name, `${o.weight} t`, URGENCY[o.urgency].name, o.temp !== null && `${o.temp}°C`, o.fragile && 'Fragile', o.hazmat && 'Hazardous'].filter(Boolean);
  const found = o.status === 'waiting' ? matchVehicles(state, o) : [];
  const [ewayInput, setEwayInput] = useState(o.ewayNo || '');
  const [ewayErr, setEwayErr] = useState('');
  const [podName, setPodName] = useState('');

  useEffect(() => {
    setEwayInput(o.ewayNo || '');
    setEwayErr('');
    setPodName('');
  }, [o.id, o.ewayNo]);

  const saveEway = e => {
    e.preventDefault();
    const trimmed = ewayInput.trim();
    if (!trimmed) { setEwayErr(''); onSaveEway(''); return; }
    const valid = cleanEway(trimmed);
    if (!valid) { setEwayErr('E-Way Bill must be 12 digits.'); return; }
    setEwayErr('');
    onSaveEway(valid);
  };

  return (
    <>
      <div className="detail-head">
        <div className="row">
          <span className="mono">{o.id} · {o.lrNo || `LR-${o.id.slice(3)}`} · {o.client}</span>
          <StatusTag status={o.status} />
        </div>
        <h2>{routeName(o)}</h2>
        <p>
          {o.cargo ? `${o.cargo} · ` : ''}requested {ago(o.createdAt)}
          {o.phone && <> · <a className="tel-link" href={`tel:+91${o.phone}`}>+91 {o.phone}</a></>}
          {o.gstin && <> · <span className="mono">GSTIN {o.gstin}</span></>}
        </p>
        <div className="spec">{specs.map(s => <span key={s}>{s}</span>)}</div>
      </div>
      <div className="dp-body">
        <PriceSummary quote={o} urgency={o.urgency} payer="Shipper pays" />

        {o.status !== 'cancelled' && (
          <form className="eway-bar" onSubmit={saveEway}>
            <label className="sr" htmlFor="dp-eway">12-digit E-Way Bill number</label>
            <input className="input mono" id="dp-eway" maxLength={16} placeholder="12-digit E-Way Bill #" value={ewayInput}
              onChange={e => { setEwayInput(e.target.value); setEwayErr(''); }} />
            <button type="submit" className="btn ghost small">Save E-Way</button>
            <button type="button" className="btn ghost small" onClick={() => printConsignmentSlip(o, v)}>Print LR</button>
            <button type="button" className="btn ghost small" onClick={onCopyLink}>Copy track link</button>
            {ewayErr && <p className="err">{ewayErr}</p>}
          </form>
        )}

        {o.status === 'waiting' && (
          <>
            <div className="sub-head">
              <span>Matching trucks</span>
              <span>{found.length} available · <button type="button" className="text-btn danger" onClick={onCancel}>Cancel load</button></span>
            </div>
            {found.length
              ? <MatchList matches={found} hazmat={o.hazmat} onAllot={onAllot} />
              : <p className="empty">No free {VEHICLES[o.vehicle].name.toLowerCase()} can take {o.weight} t{o.hazmat ? ' of hazardous cargo' : ''} right now. Mark a truck Ready in Fleet or wait for active deliveries.</p>}
          </>
        )}

        {(o.status === 'in_motion' || o.status === 'delivered') && (
          <>
            <div className="sub-head"><span>Allotted truck</span><span>{o.status === 'delivered' ? `Delivered ${ago(o.deliveredAt)}` : `${Math.round(p * 100)}% of route`}</span></div>
            <div className="assigned">
              <p>
                <strong>{v ? vehicleName(v) : 'Truck'}</strong>
                {v && <>{v.driver}{v.phone ? <> · <a className="tel-link" href={`tel:+91${v.phone}`}>+91 {v.phone}</a></> : ''} · rated {v.rating} · {v.onTime}% on time</>}
                <br />
                Dispatched {ago(o.dispatchedAt)}
                {o.status === 'in_motion' && ` · arrives in ${duration(o.hours * (1 - p))}`}
                {o.status === 'delivered' && o.podReceiver && ` · e-POD: ${o.podReceiver}`}
              </p>
              {o.status === 'in_motion' && <button type="button" className="btn ghost small" onClick={onTrack}>Track on overview</button>}
            </div>

            {o.status === 'in_motion' && (
              <form className="pod-bar" onSubmit={e => { e.preventDefault(); onDeliver(o.id, podName.trim() || 'Signed at dock', e.currentTarget.querySelector('button')); }}>
                <label className="sr" htmlFor="dp-pod">Receiver name / POD note</label>
                <input className="input" id="dp-pod" maxLength={60} placeholder="Receiver name / Gate stamp (e-POD)" value={podName} onChange={e => setPodName(e.target.value)} />
                <button type="submit" className="btn small">Confirm Delivery (e-POD)</button>
              </form>
            )}
          </>
        )}

        {o.status === 'cancelled' && <p className="empty">Cancelled {ago(o.cancelledAt)}. Vehicle allotment was not triggered.</p>}
      </div>
    </>
  );
}

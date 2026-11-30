// Console overview: key numbers, network map, live readings, CSV export and the shipments table.
import { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CITIES, km, money, progress, routeName, loadLine, vehicleName } from '../../lib/model.js';
import { exportShipmentsCsv, printConsignmentSlip } from '../../lib/export.js';
import { project, routeD } from '../../lib/map.js';
import { useFrame, useTitle } from '../../hooks/index.js';
import { IndiaMap, RouteLine, TruckDot } from '../shared/MapParts.jsx';
import { Telemetry, Stops, StatusTag } from '../shared/Telemetry.jsx';

const ORDER = { in_motion: 0, waiting: 1, delivered: 2, cancelled: 3 };

export default function Overview() {
  useTitle('Overview · Allot Console');
  const { state } = useFleet();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const detailRef = useRef(null);
  const t = useFrame();

  const moving = state.orders.filter(o => o.status === 'in_motion');
  const waiting = state.orders.filter(o => o.status === 'waiting');
  const fees = state.orders.filter(o => o.status === 'in_motion' || o.status === 'delivered').reduce((s, o) => s + o.fee, 0);
  const asked = state.orders.find(o => o.id === params.get('order'));
  const sel = asked ?? moving[0] ?? state.orders[0] ?? null;
  const truck = sel && state.vehicles.find(v => v.id === sel.vehicleId);
  const select = id => setParams({ order: id }, { replace: true });
  const rows = [...state.orders].sort((a, b) => (ORDER[a.status] - ORDER[b.status]) || (b.createdAt - a.createdAt));

  const copyTrack = async id => {
    const url = `${window.location.origin}/?track=${encodeURIComponent(id)}#live`;
    try { await navigator.clipboard.writeText(url); toast(`Tracking link copied for ${id}`); }
    catch { toast(`Share URL: /?track=${id}#live`); }
  };

  return (
    <section aria-labelledby="ov-h">
      <h1 className="sr" id="ov-h">Overview</h1>
      {waiting.length > 0 && (
        <div className="alert">
          <span><strong>{waiting.length} {waiting.length === 1 ? 'load is' : 'loads are'}</strong> waiting for a truck.</span>
          <Link className="text-btn" to="/console/dispatch">Open dispatch →</Link>
        </div>
      )}
      <dl className="kpis">
        <div><dt>In motion</dt><dd>{moving.length}</dd></div>
        <div><dt>Trucks free</dt><dd>{state.vehicles.filter(v => v.status === 'available').length}/{state.vehicles.length}</dd></div>
        <div><dt>Waiting for a truck</dt><dd>{waiting.length}</dd></div>
        <div><dt>Fees booked</dt><dd>{money(fees)}</dd></div>
      </dl>

      <div className="ov-grid">
        <div className="panel">
          <div className="panel-head"><span>Network</span><span className="key"><span><i className="k-move" />Moving</span><span><i className="k-wait" />Waiting</span></span></div>
          <div className="map">
            <IndiaMap label="Map of hubs, moving trucks and loads waiting at pickup">
              {z => <>
                {waiting.map(o => {
                  const p = project(o.from);
                  return <g key={o.id}><path className="route-pending" d={routeD(o.from, o.to)} /><circle className="waiting-ring" cx={p.x} cy={p.y} r={9 / z} /></g>;
                })}
                {moving.map(o => <RouteLine key={o.id} from={o.from} to={o.to} p={progress(o)} z={z} />)}
                {moving.map(o => (
                  <TruckDot key={o.id} from={o.from} to={o.to} p={progress(o)} z={z} selected={o.id === sel?.id}
                    tabIndex={0} role="button" aria-label={`${o.id}, ${routeName(o)}`}
                    onClick={() => select(o.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(o.id); } }} />
                ))}
              </>}
            </IndiaMap>
          </div>
        </div>

        <aside className="panel detail" ref={detailRef} aria-live="polite">
          {!sel ? <p className="detail-empty">No shipments logged yet. Create a load in Request a vehicle.</p> : <>
            <div className="detail-head">
              <div className="row"><span className="mono">{sel.id} · {sel.lrNo || `LR-${sel.id.slice(3)}`}</span><StatusTag status={sel.status} /></div>
              <h2>{routeName(sel)}</h2>
              <p>
                {sel.client}{sel.phone ? ` (+91 ${sel.phone})` : ''} · {loadLine(sel)}
                {truck && <><br />{vehicleName(truck)} · {truck.driver} · rated {truck.rating}</>}
                {sel.ewayNo && <><br />E-Way: <span className="mono">{sel.ewayNo}</span></>}
                {sel.status === 'delivered' && sel.podReceiver && <><br />e-POD: {sel.podReceiver}</>}
              </p>
              <div className="detail-actions">
                {sel.status === 'waiting' && <Link className="btn small" to={`/console/dispatch?order=${sel.id}`}>Allot truck →</Link>}
                {sel.status !== 'cancelled' && <button type="button" className="btn ghost small" onClick={() => copyTrack(sel.id)}>Copy link</button>}
                <button type="button" className="btn ghost small" onClick={() => !printConsignmentSlip(sel, truck) && toast('Allow pop-ups to print LR.')}>Print LR</button>
              </div>
            </div>
            {sel.status === 'in_motion' || sel.status === 'delivered'
              ? <><Telemetry order={sel} p={progress(sel)} t={t} /><Stops order={sel} p={progress(sel)} /></>
              : <p className="detail-empty">{sel.status === 'waiting' ? 'Awaiting truck allotment in Dispatch.' : 'This shipment request was cancelled.'}</p>}
          </>}
        </aside>
      </div>

      <div className="panel">
        <div className="panel-head">
          <span>Shipments · {rows.length} loads</span>
          <button type="button" className="text-btn" onClick={() => { exportShipmentsCsv(state); toast('Shipments CSV exported'); }}>Export CSV ↓</button>
        </div>
        <table className="table">
          <thead><tr><th>Load</th><th>Client</th><th>Route</th><th>Truck</th><th>Status</th><th>Progress</th></tr></thead>
          <tbody>
            {rows.map(o => {
              const v = state.vehicles.find(x => x.id === o.vehicleId), p = progress(o);
              const open = () => { select(o.id); detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
              return (
                <tr key={o.id} className={o.id === sel?.id ? 'sel' : ''} onClick={open}>
                  <td data-k="Load"><button type="button" className="id" onClick={e => { e.stopPropagation(); open(); }}>{o.id}</button></td>
                  <td data-k="Client">{o.client}<span className="sub">{loadLine(o)}</span></td>
                  <td data-k="Route">{CITIES[o.from].code} → {CITIES[o.to].code}<span className="sub">{km(o.km)} · {money(o.total)}</span></td>
                  <td data-k="Truck">{v ? v.plate : <span className="sub">{o.status === 'cancelled' ? 'Cancelled' : 'Not allotted'}</span>}</td>
                  <td data-k="Status"><StatusTag status={o.status} /></td>
                  <td data-k="Progress">
                    {o.status === 'waiting'
                      ? <Link className="text-btn" to={`/console/dispatch?order=${o.id}`} onClick={e => e.stopPropagation()}>Dispatch →</Link>
                      : <div className="prog"><div className="gauge"><i style={{ width: p * 100 + '%' }} /></div><span>{Math.round(p * 100)}%</span></div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

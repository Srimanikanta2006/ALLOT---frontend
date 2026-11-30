// Fleet registry: search, add trucks, update hub city, toggle maintenance, export CSV and call drivers.
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CITIES, VEHICLES, progress } from '../../lib/model.js';
import { cleanMobile, cleanPlate } from '../../lib/validate.js';
import { exportFleetCsv } from '../../lib/export.js';
import { useTitle } from '../../hooks/index.js';

const STATUS = [['all', 'All'], ['available', 'Free'], ['in_transit', 'On the road'], ['maintenance', 'Maintenance']];
const EMPTY_NEW = { plate: '', type: 'dry', city: 1, driver: '', phone: '', hazmat: false };

export default function Fleet() {
  useTitle('Fleet · Allot Console');
  const { state, addVehicle, setVehicleStatus, updateVehicleCity } = useFleet();
  const toast = useToast();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_NEW);
  const [err, setErr] = useState('');

  // Support pre-filling from Inquiries ("Add to fleet")
  useEffect(() => {
    const pre = location.state?.newTruck;
    if (!pre) return;
    setShowAdd(true);
    setForm(f => ({
      ...f,
      driver: pre.name || f.driver,
      phone: pre.mobile || f.phone,
      city: Number.isInteger(pre.city) ? pre.city : f.city,
      type: pre.vehicleType && VEHICLES[pre.vehicleType] ? pre.vehicleType : f.type
    }));
  }, [location.state]);

  const q = query.trim().toLowerCase();
  const list = state.vehicles.filter(v =>
    (status === 'all' || v.status === status) && (!type || v.type === type) &&
    (!q || [v.plate, v.driver, v.phone || '', CITIES[v.city].name, VEHICLES[v.type].name].some(s => s.toLowerCase().includes(q))));
  const free = state.vehicles.filter(v => v.status === 'available').length;
  const transit = state.vehicles.filter(v => v.status === 'in_transit').length;
  const maint = state.vehicles.filter(v => v.status === 'maintenance').length;

  const submitAdd = e => {
    e.preventDefault();
    const plate = cleanPlate(form.plate);
    if (!plate) { setErr('Enter a valid Indian registration (e.g. KA 01 AB 1234).'); return; }
    if (state.vehicles.some(v => v.plate.replace(/\s+/g, '') === plate.replace(/\s+/g, ''))) {
      setErr(`${plate} is already registered in your fleet.`);
      return;
    }
    if (form.driver.trim().length < 2) { setErr('Enter driver name.'); return; }
    const mob = form.phone.trim() ? cleanMobile(form.phone) : '';
    if (form.phone.trim() && !mob) { setErr('Enter a 10-digit Indian mobile number for the driver.'); return; }
    addVehicle({ ...form, plate, phone: mob });
    toast(`${plate} added to fleet at ${CITIES[form.city].name}`);
    setForm(EMPTY_NEW);
    setErr('');
    setShowAdd(false);
  };

  return (
    <section aria-labelledby="fl-h">
      <div className="view-head">
        <div>
          <h1 id="fl-h">Fleet</h1>
          <p>{state.vehicles.length} trucks · {free} free · {transit} on the road{maint ? ` · ${maint} in maintenance` : ''}</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn ghost small" onClick={() => { exportFleetCsv(state); toast('Fleet CSV exported'); }}>Export CSV ↓</button>
          <button type="button" className="btn small" onClick={() => setShowAdd(s => !s)}>{showAdd ? 'Close form' : '+ Add truck'}</button>
        </div>
      </div>

      {showAdd && (
        <form className="panel pad add-truck-form" onSubmit={submitAdd}>
          <div className="sub-head" style={{ marginTop: 0 }}><span>Register new vehicle</span>{err && <span className="err">{err}</span>}</div>
          <div className="add-grid">
            <div>
              <label className="sr" htmlFor="add-plate">Registration plate</label>
              <input className="input mono" id="add-plate" placeholder="Plate (e.g. KA 01 AB 1234)" value={form.plate}
                onChange={e => { setForm(f => ({ ...f, plate: e.target.value })); setErr(''); }} />
            </div>
            <div>
              <label className="sr" htmlFor="add-type">Vehicle class</label>
              <select className="input" id="add-type" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {Object.entries(VEHICLES).map(([k, v]) => <option key={k} value={k}>{v.name} ({v.max} t)</option>)}
              </select>
            </div>
            <div>
              <label className="sr" htmlFor="add-city">Current city</label>
              <select className="input" id="add-city" value={form.city} onChange={e => setForm(f => ({ ...f, city: +e.target.value }))}>
                {CITIES.map((c, i) => <option key={c.code} value={i}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="sr" htmlFor="add-driver">Driver name</label>
              <input className="input" id="add-driver" placeholder="Driver full name" value={form.driver}
                onChange={e => { setForm(f => ({ ...f, driver: e.target.value })); setErr(''); }} />
            </div>
            <div>
              <label className="sr" htmlFor="add-phone">Driver mobile</label>
              <input className="input" id="add-phone" placeholder="Driver 10-digit mobile" inputMode="tel" value={form.phone}
                onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setErr(''); }} />
            </div>
            <label className="tick"><input type="checkbox" checked={form.hazmat} onChange={e => setForm(f => ({ ...f, hazmat: e.target.checked }))} /> Hazmat</label>
            <button type="submit" className="btn small">Save truck</button>
          </div>
        </form>
      )}

      <div className="panel">
        <div className="filters">
          <label className="sr" htmlFor="fl-q">Search fleet</label>
          <input className="input" id="fl-q" type="search" placeholder="Search plate, driver, phone or city" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
          <div className="seg" role="group" aria-label="Filter by status">
            {STATUS.map(([s, label]) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>{label}</button>)}
          </div>
          <label className="sr" htmlFor="fl-type">Vehicle type</label>
          <select className="input" id="fl-type" value={type} onChange={e => setType(e.target.value)}>
            <option value="">All vehicles</option>
            {Object.entries(VEHICLES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </div>
        <table className="table">
          <thead><tr><th>Truck</th><th>Capacity</th><th>Driver</th><th>Location / Hub</th><th>Status</th><th>Load / Action</th></tr></thead>
          <tbody>
            {list.length ? list.map(v => {
              const o = v.orderId && state.orders.find(x => x.id === v.orderId);
              return (
                <tr key={v.id}>
                  <td data-k="Truck"><strong>{v.plate}</strong><span className="sub">{VEHICLES[v.type].name}{v.hazmat ? ' · hazmat' : ''}</span></td>
                  <td data-k="Capacity" className="mono">{VEHICLES[v.type].max} t</td>
                  <td data-k="Driver">
                    {v.driver}
                    <span className="sub">
                      {v.phone && <><a className="tel-link" href={`tel:+91${v.phone}`}>+91 {v.phone}</a> · </>}
                      rated {v.rating} · {v.onTime}% on time
                    </span>
                  </td>
                  <td data-k="Location">
                    {o ? `${CITIES[o.from].code} → ${CITIES[o.to].code}` : (
                      <select className="city-inline" aria-label={`Hub city for ${v.plate}`} value={v.city}
                        onChange={e => { updateVehicleCity(v.id, +e.target.value); toast(`${v.plate} repositioned to ${CITIES[+e.target.value].name}`); }}>
                        {CITIES.map((c, i) => <option key={c.code} value={i}>{c.name}</option>)}
                      </select>
                    )}
                  </td>
                  <td data-k="Status">
                    {v.status === 'available' ? <span className="tag idle">Free</span>
                      : v.status === 'maintenance' ? <span className="tag cancelled">Maintenance</span>
                      : <span className="tag">On the road</span>}
                  </td>
                  <td data-k="Load">
                    {o ? <Link className="text-btn" to={`/console/overview?order=${o.id}`}>{o.id} · {Math.round(progress(o) * 100)}%</Link> : (
                      <button type="button" className="text-btn" onClick={() => {
                        const next = v.status === 'maintenance' ? 'available' : 'maintenance';
                        setVehicleStatus(v.id, next);
                        toast(`${v.plate} marked ${next === 'available' ? 'free' : 'in maintenance'}`);
                      }}>
                        {v.status === 'maintenance' ? 'Mark ready' : 'Set maintenance'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            }) : <tr><td className="table-empty" colSpan={6}>No trucks match. Clear the search or filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

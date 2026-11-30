// Smaller home sections: fleet-owner onboarding modal, rotating stamp, console promo and back-to-top button.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CITIES, VEHICLES, money } from '../../lib/model.js';
import { cleanMobile } from '../../lib/validate.js';
import { Icon, VehicleArt } from '../shared/Icons.jsx';

const EMPTY_FLEET = { name: '', company: '', mobile: '', city: 1, vehicleType: 'dry', truckCount: '3', notes: '' };

export function FleetBanner() {
  const { addLead } = useFleet();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FLEET);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    const onKey = e => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  const submit = e => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter contact name.';
    if (form.company.trim().length < 2) errs.company = 'Enter fleet or transport company name.';
    const mob = cleanMobile(form.mobile);
    if (!mob) errs.mobile = 'Enter a 10-digit Indian mobile number.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const id = addLead({
      kind: 'fleet',
      name: form.name,
      company: form.company,
      mobile: mob,
      role: 'Fleet owner',
      city: +form.city,
      vehicleType: form.vehicleType,
      truckCount: +form.truckCount,
      notes: form.notes
    });
    toast(`Fleet application ${id} received — visible in Dispatch Console`);
    setForm(EMPTY_FLEET);
    setOpen(false);
  };

  return (
    <section className="wrap" id="fleet" aria-labelledby="fleet-h">
      <div className="fleet-banner reveal">
        <div className="fleet-copy">
          <h2 id="fleet-h">Own trucks?<br />Fill empty miles.</h2>
          <p>Loads near where your trucks already are. Price agreed before pickup, paid on signed delivery.</p>
          <button type="button" className="btn light" onClick={() => setOpen(true)}>Add your fleet</button>
        </div>
        <div className="fleet-art" aria-hidden="true">
          <svg className="fleet-arrows" viewBox="0 0 300 220">
            <path d="M-20 230C40 170 70 140 90 100S120 40 170 10" /><path d="M20 240C80 180 110 150 130 110S170 50 220 20" /><path d="M60 250C120 190 150 160 170 120S210 60 260 30" />
          </svg>
          <VehicleArt type="dry" className="fleet-truck" />
        </div>
      </div>

      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="fleet-modal-h" onClick={e => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal-card dark">
            <div className="modal-head">
              <div>
                <p className="eyebrow">Carrier onboarding</p>
                <h3 id="fleet-modal-h">Add your fleet to Allot</h3>
              </div>
              <button type="button" className="icon-close" onClick={() => setOpen(false)} aria-label="Close modal"><Icon name="close" size={18} /></button>
            </div>
            <form className="modal-form" onSubmit={submit} noValidate>
              <div className="shipper-grid">
                <div>
                  <label className="label" htmlFor="fm-name">Owner / Ops contact</label>
                  <input className="input" id="fm-name" maxLength={60} placeholder="e.g. Rajesh Verma" value={form.name}
                    onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setErrors(er => ({ ...er, name: undefined })); }}
                    aria-invalid={errors.name ? 'true' : undefined} />
                  {errors.name && <p className="err">{errors.name}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="fm-comp">Transport company</label>
                  <input className="input" id="fm-comp" maxLength={60} placeholder="e.g. Deccan Logistics" value={form.company}
                    onChange={e => { setForm(f => ({ ...f, company: e.target.value })); setErrors(er => ({ ...er, company: undefined })); }}
                    aria-invalid={errors.company ? 'true' : undefined} />
                  {errors.company && <p className="err">{errors.company}</p>}
                </div>
              </div>
              <div className="shipper-grid">
                <div>
                  <label className="label" htmlFor="fm-mob">Mobile (+91)</label>
                  <input className="input" id="fm-mob" inputMode="tel" maxLength={14} placeholder="98450 12345" value={form.mobile}
                    onChange={e => { setForm(f => ({ ...f, mobile: e.target.value })); setErrors(er => ({ ...er, mobile: undefined })); }}
                    aria-invalid={errors.mobile ? 'true' : undefined} />
                  {errors.mobile && <p className="err">{errors.mobile}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="fm-city">Primary hub city</label>
                  <select className="input" id="fm-city" value={form.city} onChange={e => setForm(f => ({ ...f, city: +e.target.value }))}>
                    {CITIES.map((c, i) => <option key={c.code} value={i}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="shipper-grid">
                <div>
                  <label className="label" htmlFor="fm-veh">Primary vehicle class</label>
                  <select className="input" id="fm-veh" value={form.vehicleType} onChange={e => setForm(f => ({ ...f, vehicleType: e.target.value }))}>
                    {Object.entries(VEHICLES).map(([k, v]) => <option key={k} value={k}>{v.name} (up to {v.max} t)</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="fm-cnt">Number of trucks</label>
                  <input className="input" id="fm-cnt" type="number" min="1" max="500" value={form.truckCount}
                    onChange={e => setForm(f => ({ ...f, truckCount: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="fm-notes">Lanes &amp; notes <span>Optional</span></label>
                <input className="input" id="fm-notes" maxLength={160} placeholder="e.g. Daily Mumbai–Delhi reefer corridor" value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn ghost small" onClick={() => setOpen(false)}>Cancel</button>
                <button type="submit" className="btn">Submit fleet inquiry →</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export function Stamp() {
  return (
    <div className="stamp-row" aria-hidden="true">
      <div className="stamp">
        <svg viewBox="0 0 120 120">
          <defs><path id="stamp-c" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" /></defs>
          <text><textPath href="#stamp-c" textLength="274" lengthAdjust="spacing">FREIGHT, MATCHED AND IN MOTION • ALLOT • </textPath></text>
        </svg>
        <span className="logo">a<b>.</b></span>
      </div>
    </div>
  );
}

const FEATURES = [['overview', 'map', 'Overview'], ['dispatch', 'dispatch', 'Dispatch'], ['fleet', 'fleet', 'Fleet'], ['request', 'plus', 'Request a vehicle']];

export function ConsolePromo() {
  const { state } = useFleet();
  const moving = state.orders.filter(o => o.status === 'in_motion').length;
  const free = state.vehicles.filter(v => v.status === 'available').length;
  const waiting = state.orders.filter(o => o.status === 'waiting').length;
  const fees = state.orders.filter(o => o.status !== 'waiting' && o.status !== 'cancelled').reduce((s, o) => s + o.fee, 0);
  return (
    <section className="wrap" aria-labelledby="promo-h">
      <div className="promo reveal">
        <div>
          <h2 id="promo-h">See it from the dispatch side.</h2>
          <ul className="promo-list">
            {FEATURES.map(([path, icon, label]) => (
              <li key={path}><Link to={`/console/${path}`}><span className="icon-dot"><Icon name={icon} size={18} /></span>{label}</Link></li>
            ))}
          </ul>
          <Link className="btn dark" to="/console/overview">Open console →</Link>
        </div>
        <div className="promo-preview dark" aria-label="Console preview">
          <div className="pv-top"><span className="logo">allot<b>.</b></span><span className="status">Live</span></div>
          <dl className="pv-kpis">
            <div><dt>In motion</dt><dd>{moving}</dd></div>
            <div><dt>Trucks free</dt><dd>{free}/{state.vehicles.length}</dd></div>
            <div><dt>Waiting for a truck</dt><dd>{waiting}</dd></div>
            <div><dt>Fees booked</dt><dd>{money(fees)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(scrollY > 700);
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <button type="button" className={`to-top${show ? ' show' : ''}`} onClick={() => scrollTo({ top: 0 })} aria-label="Back to top" tabIndex={show ? 0 : -1}>
      <Icon name="arrowUp" size={18} />
    </button>
  );
}

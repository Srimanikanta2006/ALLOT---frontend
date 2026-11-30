// Request form, price summary and truck match list, shared by the website and the console.
import { CITIES, GST_MODES, VEHICLES, URGENCY, normalizeRequest, roadKm, money, km, duration, vehicleName } from '../../lib/model.js';
import { Icon } from './Icons.jsx';

// Controlled form: the parent owns `value` and receives every change through onChange(request, note, field).
export function RequestForm({ id, value, onChange, withCompany = false, errors = {} }) {
  const set = (field, v) => {
    const { req, note } = normalizeRequest({ ...value, [field]: v }, field);
    onChange(req, note, field);
  };
  const swap = () => onChange({ ...value, from: value.to, to: value.from }, '', 'swap');
  const evTooFar = roadKm(value.from, value.to) > VEHICLES.ev.rangeKm;
  const vehicle = VEHICLES[value.vehicle];

  return (
    <form id={id} className="req-form" noValidate onSubmit={e => e.preventDefault()}>
      {withCompany && (
        <div className="field shipper-grid">
          <div>
            <label className="label" htmlFor={`${id}-client`}>Shipper / Company</label>
            <input className="input" id={`${id}-client`} maxLength={40} placeholder="e.g. Annapurna Foods" autoComplete="organization"
              value={value.client} onChange={e => set('client', e.target.value)}
              aria-invalid={errors.client ? 'true' : undefined} aria-describedby={errors.client ? `${id}-client-err` : undefined} />
            {errors.client && <p className="err" id={`${id}-client-err`}>{errors.client}</p>}
          </div>
          <div>
            <label className="label" htmlFor={`${id}-phone`}>Contact mobile</label>
            <div className="phone-inline">
              <span>+91</span>
              <input className="input" id={`${id}-phone`} maxLength={14} inputMode="tel" placeholder="98450 12345" autoComplete="tel-national"
                value={value.phone || ''} onChange={e => set('phone', e.target.value)}
                aria-invalid={errors.phone ? 'true' : undefined} aria-describedby={errors.phone ? `${id}-phone-err` : undefined} />
            </div>
            {errors.phone && <p className="err" id={`${id}-phone-err`}>{errors.phone}</p>}
          </div>
        </div>
      )}

      <fieldset className="field">
        <legend className="label">Route</legend>
        <div className="route">
          <label><span className="sr">Pickup city</span>
            <select className="input" value={value.from} onChange={e => set('from', +e.target.value)}>
              {CITIES.map((c, i) => <option key={c.code} value={i} disabled={i === value.to}>{c.name}</option>)}
            </select>
          </label>
          <button type="button" className="swap" onClick={swap} aria-label="Swap pickup and drop-off"><Icon name="swap" size={18} /></button>
          <label><span className="sr">Drop-off city</span>
            <select className="input" value={value.to} onChange={e => set('to', +e.target.value)}>
              {CITIES.map((c, i) => <option key={c.code} value={i} disabled={i === value.from}>{c.name}</option>)}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="label">Vehicle</legend>
        <div className="choices">
          {Object.entries(VEHICLES).map(([key, v]) => (
            <label className="choice" key={key}>
              <input type="radio" name={`${id}-vehicle`} value={key} checked={value.vehicle === key}
                disabled={key === 'ev' && evTooFar} onChange={() => set('vehicle', key)} />
              <span>{v.name}<small>Up to {v.max} t</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      {vehicle.cold && (
        <div className="field">
          <label className="label" htmlFor={`${id}-temp`}>Cargo temperature <output>{value.temp}°C</output></label>
          <input type="range" id={`${id}-temp`} min="-25" max="15" step="1" value={value.temp} onChange={e => set('temp', +e.target.value)} />
        </div>
      )}

      <div className="field">
        <label className="label" htmlFor={`${id}-weight`}>Weight <output>{value.weight.toFixed(1)} t</output></label>
        <input type="range" id={`${id}-weight`} min="0.5" max={vehicle.max} step="0.5" value={value.weight} onChange={e => set('weight', +e.target.value)} />
      </div>

      <fieldset className="field">
        <legend className="label">Timing</legend>
        <div className="choices">
          {Object.entries(URGENCY).map(([key, u]) => (
            <label className="choice" key={key}>
              <input type="radio" name={`${id}-urgency`} value={key} checked={value.urgency === key} onChange={() => set('urgency', key)} />
              <span>{u.name}<small>Pickup in {u.pickup}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="label">Handling &amp; GST billing</legend>
        <div className="ticks">
          <label className="tick"><input type="checkbox" checked={value.fragile} onChange={e => set('fragile', e.target.checked)} /> Fragile</label>
          <label className="tick"><input type="checkbox" checked={value.hazmat} onChange={e => set('hazmat', e.target.checked)} /> Hazardous</label>
          <label className="tick"><input type="checkbox" checked={value.gstMode === 'fcm'} onChange={e => set('gstMode', e.target.checked ? 'fcm' : 'rcm')} /> Invoice with 12% GST (FCM)</label>
        </div>
      </fieldset>

      <div className="field shipper-grid">
        <div>
          <label className="label" htmlFor={`${id}-cargo`}>Cargo description <span>Optional</span></label>
          <input className="input" id={`${id}-cargo`} maxLength={32} placeholder="e.g. Vaccines, steel coils" autoComplete="off"
            value={value.cargo} onChange={e => set('cargo', e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-gstin`}>GSTIN <span>Optional</span></label>
          <input className="input mono" id={`${id}-gstin`} maxLength={15} placeholder="e.g. 29ABCDE1234F1Z5" autoComplete="off"
            value={value.gstin || ''} onChange={e => set('gstin', e.target.value.toUpperCase())}
            aria-invalid={errors.gstin ? 'true' : undefined} aria-describedby={errors.gstin ? `${id}-gstin-err` : undefined} />
          {errors.gstin && <p className="err" id={`${id}-gstin-err`}>{errors.gstin}</p>}
        </div>
      </div>
    </form>
  );
}

export function PriceSummary({ quote, urgency, payer = 'You pay' }) {
  const gstMode = quote.gstMode === 'fcm' ? 'fcm' : 'rcm';
  const gstInfo = GST_MODES[gstMode];
  const gstAmt = quote.gstAmount ?? Math.round(quote.total * gstInfo.rate);
  const ewaySuggested = quote.ewaySuggested ?? quote.total >= 50000;
  return (
    <>
      <div className="total">
        <span>{payer}<small>base freight · + {money(gstAmt)} ({gstInfo.label})</small></span>
        <b>{money(quote.total)}</b>
      </div>
      <div className="split" aria-hidden="true"><div style={{ flexGrow: quote.carrier }} /><div style={{ flexGrow: quote.fee }} /></div>
      <div className="legend">
        <div><b>{money(quote.carrier)}</b>To the carrier</div>
        <div><b>{money(quote.fee)}</b>Our fee</div>
      </div>
      <dl className="facts">
        <div><dt>Distance</dt><dd>{km(quote.km)}</dd></div>
        <div><dt>Transit</dt><dd>{duration(quote.hours)}</dd></div>
        <div><dt>Pickup</dt><dd>{URGENCY[urgency].pickup}</dd></div>
      </dl>
      <p className="compliance-line">
        <span>{gstMode === 'fcm' ? `Invoice total: ${money(quote.total + gstAmt)}` : `5% RCM payable by shipper (${money(gstAmt)})`}</span>
        {ewaySuggested && <span className="tag eway">E-Way Bill required</span>}
      </p>
    </>
  );
}

// onAllot(vehicleId, buttonElement) – the button is passed so confetti can burst from it
export function MatchList({ matches, hazmat, onAllot }) {
  return (
    <ol className="matches">
      {matches.map((m, i) => (
        <li className="match" key={m.vehicle.id}>
          <h3>{vehicleName(m.vehicle)}{i === 0 && <em className="tag">Best match</em>}</h3>
          <p>{m.pickupKm ? `${km(m.pickupKm)} to pickup` : 'At pickup'} · {m.vehicle.driver} · rated {m.vehicle.rating} · {m.vehicle.onTime}% on time{hazmat ? ' · hazmat certified' : ''}</p>
          <div className="score">
            <b>{m.score}<small>MATCH</small></b>
            <button type="button" className="btn small" onClick={e => onAllot(m.vehicle.id, e.currentTarget)}>Allot &amp; dispatch</button>
          </div>
        </li>
      ))}
    </ol>
  );
}

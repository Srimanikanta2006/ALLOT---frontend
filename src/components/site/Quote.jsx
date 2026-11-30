// Request a vehicle: live price → shipper verification → matching trucks → allot & dispatch → track/print.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { price, matchVehicles, settle, VEHICLES, URGENCY, money, vehicleName } from '../../lib/model.js';
import { cleanGstin, cleanMobile } from '../../lib/validate.js';
import { printConsignmentSlip } from '../../lib/export.js';
import { confetti } from '../../lib/confetti.js';
import { RequestForm, PriceSummary, MatchList } from '../shared/Form.jsx';

export default function Quote({ request, note, onRequestChange, onBooked }) {
  const { state, book } = useFleet();
  const toast = useToast();
  const [pane, setPane] = useState('quote'); // quote | matches | done
  const [matches, setMatches] = useState(null);
  const [booked, setBooked] = useState(null);
  const [errors, setErrors] = useState({});
  const token = useRef(0);
  const quote = price(request);

  const change = (req, n, field) => {
    onRequestChange(req, n);
    if (field && errors[field]) setErrors(er => ({ ...er, [field]: undefined }));
    if (pane !== 'quote') { token.current++; setPane('quote'); } // edits make old matches stale
  };

  const findTrucks = () => {
    const errs = {};
    if (request.client.trim().length < 2) errs.client = 'Enter your company or shipper name.';
    const mob = cleanMobile(request.phone);
    if (!mob) errs.phone = 'Enter a 10-digit Indian mobile number.';
    if (request.gstin?.trim() && !cleanGstin(request.gstin)) errs.gstin = 'Enter a valid 15-char GSTIN or leave blank.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById('q')?.querySelector('[aria-invalid=true]')?.focus();
      toast('Complete shipper contact details to match trucks.');
      return;
    }

    const t = ++token.current;
    setMatches(null);
    setPane('matches');
    setTimeout(() => {
      if (t !== token.current) return;
      const s = structuredClone(state);
      settle(s);
      setMatches(matchVehicles(s, { ...request, km: quote.km }).slice(0, 3));
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
  };

  const allot = (vehicleId, button) => {
    const cleanReq = {
      ...request,
      phone: cleanMobile(request.phone) || request.phone,
      gstin: request.gstin?.trim() ? (cleanGstin(request.gstin) || '') : ''
    };
    const id = book(cleanReq, vehicleId);
    if (!id) { toast('That truck was just taken. Pick another.'); findTrucks(); return; }
    confetti(button);
    const v = state.vehicles.find(x => x.id === vehicleId);
    setBooked({
      id,
      vehicleId,
      line: `${vehicleName(v)} is locked to your load at ${money(quote.total)}. Pickup within ${URGENCY[request.urgency].pickup}.`
    });
    setPane('done');
    onBooked(id);
  };

  const copyTrackingLink = async () => {
    if (!booked) return;
    const url = `${window.location.origin}/?track=${encodeURIComponent(booked.id)}#live`;
    try {
      await navigator.clipboard.writeText(url);
      toast(`Tracking link copied for ${booked.id}`);
    } catch {
      toast(`Share URL: /?track=${booked.id}#live`);
    }
  };

  const openPrint = () => {
    if (!booked) return;
    const order = state.orders.find(o => o.id === booked.id);
    const vehicle = state.vehicles.find(v => v.id === (order?.vehicleId || booked.vehicleId));
    if (order && !printConsignmentSlip(order, vehicle)) toast('Allow pop-ups to print the consignment note.');
  };

  const back = () => { token.current++; setPane('quote'); };

  return (
    <section className="quote" id="quote" aria-labelledby="quote-h">
      <div className="wrap">
        <div className="sec-head reveal">
          <div>
            <p className="eyebrow">Request a vehicle</p>
            <h2 id="quote-h">Price it. Match it. <span>Move it.</span></h2>
          </div>
          <p>Set the route, shipper details and load. The price updates as you go and locks the moment a truck is allotted.</p>
        </div>

        <div className="q-grid">
          <div className="q-form-card reveal">
            <RequestForm id="q" value={request} onChange={change} withCompany errors={errors} />
            {note && <p className="note" role="status">{note}</p>}
          </div>

          <aside className="q-out dark reveal" aria-label="Your quote" aria-live="polite">
            {pane === 'quote' && (
              <div className="pane">
                <PriceSummary quote={quote} urgency={request.urgency} />
                <button type="button" className="btn wide" onClick={findTrucks}>Find my truck →</button>
              </div>
            )}
            {pane === 'matches' && (
              <div className="pane">
                <div className="pane-head">
                  <span>{!matches ? 'Scanning the fleet…' : matches.length ? `${matches.length} ${matches.length === 1 ? 'truck' : 'trucks'} matched` : 'No match right now'}</span>
                  <button type="button" className="text-btn" onClick={back}>← Edit load</button>
                </div>
                {matches && (matches.length
                  ? <MatchList matches={matches} hazmat={request.hazmat} onAllot={allot} />
                  : <p className="empty">No {VEHICLES[request.vehicle].name.toLowerCase()} is free for this load{request.hazmat ? ' with hazmat certification' : ''}. Try another vehicle, or check back as deliveries finish.</p>)}
              </div>
            )}
            {pane === 'done' && booked && (
              <div className="pane">
                <p className="eyebrow">Allotted · LR-{booked.id.replace(/^LD-/, '')}</p>
                <p className="order-id">{booked.id}</p>
                <p className="done-line">{booked.line}</p>
                <div className="done-actions">
                  <a className="btn" href="#live">Track it live ↓</a>
                  <button type="button" className="btn ghost small" onClick={copyTrackingLink}>Copy tracking link</button>
                  <button type="button" className="btn ghost small" onClick={openPrint}>Print LR / Quote</button>
                  <Link className="text-btn" to={`/console/overview?order=${booked.id}`}>Open in console</Link>
                  <button type="button" className="text-btn" onClick={back}>New quote</button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}

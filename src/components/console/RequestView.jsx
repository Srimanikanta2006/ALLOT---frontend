// Request a vehicle (console): log a shipper's load into the dispatch queue at a locked price.
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { EMPTY_REQUEST, price } from '../../lib/model.js';
import { cleanGstin, cleanMobile } from '../../lib/validate.js';
import { useTitle } from '../../hooks/index.js';
import { RequestForm, PriceSummary } from '../shared/Form.jsx';

export default function RequestView() {
  useTitle('Request a vehicle · Allot Console');
  const { createOrder } = useFleet();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [request, setRequest] = useState(EMPTY_REQUEST);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const pre = location.state?.prefill;
    if (!pre) return;
    setRequest(r => ({ ...r, client: pre.company || pre.name || r.client, phone: pre.mobile || r.phone }));
  }, [location.state]);

  const change = (req, n, field) => {
    setRequest(req);
    setNote(n);
    if (field && errors[field]) setErrors(er => ({ ...er, [field]: undefined }));
  };

  const submit = e => {
    e.preventDefault();
    const errs = {};
    if (request.client.trim().length < 2) errs.client = "Add the shipper's company name.";
    if (request.phone?.trim() && !cleanMobile(request.phone)) errs.phone = 'Enter a 10-digit Indian mobile number.';
    if (request.gstin?.trim() && !cleanGstin(request.gstin)) errs.gstin = 'Enter a valid 15-char GSTIN or leave blank.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById('rq')?.querySelector('[aria-invalid=true]')?.focus();
      return;
    }
    const cleanReq = {
      ...request,
      phone: request.phone?.trim() ? (cleanMobile(request.phone) || '') : '',
      gstin: request.gstin?.trim() ? (cleanGstin(request.gstin) || '') : ''
    };
    const id = createOrder(cleanReq);
    toast(`${id} added to the dispatch queue`);
    navigate(`/console/dispatch?order=${id}`);
  };

  return (
    <section aria-labelledby="rq-h">
      <div className="view-head">
        <h1 id="rq-h">Request a vehicle</h1>
        <p>Log a shipper's load. It joins the dispatch queue at a locked price, ready to be matched.</p>
      </div>
      <div className="rq-grid">
        <div className="panel pad">
          <RequestForm id="rq" value={request} onChange={change} withCompany errors={errors} />
          {note && <p className="note" role="status">{note}</p>}
        </div>
        <form className="panel rq-sum" onSubmit={submit} aria-label="Quote">
          <PriceSummary quote={price(request)} urgency={request.urgency} payer="Shipper pays" />
          <button type="submit" className="btn wide">Submit to dispatch →</button>
          <p className="fine">Pricing: distance × vehicle rate × timing, plus 15% hazardous and 6% fragile. Carrier keeps 82%.</p>
        </form>
      </div>
    </section>
  );
}

// Footer: in-app callback intake (logged straight to Console Inquiries), navigation links and Bengaluru office info.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { cleanMobile } from '../../lib/validate.js';

const EMPTY = { name: '', company: '', mobile: '', role: '' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your name.';
  if (!cleanMobile(f.mobile)) e.mobile = 'Enter a 10-digit mobile number.';
  if (!f.role) e.role = 'Choose one.';
  return e;
}

function ContactForm() {
  const { addLead } = useFleet();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState('');

  const field = key => ({
    value: form[key],
    onChange: e => { setForm(f => ({ ...f, [key]: e.target.value })); setErrors(er => ({ ...er, [key]: undefined })); },
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': errors[key] ? `c-${key}-err` : undefined
  });

  const submit = e => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) { e.currentTarget.querySelector('[aria-invalid=true]')?.focus(); return; }
    const mob = cleanMobile(form.mobile);
    const id = addLead({
      kind: 'callback',
      name: form.name,
      company: form.company,
      mobile: mob,
      role: form.role
    });
    toast(`Callback ${id} logged for ${form.name.trim()}`);
    setSent(`Thanks, ${form.name.trim().split(' ')[0]}. Request ${id} is logged with our Bengaluru dispatch desk.`);
    setForm(EMPTY);
  };

  return (
    <form className="contact" onSubmit={submit} noValidate aria-label="Request a callback">
      <label className="sr" htmlFor="c-name">Name</label>
      <input className="input" id="c-name" placeholder="Name" autoComplete="name" maxLength={60} {...field('name')} />
      {errors.name && <p className="err" id="c-name-err">{errors.name}</p>}
      <label className="sr" htmlFor="c-company">Company name</label>
      <input className="input" id="c-company" placeholder="Company name (optional)" autoComplete="organization" maxLength={60} {...field('company')} />
      <label className="sr" htmlFor="c-mobile">Mobile</label>
      <div className="phone"><span>+91</span><input className="input" id="c-mobile" placeholder="Mobile" inputMode="tel" autoComplete="tel-national" maxLength={14} {...field('mobile')} /></div>
      {errors.mobile && <p className="err" id="c-mobile-err">{errors.mobile}</p>}
      <label className="sr" htmlFor="c-role">I am a</label>
      <select className="input" id="c-role" required {...field('role')}>
        <option value="">I am a…</option>
        <option>Shipper</option>
        <option>Fleet owner</option>
      </select>
      {errors.role && <p className="err" id="c-role-err">{errors.role}</p>}
      <button className="btn" type="submit">Request callback</button>
      <p className="ok" role="status">{sent}</p>
    </form>
  );
}

export default function Footer() {
  return (
    <footer className="foot dark" id="contact">
      <div className="wrap foot-top">
        <div>
          <h2>Move a load.</h2>
          <p>Tell us what, where and when.</p>
        </div>
        <ContactForm />
      </div>
      <div className="wrap foot-mid">
        <div className="foot-brand">
          <span className="logo">allot<b>.</b></span>
          <p>Freight, matched and in motion.</p>
          <p>Bengaluru, Karnataka</p>
          <a href="mailto:dispatch@allotfreight.in">dispatch@allotfreight.in</a>
        </div>
        <nav className="foot-links" aria-label="Website">
          <a href="#top">Home</a><a href="#how">How it works</a><a href="#live">Live view</a><a href="#quote">Get a quote</a><a href="#fleet">Add your fleet</a>
        </nav>
        <nav className="foot-links" aria-label="Console">
          <Link to="/console/overview">Overview</Link><Link to="/console/dispatch">Dispatch</Link><Link to="/console/fleet">Fleet</Link><Link to="/console/request">Request a vehicle</Link><Link to="/console/inquiries">Inquiries</Link>
        </nav>
      </div>
      <div className="foot-bar">© 2026 Allot Logistics Pvt Ltd · Bengaluru, India</div>
    </footer>
  );
}

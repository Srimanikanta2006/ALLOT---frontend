// Hero: dark rounded showcase card with studio freight artwork and live floating shipment telemetry.
import { useEffect, useRef } from 'react';
import { useFleet } from '../../context/FleetContext.jsx';
import { CITIES, VEHICLES, km, progress, telemetry } from '../../lib/model.js';
import { useFrame, useInView } from '../../hooks/index.js';
import { Icon } from '../shared/Icons.jsx';

export default function Hero() {
  const { state } = useFleet();
  const cardRef = useRef(null);
  const inView = useInView(cardRef);
  const t = useFrame(inView);
  const moving = state.orders.filter(o => o.status === 'in_motion');
  const lead = moving[0] ?? state.orders[0] ?? null;
  const p = lead ? progress(lead) : 0;
  const tel = lead ? telemetry(lead, p, t) : null;
  const truck = lead?.vehicleId && state.vehicles.find(v => v.id === lead.vehicleId);

  // Scroll-linked shrink: writes --hp (0 → 1) on the card, CSS does the rest
  useEffect(() => {
    const card = cardRef.current;
    let id;
    const update = () => { card.style.setProperty('--hp', Math.min(1, scrollY / (innerHeight * 0.8)).toFixed(3)); id = 0; };
    const onScroll = () => { if (!id) id = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true });
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(id); };
  }, []);

  return (
    <section className="hero" id="top">
      <div className="hero-card dark" ref={cardRef}>
        <div className="hero-copy">
          <span className="live-chip"><span className="status">{moving.length} trucks moving now</span></span>
          <h1>Freight, matched<br />and in motion.</h1>
          <p>Post a load. We allot the right commercial vehicle and track it live, from pickup to signed delivery.</p>
          <div className="hero-cta">
            <a className="btn" href="#quote">Get a quote</a>
            <a className="btn ghost" href="#track">Track a load</a>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-media">
            <img src="/hero-freight.webp" alt="Allot commercial reefer container truck staged at night" width="1200" height="896" fetchPriority="high" />
            <div className="hero-vignette" aria-hidden="true" />
          </div>

          {lead && (
            <a className="hero-float top" href="#live" aria-label={`Jump to live view for ${lead.id}`}>
              <div className="hf-row">
                <span className="status mono">{lead.id}</span>
                <span className="mono">{CITIES[lead.from].code} → {CITIES[lead.to].code}</span>
              </div>
              <strong>{VEHICLES[lead.vehicle].name}{truck ? ` · ${truck.plate}` : ''}</strong>
              <div className="hf-meta mono">
                <span>{tel?.speed ? `${tel.speed} km/h` : km(lead.km)}</span>
                {tel?.temp !== null && tel?.temp !== undefined && <span>{tel.temp.toFixed(1)}°C</span>}
                <span>{Math.round(p * 100)}% route</span>
              </div>
              <div className="gauge" aria-hidden="true"><i style={{ width: p * 100 + '%' }} /></div>
            </a>
          )}

          <div className="hero-float bottom" aria-hidden="true">
            <div><strong className="mono">82%</strong><span>Carrier payout</span></div>
            <div><strong className="mono">18%</strong><span>Flat fee</span></div>
            <div><strong className="mono">LR + GST</strong><span>Ready at dispatch</span></div>
          </div>
        </div>

        <a className="hero-down" href="#track" aria-label="Scroll down"><Icon name="chevrons" size={26} /></a>
      </div>
    </section>
  );
}

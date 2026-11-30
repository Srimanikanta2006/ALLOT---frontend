// Vehicle classes on a dark band. Picking one pre-fills the quote form below.
import { VEHICLES, money } from '../../lib/model.js';
import { VehicleArt } from '../shared/Icons.jsx';

export default function Vehicles({ onPick }) {
  return (
    <section className="vehicles dark" aria-labelledby="veh-h">
      <div className="wrap">
        <div className="band-head reveal">
          <h2 id="veh-h">The right truck.</h2>
          <a className="btn" href="#quote">Get a quote</a>
        </div>
        <ul className="veh-grid reveal stagger">
          {Object.entries(VEHICLES).map(([key, v], i) => (
            <li key={key} style={{ '--d': i * 70 + 'ms' }}>
              <button type="button" className="veh-card" onClick={() => onPick(key)} aria-label={`${v.name}, up to ${v.max} tonnes. Use for my quote`}>
                <span className="veh-badge mono">{v.max} t</span>
                <VehicleArt type={key} className="veh-art" />
                <span className="veh-name">{v.name}</span>
                <span className="veh-meta mono">from {money(v.perKm)}/km</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

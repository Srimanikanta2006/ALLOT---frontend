// The six most recent active/completed loads as cards with a mini route map. Moving or delivered loads open in the live view.
import { useNavigate } from 'react-router-dom';
import { useFleet } from '../../context/FleetContext.jsx';
import { progress, routeName, loadLine } from '../../lib/model.js';
import { fitRoute } from '../../lib/map.js';
import { IndiaMap, RouteLine } from '../shared/MapParts.jsx';
import { StatusTag } from '../shared/Telemetry.jsx';

export default function RecentLoads({ onTrack }) {
  const { state } = useFleet();
  const navigate = useNavigate();
  const loads = state.orders
    .filter(o => o.status !== 'cancelled')
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 6);

  const open = o => o.status === 'waiting' ? navigate(`/console/dispatch?order=${o.id}`) : onTrack(o.id);

  return (
    <section className="recent wrap" aria-labelledby="recent-h">
      <div className="reveal">
        <h2 className="section-title left" id="recent-h">Recent loads</h2>
        <p className="section-sub">Latest on the network</p>
      </div>
      <ul className="recent-grid reveal stagger">
        {loads.map((o, i) => (
          <li key={o.id} style={{ '--d': i * 60 + 'ms' }}>
            <button type="button" className="load-card" onClick={() => open(o)}>
              <span className="load-thumb map dark">
                <IndiaMap box={fitRoute(o.from, o.to)} ends={[o.from, o.to]} labels="none">
                  {z => <RouteLine from={o.from} to={o.to} p={progress(o)} z={z} />}
                </IndiaMap>
              </span>
              <StatusTag status={o.status} />
              <span className="load-title">{routeName(o)}</span>
              <span className="load-meta mono">{o.id} · {loadLine(o)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

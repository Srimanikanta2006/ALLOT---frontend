// Live readings for one load, the checkpoint list and the status tag.
import { CITIES, STOPS, clamp, duration, telemetry } from '../../lib/model.js';

export function StatusTag({ status }) {
  if (status === 'waiting') return <span className="tag waiting">Waiting</span>;
  if (status === 'in_motion') return <span className="tag">In motion</span>;
  if (status === 'cancelled') return <span className="tag cancelled">Cancelled</span>;
  return <span className="tag done">Delivered</span>;
}

export function Telemetry({ order, p, t }) {
  const tel = telemetry({ ...order, status: p >= 1 ? 'delivered' : order.status }, p, t);
  const cold = tel.temp !== null;
  return (
    <dl className="tele">
      <div className="metric"><dt>Speed</dt><dd>{tel.speed}<small>km/h</small></dd></div>
      <div className="metric">
        <dt>{cold ? 'Cargo temp' : 'Payload'}</dt>
        <dd>{cold ? tel.temp.toFixed(1) : order.weight.toFixed(1)}<small>{cold ? '°C' : 't'}</small></dd>
        {/* gauge spans the setpoint ±5 °C */}
        {cold && <div className="gauge range" aria-hidden="true"><i /><b style={{ left: clamp((tel.temp - order.temp + 5) / 10) * 100 + '%' }} /></div>}
      </div>
      <div className="metric">
        <dt>Fuel</dt><dd>{Math.round(tel.fuel)}<small>%</small></dd>
        <div className="gauge" aria-hidden="true"><i style={{ width: tel.fuel + '%' }} /></div>
      </div>
      <div className="metric">
        <dt>Arrives in</dt><dd>{p >= 1 ? 'Arrived' : duration(tel.etaH)}</dd>
        <div className="gauge" aria-hidden="true"><i style={{ width: p * 100 + '%' }} /></div>
      </div>
    </dl>
  );
}

export function Stops({ order, p }) {
  return (
    <ol className="stops">
      {STOPS.map(([at, name], i) => (
        <li key={at} className={p >= at ? 'on' : ''}>
          <span>{(Math.round(order.km * at / 5) * 5).toLocaleString('en-IN')} KM</span>
          {name}{i === 0 ? `, ${CITIES[order.from].name}` : i === STOPS.length - 1 ? `, ${CITIES[order.to].name}` : ''}
        </li>
      ))}
    </ol>
  );
}

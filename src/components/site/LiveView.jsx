// Live view of one load: the map zooms to its route, with telemetry and checkpoints beside it.
import { useRef } from 'react';
import { useFleet } from '../../context/FleetContext.jsx';
import { VEHICLES, progress } from '../../lib/model.js';
import { fitRoute } from '../../lib/map.js';
import { useFrame, useInView } from '../../hooks/index.js';
import { IndiaMap, RouteLine, TruckDot } from '../shared/MapParts.jsx';
import { Telemetry, Stops } from '../shared/Telemetry.jsx';

export default function LiveView({ orderId }) {
  const { state } = useFleet();
  const ref = useRef(null);
  const t = useFrame(useInView(ref));

  // The requested load, else the first truck on the road, else the latest delivery
  const pick = state.orders.find(o => o.id === orderId && o.status !== 'waiting')
    ?? state.orders.find(o => o.status === 'in_motion')
    ?? state.orders.find(o => o.status === 'delivered');
  const truck = pick && state.vehicles.find(v => v.id === pick.vehicleId);
  const p = pick ? progress(pick) : 0;

  return (
    <section className="live dark" id="live" aria-labelledby="live-h">
      <div className="wrap">
        <div className="sec-head reveal">
          <div>
            <p className="eyebrow">Live view</p>
            <h2 id="live-h">Every ton, <span>on the map.</span></h2>
          </div>
          <p>Once a truck is allotted, the booking becomes a live feed. You, the carrier and our desk all see the same thing.</p>
        </div>

        <div className="console-card reveal" ref={ref} role="group" aria-label="Shipment being tracked">
          {!pick ? <p className="empty pad">No loads on the road yet. Book one above to watch it move.</p> : <>
            <div className="bar">
              <b>{pick.id}</b>
              <span>{VEHICLES[pick.vehicle].name} · {pick.weight} t{pick.cargo ? ' ' + pick.cargo.toLowerCase() : ''}</span>
              {truck && <span>{truck.plate} · {truck.driver} · rated {truck.rating}</span>}
              <span className="status">{p >= 1 ? 'Delivered · signed' : p > 0.9 ? 'Arriving' : 'In motion'}</span>
            </div>
            <div className="map">
              <IndiaMap box={fitRoute(pick.from, pick.to)} ends={[pick.from, pick.to]} labels="ends">
                {z => <><RouteLine from={pick.from} to={pick.to} p={p} z={z} stops /><TruckDot from={pick.from} to={pick.to} p={p} z={z} selected /></>}
              </IndiaMap>
            </div>
            <Telemetry order={pick} p={p} t={t} />
            <Stops order={pick} p={p} />
          </>}
        </div>
      </div>
    </section>
  );
}

// Domain model: cities, vehicle classes, pricing, fleet seed, matching, dispatch and simulated telemetry.
// Pure functions only (no React, no DOM), so they are easy to test and reuse.

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
export const km = n => `${Math.round(n).toLocaleString('en-IN')} km`;
const pad = n => String(n).padStart(2, '0');
export const duration = h => {
  const m = Math.max(0, Math.round(h * 60));
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h ${pad(m % 60)}m`;
  return `${Math.floor(m / 1440)}d ${Math.round((m % 1440) / 60)}h`;
};
export const ago = (ts, now = Date.now()) => {
  const m = Math.max(0, Math.round((now - ts) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
};
export const seeded = str => {
  let x = 2166136261;
  for (const ch of String(str)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
};

// ---------- Reference data ----------
export const CITIES = [
  { name: 'Ahmedabad', code: 'AMD', lat: 23.02, lon: 72.57 }, { name: 'Bengaluru', code: 'BLR', lat: 12.97, lon: 77.59 },
  { name: 'Chennai', code: 'MAA', lat: 13.08, lon: 80.27 }, { name: 'Delhi', code: 'DEL', lat: 28.61, lon: 77.21 },
  { name: 'Hyderabad', code: 'HYD', lat: 17.39, lon: 78.49 }, { name: 'Jaipur', code: 'JAI', lat: 26.91, lon: 75.79 },
  { name: 'Kochi', code: 'COK', lat: 9.93, lon: 76.27 }, { name: 'Kolkata', code: 'CCU', lat: 22.57, lon: 88.36 },
  { name: 'Lucknow', code: 'LKO', lat: 26.85, lon: 80.95 }, { name: 'Mumbai', code: 'BOM', lat: 19.08, lon: 72.88 },
  { name: 'Nagpur', code: 'NAG', lat: 21.15, lon: 79.09 }, { name: 'Pune', code: 'PNQ', lat: 18.52, lon: 73.86 }
];
export const city = name => CITIES.findIndex(c => c.name === name);

// Indian road-freight rates per km (₹) and payload limits (tonnes)
export const VEHICLES = {
  dry:     { name: 'Container truck', max: 16, perKm: 62 },
  reefer:  { name: 'Reefer truck', max: 10, perKm: 78, cold: true },
  flatbed: { name: 'Trailer', max: 28, perKm: 88 },
  box:     { name: 'Light truck', max: 7, perKm: 34 },
  ev:      { name: 'Electric van', max: 1, perKm: 16, rangeKm: 400 }
};
export const URGENCY = {
  standard:  { name: 'Standard', mult: 1, pickup: '48 h', team: false },
  express:   { name: 'Express', mult: 1.3, pickup: '24 h', team: true },
  overnight: { name: 'Overnight', mult: 1.65, pickup: '6 h', team: true }
};
export const GST_MODES = {
  rcm: { label: 'GTA 5% (RCM)', rate: 0.05 },
  fcm: { label: 'GTA 12% (FCM)', rate: 0.12 }
};
export const FEE = 0.18;
export const MIN_PRICE = 2500;
export const EWAY_THRESHOLD = 50000;
export const AVG_KMH = 45;
export const SIM_SPEED = 300; // demo clock: one real second = five simulated minutes
export const STOPS = [[0, 'Picked up'], [0.27, 'Toll plaza'], [0.52, 'Rest stop'], [0.77, 'State border'], [1, 'Delivered']];

// ---------- Pricing ----------
// Great-circle distance with a 1.18 road factor, rounded to 10 km
export function roadKm(a, b) {
  const p = CITIES[a], q = CITIES[b], r = Math.PI / 180;
  const h = Math.sin((q.lat - p.lat) * r / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin((q.lon - p.lon) * r / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 1.18 / 10) * 10;
}
// Solo drivers rest 8 h after every 12 h at the wheel; express and overnight run two drivers
export const transitHours = (dist, team) => { const drive = dist / AVG_KMH; return drive + (team ? 0 : Math.floor(drive / 12) * 8); };

export function price(req) {
  const v = VEHICLES[req.vehicle], u = URGENCY[req.urgency], dist = roadKm(req.from, req.to);
  let total = dist * v.perKm * u.mult * (req.hazmat ? 1.15 : 1) * (req.fragile ? 1.06 : 1);
  total = Math.max(MIN_PRICE, Math.round(total / 100) * 100);
  const fee = Math.round(total * FEE);
  const gstMode = req.gstMode === 'fcm' ? 'fcm' : 'rcm';
  const gstRate = GST_MODES[gstMode].rate;
  const gstAmount = Math.round(total * gstRate);
  return {
    km: dist,
    total,
    fee,
    carrier: total - fee,
    hours: transitHours(dist, u.team),
    gstMode,
    gstRate,
    gstAmount,
    grandTotal: total + gstAmount,
    ewaySuggested: total >= EWAY_THRESHOLD
  };
}

// ---------- Request form rules ----------
export const EMPTY_REQUEST = {
  client: '', phone: '', gstin: '', gstMode: 'rcm',
  cargo: '', from: city('Hyderabad'), to: city('Delhi'), vehicle: 'reefer',
  urgency: 'standard', weight: 6, temp: -18, fragile: false, hazmat: false
};

// Keeps a request consistent after one field changes. Returns the fixed request and an optional note.
export function normalizeRequest(req, changed) {
  const r = { ...req };
  let note = '';
  if (r.from === r.to) {
    if (changed === 'to') r.from = (r.from + 1) % CITIES.length;
    else r.to = (r.to + 1) % CITIES.length;
  }
  if (r.vehicle === 'ev' && roadKm(r.from, r.to) > VEHICLES.ev.rangeKm) {
    r.vehicle = 'box';
    note = `Electric vans cover routes up to ${VEHICLES.ev.rangeKm} km, so we switched you to a light truck.`;
  }
  r.weight = clamp(r.weight, 0.5, VEHICLES[r.vehicle].max);
  return { req: r, note };
}

// ---------- Orders and fleet ----------
export function createOrder(s, req, createdAt = Date.now()) {
  const q = price(req), v = VEHICLES[req.vehicle];
  const seqNum = s.seq++;
  const o = {
    id: 'LD-' + seqNum,
    lrNo: 'LR-' + seqNum,
    client: String(req.client || 'Online booking').trim().slice(0, 40),
    phone: String(req.phone || '').trim().slice(0, 14),
    gstin: String(req.gstin || '').trim().toUpperCase().slice(0, 15),
    gstMode: q.gstMode,
    gstAmount: q.gstAmount,
    grandTotal: q.grandTotal,
    ewayNo: String(req.ewayNo || '').trim().slice(0, 16),
    cargo: String(req.cargo || '').trim().slice(0, 32),
    from: req.from, to: req.to, vehicle: req.vehicle, weight: clamp(+req.weight, 0.5, v.max),
    temp: v.cold ? clamp(+(req.temp ?? -18), -25, 15) : null, urgency: req.urgency, fragile: !!req.fragile, hazmat: !!req.hazmat,
    km: q.km, hours: q.hours, total: q.total, fee: q.fee, carrier: q.carrier,
    status: 'waiting', createdAt, dispatchedAt: null, deliveredAt: null, cancelledAt: null, podReceiver: '', vehicleId: null
  };
  s.orders.unshift(o);
  return o;
}

export const simMs = o => o.hours * 3600e3 / SIM_SPEED;
export const progress = (o, now = Date.now()) =>
  o.status === 'waiting' || o.status === 'cancelled' ? 0 : o.status === 'delivered' ? 1 : clamp((now - o.dispatchedAt) / simMs(o));

// Close out deliveries whose time has come; frees the truck at the destination
export function settle(s, now = Date.now()) {
  let changed = false;
  for (const o of s.orders) {
    if (o.status === 'in_motion' && progress(o, now) >= 1) {
      o.status = 'delivered';
      o.deliveredAt = o.dispatchedAt + simMs(o);
      if (!o.podReceiver) o.podReceiver = 'Dock receiver (e-POD)';
      const v = s.vehicles.find(x => x.id === o.vehicleId);
      if (v) Object.assign(v, { status: 'available', orderId: null, city: o.to });
      changed = true;
    }
  }
  return changed;
}

// Spec, capacity, range and hazmat are hard filters; the score ranks proximity, rating and punctuality
export function matchVehicles(s, o) {
  const spec = VEHICLES[o.vehicle];
  const dist = o.km ?? roadKm(o.from, o.to);
  return s.vehicles
    .filter(v => v.status === 'available' && v.type === o.vehicle && spec.max >= o.weight &&
      (!spec.rangeKm || dist <= spec.rangeKm) && (!o.hazmat || v.hazmat))
    .map(v => {
      const pickupKm = v.city === o.from ? 0 : roadKm(v.city, o.from);
      const score = Math.min(99, Math.round(55 + 22 * (1 - Math.min(pickupKm, 2000) / 2000) + 12 * (v.rating - 4.6) / 0.4 + 10 * (v.onTime - 90) / 9));
      return { vehicle: v, pickupKm, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function dispatch(s, orderId, vehicleId, now = Date.now()) {
  const o = s.orders.find(x => x.id === orderId), v = s.vehicles.find(x => x.id === vehicleId);
  if (!o || !v || o.status !== 'waiting' || v.status !== 'available') return null;
  Object.assign(o, { status: 'in_motion', vehicleId, dispatchedAt: now });
  Object.assign(v, { status: 'in_transit', orderId });
  return o;
}

export function cancelOrder(s, orderId, now = Date.now()) {
  const o = s.orders.find(x => x.id === orderId);
  if (!o || o.status !== 'waiting') return null;
  Object.assign(o, { status: 'cancelled', cancelledAt: now });
  return o;
}

export function deliverOrder(s, orderId, podReceiver = 'Signed at dock', now = Date.now()) {
  const o = s.orders.find(x => x.id === orderId);
  if (!o || o.status !== 'in_motion') return null;
  Object.assign(o, {
    status: 'delivered',
    deliveredAt: now,
    podReceiver: String(podReceiver || 'Signed at dock').trim().slice(0, 60)
  });
  const v = s.vehicles.find(x => x.id === o.vehicleId);
  if (v) Object.assign(v, { status: 'available', orderId: null, city: o.to });
  return o;
}

export function setOrderEway(s, orderId, ewayNo) {
  const o = s.orders.find(x => x.id === orderId);
  if (!o) return null;
  o.ewayNo = String(ewayNo || '').trim().slice(0, 16);
  return o;
}

export function addVehicle(s, input) {
  if (!VEHICLES[input.type]) return null;
  const cityIdx = Number.isInteger(input.city) && CITIES[input.city] ? input.city : 0;
  const num = s.vehicles.length + 1;
  const v = {
    id: 'v' + String(num).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 5),
    plate: String(input.plate).trim().toUpperCase().slice(0, 20),
    type: input.type,
    city: cityIdx,
    driver: String(input.driver).trim().slice(0, 40),
    phone: String(input.phone || '').trim().slice(0, 14),
    rating: 4.8,
    onTime: 96,
    hazmat: !!input.hazmat,
    status: 'available',
    orderId: null
  };
  s.vehicles.unshift(v);
  return v;
}

export function setVehicleStatus(s, vehicleId, nextStatus) {
  const v = s.vehicles.find(x => x.id === vehicleId);
  if (!v || v.status === 'in_transit') return null;
  if (nextStatus !== 'available' && nextStatus !== 'maintenance') return null;
  v.status = nextStatus;
  return v;
}

export function updateVehicleCity(s, vehicleId, cityIdx) {
  const v = s.vehicles.find(x => x.id === vehicleId);
  if (!v || v.status === 'in_transit' || !CITIES[cityIdx]) return null;
  v.city = cityIdx;
  return v;
}

export function addLead(s, input, now = Date.now()) {
  if (!Array.isArray(s.leads)) s.leads = [];
  const lead = {
    id: 'INQ-' + String(100 + s.leads.length + 1),
    kind: input.kind === 'fleet' ? 'fleet' : 'callback',
    name: String(input.name || '').trim().slice(0, 60),
    company: String(input.company || '').trim().slice(0, 60),
    mobile: String(input.mobile || '').trim().slice(0, 14),
    role: String(input.role || '').trim().slice(0, 24),
    city: Number.isInteger(input.city) ? input.city : null,
    vehicleType: input.vehicleType && VEHICLES[input.vehicleType] ? input.vehicleType : null,
    truckCount: input.truckCount ? Math.max(1, Math.min(500, +input.truckCount || 1)) : null,
    notes: String(input.notes || '').trim().slice(0, 160),
    createdAt: now,
    status: 'new'
  };
  s.leads.unshift(lead);
  return lead;
}

export function markLeadContacted(s, leadId, status = 'contacted') {
  const lead = (s.leads || []).find(l => l.id === leadId);
  if (!lead) return null;
  lead.status = status === 'new' ? 'new' : 'contacted';
  return lead;
}

// Finds a load by its ID ("LD-20418" or "20418") or by the plate of the truck carrying it
export function findLoad(s, mode, input) {
  const q = String(input).toUpperCase().replace(/\s+/g, '');
  if (!q) return null;
  if (mode === 'plate') {
    const v = s.vehicles.find(x => x.plate.replace(/\s+/g, '') === q);
    return v ? s.orders.find(o => o.vehicleId === v.id && o.status === 'in_motion') ?? null : null;
  }
  const id = q.startsWith('LD-') ? q : 'LD-' + q.replace(/^LD/, '');
  return s.orders.find(o => o.id === id) ?? null;
}

export const vehicleName = v => `${VEHICLES[v.type].name} ${v.plate}`;
export const routeName = o => `${CITIES[o.from].name} → ${CITIES[o.to].name}`;
export const loadLine = o => `${VEHICLES[o.vehicle].name} · ${o.weight} t${o.cargo ? ' ' + o.cargo.toLowerCase() : ''}`;

// Simulated readings, smooth and stable per order
export function telemetry(o, p, t) {
  const ph = seeded(o.id)() * 10;
  const moving = o.status === 'in_motion' && p < 1;
  return {
    speed: moving ? Math.round(56 + 6 * Math.sin(t / 3100 + ph) + 3 * Math.sin(t / 1300 + ph)) : 0,
    temp: o.temp === null ? null : o.temp - 0.2 + 0.4 * Math.sin(t / 4700 + ph) + 0.15 * Math.sin(t / 1700 + ph),
    fuel: 82 - 46 * p,
    etaH: o.hours * (1 - p)
  };
}

// ---------- Seed data ----------
export function seed(now = Date.now()) {
  const truck = (id, plate, type, home, driver, phone, rating, onTime, hazmat) =>
    ({ id, plate, type, city: city(home), driver, phone, rating, onTime, hazmat, status: 'available', orderId: null });
  const s = {
    seq: 20418,
    vehicles: [
      truck('v01', 'TS 09 UA 4471', 'reefer', 'Hyderabad', 'Ramesh Kumar', '9849011201', 4.9, 98, true),
      truck('v02', 'DL 01 GC 2209', 'reefer', 'Delhi', 'Gurpreet Singh', '9811022302', 4.7, 95, false),
      truck('v03', 'KL 07 BT 8830', 'reefer', 'Kochi', 'Joseph Mathew', '9847033403', 4.8, 97, false),
      truck('v04', 'MH 04 KX 1180', 'dry', 'Mumbai', 'Suresh Patil', '9820044504', 4.8, 96, false),
      truck('v05', 'GJ 01 HT 5012', 'dry', 'Ahmedabad', 'Lakshmi Devi', '9825055605', 4.9, 99, true),
      truck('v06', 'KA 01 AK 7745', 'dry', 'Bengaluru', 'Rajesh Gowda', '9845066706', 4.6, 92, false),
      truck('v07', 'UP 32 MN 3398', 'dry', 'Lucknow', 'Anil Verma', '9415077807', 4.8, 97, true),
      truck('v08', 'TN 09 CB 6620', 'flatbed', 'Chennai', 'Selvam R', '9840088908', 4.7, 94, false),
      truck('v09', 'RJ 14 GP 9031', 'flatbed', 'Jaipur', 'Manoj Yadav', '9829099009', 4.9, 98, false),
      truck('v10', 'DL 1L AB 4417', 'flatbed', 'Delhi', 'Deepak Sharma', '9810010110', 4.6, 93, true),
      truck('v11', 'WB 23 D 2286', 'box', 'Kolkata', 'Abdul Rahman', '9830021211', 4.8, 96, false),
      truck('v12', 'MH 31 FC 7350', 'box', 'Nagpur', 'Prakash Jadhav', '9822032312', 4.7, 95, false),
      truck('v13', 'MH 12 RT 5104', 'box', 'Pune', 'Imran Shaikh', '9823043413', 4.9, 98, false),
      truck('v14', 'KA 05 EV 0812', 'ev', 'Bengaluru', 'Kiran Reddy', '9900054514', 4.9, 99, false),
      truck('v15', 'MH 02 EV 0347', 'ev', 'Mumbai', 'Arjun Nair', '9821065615', 4.7, 96, false)
    ],
    orders: [],
    leads: [
      {
        id: 'INQ-101',
        kind: 'fleet',
        name: 'Vikramjit Gill',
        company: 'Deccan Cold Chain Pvt Ltd',
        mobile: '9845122334',
        role: 'Fleet owner',
        city: city('Hyderabad'),
        vehicleType: 'reefer',
        truckCount: 6,
        notes: '6 multi-temp reefer units on Hyderabad–NCR & Mumbai lanes.',
        createdAt: now - 3600e3 * 4,
        status: 'new'
      }
    ]
  };
  const add = (req, vehicleId, fraction) => {
    const o = createOrder(s, req, now - 3600e3 * (2 + s.orders.length * 3));
    if (vehicleId) {
      dispatch(s, o.id, vehicleId, now);
      o.dispatchedAt = now - fraction * simMs(o);
      if (fraction >= 1) settle(s, now);
    }
  };
  const C = city;
  add({ client: 'Medivia Labs', phone: '9849055100', gstin: '36AABCM4821K1Z9', ewayNo: '331489204511', cargo: 'Vaccines', from: C('Hyderabad'), to: C('Delhi'), vehicle: 'reefer', weight: 8, temp: -20, urgency: 'express', fragile: true }, 'v01', 0.35);
  add({ client: 'Kirana Mart', phone: '9820411900', gstin: '27AAACK9912M1Z2', ewayNo: '271004589214', cargo: 'Retail stock', from: C('Mumbai'), to: C('Ahmedabad'), vehicle: 'dry', weight: 14, urgency: 'standard' }, 'v04', 0.6);
  add({ client: 'Shakti Turbines', phone: '9840188700', gstin: '33AABCS3301P1Z4', ewayNo: '331998412005', cargo: 'Turbine parts', from: C('Chennai'), to: C('Nagpur'), vehicle: 'flatbed', weight: 24, urgency: 'standard' }, 'v08', 0.15);
  add({ client: 'Pragati Print House', phone: '9831122900', cargo: 'Paper rolls', from: C('Kolkata'), to: C('Lucknow'), vehicle: 'box', weight: 6, urgency: 'standard' }, 'v11', 1);
  add({ client: 'Annapurna Foods', phone: '9847088200', cargo: 'Frozen produce', from: C('Kochi'), to: C('Bengaluru'), vehicle: 'reefer', weight: 9, temp: -18, urgency: 'express' });
  add({ client: 'Vajra Steel', phone: '9829511400', cargo: 'Steel coils', from: C('Jaipur'), to: C('Pune'), vehicle: 'flatbed', weight: 26, urgency: 'standard' });
  add({ client: 'Parcel Pal', phone: '9900188210', cargo: 'Electronics', from: C('Bengaluru'), to: C('Chennai'), vehicle: 'ev', weight: 0.8, urgency: 'overnight', fragile: true });
  return s;
}

export const isValidState = s => !!s && Array.isArray(s.vehicles) && Array.isArray(s.orders) && Number.isInteger(s.seq);

// Backfills newer optional fields when loading an earlier allot.in.v1 snapshot from localStorage
export function normalizeState(s) {
  if (!isValidState(s)) return seed();
  return {
    ...s,
    leads: Array.isArray(s.leads) ? s.leads : [],
    vehicles: s.vehicles.map(v => ({ phone: '', ...v })),
    orders: s.orders.map(o => ({
      lrNo: o.lrNo || ('LR-' + String(o.id || '').replace(/^LD-/, '')),
      phone: o.phone || '',
      gstin: o.gstin || '',
      gstMode: o.gstMode === 'fcm' ? 'fcm' : 'rcm',
      gstAmount: Number.isFinite(o.gstAmount) ? o.gstAmount : Math.round((o.total || 0) * GST_MODES.rcm.rate),
      grandTotal: Number.isFinite(o.grandTotal) ? o.grandTotal : (o.total || 0) + Math.round((o.total || 0) * GST_MODES.rcm.rate),
      ewayNo: o.ewayNo || '',
      podReceiver: o.podReceiver || '',
      cancelledAt: o.cancelledAt ?? null,
      ...o
    }))
  };
}

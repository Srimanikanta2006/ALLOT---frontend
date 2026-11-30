// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  price, roadKm, city, money, MIN_PRICE, EWAY_THRESHOLD, VEHICLES, seed,
  matchVehicles, dispatch, createOrder, cancelOrder, deliverOrder, setOrderEway,
  addVehicle, setVehicleStatus, updateVehicleCity, addLead, markLeadContacted,
  settle, progress, normalizeRequest, normalizeState, findLoad, EMPTY_REQUEST
} from './model.js';

test('Hyderabad to Delhi is a realistic road distance', () => {
  const d = roadKm(city('Hyderabad'), city('Delhi'));
  assert.ok(d > 1400 && d < 1700, `got ${d}`);
});

test('prices are in rupees with Indian digit grouping', () => {
  assert.equal(money(127100), '₹1,27,100');
});

test('price splits into carrier payout plus fee and computes GST & E-Way flag', () => {
  const q = price({ from: city('Hyderabad'), to: city('Delhi'), vehicle: 'reefer', urgency: 'express', hazmat: true, gstMode: 'fcm' });
  assert.equal(q.carrier + q.fee, q.total);
  assert.equal(q.fee, Math.round(q.total * 0.18));
  assert.equal(q.gstRate, 0.12);
  assert.equal(q.gstAmount, Math.round(q.total * 0.12));
  assert.equal(q.grandTotal, q.total + q.gstAmount);
  assert.equal(q.ewaySuggested, q.total >= EWAY_THRESHOLD);
});

test('very short trips fall back to the minimum price', () => {
  assert.equal(price({ from: city('Mumbai'), to: city('Pune'), vehicle: 'ev', urgency: 'standard' }).total, MIN_PRICE);
});

test('express is faster than standard on long routes (two drivers)', () => {
  const r = { from: city('Kochi'), to: city('Delhi'), vehicle: 'dry' };
  assert.ok(price({ ...r, urgency: 'express' }).hours < price({ ...r, urgency: 'standard' }).hours);
});

test('electric van is swapped out on routes beyond its range', () => {
  const { req, note } = normalizeRequest({ ...EMPTY_REQUEST, vehicle: 'ev' }, 'vehicle');
  assert.equal(req.vehicle, 'box');
  assert.match(note, /400 km/);
  const short = normalizeRequest({ ...EMPTY_REQUEST, from: city('Bengaluru'), to: city('Chennai'), vehicle: 'ev', weight: 0.8 }, 'vehicle');
  assert.equal(short.req.vehicle, 'ev');
  assert.ok(roadKm(city('Bengaluru'), city('Chennai')) <= VEHICLES.ev.rangeKm);
});

test('pickup and drop-off can never be the same city', () => {
  const { req } = normalizeRequest({ ...EMPTY_REQUEST, to: EMPTY_REQUEST.from }, 'to');
  assert.notEqual(req.from, req.to);
});

test('weight is clamped to the vehicle capacity', () => {
  assert.equal(normalizeRequest({ ...EMPTY_REQUEST, vehicle: 'box', weight: 30 }, 'vehicle').req.weight, VEHICLES.box.max);
});

test('every seeded waiting load has at least one matching truck', () => {
  const s = seed();
  for (const o of s.orders.filter(x => x.status === 'waiting')) assert.ok(matchVehicles(s, o).length, o.id);
});

test('matching only offers compatible, free, hazmat-certified trucks', () => {
  const s = seed();
  const o = createOrder(s, { ...EMPTY_REQUEST, vehicle: 'dry', weight: 10, hazmat: true });
  const found = matchVehicles(s, o);
  assert.ok(found.length > 0);
  for (const m of found) {
    assert.equal(m.vehicle.type, 'dry');
    assert.equal(m.vehicle.status, 'available');
    assert.ok(m.vehicle.hazmat);
  }
  assert.deepEqual(found.map(m => m.score), [...found.map(m => m.score)].sort((a, b) => b - a));
});

test('a load cannot be dispatched twice and a busy truck cannot be reused', () => {
  const s = seed();
  const [a, b] = s.orders.filter(x => x.status === 'waiting');
  const truck = matchVehicles(s, a)[0].vehicle;
  assert.ok(dispatch(s, a.id, truck.id));
  assert.equal(dispatch(s, a.id, truck.id), null);
  assert.equal(dispatch(s, b.id, truck.id), null);
});

test('settle delivers finished trips and frees the truck at the destination', () => {
  const s = seed();
  const moving = s.orders.find(o => o.status === 'in_motion');
  const later = moving.dispatchedAt + 1e10;
  assert.ok(settle(s, later));
  assert.equal(moving.status, 'delivered');
  assert.equal(progress(moving, later), 1);
  const v = s.vehicles.find(x => x.id === moving.vehicleId);
  assert.equal(v.status, 'available');
  assert.equal(v.city, moving.to);
});

test('waiting loads can be cancelled, and moving loads support manual e-POD delivery & E-Way entry', () => {
  const s = seed();
  const waiting = s.orders.find(o => o.status === 'waiting');
  assert.ok(cancelOrder(s, waiting.id));
  assert.equal(waiting.status, 'cancelled');
  assert.equal(cancelOrder(s, waiting.id), null);

  const moving = s.orders.find(o => o.status === 'in_motion');
  assert.ok(setOrderEway(s, moving.id, '331000123456'));
  assert.equal(moving.ewayNo, '331000123456');
  assert.ok(deliverOrder(s, moving.id, 'R. Subramanian (Warehouse Gate 2)'));
  assert.equal(moving.status, 'delivered');
  assert.equal(moving.podReceiver, 'R. Subramanian (Warehouse Gate 2)');
  const v = s.vehicles.find(x => x.id === moving.vehicleId);
  assert.equal(v.status, 'available');
  assert.equal(v.city, moving.to);
});

test('fleet supports adding trucks, maintenance toggles, and city updates while guarding in-transit trucks', () => {
  const s = seed();
  const added = addVehicle(s, { plate: 'KA 01 TR 9001', type: 'dry', city: city('Bengaluru'), driver: 'Mohan Rao', phone: '9845001122', hazmat: true });
  assert.ok(added);
  assert.equal(added.status, 'available');
  assert.ok(setVehicleStatus(s, added.id, 'maintenance'));
  assert.equal(added.status, 'maintenance');
  assert.ok(updateVehicleCity(s, added.id, city('Pune')));
  assert.equal(added.city, city('Pune'));

  const busy = s.vehicles.find(v => v.status === 'in_transit');
  assert.equal(setVehicleStatus(s, busy.id, 'maintenance'), null);
  assert.equal(updateVehicleCity(s, busy.id, city('Delhi')), null);
});

test('leads can be captured and marked contacted, and legacy state is safely normalized', () => {
  const s = seed();
  const lead = addLead(s, { kind: 'callback', name: 'Asha Menon', company: 'Malabar Spices', mobile: '9847011223', role: 'Shipper' });
  assert.equal(lead.status, 'new');
  assert.ok(markLeadContacted(s, lead.id, 'contacted'));
  assert.equal(lead.status, 'contacted');

  const legacy = { seq: 20420, vehicles: [{ id: 'v1', plate: 'MH 01 AA 1111', type: 'dry', city: 0, driver: 'X', rating: 4.8, onTime: 95, hazmat: false, status: 'available', orderId: null }], orders: [] };
  const norm = normalizeState(legacy);
  assert.deepEqual(norm.leads, []);
  assert.equal(norm.vehicles[0].phone, '');
});

test('loads can be found by ID or by the plate of the truck carrying them', () => {
  const s = seed();
  assert.equal(findLoad(s, 'id', 'ld-20418')?.id, 'LD-20418');
  assert.equal(findLoad(s, 'id', '20418')?.id, 'LD-20418');
  assert.equal(findLoad(s, 'plate', 'ts09ua4471')?.id, 'LD-20418');
  assert.equal(findLoad(s, 'id', 'LD-99999'), null);
  assert.equal(findLoad(s, 'plate', ''), null);
});

test('Indian mobile numbers, GSTINs, plates and E-Way Bill numbers are validated', async () => {
  const { cleanMobile, cleanGstin, cleanPlate, cleanEway } = await import('./validate.js');
  assert.equal(cleanMobile('98450 12345'), '9845012345');
  assert.equal(cleanMobile('+91 98450-12345'), '9845012345');
  assert.equal(cleanMobile('09845012345'), '9845012345');
  assert.equal(cleanMobile('5845012345'), null);
  assert.equal(cleanMobile('98450'), null);
  assert.equal(cleanGstin('29abcde1234f1z5'), '29ABCDE1234F1Z5');
  assert.equal(cleanGstin('bad-gstin'), null);
  assert.equal(cleanPlate('ka05ev0812'), 'KA 05 EV 0812');
  assert.equal(cleanPlate('12345'), null);
  assert.equal(cleanEway('3314 8920 4511'), '331489204511');
  assert.equal(cleanEway('12345'), null);
});

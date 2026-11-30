// Client-side exports: CSV downloads, JSON workspace backup, and printable A4 Lorry Receipt (LR) / Tax Quote.
import { CITIES, GST_MODES, URGENCY, VEHICLES, duration, km, money, routeName } from './model.js';

const csvCell = v => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv(filename, headers, rows) {
  const lines = [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(filename, blob);
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerDownload(filename, blob);
}

function triggerDownload(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportShipmentsCsv(state) {
  const headers = ['Load ID', 'LR No', 'Created At', 'Client', 'Phone', 'GSTIN', 'Origin', 'Destination', 'Distance (km)', 'Vehicle Class', 'Weight (t)', 'Urgency', 'Freight (INR)', 'Carrier Payout (INR)', 'Platform Fee (INR)', 'GST (INR)', 'Grand Total (INR)', 'E-Way Bill', 'Truck Plate', 'Status', 'POD Receiver'];
  const rows = state.orders.map(o => {
    const v = state.vehicles.find(x => x.id === o.vehicleId);
    return [
      o.id, o.lrNo || '', new Date(o.createdAt).toISOString(), o.client, o.phone || '', o.gstin || '',
      CITIES[o.from].name, CITIES[o.to].name, o.km, VEHICLES[o.vehicle].name, o.weight, URGENCY[o.urgency].name,
      o.total, o.carrier, o.fee, o.gstAmount ?? 0, o.grandTotal ?? o.total, o.ewayNo || '', v ? v.plate : '', o.status, o.podReceiver || ''
    ];
  });
  downloadCsv(`allot-shipments-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

export function exportFleetCsv(state) {
  const headers = ['Plate', 'Vehicle Class', 'Max Capacity (t)', 'Hazmat', 'Driver', 'Driver Phone', 'City / Hub', 'Status', 'Current Order', 'Rating', 'On-Time %'];
  const rows = state.vehicles.map(v => [
    v.plate, VEHICLES[v.type].name, VEHICLES[v.type].max, v.hazmat ? 'Yes' : 'No',
    v.driver, v.phone || '', CITIES[v.city].name, v.status, v.orderId || '', v.rating, v.onTime
  ]);
  downloadCsv(`allot-fleet-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// Opens a clean printable A4 Lorry Receipt / Consignment Note in a new tab (Save as PDF supported natively).
export function printConsignmentSlip(order, vehicle) {
  const w = window.open('', '_blank', 'noopener,noreferrer,width=860,height=920');
  if (!w) return false;
  const gstInfo = GST_MODES[order.gstMode === 'fcm' ? 'fcm' : 'rcm'];
  const gstAmt = order.gstAmount ?? Math.round(order.total * gstInfo.rate);
  const grand = order.grandTotal ?? (order.total + gstAmt);
  const html = `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8">
<title>${esc(order.lrNo || order.id)} · Allot Consignment Note</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;background:#fff;padding:32px;line-height:1.45}
  .sheet{max-width:780px;margin:0 auto;border:1.5px solid #111;padding:28px;border-radius:10px}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:16px;margin-bottom:20px}
  .brand{font-size:28px;font-weight:700;letter-spacing:-.04em}.brand b{color:#2f63ff}
  .meta{text-align:right;font-size:12px;color:#444}
  .meta strong{display:block;font-size:15px;color:#111}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px}
  .box{border:1px solid #d4d4d8;border-radius:8px;padding:12px 14px}
  .box h3{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#555;margin-bottom:6px}
  .box p{font-size:13.5px}
  table{width:100%;border-collapse:collapse;margin:16px 0}
  th,td{border:1px solid #d4d4d8;padding:10px 12px;font-size:13px;text-align:left}
  th{background:#f4f4f5;font-weight:600}
  .num{text-align:right;font-variant-numeric:tabular-nums}
  .tot{font-weight:700;background:#eef2ff}
  .foot{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px;padding-top:16px;border-top:1px dashed #a1a1aa}
  .sig{height:58px;border-bottom:1px solid #555;margin-bottom:6px}
  .small{font-size:11.5px;color:#555}
  .print-btn{margin:16px auto 0;display:block;padding:10px 20px;border:0;border-radius:999px;background:#2f63ff;color:#fff;font-weight:600;cursor:pointer}
  @media print{.print-btn{display:none} body{padding:0} .sheet{border:1px solid #111}}
</style></head>
<body>
<div class="sheet">
  <div class="top">
    <div><div class="brand">allot<b>.</b></div><div class="small">Commercial Freight Brokerage · Bengaluru, Karnataka</div></div>
    <div class="meta"><strong>CONSIGNMENT NOTE / LR</strong>
      LR No: ${esc(order.lrNo || 'LR-' + order.id.replace(/^LD-/, ''))} · Load: ${esc(order.id)}<br>
      Issued: ${esc(new Date(order.createdAt).toLocaleString('en-IN'))}<br>
      Status: ${esc(order.status.toUpperCase())}
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <h3>Shipper / Consignor</h3>
      <p><strong>${esc(order.client)}</strong><br>
      ${order.phone ? `Mobile: +91 ${esc(order.phone)}<br>` : ''}
      ${order.gstin ? `GSTIN: ${esc(order.gstin)}` : 'GSTIN: Unregistered / Not provided'}</p>
    </div>
    <div class="box">
      <h3>Route &amp; Vehicle Allotted</h3>
      <p><strong>${esc(routeName(order))} (${esc(km(order.km))})</strong><br>
      ${vehicle ? `Truck: ${esc(vehicle.plate)} (${esc(VEHICLES[vehicle.type].name)})<br>Driver: ${esc(vehicle.driver)}${vehicle.phone ? ` (+91 ${esc(vehicle.phone)})` : ''}` : 'Pending vehicle allotment'}</p>
    </div>
  </div>
  <table>
    <thead><tr><th>Description</th><th>Service &amp; Handling</th><th class="num">Amount (INR)</th></tr></thead>
    <tbody>
      <tr>
        <td>${esc(order.cargo || 'Commercial Freight')} · ${esc(order.weight)} t (${esc(VEHICLES[order.vehicle].name)})</td>
        <td>${esc(URGENCY[order.urgency].name)} (${esc(duration(order.hours))})${order.temp !== null ? ` · ${order.temp}°C` : ''}${order.fragile ? ' · Fragile' : ''}${order.hazmat ? ' · Hazmat' : ''}</td>
        <td class="num">${esc(money(order.total))}</td>
      </tr>
      <tr><td colspan="2">${esc(gstInfo.label)}</td><td class="num">${esc(money(gstAmt))}</td></tr>
      <tr class="tot"><td colspan="2">Total Freight Value (${order.gstMode === 'rcm' ? 'RCM payable by recipient / base quoted' : 'incl. 12% GST'})</td><td class="num">${esc(money(order.gstMode === 'fcm' ? grand : order.total))}</td></tr>
    </tbody>
  </table>
  <p class="small"><strong>Carrier Payout:</strong> ${esc(money(order.carrier))} (82%) &nbsp;|&nbsp; <strong>Allot Fee:</strong> ${esc(money(order.fee))} (18%) &nbsp;|&nbsp; <strong>E-Way Bill:</strong> ${esc(order.ewayNo || (order.total >= 50000 ? 'Required (>= ₹50,000) — pending entry' : 'Optional (< ₹50,000)'))}</p>
  <div class="foot">
    <div><div class="sig"></div><div class="small">Carrier / Driver Signature (${esc(vehicle ? vehicle.driver : 'Pending')})</div></div>
    <div><div class="sig"></div><div class="small">Consignee Proof of Delivery (e-POD)${order.podReceiver ? `: <strong>${esc(order.podReceiver)}</strong>` : ''}</div></div>
  </div>
</div>
<button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
</body></html>`;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

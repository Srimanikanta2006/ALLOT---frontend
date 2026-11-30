// Accepts 10-digit Indian mobiles, optionally written with +91, 91, 0, spaces or dashes. Returns the 10 digits or null.
export function cleanMobile(raw) {
  const digits = String(raw ?? '').replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Accepts standard 15-character Indian GSTIN (e.g. 29ABCDE1234F1Z5). Returns uppercase GSTIN or null.
export function cleanGstin(raw) {
  const s = String(raw ?? '').toUpperCase().replace(/\s+/g, '');
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s) ? s : null;
}

// Normalizes Indian commercial vehicle registration plates (e.g. "KA 01 AB 1234"). Returns formatted plate or null.
export function cleanPlate(raw) {
  const s = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = s.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{4})$/);
  return m ? `${m[1]} ${m[2].padStart(2, '0')} ${m[3]} ${m[4]}` : null;
}

// Accepts 12-digit Indian E-Way Bill numbers. Returns 12 digits or null.
export function cleanEway(raw) {
  const digits = String(raw ?? '').replace(/[\s-]/g, '');
  return /^\d{12}$/.test(digits) ? digits : null;
}

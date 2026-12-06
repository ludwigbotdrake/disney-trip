'use strict';
const CLIENT_ID = '880615614103-so63t24ej0hoss6mqpmmd0q4it8c305t.apps.googleusercontent.com';
const SHEET_ID = '1TB12SwRhk4-54U2K9UrwlN1RJlW2x0ZIGxkKwkEiSU8';
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
const API = 'https://sheets.googleapis.com/v4/spreadsheets/' + SHEET_ID;
const PARK_DAYS = 4;

const PARK_COLOR = { 'Magic Kingdom': '#2F5DA8', 'EPCOT': '#127C7C', 'Hollywood Studios': '#B8452A', 'Animal Kingdom': '#4A7A22', 'Buffer day': '#6B4FA0' };
const CATS = ['Ride', 'Show', 'Character meet', 'Character dining', 'Table service', 'Quick service', 'Snack', 'Experience'];
const CAT = {
  'Ride': { bg: '#E6EEFB', fg: '#1D4F9A', d: 'M3 18c2.5-8 5.5-11 8-6s5.5 2 10-7 M3 18h18 M7 18v-3.5 M12 18v-5 M17 18v-8.5' },
  'Show': { bg: '#F3E8FA', fg: '#6E2C8A', d: 'M12 3.5l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z' },
  'Character meet': { bg: '#FCE8EC', fg: '#A02443', d: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M5 20c.5-3.8 3.4-6 7-6s6.5 2.2 7 6' },
  'Character dining': { bg: '#FFEFDD', fg: '#8A4600', d: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M9.2 10h.01 M14.8 10h.01 M8.8 13.5c1.8 2 4.6 2 6.4 0' },
  'Table service': { bg: '#FFF5D1', fg: '#6E5200', d: 'M7 3v18 M4.5 3v5a2.5 2.5 0 0 0 5 0V3 M17 21V3c-2.4 1.6-3 5-3 8h3' },
  'Quick service': { bg: '#E5F4EA', fg: '#1F6A34', d: 'M5.5 8h13l-1.2 12.5H6.7z M9 8V6.5a3 3 0 0 1 6 0V8' },
  'Snack': { bg: '#FBE7F3', fg: '#982A69', d: 'M7.5 10a4.5 4.5 0 0 1 9 0 M6.5 10h11L12 21z' },
  'Experience': { bg: '#E3F3F3', fg: '#0F6464', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z' }
};
const OTHER_CAT = { bg: '#EDF0F5', fg: '#4A5568', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z' };
const STATUS_COLOR = { Want: '#1F7A3A', Maybe: '#9A5B00', Skip: '#6B7385' };
const STATUS_ORDER = { Want: 0, Maybe: 1, '': 2, Skip: 3 };

const S = {
  token: null, tokenExp: 0, tokenClient: null, loading: false, error: '',
  view: 'parks', park: 'All', cat: 'All', status: 'All', sort: 'category', query: '', hideSkip: false,
  openId: null, openPark: null, toast: null,
  data: null
};

// ---------- helpers ----------
function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'text') n.textContent = v;
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  (kids || []).forEach(c => { if (c == null || c === false) return; n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return n;
}
function icon(d, color, size) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('width', size || 24); s.setAttribute('height', size || 24); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '1.8');
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.appendChild(p); return s;
}
function num(v) { const n = parseFloat(String(v || '').replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; }
function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
function colLetter(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function q(tab) { return "'" + tab.replace(/'/g, "''") + "'"; }
function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : null; }
function catMeta(c) { return CAT[c] || OTHER_CAT; }
function partyCost(o) { const d = S.data; return o.adult * d.adults + o.child * d.children; }
function fmtDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

let toastTimer;
function toast(msg, isErr) {
  S.toast = { msg, isErr }; renderToast();
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { S.toast = null; renderToast(); }, isErr ? 4500 : 1600);
}

// ---------- auth ----------
function restoreToken() {
  try {
    const t = JSON.parse(sessionStorage.getItem('dt_token') || 'null');
    if (t && t.exp > Date.now() + 60000) { S.token = t.token; S.tokenExp = t.exp; }
  } catch (e) {}
}
function initGsi() {
  if (!window.google || !google.accounts || !google.accounts.oauth2) { setTimeout(initGsi, 200); return; }
  S.tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID, scope: SCOPE,
    callback: r => {
      if (r.error) { S.error = 'Sign-in did not finish. Please try again.'; render(); return; }
      S.token = r.access_token; S.tokenExp = Date.now() + (r.expires_in - 60) * 1000;
      try { sessionStorage.setItem('dt_token', JSON.stringify({ token: S.token, exp: S.tokenExp })); } catch (e) {}
      S.error = ''; load();
    }
  });
  render();
}
function signIn() { if (S.tokenClient) S.tokenClient.requestAccessToken({ prompt: '' }); }
function signOut() {
  if (S.token && window.google) google.accounts.oauth2.revoke(S.token, () => {});
  S.token = null; S.data = null; try { sessionStorage.removeItem('dt_token'); } catch (e) {}
  render();
}

async function api(path, opts) {
  if (!S.token || Date.now() > S.tokenExp) { S.token = null; S.error = 'Please sign in again.'; render(); throw new Error('auth'); }
  const r = await fetch(API + path, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/json' }, (opts || {}).headers) }));
  if (r.status === 401) { S.token = null; S.error = 'Your sign-in expired. Please sign in again.'; try { sessionStorage.removeItem('dt_token'); } catch (e) {} render(); throw new Error('auth'); }
  if (r.status === 403 || r.status === 404) { S.error = 'This Google account cannot open the trip sheet. Sign in with an account the sheet is shared with.'; S.token = null; render(); throw new Error('access'); }
  if (!r.ok) throw new Error('Google Sheets answered ' + r.status);
  return r.json();
}
function getRanges(ranges) { return api('/values:batchGet?' + ranges.map(x => 'ranges=' + encodeURIComponent(x)).join('&')); }
function putCell(a1, value) {
  return api('/values/' + encodeURIComponent(a1) + '?valueInputOption=USER_ENTERED', { method: 'PUT', body: JSON.stringify({ values: [[value]] }) });
}

// ---------- data ----------
function toObjects(values) {
  const rows = values || []; const head = (rows[0] || []).map(h => String(h).trim());
  const list = rows.slice(1).map((r, i) => { const o = { _row: i + 2 }; head.forEach((h, j) => { o[h] = r[j] != null ? String(r[j]) : ''; }); return o; });
  return { head, list };
}
async function load() {
  S.loading = true; render();
  try {
    const res = await getRanges(['Options!A1:ZZ', q('Parks and days') + '!A1:Z', q('Add-ons') + '!A1:Z', 'Outfits!A1:Z', 'Settings!A1:B']);
    const [opt, parks, add, out, set] = res.valueRanges.map(v => toObjects(v.values));
    const settings = {}; set.list.forEach(r => { settings[r['Setting']] = r['Value']; });
    S.data = {
      adults: num(settings['Adults']) || 2, children: num(settings['Children']) || 0,
      start: settings['Trip start'] || '', end: settings['Trip end'] || '',
      parks: parks.list.filter(p => p['Park or day']),
      addons: add.list.filter(a => a['Name']),
      outfits: out.list.filter(o => o['Park or day']),
      options: opt.list.filter(o => o['ID'] && o['Name']).map(o => ({
        id: o['ID'], park: o['Park or day'], cat: o['Category'], name: o['Name'], desc: o['Description'], chars: o['Characters'],
        h: num(o['Height minimum (inches)']), adult: num(o['Cost per adult ($)']), child: num(o['Cost per child ($)']),
        res: o['Reservation needed'], book: o['Booking opens'], status: o['Status'], prio: o['Priority'],
        link: o['Link'], notes: o['Notes']
      }))
    };
    S.loading = false; render();
  } catch (e) {
    S.loading = false;
    if (e.message !== 'auth' && e.message !== 'access') { S.error = 'Could not load the sheet. ' + e.message; }
    render();
  }
}

// Find a row by matching key columns, then write one cell. Rows are looked up fresh each time,
// so sorting the sheet never sends a change to the wrong row.
async function saveCell(tab, match, header, value) {
  const res = await getRanges([q(tab) + '!A1:ZZ']);
  const { head, list } = toObjects(res.valueRanges[0].values);
  const col = head.indexOf(header);
  if (col < 0) throw new Error('column ' + header + ' not found');
  const row = list.find(r => Object.keys(match).every(k => r[k] === match[k]));
  if (!row) throw new Error('row not found');
  await putCell(q(tab) + '!' + colLetter(col) + row._row, value);
}
async function saveOption(id, header, value) {
  const hdr = await getRanges(['Options!1:1']);
  const head = (hdr.valueRanges[0].values || [[]])[0];
  const idCol = head.indexOf('ID'), col = head.indexOf(header);
  if (idCol < 0 || col < 0) throw new Error('column not found');
  const ids = await getRanges(['Options!' + colLetter(idCol) + ':' + colLetter(idCol)]);
  const rowIdx = (ids.valueRanges[0].values || []).findIndex(r => r[0] === id);
  if (rowIdx < 1) throw new Error('row ' + id + ' not found');
  await putCell('Options!' + colLetter(col) + (rowIdx + 1), value);
}
async function commit(apply, revert, saver) {
  apply(); render();
  try { await saver(); toast('Saved to the sheet'); }
  catch (e) {
    if (e.message === 'auth' || e.message === 'access') return;
    revert(); render(); toast('Not saved. Reload and try again. (' + e.message + ')', true);
  }
}
function setOption(o, field, header, value) {
  const old = o[field];
  commit(() => { o[field] = value; }, () => { o[field] = old; }, () => saveOption(o.id, header, value));
}

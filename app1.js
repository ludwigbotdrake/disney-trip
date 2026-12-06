'use strict';
const CLIENT_ID = '880615614103-so63t24ej0hoss6mqpmmd0q4it8c305t.apps.googleusercontent.com';
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwzdAa9Wg7cvByyfaQXvrQZsuTO4-mfGnE5xBUf5q5Cf21oLGW2p94LcQsS29gtl78n/exec';
const PARK_DAYS = 4;

const PARK_COLOR = { 'Magic Kingdom': '#2F5DA8', 'EPCOT': '#127C7C', 'Hollywood Studios': '#B8452A', 'Animal Kingdom': '#4A7A22', 'Buffer day': '#6B4FA0' };
const CATS = ['Ride', 'Show', 'Character meet', 'Character dining', 'Table service', 'Quick service', 'Snack', 'Experience', 'Shop'];
const CAT = {
  'Ride': { bg: '#E6EEFB', fg: '#1D4F9A', d: 'M3 18c2.5-8 5.5-11 8-6s5.5 2 10-7 M3 18h18 M7 18v-3.5 M12 18v-5 M17 18v-8.5' },
  'Show': { bg: '#F3E8FA', fg: '#6E2C8A', d: 'M12 3.5l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.1l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z' },
  'Character meet': { bg: '#FCE8EC', fg: '#A02443', d: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M5 20c.5-3.8 3.4-6 7-6s6.5 2.2 7 6' },
  'Character dining': { bg: '#FFEFDD', fg: '#8A4600', d: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M9.2 10h.01 M14.8 10h.01 M8.8 13.5c1.8 2 4.6 2 6.4 0' },
  'Table service': { bg: '#FFF5D1', fg: '#6E5200', d: 'M7 3v18 M4.5 3v5a2.5 2.5 0 0 0 5 0V3 M17 21V3c-2.4 1.6-3 5-3 8h3' },
  'Quick service': { bg: '#E5F4EA', fg: '#1F6A34', d: 'M5.5 8h13l-1.2 12.5H6.7z M9 8V6.5a3 3 0 0 1 6 0V8' },
  'Snack': { bg: '#FBE7F3', fg: '#982A69', d: 'M7.5 10a4.5 4.5 0 0 1 9 0 M6.5 10h11L12 21z' },
  'Experience': { bg: '#E3F3F3', fg: '#0F6464', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z' },
  'Shop': { bg: '#ECEBFB', fg: '#4338A0', d: 'M3.5 12.5V4h8.5l8.5 8.5-8 8z M8 8.5h.01' }
};
const OTHER_CAT = { bg: '#EDF0F5', fg: '#4A5568', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z' };
// ---------- dark mode ----------
// Follows the phone's dark mode setting. Inline colors are swapped through these maps.
const DARK_MQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function isDark() { return !!(DARK_MQ && DARK_MQ.matches); }
const DARK_BG = { '#EDF0F5': '#2A3142', '#172033': '#3B5A9A', '#FFF1DB': '#3D2E14', '#E3F4E8': '#173524',
  '#E6EEFB': '#1E2B45', '#F3E8FA': '#2E2238', '#FCE8EC': '#3A1F27', '#FFEFDD': '#3A2A17', '#FFF5D1': '#36301A',
  '#E5F4EA': '#1B3324', '#FBE7F3': '#3A1E30', '#E3F3F3': '#173434', '#ECEBFB': '#25234A' };
const DARK_FG = { '#4A5568': '#A9B3C7', '#172033': '#E8ECF4', '#7A4500': '#F0C27A', '#1F6A34': '#8FD9A8',
  '#1D4F9A': '#8FB4F0', '#6E2C8A': '#CFA2E6', '#A02443': '#F29AAE', '#8A4600': '#F2B070', '#6E5200': '#E8CF6E',
  '#982A69': '#EFA0CC', '#0F6464': '#7FD6D6', '#4338A0': '#B3AEF2', '#6B7385': '#9AA3B5', '#9B1C1C': '#F28B8B' };
const DARK_LINE = { '#EDF0F5': '#2E3647' };
function themeStyle(s) {
  if (!isDark()) return s;
  return s.replace(/(background|color)\s*:\s*(#[0-9a-fA-F]{6})/g, (m, p, c) => {
    const v = (p === 'background' ? DARK_BG : DARK_FG)[c.toUpperCase()];
    return v ? p + ':' + v : m;
  }).replace(/solid (#[0-9a-fA-F]{6})/g, (m, c) => DARK_LINE[c.toUpperCase()] ? 'solid ' + DARK_LINE[c.toUpperCase()] : m);
}
function themeColor(c) { return isDark() ? (DARK_FG[String(c).toUpperCase()] || c) : c; }
if (DARK_MQ) {
  const redraw = () => { if (typeof render === 'function') render(); };
  if (DARK_MQ.addEventListener) DARK_MQ.addEventListener('change', redraw); else if (DARK_MQ.addListener) DARK_MQ.addListener(redraw);
}

const STATUS_COLOR = { Want: '#1F7A3A', Maybe: '#9A5B00', Skip: '#6B7385' };
const STATUS_ORDER = { Want: 0, Maybe: 1, '': 2, Skip: 3 };

const S = {
  token: null, tokenExp: 0, gsiReady: false, loading: false, error: '',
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
    if (k === 'style') n.style.cssText = themeStyle(v);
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
  p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', themeColor(color)); p.setAttribute('stroke-width', '1.8');
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.appendChild(p); return s;
}
function num(v) { const n = parseFloat(String(v || '').replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; }
function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
function colLetter(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function q(tab) { return "'" + tab.replace(/'/g, "''") + "'"; }
function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : null; }
function catMeta(c) { return CAT[c] || OTHER_CAT; }
// Display a category with each word capitalized. The sheet keeps its own spelling.
function catLabel(c) { return String(c || '').replace(/\b[a-z]/g, m => m.toUpperCase()); }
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
// Google sign-in here only proves who you are. The site never gets access to your files.
// The sheet program checks the proof and the approved list before it answers.
function restoreToken() {
  try {
    const t = JSON.parse(sessionStorage.getItem('dt_id') || 'null');
    if (t && t.exp > Date.now() + 60000) { S.token = t.token; S.tokenExp = t.exp; }
  } catch (e) {}
}
function tokenExp(jwt) {
  try {
    const p = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return p.exp * 1000;
  } catch (e) { return Date.now() + 50 * 60000; }
}
function initGsi() {
  if (!window.google || !google.accounts || !google.accounts.id) { setTimeout(initGsi, 200); return; }
  google.accounts.id.initialize({
    client_id: CLIENT_ID, auto_select: true,
    callback: r => {
      if (!r || !r.credential) { S.error = 'Sign-in did not finish. Please try again.'; render(); return; }
      S.token = r.credential; S.tokenExp = tokenExp(r.credential) - 60000;
      try { sessionStorage.setItem('dt_id', JSON.stringify({ token: S.token, exp: S.tokenExp })); } catch (e) {}
      S.error = ''; load();
    }
  });
  S.gsiReady = true;
  render();
}
function mountGsiButton() {
  const box = document.getElementById('gbtn');
  if (!box || !S.gsiReady || box.childElementCount) return;
  google.accounts.id.renderButton(box, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with' });
}
function clearToken() { S.token = null; try { sessionStorage.removeItem('dt_id'); } catch (e) {} }
function signOut() {
  if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
  clearToken(); S.data = null; render();
}

async function call(body) {
  if (!S.token || Date.now() > S.tokenExp) { clearToken(); S.error = 'Please sign in again.'; render(); throw new Error('auth'); }
  let r;
  try {
    r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ idToken: S.token }, body)) });
  } catch (e) { throw new Error('could not reach the sheet'); }
  let j; try { j = await r.json(); } catch (e) { throw new Error('the sheet sent an unexpected answer'); }
  if (j.ok) return j;
  if (j.error === 'denied') { clearToken(); S.data = null; S.error = 'This Google account is not on the approved list, or the sign-in expired. Please sign in again.'; render(); throw new Error('access'); }
  throw new Error(j.error || 'unknown problem');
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
    const res = await call({ action: 'load' });
    const [opt, parks, add, out, set] = ['Options', 'Parks and days', 'Add-ons', 'Outfits', 'Settings'].map(t => toObjects(res.data[t]));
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

// The sheet program finds the row by its ID or key columns each time,
// so sorting the sheet never sends a change to the wrong row.
function saveCell(tab, match, header, value) { return call({ action: 'saveCell', tab, match, header, value }); }
function saveOption(id, header, value) { return call({ action: 'saveOption', id, header, value }); }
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


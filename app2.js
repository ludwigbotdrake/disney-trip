// ---------- views ----------
function header() {
  const d = S.data;
  return el('header', null, [
    el('div', null, [el('h1', { text: 'Our Disney Trip' })]),
    S.data ? el('div', { style: 'display:flex;gap:8px' }, [
      el('button', { class: 'iconbtn', onclick: load, text: 'Refresh' }),
      el('button', { class: 'iconbtn', onclick: signOut, text: 'Sign out' })
    ]) : null
  ]);
}

function signInView() {
  setTimeout(mountGsiButton, 0);
  return el('main', null, [el('div', { class: 'center' }, [
    el('h2', { text: 'Sign in to see the plan' }),
    el('p', { class: 'muted', text: 'Use a Google account on the approved list. Signing in only shares your name and email address with this site. It does not give access to your files.' }),
    S.error ? el('p', { style: 'color:#9B1C1C;font-size:14px;margin:0', text: S.error }) : null,
    S.gsiReady ? el('div', { id: 'gbtn', style: 'min-height:44px' }) : el('p', { class: 'muted', text: 'Loading…' })
  ])]);
}

// Arrival day first, departure day last. Days with a planned date go between them in date order,
// then days without a date, in the order the sheet lists them.
function parkOrderRank(p) {
  const n = (p['Park or day'] || '').toLowerCase();
  if (n.includes('arriv')) return 0;
  if (n.includes('depart')) return 3;
  return p['Planned date'] ? 1 : 2;
}
function sortedParks() {
  return S.data.parks.map((p, i) => ({ p, i })).sort((a, b) =>
    parkOrderRank(a.p) - parkOrderRank(b.p) ||
    (a.p['Planned date'] || '').localeCompare(b.p['Planned date'] || '') ||
    a.i - b.i).map(x => x.p);
}

function parksView() {
  const d = S.data;
  const cards = sortedParks().map(p => {
    const name = p['Park or day'];
    const its = d.options.filter(o => o.park === name);
    const w = its.filter(o => o.status === 'Want').length, m = its.filter(o => o.status === 'Maybe').length;
    const date = p['Planned date'] ? fmtDate(p['Planned date']) : 'Date not picked yet';
    return el('button', { class: 'card park', onclick: () => { S.openPark = name; render(); } }, [
      el('span', { style: 'width:10px;flex:none;background:' + (PARK_COLOR[name] || '#9AA3B5') }),
      el('span', { style: 'flex:1;padding:12px 14px;display:flex;flex-direction:column;gap:4px' }, [
        el('span', { style: 'font-weight:600;font-size:16px', text: name }),
        el('span', { style: 'font-size:13px;color:#4A5568', text: date }),
        its.length ? el('span', { style: 'font-size:13px', text: w + ' want · ' + m + ' maybe · ' + its.length + ' options' }) : null
      ]),
      el('span', { style: 'align-self:center;padding-right:14px;color:#6B7385', 'aria-hidden': 'true', text: '›' })
    ]);
  });
  return el('main', null, [el('h2', { text: 'Parks and days' })].concat(cards));
}

function filteredOptions() {
  const d = S.data, qy = S.query.trim().toLowerCase();
  const parkOrder = d.parks.map(p => p['Park or day']);
  let rows = d.options.filter(o =>
    (S.park === 'All' || o.park === S.park) && (S.cat === 'All' || o.cat === S.cat) &&
    (S.status === 'All' || (S.status === 'Undecided' ? !o.status : o.status === S.status)) &&
    (!S.hideSkip || o.status !== 'Skip') &&
    (!qy || (o.name + ' ' + o.chars + ' ' + o.desc).toLowerCase().includes(qy)));
  const byName = (a, b) => a.name.localeCompare(b.name);
  const catIdx = c => { const i = CATS.indexOf(c); return i < 0 ? 99 : i; };
  const by = {
    category: (a, b) => catIdx(a.cat) - catIdx(b.cat) || byName(a, b),
    name: byName,
    park: (a, b) => parkOrder.indexOf(a.park) - parkOrder.indexOf(b.park) || byName(a, b),
    costLow: (a, b) => partyCost(a) - partyCost(b) || byName(a, b),
    costHigh: (a, b) => partyCost(b) - partyCost(a) || byName(a, b),
    height: (a, b) => b.h - a.h || byName(a, b),
    status: (a, b) => (STATUS_ORDER[a.status] ?? 2) - (STATUS_ORDER[b.status] ?? 2) || byName(a, b)
  };
  return rows.slice().sort(by[S.sort] || by.category);
}

function select(label, value, opts, onchange) {
  return el('label', { class: 'f' }, [label, el('select', { onchange: e => onchange(e.target.value) },
    opts.map(([v, t]) => { const o = el('option', { value: v, text: t }); if (v === value) o.selected = true; return o; }))]);
}

function optionsView() {
  const d = S.data, rows = filteredOptions();
  const parkOpts = [['All', 'All']].concat(d.parks.map(p => p['Park or day']).filter(n => d.options.some(o => o.park === n)).map(n => [n, n]));
  const search = el('input', { type: 'search', value: S.query, placeholder: 'Try Elsa or Dumbo', 'aria-label': 'Search names and characters' });
  search.addEventListener('input', e => { S.query = e.target.value; renderList(); });
  const list = el('div', { id: 'list', style: 'display:flex;flex-direction:column;gap:12px' });
  const view = el('main', null, [
    el('label', { class: 'f' }, ['Search names and characters', search]),
    el('div', { class: 'grid2' }, [
      select('Park', S.park, parkOpts, v => { S.park = v; render(); }),
      select('Sort by', S.sort, [['category', 'Category'], ['name', 'Name'], ['park', 'Park'], ['costLow', 'Cost, low to high'], ['costHigh', 'Cost, high to low'], ['height', 'Height minimum'], ['status', 'Status']], v => { S.sort = v; render(); }),
      select('Status', S.status, [['All', 'All'], ['Want', 'Want'], ['Maybe', 'Maybe'], ['Skip', 'Skip'], ['Undecided', 'Undecided']], v => { S.status = v; render(); })
    ]),
    el('div', { class: 'chips', onscroll: e => { S.chipX = e.currentTarget.scrollLeft; } }, ['All'].concat(CATS).map(c => el('button', { class: 'chip', 'data-cat': c, 'aria-pressed': String(S.cat === c), onclick: e => {
      // Update only the buttons and the list, so the row of category buttons keeps its scroll position.
      S.cat = c;
      e.currentTarget.parentNode.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
      renderList();
    }, text: catLabel(c) }))),
    list
  ]);
  renderList(list);
  return view;
}
function renderList(target) {
  const list = target || document.getElementById('list'); if (!list) return;
  const rows = filteredOptions();
  list.replaceChildren(
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#4A5568' }, [
      el('span', { text: rows.length + (rows.length === 1 ? ' option' : ' options') }),
      el('button', { style: 'border:0;background:none;cursor:pointer;color:#1d4f9a;font-weight:600;padding:8px 0;min-height:44px', onclick: () => { S.hideSkip = !S.hideSkip; renderList(); }, text: S.hideSkip ? 'Show skipped' : 'Hide skipped' })
    ]),
    ...rows.map(optionCard));
}
function statusPill(s) {
  return el('span', { class: 'pill', style: s ? 'color:#fff;background:' + STATUS_COLOR[s] : 'color:#4A5568;background:#EDF0F5', text: s || 'Undecided' });
}
function optionCard(o) {
  const k = catMeta(o.cat), cost = partyCost(o);
  return el('button', { class: 'card row', onclick: () => { S.openId = o.id; render(); } }, [
    el('span', { class: 'tile', style: 'background:' + k.bg }, [icon(k.d, k.fg)]),
    el('span', { style: 'flex:1;min-width:0' }, [
      el('span', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start' }, [
        el('span', { style: 'font-weight:600;font-size:15px;line-height:1.3', text: o.name }), statusPill(o.status)]),
      el('span', { class: 'meta' }, [
        el('span', { class: 'tag', style: 'background:' + k.bg + ';color:' + k.fg, text: catLabel(o.cat) }),
        el('span', null, [el('span', { class: 'dot', style: 'background:' + (PARK_COLOR[o.park] || '#9AA3B5') }), o.park]),
        el('span', { text: cost ? money(cost) + ' for us' : (o.cat === 'Shop' ? 'Prices vary' : /service|dining|Snack/.test(o.cat) ? 'Price on menu' : 'Included') }),
        o.h ? el('span', { class: 'tag', style: o.h > 36 ? 'background:#FFF1DB;color:#7A4500' : 'background:#E3F4E8;color:#1F6A34', text: (o.h > 36 ? 'Measure first · ' : 'Clear · ') + o.h + ' in' }) : null
      ])
    ])
  ]);
}

function segButtons(values, current, color, onpick) {
  return el('div', { class: 'seg', role: 'group', style: 'grid-template-columns:repeat(' + values.length + ',minmax(0,1fr))' },
    values.map(v => el('button', { class: 'btn', 'aria-pressed': String(current === v), style: current === v ? 'background:' + (typeof color === 'function' ? color(v) : color) + ';color:#fff' : '', onclick: () => onpick(v), text: v })));
}

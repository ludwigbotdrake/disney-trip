function detailSheet() {
  const o = S.data.options.find(x => x.id === S.openId); if (!o) return null;
  const k = catMeta(o.cat), cost = partyCost(o), link = safeUrl(o.link);
  const notes = el('textarea', { rows: 4, value: o.notes });
  notes.addEventListener('change', e => setOption(o, 'notes', 'Notes', e.target.value));
  const close = () => { S.openId = null; render(); };
  return el('div', { class: 'overlay', onclick: e => { if (e.target === e.currentTarget) close(); } }, [
    el('div', { class: 'sheet', role: 'dialog', 'aria-label': o.name }, [
      el('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, [
        el('span', { class: 'tile', style: 'background:' + k.bg }, [icon(k.d, k.fg)]),
        el('div', { style: 'flex:1;display:flex;flex-direction:column;gap:4px' }, [
          el('span', { style: 'font-size:12px;color:#4A5568' }, [el('span', { class: 'dot', style: 'background:' + (PARK_COLOR[o.park] || '#9AA3B5') }), o.park + ' · ' + catLabel(o.cat)]),
          el('span', { style: 'font-family:Fredoka,sans-serif;font-size:22px;font-weight:600;line-height:1.2', text: o.name })
        ]),
        el('button', { class: 'btn', 'aria-label': 'Close', onclick: close, style: 'width:44px;padding:0' }, [icon('M6 6l12 12M18 6L6 18', '#172033', 18)])
      ]),
      o.desc ? el('p', { style: 'margin:0;font-size:14px;line-height:1.45', text: o.desc }) : null,
      el('div', { class: 'grid2' }, [
        el('div', { class: 'fact' }, ['Cost for us', el('b', { text: cost ? money(cost) : (o.cat === 'Shop' ? 'Prices vary' : 'See menu or included') })]),
        el('div', { class: 'fact' }, ['Height', el('b', { text: o.h ? o.h + ' in, ' + (o.h > 36 ? 'measure first' : 'clear') : 'No minimum' })]),
        el('div', { class: 'fact' }, ['Reservation', el('b', { text: o.res === 'Yes' ? 'Book ' + (fmtDate(o.book) || 'ahead') : 'Not needed' })]),
        el('div', { class: 'fact' }, ['Characters', el('b', { text: o.chars || 'None listed' })])
      ]),
      el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [el('span', { style: 'font-size:12px;font-weight:600;color:#4A5568', text: 'Status' }),
        segButtons(['Want', 'Maybe', 'Skip'], o.status, v => STATUS_COLOR[v], v => setOption(o, 'status', 'Status', o.status === v ? '' : v))]),
      el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [el('span', { style: 'font-size:12px;font-weight:600;color:#4A5568', text: 'Priority' }),
        segButtons(['Must do', 'Nice to have'], o.prio, '#2F5DA8', v => setOption(o, 'prio', 'Priority', o.prio === v ? '' : v))]),
      el('label', { class: 'f', style: 'font-weight:600' }, ['Notes (saved when you tap outside the box)', notes]),
      link ? el('a', { href: link, target: '_blank', rel: 'noopener', style: 'font-size:14px;font-weight:600;padding:6px 0', text: "Open on Disney's site" }) : null
    ])
  ]);
}

function parkSheet() {
  const d = S.data, p = d.parks.find(x => x['Park or day'] === S.openPark); if (!p) return null;
  const name = p['Park or day'];
  const close = () => { S.openPark = null; render(); };
  const date = el('input', { type: 'date', value: p['Planned date'] || '', min: d.start || null, max: d.end || null });
  date.addEventListener('change', e => {
    const old = p['Planned date'], v = e.target.value;
    commit(() => { p['Planned date'] = v; }, () => { p['Planned date'] = old; }, () => saveCell('Parks and days', { 'Park or day': name }, 'Planned date', v));
  });
  const outfits = d.outfits.filter(o => o['Park or day'] === name).map(o => {
    const txt = el('input', { value: o['Outfit'], placeholder: 'Outfit idea', 'aria-label': o['Person'] + ' outfit' });
    txt.addEventListener('change', e => { const old = o['Outfit'], v = e.target.value;
      commit(() => { o['Outfit'] = v; }, () => { o['Outfit'] = old; }, () => saveCell('Outfits', { 'Park or day': name, 'Person': o['Person'] }, 'Outfit', v)); });
    const box = el('input', { type: 'checkbox', style: 'width:22px;height:22px' });
    box.checked = o['Purchased'] === 'TRUE';
    box.addEventListener('change', e => { const old = o['Purchased'], v = e.target.checked ? 'TRUE' : 'FALSE';
      commit(() => { o['Purchased'] = v; }, () => { o['Purchased'] = old; }, () => saveCell('Outfits', { 'Park or day': name, 'Person': o['Person'] }, 'Purchased', v)); });
    return el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [
      el('span', { style: 'font-size:13px;font-weight:600', text: o['Person'] }), txt,
      el('label', { style: 'display:flex;align-items:center;gap:8px;font-size:13px;min-height:44px' }, [box, 'Purchased'])]);
  });
  const count = d.options.filter(o => o.park === name).length;
  return el('div', { class: 'overlay', onclick: e => { if (e.target === e.currentTarget) close(); } }, [
    el('div', { class: 'sheet', role: 'dialog', 'aria-label': name }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px' }, [
        el('h2', { text: name }),
        el('button', { class: 'btn', 'aria-label': 'Close', onclick: close, style: 'width:44px;padding:0' }, [icon('M6 6l12 12M18 6L6 18', '#172033', 18)])]),
      p['Notes'] ? el('p', { class: 'muted', style: 'margin:0', text: p['Notes'] }) : null,
      el('label', { class: 'f' }, ['Planned date', date]),
      count ? el('button', { class: 'btn dark', onclick: () => { S.view = 'options'; S.park = name; S.cat = 'All'; S.openPark = null; render(); }, text: 'See all ' + count + ' options' }) : null,
      outfits.length ? el('h2', { style: 'font-size:17px;margin-top:6px', text: 'Outfits' }) : null
    ].concat(outfits))
  ]);
}

function addonsView() {
  const d = S.data;
  return el('main', null, [el('h2', { text: 'Add-ons' })].concat(d.addons.map(a => {
    const cost = num(a['Cost ($)']);
    return el('div', { class: 'card', style: 'padding:14px;display:flex;flex-direction:column;gap:8px' }, [
      el('div', { style: 'display:flex;justify-content:space-between;gap:8px' }, [el('span', { style: 'font-weight:600', text: a['Name'] }),
        el('span', { style: 'font-weight:600;white-space:nowrap', text: cost ? money(cost) : '' })]),
      el('div', { style: 'font-size:12px;color:#4A5568', text: a['Cost basis'] || '' }),
      el('div', { style: 'font-size:13px;color:#4A5568;line-height:1.4', text: a['How it works'] || '' }),
      a['Notes'] ? el('details', { style: 'font-size:13px;color:#4A5568;line-height:1.4' }, [el('summary', { style: 'cursor:pointer;min-height:32px', text: 'Notes' }), a['Notes']]) : null,
      segButtons(['Yes', 'No', 'Undecided'], a['Decision'], '#172033', v => { const old = a['Decision'];
        commit(() => { a['Decision'] = v; }, () => { a['Decision'] = old; }, () => saveCell('Add-ons', { 'Name': a['Name'] }, 'Decision', v)); })
    ]);
  })));
}

function addonTotal(a) {
  const d = S.data, cost = num(a['Cost ($)']), people = d.adults + d.children, b = (a['Cost basis'] || '').toLowerCase();
  if (b === 'per person per day') return cost * people * (/after hours/i.test(a['Name']) ? 1 : PARK_DAYS);
  if (b.startsWith('per person')) return cost * people;
  return cost;
}
function budgetView() {
  const d = S.data;
  const want = d.options.filter(o => o.status === 'Want'), maybe = d.options.filter(o => o.status === 'Maybe');
  const addYes = d.addons.filter(a => a['Decision'] === 'Yes');
  const outfitSum = d.outfits.reduce((t, o) => t + num(o['Cost ($)']), 0);
  const addSum = addYes.reduce((t, a) => t + addonTotal(a), 0);
  const wantSum = want.reduce((t, o) => t + partyCost(o), 0) + addSum + outfitSum;
  const maybeSum = maybe.reduce((t, o) => t + partyCost(o), 0);
  const parkNames = d.parks.map(p => p['Park or day']).filter(n => d.options.some(o => o.park === n));
  const lines = parkNames.map(n => [n, want.filter(o => o.park === n).reduce((t, o) => t + partyCost(o), 0)])
    .concat([['Add-ons marked Yes', addSum], ['Outfits', outfitSum]]);
  return el('main', null, [
    el('h2', { text: 'Budget' }),
    el('div', { style: 'background:#172033;color:#fff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:6px' }, [
      el('span', { class: 'sub', text: 'Everything marked Want, for ' + d.adults + ' adults and ' + d.children + (d.children === 1 ? ' child' : ' children') }),
      el('span', { style: 'font-family:Fredoka,sans-serif;font-size:34px;font-weight:600', text: money(wantSum) }),
      el('span', { class: 'sub', text: 'Adding every Maybe: ' + money(wantSum + maybeSum) })
    ]),
    el('div', { class: 'card', style: 'padding:6px 14px' }, lines.map(([l, v]) =>
      el('div', { style: 'display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #EDF0F5;font-size:14px' }, [el('span', { text: l }), el('b', { text: money(v) })]))),
    el('p', { class: 'muted', style: 'margin:0;font-size:12px' , text: 'Prices exclude tax and tip. Meals without a listed price count as $0. Per person per day add-ons assume ' + PARK_DAYS + ' park days. Lightning Lane amounts are estimates until Disney posts prices.' })
  ]);
}

function navBar() {
  const tabs = [['parks', 'Parks'], ['options', 'Options'], ['addons', 'Add-ons'], ['budget', 'Budget']];
  return el('nav', { 'aria-label': 'Views' }, [el('div', { class: 'in' }, tabs.map(([v, l]) =>
    el('button', { 'aria-current': S.view === v ? 'page' : 'false', onclick: () => { S.view = v; S.openId = null; S.openPark = null; render(); document.getElementById('scroller').scrollTop = 0; }, text: l })))]);
}

function renderToast() {
  let t = document.getElementById('toast');
  if (!S.toast) { if (t) t.remove(); return; }
  if (!t) { t = el('div', { id: 'toast', role: 'status' }); document.body.appendChild(t); }
  t.className = 'toast' + (S.toast.isErr ? ' err' : ''); t.textContent = S.toast.msg;
}

// The scrolling area ends at the top of the bottom menu, so items never slide over it.
function setNavHeight() {
  const nav = document.querySelector('#fixed nav');
  document.documentElement.style.setProperty('--nav-h', (nav ? nav.offsetHeight : 0) + 'px');
}
window.addEventListener('resize', setNavHeight);

// Bottom pull: the phone's own bounce is switched off there, and only the items
// stretch up and spring back. The top bounce is left to the phone.
(function () {
  const sc = document.getElementById('scroller'), app = document.getElementById('app');
  const list = () => app.querySelector('main') || app;
  let pullStart = null;
  const atBottom = () => sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1;
  const settle = () => {
    const m = list();
    if (pullStart === null && !m.style.transform) return;
    pullStart = null;
    m.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1)';
    m.style.transform = '';
  };
  sc.addEventListener('touchstart', () => { pullStart = null; }, { passive: true });
  sc.addEventListener('touchmove', e => {
    const y = e.touches[0].clientY;
    if (pullStart === null) {
      if (!atBottom()) return;
      pullStart = y;
    }
    const d = y - pullStart;
    const m = list();
    if (d >= 0) { pullStart = y; m.style.transform = ''; return; }
    if (e.cancelable) e.preventDefault();
    m.style.transition = 'none';
    m.style.transform = 'translateY(' + Math.max(-140, d * 0.4) + 'px)';
  }, { passive: false });
  sc.addEventListener('touchend', settle);
  sc.addEventListener('touchcancel', settle);
  // Touches outside the list, like on the bottom menu, never move the page.
  document.addEventListener('touchmove', e => {
    if (!sc.contains(e.target) && !e.target.closest('.sheet') && e.cancelable) e.preventDefault();
  }, { passive: false });
})();

function render() {
  const app = document.getElementById('app');
  const sc = document.getElementById('scroller');
  const y = sc.scrollTop;
  const kids = [header()], top = [];
  if (!S.token || !S.data && !S.loading && S.error) kids.push(signInView());
  else if (S.loading || !S.data) kids.push(el('main', null, [el('div', { class: 'center' }, [el('p', { class: 'muted', text: 'Loading the plan…' })])]));
  else {
    kids.push({ parks: parksView, options: optionsView, addons: addonsView, budget: budgetView }[S.view]());
    top.push(navBar());
    if (S.openId) top.push(detailSheet());
    if (S.openPark) top.push(parkSheet());
  }
  app.replaceChildren(...kids.filter(Boolean));
  // The menu and panels sit outside the scrolling area so iPhones keep them in place.
  document.getElementById('fixed').replaceChildren(...top.filter(Boolean));
  setNavHeight();
  const newChips = app.querySelector('.chips');
  if (newChips && S.chipX) {
    const x = S.chipX;
    newChips.scrollLeft = x;
    requestAnimationFrame(() => { newChips.scrollLeft = x; S.chipX = x; });
  }
  // While a detail panel is open, the list behind it cannot scroll.
  sc.style.overflowY = (S.data && (S.openId || S.openPark)) ? 'hidden' : '';
  sc.scrollTop = y;
}

restoreToken();
render();
initGsi();
if (S.token) load();

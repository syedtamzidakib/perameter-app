/* Screens for money and everyday tools. */
window.Screens = window.Screens || [];
window.Screens.push(function (U) {
  'use strict';
  const { h, btn, field, input, select, page, toast, form, render, save, cross } = U, L = Logic, C = Calc;
  const D = () => Store.data;
  const CATS = ['Food', 'Transport', 'Study', 'Mobile and internet', 'Rent and bills', 'Going out', 'Shopping', 'Other'];

  let month = null;
  function spend() {
    const now = new Date(), S = D().spend;
    if (!month) month = [now.getFullYear(), now.getMonth()];
    const key = month[0] + '-' + String(month[1] + 1).padStart(2, '0'), thisMonth = key === L.isoDay(now).slice(0, 7);
    const list = S.filter(x => x.date.startsWith(key)).sort((a, b) => b.date.localeCompare(a.date) || S.indexOf(b) - S.indexOf(a));
    const total = list.reduce((a, x) => a + x.amount, 0), limit = D().budget;
    const by = CATS.map(c => [c, list.filter(x => x.cat === c).reduce((a, x) => a + x.amount, 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const edit = x => {
      const amount = input(x ? String(x.amount / 100) : '', { inputmode: 'decimal', maxlength: 12 }), what = input(x ? x.what : '', { maxlength: 80 });
      const cat = select(x ? x.cat : 'Food', CATS.map(c => [c, c])), date = input(x ? x.date : L.isoDay(new Date()), { type: 'date' });
      form(x ? 'Edit spending' : 'Add spending', [field('How much? (taka)', amount), field('What for? (optional)', what), h('div', { class: 'pair' }, field('Type', cat), field('Date', date))], x ? 'Save changes' : 'Add', () => {
        const p = C.poisha(amount.value);
        if (!p) return 'Write the amount as a number, like 120 or 45.50.';
        if (!L.parseDay(date.value)) return 'Choose a date.';
        const v = { amount: p, what: what.value.trim(), cat: cat.value, date: date.value };
        if (x) Object.assign(x, v); else S.push(Object.assign({ id: L.id() }, v));
        const d = L.parseDay(date.value); month = [d.getFullYear(), d.getMonth()];
        save(); render();
      }, x && (() => { const i = S.indexOf(x); S.splice(i, 1); save(); render(); toast('Deleted', () => { D().spend.splice(i, 0, x); save(); render(); }); }));
    };
    const setLimit = () => { const a = input(limit ? String(limit / 100) : '', { inputmode: 'decimal', maxlength: 12 }); form('Monthly limit', [field('Limit in taka', a, 'Leave empty for no limit')], 'Save limit', () => { const p = a.value.trim() ? C.poisha(a.value) : 0; if (p === null) return 'Write the limit as a number.'; D().budget = p; save(); render(); }); };
    const go = by => { const d = new Date(month[0], month[1] + by, 1); month = [d.getFullYear(), d.getMonth()]; render(); };
    return page(h('div', { class: 'month' }, btn('‹', () => go(-1), 'quiet x', { 'aria-label': 'Earlier month' }), h('h2', null, L.MONTHS[month[1]] + ' ' + month[0]), btn('›', () => go(1), 'quiet x', { 'aria-label': 'Later month', disabled: thisMonth })),
      h('div', { class: 'split' }, h('div', null, h('div', { class: 'result' }, h('span', null, 'Spent'), h('strong', null, C.taka(total)), h('p', null, !limit ? 'No monthly limit set' : total > limit ? C.taka(total - limit) + ' over your limit of ' + C.taka(limit) : C.taka(limit - total) + ' left of ' + C.taka(limit)), limit > 0 && meter(total / limit)),
        h('div', { class: 'actions' }, btn('Add spending', () => edit(), 'main'), btn(limit ? 'Change limit' : 'Set a limit', setLimit, 'quiet')),
        by.length > 0 && h('div', { class: 'bars' }, h('h2', null, 'Where it went'), by.map(b => { const f = h('i'); f.style.width = b[1] / by[0][1] * 100 + '%'; return h('div', null, h('span', null, b[0]), h('b', null, C.taka(b[1])), h('u', null, f)); }))),
        h('div', null, h('h2', null, 'Everything this month'), list.length ? h('ul', { class: 'list' }, list.map(x => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => edit(x) }, h('span', { class: 'what' }, x.what || x.cat, h('small', null, L.dayText(x.date) + (x.what ? ', ' + x.cat : ''))), h('b', null, C.taka(x.amount)))))) : h('p', { class: 'muted' }, 'Nothing written down yet.'))));
  }
  function meter(v) { const f = h('i'); f.style.width = Math.min(100, v * 100) + '%'; return h('div', { class: 'meter' }, f); }

  function split() {
    const P = D().bill, out = h('div', { role: 'status' });
    while (P.length < 2) P.push({ name: '', paid: '' });
    const show = () => {
      const bad = P.find(p => p.paid.trim() && C.poisha(p.paid) === null);
      const people = P.map((p, i) => ({ name: p.name.trim() || 'Person ' + (i + 1), paid: C.poisha(p.paid) || 0 }));
      const r = C.settle(people);
      out.replaceChildren(h('div', { class: 'result' }, h('span', null, 'Each person’s share'), h('strong', null, bad ? '–' : C.taka(r.share)), h('p', null, bad ? '“' + bad.paid + '” isn’t an amount. Write a number.' : C.taka(r.total) + ' in total, ' + people.length + ' people')),
        !bad && r.total > 0 ? h('ul', { class: 'list' }, r.pay.length ? r.pay.map(x => h('li', { class: 'owe' }, h('span', { class: 'what' }, x.from + ' gives ' + x.to), h('b', null, C.taka(x.amount)))) : h('li', { class: 'owe' }, 'Nobody owes anything.')) : '');
    };
    show();
    return page(h('div', { class: 'split' }, h('div', null, h('p', { class: 'muted' }, 'Add everyone who shares the bill. If someone paid nothing, leave their amount empty.'),
      P.map((p, i) => h('div', { class: 'grow money' }, input(p.name, { id: 'bn' + i, maxlength: 40, placeholder: 'Name', 'aria-label': 'Name of person ' + (i + 1), oninput: e => { p.name = e.target.value; save(); show(); } }),
        input(p.paid, { id: 'bp' + i, inputmode: 'decimal', maxlength: 12, placeholder: 'Paid', 'aria-label': 'Taka paid by person ' + (i + 1), oninput: e => { p.paid = e.target.value; save(); show(); } }), P.length > 2 ? cross('Remove person ' + (i + 1), () => { P.splice(i, 1); save(); render(); }) : h('span'))),
      h('div', { class: 'actions' }, btn('Add person', () => { P.push({ name: '', paid: '' }); save(); render(); document.getElementById('bn' + (P.length - 1)).focus(); }, 'quiet'),
        btn('Clear', () => { const old = P.slice(); D().bill = []; save(); render(); toast('Cleared', () => { D().bill = old; save(); render(); }); }, 'quiet'))), h('aside', null, out)));
  }

  function age() {
    const out = h('div', { class: 'result', role: 'status' }), more = h('p', { class: 'need' });
    const show = () => {
      const a = dob.value && on.value ? C.age(dob.value, on.value) : null;
      const s = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
      out.replaceChildren(h('span', null, 'Age'), h('strong', { class: a ? null : 'dash' }, a ? s(a.years, 'year') : '–'), h('p', null, a ? s(a.months, 'month') + ' and ' + s(a.days, 'day') : dob.value && on.value ? 'The birth date has to come first.' : 'Choose your date of birth.'));
      more.textContent = a ? a.total.toLocaleString('en') + ' days in total. ' + (a.birthday ? 'Next birthday in ' + s(a.birthday, 'day') + '.' : 'Happy birthday!') : '';
    };
    const dob = input('', { id: 'dob', type: 'date', oninput: () => show() }), on = input(L.isoDay(new Date()), { id: 'on', type: 'date', oninput: () => show() });
    show();
    return page(h('div', { class: 'split' }, h('div', null, field('Date of birth', dob), field('Age on this date', on, 'Forms often name a date. Put it here.'), more), h('aside', null, out)));
  }

  const conv = { group: 'Length', from: 'Inch', to: 'Centimetre', v: '1' };
  function units() {
    const c = conv, names = Object.keys(C.UNITS[c.group]).map(n => [n, n]), out = h('div', { class: 'result', role: 'status' });
    const show = () => { const v = L.num(c.v); out.replaceChildren(h('span', null, v === null ? 'Type a number' : c.v + ' ' + c.from), h('strong', { class: 'long' }, v === null ? '–' : C.nice(C.convert(c.group, v, c.from, c.to))), h('p', null, c.to)); };
    const s = (label, k, o) => field(label, select(c[k], o, { id: 'u-' + k, onchange: e => { c[k] = e.target.value; if (k === 'group') { const n = Object.keys(C.UNITS[c.group]); c.from = n[0]; c.to = n[1]; render(); document.getElementById('u-group').focus(); } else show(); } }));
    show();
    return page(h('div', { class: 'split' }, h('div', null, s('Kind', 'group', Object.keys(C.UNITS).map(n => [n, n])), field('Number', input(c.v, { id: 'u-v', type: 'number', inputmode: 'decimal', step: 'any', oninput: e => { c.v = e.target.value; show(); } })),
      h('div', { class: 'pair' }, s('From', 'from', names), s('To', 'to', names)), h('div', { class: 'actions' }, btn('Swap', () => { [c.from, c.to] = [c.to, c.from]; render(); }, 'quiet')), c.group === 'Area' && h('p', { class: 'note' }, 'Katha and bigha differ between districts. Check the local size before using this for land.')), h('aside', null, out)));
  }

  return { spend, split, age, units };
});

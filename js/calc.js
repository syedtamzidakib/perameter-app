/* Rules for the everyday tools. No page access, so tests/unit.html can check them. */
(function () {
  'use strict';
  const L = Logic, C = {};

  // p is a whole percentage. Whole-number arithmetic throughout.
  C.attendance = function (held, came, p) {
    const now = held ? came / held * 100 : 0;
    if (came * 100 >= p * held) return { now, ok: true, miss: p ? Math.floor((came * 100 - p * held) / p) : Infinity };
    return { now, ok: false, attend: p >= 100 ? Infinity : Math.ceil((p * held - came * 100) / (100 - p)) };
  };

  // Years, months and days between two calendar days. Months end on their last day (31 Jan + 1 month = 28 Feb).
  C.age = function (from, to) {
    const a = L.parseDay(from), b = L.parseDay(to);
    if (!a || !b || b < a) return null;
    const add = m => { const y = a.getFullYear() + Math.floor((a.getMonth() + m) / 12), k = (a.getMonth() + m) % 12; return new Date(y, k, Math.min(a.getDate(), new Date(y, k + 1, 0).getDate())); };
    let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (add(m) > b) m--;
    const utc = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    let next = 12 * (Math.floor(m / 12) + 1); if (m % 12 === 0 && +add(m) === +b) next = m;
    return { years: Math.floor(m / 12), months: m % 12, days: Math.round((utc(b) - utc(add(m))) / 864e5), total: Math.round((utc(b) - utc(a)) / 864e5), birthday: Math.round((utc(add(next)) - utc(b)) / 864e5) };
  };

  // Each unit's size in the group's base unit. Temperature is handled separately.
  C.UNITS = {
    Length: { 'Millimetre': .001, 'Centimetre': .01, 'Metre': 1, 'Kilometre': 1000, 'Inch': .0254, 'Foot': .3048, 'Yard': .9144, 'Mile': 1609.344 },
    Weight: { 'Milligram': 1e-6, 'Gram': .001, 'Kilogram': 1, 'Tonne': 1000, 'Ounce': .028349523125, 'Pound': .45359237, 'Maund (40 kg)': 40 },
    Temperature: { 'Celsius': 0, 'Fahrenheit': 0, 'Kelvin': 0 },
    Area: { 'Square metre': 1, 'Square foot': .09290304, 'Decimal (shotangsho)': 40.468564224, 'Katha (720 sq ft)': 66.8901888, 'Bigha (20 katha)': 1337.803776, 'Acre': 4046.8564224, 'Hectare': 10000, 'Square kilometre': 1e6 },
    Volume: { 'Millilitre': .001, 'Litre': 1, 'Cubic metre': 1000, 'Teaspoon (5 ml)': .005, 'Cup (250 ml)': .25 },
    Speed: { 'Metre per second': 1, 'Kilometre per hour': 1 / 3.6, 'Mile per hour': .44704 },
    'File size': { 'Byte': 1, 'KB': 1e3, 'MB': 1e6, 'GB': 1e9, 'TB': 1e12, 'KiB (1024)': 1024, 'MiB': 1048576, 'GiB': 1073741824 }
  };
  C.convert = function (group, v, from, to) {
    if (group !== 'Temperature') return v * C.UNITS[group][from] / C.UNITS[group][to];
    const k = from === 'Celsius' ? v + 273.15 : from === 'Kelvin' ? v : (v - 32) * 5 / 9 + 273.15;
    return to === 'Celsius' ? k - 273.15 : to === 'Kelvin' ? k : (k - 273.15) * 9 / 5 + 32;
  };
  C.nice = n => { const r = Number(n.toPrecision(8)); return Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-6) ? String(r) : r.toLocaleString('en', { maximumFractionDigits: 10 }); };

  /* Money is kept in poisha (whole numbers) so nothing goes missing in rounding. */
  C.poisha = function (s) {
    const m = /^\s*(\d{1,9})(?:\.(\d{1,2}))?\s*$/.exec(String(s).replace(/,/g, ''));
    return m ? +m[1] * 100 + +((m[2] || '') + '00').slice(0, 2) : null;
  };
  C.taka = p => '৳' + (Math.abs(p) / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });

  // people: [{name, paid}] in poisha. Extra poisha go to the first people, one each.
  C.settle = function (people) {
    const total = people.reduce((a, p) => a + p.paid, 0), n = people.length, base = Math.floor(total / n);
    const bal = people.map((p, i) => ({ name: p.name, v: p.paid - base - (i < total - base * n ? 1 : 0) }));
    const pay = [];
    for (;;) {
      bal.sort((a, b) => a.v - b.v);
      const a = bal[0], b = bal[n - 1];
      if (a.v >= 0) break;
      const v = Math.min(-a.v, b.v);
      a.v += v; b.v -= v; pay.push({ from: a.name, to: b.name, amount: v });
    }
    return { total, share: base, pay };
  };

  C.count = function (t) {
    const w = t.trim() ? t.trim().split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length : 0;
    return {
      words: w, chars: [...t].length, solid: [...t.replace(/\s/g, '')].length,
      sentences: (t.match(/[^.!?।]*[\p{L}\p{N}][^.!?।]*([.!?।]+|$)/gu) || []).length,
      paragraphs: t.split(/\n+/).filter(p => p.trim()).length
    };
  };

  C.shuffle = function (list) {
    const a = list.slice(), r = new Uint32Array(1);
    for (let i = a.length - 1; i > 0; i--) {
      const max = Math.floor(4294967296 / (i + 1)) * (i + 1);
      do crypto.getRandomValues(r); while (r[0] >= max);
      const j = r[0] % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  C.groups = (names, n) => { const g = Array.from({ length: n }, () => []); C.shuffle(names).forEach((x, i) => g[i % n].push(x)); return g; };

  /* Citations come back as pieces: [text, italic]. Authors are typed "First Last", separated by ; */
  C.cite = function (style, kind, f) {
    const v = k => (f[k] || '').trim(), dot = s => s ? (/[.?!]$/.test(s) ? s : s + '.') : '';
    const people = v('authors').split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(s => {
      const p = s.split(/\s+/), last = p.pop();
      return { first: p.join(' '), last };
    });
    const org = f.org === true, d = L.parseDay(f.date), year = d ? String(d.getFullYear()) : v('year');
    const out = [], put = (t, i) => { if (t) out.push([t, !!i]); };
    if (style === 'apa') {
      const names = people.map(p => p.last + (p.first ? ', ' + p.first.split(/[\s.]+/).filter(Boolean).map(x => x.split('-').map(y => y[0].toUpperCase() + '.').join('-')).join(' ') : ''));
      const who = org ? v('authors') : names.length < 2 ? names.join('') : names.length > 20 ? names.slice(0, 19).join(', ') + ', … ' + names[names.length - 1] : names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
      const when = '(' + (kind === 'web' && d ? year + ', ' + L.MONTHS[d.getMonth()] + ' ' + d.getDate() : year || 'n.d.') + '). ';
      // With no author, the title moves to the front.
      const title = () => { if (kind === 'journal') put(dot(v('title')) + ' '); else { put(v('title').replace(/\.$/, ''), true); put(/[?!]$/.test(v('title')) ? ' ' : '. '); } };
      if (who) { put(dot(who) + ' ' + when); title(); } else { title(); put(when); }
      if (kind === 'book') put(dot(v('source')));
      if (kind === 'web') { put(v('source') && v('source') !== who ? dot(v('source')) + ' ' : ''); put(v('url')); }
      if (kind === 'journal') { put(v('source'), true); if (v('volume')) { put(', '); put(v('volume'), true); } put((v('issue') ? '(' + v('issue') + ')' : '') + (v('pages') ? ', ' + v('pages').replace(/\s*-\s*/g, '–') : '') + '.'); put(v('url') && ' ' + v('url')); }
    } else {
      const p = people, full = x => [x.first, x.last].filter(Boolean).join(' '), rev = x => x.last + (x.first ? ', ' + x.first : '');
      const who = org ? v('authors') : !p.length ? '' : p.length === 1 ? rev(p[0]) : p.length === 2 ? rev(p[0]) + ', and ' + full(p[1]) : rev(p[0]) + ', et al.';
      put(who && dot(who) + ' ');
      const mon = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
      if (kind === 'book') { put(v('title').replace(/\.$/, ''), true); put('. '); put([v('source'), year].filter(Boolean).join(', ') + '.'); }
      else {
        put('“' + dot(v('title')) + '” '); put(v('source'), true);
        const rest = kind === 'web' ? [d ? d.getDate() + ' ' + mon[d.getMonth()] + ' ' + year : year, v('url').replace(/^https?:\/\//, '')]
          : [v('volume') && 'vol. ' + v('volume'), v('issue') && 'no. ' + v('issue'), year, v('pages') && (/[-–]/.test(v('pages')) ? 'pp. ' : 'p. ') + v('pages').replace(/\s*-\s*/g, '–'), v('url')];
        put((v('source') ? ', ' : '') + rest.filter(Boolean).join(', ') + '.');
      }
    }
    return out;
  };

  /* ---- calendar ---- */
  // Items are saved classes ({subject, day, start, end, room}) or exams ({subject, date, time, place}).
  const two = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate());
  function when(x, now) {
    const isClass = x.day !== undefined;
    const d = isClass ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + (x.day - now.getDay() + 7) % 7) : L.parseDay(x.date);
    const start = isClass ? x.start : x.time;
    // An exam with no time takes the whole day. One with a time gets an hour, as only its start is known.
    if (!start) return { day: true, a: ymd(d), b: ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), isClass };
    const t = m => ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + Math.floor(m / 1440))) + 'T' + two(Math.floor(m / 60) % 24) + two(m % 60) + '00';
    return { a: t(L.mins(start)), b: t(isClass ? L.mins(x.end) : L.mins(start) + 60), isClass };
  }
  const label = (x, w) => w.isClass ? x.subject : x.subject + (/exam|test|quiz|midterm|final|viva/i.test(x.subject) ? '' : ' exam');
  C.calendarUrl = function (x, now) {
    const w = when(x, now), q = { action: 'TEMPLATE', text: label(x, w), dates: w.a + '/' + w.b, location: x.room || x.place || '' };
    if (w.isClass) q.recur = 'RRULE:FREQ=WEEKLY';
    return 'https://calendar.google.com/calendar/render?' + Object.keys(q).filter(k => q[k]).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
  };
  // Lines are at most 75 bytes, as the format asks, without cutting a character in half.
  function fold(line) {
    let out = '', n = 0;
    for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; }
    return out;
  }
  C.ics = function (classes, exams, now) {
    const esc = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
    const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
    const event = (x, i) => {
      const w = when(x, now), v = w.day ? ';VALUE=DATE:' : ':', place = x.room || x.place;
      return ['BEGIN:VEVENT', 'UID:' + stamp + '-' + i + '@perameter', 'DTSTAMP:' + stamp, 'DTSTART' + v + w.a, 'DTEND' + v + w.b, 'SUMMARY:' + esc(label(x, w)), place && 'LOCATION:' + esc(place), w.isClass && 'RRULE:FREQ=WEEKLY',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(label(x, w)), 'TRIGGER:' + (w.isClass ? '-PT15M' : w.day ? '-PT12H' : '-P1D'), 'END:VALARM', 'END:VEVENT'].filter(Boolean);
    };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PERAmeter//EN', 'CALSCALE:GREGORIAN'].concat(...classes.concat(exams).map(event), 'END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
  };

  /* ---- the pera meter ---- */
  /* How much today holds, from 0 to 100. Classes still to come, exams soon and open to-dos push it up; finishing
     things brings it down. level: 0 chill, 1 normal, 2 full. reasons say what moved it, biggest first. */
  C.pera = function (d, now) {
    const at = now.getHours() * 60 + now.getMinutes(), many = (n, w, ws) => n + ' ' + (n === 1 ? w : ws || w + 's');
    const why = [], add = (points, text) => { if (points > 0) why.push({ points, text }); };
    const left = L.classesOn(d.classes, now.getDay()).filter(c => L.mins(c.end) > at).length;
    add(Math.min(35, left * 10), many(left, 'class', 'classes') + ' left today');
    // An exam from earlier today stops counting three hours after it starts.
    const exams = d.exams.map(e => ({ e, n: L.daysUntil(e.date, now) })).filter(x => x.n >= 0 && x.n <= 14 && !(x.n === 0 && x.e.time && L.mins(x.e.time) + 180 < at)).sort((a, b) => a.n - b.n);
    const worth = n => n <= 1 ? 60 : n <= 3 ? 40 : n <= 7 ? 22 : 10;
    if (exams.length) add(worth(exams[0].n), label(exams[0].e, {}) + (exams[0].n > 1 ? ' in ' + exams[0].n + ' days' : ' ' + L.untilText(exams[0].n).toLowerCase()));
    const more = exams.slice(1).filter(x => x.n <= 7).length;
    add(Math.min(16, more * 8), many(more, 'more exam') + ' within a week');
    const due = d.tasks.filter(t => !t.done && t.due).map(t => L.daysUntil(t.due, now)), late = due.filter(n => n < 0).length, soon = due.filter(n => n >= 0 && n <= 1).length;
    add(Math.min(28, late * 14), many(late, 'to-do') + ' overdue');
    add(Math.min(24, soon * 12), many(soon, 'to-do') + ' due by tomorrow');
    const score = Math.min(100, why.reduce((a, x) => a + x.points, 0));
    return {
      score, level: score < 34 ? 0 : score < 67 ? 1 : 2, empty: !d.classes.length && !d.exams.length && !d.tasks.length,
      exam: exams.length > 0 && exams[0].n <= 3, late: late > 0, reasons: why.sort((a, b) => b.points - a.points).map(x => x.text)
    };
  };

  window.Calc = C;
})();

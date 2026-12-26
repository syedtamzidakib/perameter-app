/* Screens for study and writing tools. GPA and the cover page are in app.js. */
window.Screens = window.Screens || [];
window.Screens.push(function (U) {
  'use strict';
  const { h, btn, field, input, select, area, work, saveCard, page, toast, form, render, save, fileName, cross, copy } = U, L = Logic, C = Calc;
  const D = () => Store.data;
  const whole = (el, max) => { const v = Number(el.value); return el.value !== '' && Number.isInteger(v) && v >= 0 && v <= max ? v : null; };
  const big = (label, value, text) => [h('span', null, label), h('strong', { class: value === '–' ? 'dash' : null }, value), h('p', null, text)];
  const num = (id, value, props) => input(value, Object.assign({ id, type: 'number', inputmode: 'decimal', min: 0, step: 'any' }, props));

  function attendance() {
    const out = h('div', { class: 'result', role: 'status' });
    const show = () => {
      const t = whole(held, 9999), c = whole(came, 9999), p = whole(pc, 100);
      if (t === null || c === null || p === null || !t) return out.replaceChildren(...big('Attendance', '–', 'Fill in the boxes with whole numbers.'));
      if (c > t) return out.replaceChildren(...big('Attendance', '–', 'You can’t attend more classes than were held.'));
      const r = C.attendance(t, c, p), n = r.ok ? r.miss : r.attend;
      out.replaceChildren(...big('Attendance', (Math.floor(r.now * 10) / 10) + '%', r.ok
        ? n === Infinity ? 'No minimum set.' : n ? 'You can miss the next ' + n + (n === 1 ? ' class' : ' classes') + ' and still have ' + p + '%.' : 'You’re just at the limit. Don’t miss the next one.'
        : n === Infinity ? '100% isn’t possible any more.' : 'Attend the next ' + n + (n === 1 ? ' class' : ' classes') + ' in a row to reach ' + p + '%.'));
    };
    const o = { oninput: () => show(), step: 1, inputmode: 'numeric' };
    const held = num('ah', '', o), came = num('ac', '', o), pc = num('ap', '75', o);
    show();
    return page(h('div', { class: 'split' }, h('div', null, field('Classes held so far', held), field('Classes you attended', came), field('Percentage you need', pc, 'Many universities ask for 75%. Check yours.')), h('aside', null, out)));
  }

  function marks() {
    const out = h('div', { class: 'result', role: 'status' }), pct = h('p', { class: 'need', role: 'status' });
    const show = () => {
      const a = L.num(have.value), f = L.num(full.value), t = L.num(want.value);
      if (a === null || !f || f < 0 || a < 0 || t === null) out.replaceChildren(...big('You need', '–', 'Fill in the boxes to see it.'));
      else {
        const n = Math.ceil((t - a) * 100 - 1e-6) / 100;
        out.replaceChildren(...big('You need', n > f ? 'Too high' : String(Math.max(0, n)), n > f ? 'That would take ' + n + ' out of ' + f + '. Try a lower target.' : n <= 0 ? 'You already have enough marks for this.' : 'out of ' + f + ' in the final'));
      }
      const x = L.num(got.value), y = L.num(of.value);
      pct.textContent = x === null || !y || y < 0 ? 'Fill in both boxes.' : x + ' out of ' + y + ' is ' + C.nice(Math.round(x / y * 10000) / 100) + '%';
    };
    const o = { oninput: () => show() };
    const have = num('mh', '', o), full = num('mf', '40', o), want = num('mw', '80', o), got = num('mg', '', o), of = num('mo', '', o);
    show();
    return page(h('div', { class: 'split' }, h('div', null, field('Marks you have so far', have, 'Add up class tests, midterm, attendance and assignments.'),
      h('div', { class: 'pair' }, field('Final exam is out of', full), field('Total you want', want, '80 is an A+ on most scales')),
      h('h2', null, 'Quick percentage'), h('div', { class: 'pair' }, field('You got', got), field('Out of', of)), pct), h('aside', null, out)));
  }

  /* ---- flashcards ---- */
  let deck = null, run = null;
  function flashcards() {
    const decks = D().decks;
    if (deck && !decks.includes(deck)) deck = run = null;
    if (!deck) {
      const add = () => { const n = input('', { maxlength: 60 }); form('New set', [field('What is it about?', n)], 'Make set', () => { if (!n.value.trim()) return 'Give the set a name.'; deck = { id: L.id(), name: n.value.trim(), cards: [] }; decks.push(deck); save(); render(); }); };
      return page(decks.length ? h('ul', { class: 'list' }, decks.map(d => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => { deck = d; render(); } }, h('span', { class: 'what' }, d.name, h('small', null, d.cards.length + (d.cards.length === 1 ? ' card' : ' cards')))))))
        : h('p', null, 'Make a set for a chapter, add questions and answers, then test yourself.'), btn('New set', add, 'main wide'));
    }
    if (run) {
      const back = btn('Stop', () => { run = null; render(); }, 'quiet');
      if (!run.queue.length) return page(h('div', { class: 'result' }, ...big('Finished', run.total + ' of ' + run.total, run.again ? 'You needed another look at ' + run.again + '.' : 'All right the first time.')), h('div', { class: 'actions' }, btn('Go again', () => start(), 'main'), back));
      const c = run.queue[0];
      return page(h('p', { class: 'note' }, run.queue.length + ' left'),
        h('button', { type: 'button', class: 'card' + (run.open ? ' open' : ''), onclick: () => { run.open = !run.open; render(); document.querySelector('.card').focus(); } }, h('small', null, run.open ? 'Answer' : 'Question. Tap to see the answer.'), run.open ? c.a : c.q),
        run.open ? h('div', { class: 'actions two' }, btn('Didn’t know', () => { if (!run.missed.has(c)) { run.missed.add(c); run.again++; } run.queue.push(run.queue.shift()); run.open = false; render(); }, 'quiet'), btn('Knew it', () => { run.queue.shift(); run.open = false; render(); }, 'main')) : null, h('div', { class: 'actions' }, back));
    }
    const edit = c => {
      const q = area(c ? c.q : '', { maxlength: 500, rows: 2 }), a = area(c ? c.a : '', { maxlength: 1000, rows: 3 });
      form(c ? 'Edit card' : 'Add a card', [field('Question', q), field('Answer', a)], c ? 'Save changes' : 'Add card', () => {
        if (!q.value.trim() || !a.value.trim()) return 'Write both the question and the answer.';
        if (c) { c.q = q.value.trim(); c.a = a.value.trim(); } else deck.cards.push({ q: q.value.trim(), a: a.value.trim() });
        save(); render();
      }, c && (() => { const d = deck, i = d.cards.indexOf(c); d.cards.splice(i, 1); save(); render(); toast('Card deleted', () => { d.cards.splice(i, 0, c); save(); render(); }); }));
    };
    function start() { run = { queue: C.shuffle(deck.cards), total: deck.cards.length, open: false, again: 0, missed: new Set() }; render(); }
    const drop = () => { const d = deck, i = decks.indexOf(d); decks.splice(i, 1); deck = null; save(); render(); toast('Deleted “' + d.name + '”', () => { D().decks.splice(i, 0, d); save(); render(); }); };
    return page(h('div', { class: 'head' }, h('h2', null, deck.name), btn('All sets', () => { deck = null; render(); }, 'quiet small')),
      deck.cards.length ? h('ul', { class: 'list' }, deck.cards.map(c => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => edit(c) }, h('span', { class: 'what' }, c.q, h('small', null, c.a)))))) : h('p', { class: 'muted' }, 'No cards yet.'),
      h('div', { class: 'actions' }, deck.cards.length > 0 && btn('Test me', start, 'main'), btn('Add card', () => edit(), deck.cards.length ? 'quiet' : 'main'), btn('Delete set', drop, 'quiet danger')));
  }

  /* ---- focus timer: keeps going while you use other screens ---- */
  const F = { mode: 'focus', len: 25, end: 0, left: 25 * 60, timer: 0 };
  let sound = null, paint = null;
  function beep() {
    try { for (const t of [0, .35, .7]) { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = 740; g.gain.value = .2; o.connect(g).connect(sound.destination); o.start(sound.currentTime + t); o.stop(sound.currentTime + t + .2); } } catch (e) { /* no sound here */ }
  }
  const setMode = (mode, len) => { clearInterval(F.timer); F.timer = F.end = 0; F.mode = mode; F.len = len; F.left = len * 60; };
  function tick() {
    F.left = Math.max(0, Math.ceil((F.end - Date.now()) / 1000));
    if (!F.left) {
      const was = F.mode; beep();
      if (was === 'focus') { const t = L.isoDay(new Date()), f = D().focus; if (f.day !== t) { f.day = t; f.count = 0; } f.count++; save(); setMode('break', 5); toast('Time’s up. Take a break.'); }
      else { setMode('focus', 25); toast('Break’s over. Back to it.'); }
    }
    if (paint) paint();
  }
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function focus() {
    const face = h('div', { class: 'dial', role: 'timer' }), label = h('p', { class: 'note', role: 'status' });
    const go = btn('', () => {
      if (F.end) { clearInterval(F.timer); F.end = 0; }
      else { try { sound = sound || new (window.AudioContext || window.webkitAudioContext)(); sound.resume(); } catch (e) { /* silent */ } F.end = Date.now() + F.left * 1000; F.timer = setInterval(tick, 500); }
      paint();
    }, 'main');
    const modes = [['focus', 25, '25 min study'], ['focus', 50, '50 min study'], ['break', 5, '5 min break'], ['break', 15, '15 min break']];
    const pick = h('div', { class: 'chips wide' }, modes.map(m => btn(m[2], () => { setMode(m[0], m[1]); paint(); })));
    paint = () => {
      if (!face.isConnected && face.dataset.on) { paint = null; return; }
      face.dataset.on = '1'; face.textContent = clock(F.left);
      face.style.setProperty('--done', (1 - F.left / (F.len * 60)) * 360 + 'deg');
      go.textContent = F.end ? 'Pause' : F.left < F.len * 60 ? 'Carry on' : 'Start';
      const f = D().focus, n = f.day === L.isoDay(new Date()) ? f.count : 0;
      label.textContent = n ? n + (n === 1 ? ' study session' : ' study sessions') + ' finished today' : 'No sessions finished yet today';
      [...pick.children].forEach((b, i) => b.setAttribute('aria-pressed', String(modes[i][0] === F.mode && modes[i][1] === F.len)));
    };
    delete face.dataset.on; const first = paint; first();
    return page(h('div', { class: 'timer' }, face, h('div', { class: 'actions' }, go, btn('Reset', () => { setMode(F.mode, F.len); if (paint) paint(); }, 'quiet')), label), pick, h('p', { class: 'note' }, 'Keep PERAmeter open. If your screen locks, the sound may come late.'));
  }

  let people = '', made = null;
  function groups() {
    const names = area(people, { id: 'gn', rows: 6, maxlength: 5000, oninput: () => { people = names.value; } }), n = num('gc', '2', { step: 1, min: 2, inputmode: 'numeric' });
    const out = h('div', { role: 'status' });
    const list = () => { const a = names.value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean); if (a.length < 2) throw new Error('Write at least two names.'); return a; };
    const show = () => { if (made) out.replaceChildren(made.length === 1 && made[0].length === 1 ? h('div', { class: 'result' }, ...big('Picked', made[0][0], 'No complaints.')) : h('div', { class: 'groups' }, made.map((g, i) => h('section', null, h('h2', null, 'Group ' + (i + 1)), h('ul', null, g.map(x => h('li', null, x))))))); };
    const a = btn('Make groups', () => work(a, async () => { const l = list(), k = whole(n, 500); if (!k || k < 2) throw new Error('Make 2 groups or more.'); if (k > l.length) throw new Error('There are more groups than names.'); made = C.groups(l, k); show(); }), 'main');
    const b = btn('Pick one person', () => work(b, async () => { made = [[C.shuffle(list())[0]]]; show(); }), 'quiet');
    show();
    return page(field('Names', names, 'One on each line, or separated by commas'), field('How many groups?', n), h('div', { class: 'actions' }, a, b), out);
  }

  /* ---- writing ---- */
  let note = null;
  function notes() {
    const all = D().notes;
    if (note && !all.includes(note)) note = null;
    if (!note) {
      const list = [...all].sort((a, b) => b.at - a.at);
      return page(btn('New note', () => { note = { id: L.id(), title: '', body: '', at: Date.now() }; all.push(note); save(); render(); document.getElementById('nt').focus(); }, 'main'),
        list.length ? h('ul', { class: 'list' }, list.map(n => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => { note = n; render(); } }, h('span', { class: 'what' }, n.title || 'Untitled', h('small', null, n.body.slice(0, 90) || 'Empty')))))) : h('p', { class: 'muted' }, 'Your notes will be listed here.'));
    }
    const n = note, state = h('p', { class: 'note', role: 'status' }, 'Saves as you type');
    const set = k => e => { n[k] = e.target.value; n.at = Date.now(); state.textContent = save() ? 'Saved' : 'Not saved'; };
    const go = btn('Get as a file', () => work(go, async () => saveCard(go, new Blob([(n.title ? n.title + '\n\n' : '') + n.body], { type: 'text/plain' }), fileName(n.title || 'note') + '.txt', 'Text file')), 'quiet');
    return page(btn('All notes', () => { if (!n.title && !n.body) { all.splice(all.indexOf(n), 1); save(); } note = null; render(); }, 'quiet small'),
      field('Title', input(n.title, { id: 'nt', maxlength: 120, oninput: set('title') })), field('Note', area(n.body, { id: 'nb', rows: 12, maxlength: 50000, oninput: set('body') })), state,
      h('div', { class: 'actions' }, go, btn('Delete note', () => { const i = all.indexOf(n); all.splice(i, 1); note = null; save(); render(); toast('Note deleted', () => { D().notes.splice(i, 0, n); save(); render(); }); }, 'quiet danger')));
  }

  let essay = '';
  function words() {
    const out = h('dl', { class: 'stats', role: 'status' });
    const show = () => { const c = C.count(t.value), r = Math.max(1, Math.round(c.words / 200)); essay = t.value; out.replaceChildren(...[['Words', c.words], ['Characters', c.chars], ['Without spaces', c.solid], ['Sentences', c.sentences], ['Paragraphs', c.paragraphs], ['Reading time', c.words ? 'about ' + r + ' min' : '–']].map(x => h('div', null, h('dt', null, x[0]), h('dd', null, typeof x[1] === 'number' ? x[1].toLocaleString('en') : x[1])))); };
    const t = area(essay, { id: 'wt', rows: 9, oninput: () => show() });
    const change = f => () => { const old = t.value; t.value = f(old); show(); toast('Changed', () => { essay = old; render(); }); };
    show();
    return page(field('Paste or type your text', t), out, h('h2', null, 'Change the letters'), h('div', { class: 'actions' },
      btn('UPPERCASE', change(s => s.toUpperCase()), 'quiet'), btn('lowercase', change(s => s.toLowerCase()), 'quiet'),
      btn('Sentence case', change(s => s.toLowerCase().replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bi\b/g, 'I')), 'quiet'),
      btn('Remove extra spaces', change(s => s.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()), 'quiet'), btn('Copy text', () => copy(t.value), 'main')));
  }

  const ref = { style: 'apa', kind: 'web', org: false };
  function cite() {
    const f = ref, out = h('p', { class: 'cite' });
    const show = () => {
      const parts = (f.title || '').trim() ? C.cite(f.style, f.kind, f) : [['Add a title to see your citation.', false]];
      out.replaceChildren(...parts.map(p => p[1] ? h('i', null, p[0]) : p[0]));
    };
    const t = (label, k, hint, props) => field(label, input(f[k] || '', Object.assign({ id: 'r-' + k, maxlength: 400, oninput: e => { f[k] = e.target.value; show(); } }, props)), hint);
    const s = (label, k, o) => field(label, select(String(f[k]), o, { id: 'r-' + k, onchange: e => { f[k] = k === 'org' ? e.target.value === 'true' : e.target.value; render(); document.getElementById('r-' + k).focus(); } }));
    show();
    const box = { web: [t('Website name', 'source'), t('Date published', 'date', 'Leave empty if there isn’t one', { type: 'date' }), t('Link', 'url', null, { inputmode: 'url' })],
      book: [t('Publisher', 'source'), t('Year', 'year', null, { inputmode: 'numeric' })],
      journal: [t('Journal name', 'source'), h('div', { class: 'pair' }, t('Volume', 'volume'), t('Issue', 'issue')), h('div', { class: 'pair' }, t('Pages', 'pages', 'For example 12-19'), t('Year', 'year', null, { inputmode: 'numeric' })), t('DOI or link', 'url')] }[f.kind];
    // The date box is only for websites, so it mustn't affect the others.
    if (f.kind !== 'web') f.date = '';
    return page(h('div', { class: 'split' }, h('div', null, h('div', { class: 'pair' }, s('Style', 'style', [['apa', 'APA (7th)'], ['mla', 'MLA (9th)']]), s('Source', 'kind', [['web', 'Website'], ['book', 'Book'], ['journal', 'Journal article']])),
      t('Title', 'title'), s('Written by', 'org', [['false', 'People'], ['true', 'An organisation']]), t(f.org ? 'Organisation' : 'Authors', 'authors', f.org ? null : 'First name then last name. Separate people with a semicolon ;'), box),
      h('aside', null, h('div', { class: 'sheet pad' }, out), h('div', { class: 'actions' }, btn('Copy citation', () => { if (!(f.title || '').trim()) return toast('Add a title first.'); copy(null, out); }, 'main'), btn('Clear', () => { for (const k of ['title', 'authors', 'source', 'date', 'year', 'url', 'volume', 'issue', 'pages']) f[k] = ''; render(); }, 'quiet')),
        h('p', { class: 'note' }, 'Check capital letters in the title yourself. Your teacher’s own rules come first.'))));
  }

  /* ---- CV ---- */
  function cv() {
    const c = D().cv, sheet = h('canvas', { width: 1190, height: 1684, role: 'img', 'aria-label': 'Preview of your CV' }), msg = h('p', { class: 'note', role: 'status' });
    if (!c.name && !c.phone && !c.edu.length) { c.name = D().name; c.edu.push({ what: '', where: '', when: '', more: '' }); }
    let timer, turn = 0;
    const draw = async () => {
      const mine = ++turn;
      try { const n = await Files.cvPreview(c, sheet, () => mine === turn); if (mine === turn) msg.textContent = n > 1 ? 'Your CV is ' + n + ' pages. This shows the first one.' : ''; } catch (e) { if (mine === turn) msg.textContent = e.message; }
    };
    const later = () => { save(); clearTimeout(timer); timer = setTimeout(draw, 250); };
    const t = (label, o, k, id, props) => field(label, input(o[k], Object.assign({ id, maxlength: 200, oninput: e => { o[k] = e.target.value; later(); } }, props)));
    const a = (label, o, k, id, hint, rows) => field(label, area(o[k], { id, rows: rows || 3, maxlength: 1500, oninput: e => { o[k] = e.target.value; later(); } }), hint);
    const list = (title, key, names, add) => [h('h2', null, title), c[key].map((x, i) => h('div', { class: 'block-edit' },
      t(names[0], x, 'what', key + i + 'a'), h('div', { class: 'pair' }, t(names[1], x, 'where', key + i + 'b'), t(names[2], x, 'when', key + i + 'c')), a(names[3], x, 'more', key + i + 'd', null, 2),
      btn('Remove', () => { c[key].splice(i, 1); save(); render(); toast('Removed', () => { D().cv[key].splice(i, 0, x); save(); render(); }); }, 'quiet small'))), btn(add, () => { c[key].push({ what: '', where: '', when: '', more: '' }); save(); render(); document.getElementById(key + (c[key].length - 1) + 'a').focus(); }, 'quiet')];
    draw();
    const go = btn('Make PDF', () => work(go, async () => { if (!c.name.trim()) throw new Error('Add your name first.'); saveCard(go, await Files.cvPdf(c), fileName(c.name) + ' CV.pdf', 'A4 PDF'); }), 'main wide');
    return page(h('div', { class: 'split cover' }, h('div', null, t('Full name', c, 'name', 'v-name'), t('Job or field you’re going for', c, 'role', 'v-role'),
      h('div', { class: 'pair' }, t('Phone', c, 'phone', 'v-phone', { inputmode: 'tel' }), t('Email', c, 'email', 'v-email', { inputmode: 'email' })), t('Address', c, 'address', 'v-address'), t('Website or LinkedIn', c, 'link', 'v-link'),
      a('About you', c, 'about', 'v-about', 'Two or three sentences'),
      list('Education', 'edu', ['Degree or exam', 'School, college or university', 'Year', 'Result or details'], 'Add education'), list('Experience', 'work', ['Job or project', 'Where', 'When', 'What you did'], 'Add experience'),
      h('h2', null, 'More'), a('Skills', c, 'skills', 'v-skills', 'Separate with commas', 2), a('Languages', c, 'langs', 'v-langs', null, 1), a('References', c, 'refs', 'v-refs', 'Ask people before you add them', 2)),
      h('aside', null, h('div', { class: 'sheet' }, sheet), msg, go)));
  }

  return { attendance, marks, flashcards, focus, groups, notes, words, cite, cv };
});

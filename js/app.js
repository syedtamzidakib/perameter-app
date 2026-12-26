/* Screens. Text always goes in as text (never as HTML), so nothing typed can run as code. */
(function () {
  'use strict';
  const L = Logic, main = document.getElementById('main'), top = document.getElementById('top');
  const dialog = document.getElementById('dialog'), toastBox = document.getElementById('toast');
  const D = () => Store.data;
  const save = () => Store.save();

  /* ---- small helpers ---- */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(3).filter(k => k !== null && k !== undefined && k !== false));
    return el;
  }
  const btn = (label, onclick, cls, extra) => h('button', Object.assign({ type: 'button', class: cls, onclick }, extra), label);

  let toastTimer;
  function toast(msg, undo, label) {
    clearTimeout(toastTimer);
    toastBox.replaceChildren(h('div', null, h('span', null, msg),
      undo && btn(label || 'Undo', () => { toastBox.replaceChildren(); undo(); }, 'undo')));
    toastTimer = setTimeout(() => toastBox.replaceChildren(), undo ? 8000 : 5000);
  }

  let fieldNo = 0;
  function field(label, input, hint) {
    const id = input.id || (input.id = 'f' + ++fieldNo);
    const tip = hint && h('small', { id: id + '-hint' }, hint);
    if (tip) input.setAttribute('aria-describedby', tip.id);
    return h('div', { class: 'field' }, h('label', { for: id }, label), input, tip);
  }
  const input = (value, props) => h('input', Object.assign({ type: 'text', autocomplete: 'off', value }, props));
  function select(value, options, props) {
    const s = h('select', props, options.map(o => h('option', { value: o[0] }, o[1])));
    s.value = value;
    return s;
  }

  // Opens a form in a dialog. submit() returns an error sentence, or nothing when it worked.
  function form(title, fields, button, submit, remove) {
    const error = h('p', { class: 'error', role: 'alert' });
    const f = h('form', {
      novalidate: true, onsubmit: e => {
        e.preventDefault();
        const bad = submit();
        if (bad) error.textContent = bad; else dialog.close();
      }
    }, h('h2', { id: 'dialog-title' }, title), fields, error,
      h('div', { class: 'actions' }, h('button', { class: 'main' }, button), btn('Cancel', () => dialog.close(), 'quiet'),
        remove && btn('Delete', () => { dialog.close(); remove(); }, 'quiet danger')));
    dialog.replaceChildren(f);
    dialog.showModal();
  }
  // Close only when a tap both starts and ends outside the form, so a stray tap never loses typing.
  const outside = e => { const r = dialog.getBoundingClientRect(); return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let began = false;
  dialog.addEventListener('close', () => dialog.replaceChildren());
  dialog.addEventListener('pointerdown', e => { began = outside(e); });
  dialog.addEventListener('click', e => { if (began && outside(e)) dialog.close(); began = false; });

  function removeItem(key, item) {
    const i = D()[key].indexOf(item);
    if (i < 0) return;
    D()[key].splice(i, 1); save(); render();
    toast('Deleted “' + (item.subject || item.text) + '”', () => { D()[key].splice(i, 0, item); save(); render(); });
  }

  /* ---- add and edit ---- */
  // Opens Google Calendar with the details filled in. The student decides there whether to save it.
  const calendarLink = x => h('p', { class: 'note' }, h('a', { class: 'more', href: Calc.calendarUrl(x, new Date()), target: '_blank', rel: 'noopener noreferrer' }, 'Add to Google Calendar'), 'for a reminder on your phone');

  function editClass(item, day) {
    const now = new Date();
    const subject = input(item ? item.subject : '', { maxlength: 60, list: 'subjects' });
    const names = [...new Set(D().classes.map(c => c.subject))];
    const days = new Set([item ? item.day : day === undefined ? now.getDay() : day]);
    const dayS = item ? select(String(item.day), L.DAYS.map(d => [d[0], L.DAY_NAMES[d[0]]]))
      : h('div', { class: 'days', role: 'group', 'aria-labelledby': 'days-label' }, L.DAYS.map(d => btn(d[1], e => {
        if (days.has(d[0])) days.delete(d[0]); else days.add(d[0]);
        e.currentTarget.setAttribute('aria-pressed', String(days.has(d[0])));
      }, null, { 'aria-label': L.DAY_NAMES[d[0]], 'aria-pressed': String(days.has(d[0])) })));
    const start = input(item ? item.start : '09:00', { type: 'time' }), end = input(item ? item.end : '10:00', { type: 'time' });
    const room = input(item ? item.room : '', { maxlength: 40 });
    form(item ? 'Edit class' : 'Add a class', [
      field('Subject', subject), h('datalist', { id: 'subjects' }, names.map(n => h('option', { value: n }))),
      item ? field('Day', dayS) : h('div', { class: 'field' }, h('b', { id: 'days-label' }, 'Days'), dayS), h('div', { class: 'pair' }, field('Starts', start), field('Ends', end)), field('Room (optional)', room), item && calendarLink(item)
    ], item ? 'Save changes' : 'Add class', () => {
      if (!subject.value.trim()) return 'Add the subject name.';
      if (!L.isTime(start.value) || !L.isTime(end.value)) return 'Set a start and end time.';
      if (L.mins(end.value) <= L.mins(start.value)) return 'The class has to end after it starts.';
      if (!item && !days.size) return 'Choose at least one day.';
      const same = { subject: subject.value.trim(), start: start.value, end: end.value, room: room.value.trim() };
      const saved = item ? [Object.assign(item, same, { day: +dayS.value })] : L.DAYS.filter(d => days.has(d[0])).map(d => Object.assign({ id: L.id(), day: d[0] }, same));
      if (!item) D().classes.push(...saved);
      if (!saved.some(c => c.day === shownDay)) shownDay = saved[0].day;
      const other = saved.map(c => L.clash(D().classes, c)).find(Boolean);
      const ok = save(); render();
      if (ok) toast(other ? 'Saved. It overlaps with ' + other.subject + ' at ' + L.clock(other.start) + '.' : saved.length > 1 ? 'Saved on ' + saved.length + ' days' : 'Class saved');
    }, item && (() => removeItem('classes', item)));
  }

  function editExam(item) {
    const subject = input(item ? item.subject : '', { maxlength: 60 });
    const date = input(item ? item.date : '', { type: 'date' }), time = input(item ? item.time : '', { type: 'time' });
    const place = input(item ? item.place : '', { maxlength: 60 });
    form(item ? 'Edit exam' : 'Add an exam', [field('Subject', subject),
      h('div', { class: 'pair' }, field('Date', date), field('Time (optional)', time)), field('Room or centre (optional)', place), item && calendarLink(item)
    ], item ? 'Save changes' : 'Add exam', () => {
      if (!subject.value.trim()) return 'Add the subject name.';
      if (!L.parseDay(date.value)) return 'Choose the exam date.';
      const x = item || { id: L.id() };
      Object.assign(x, { subject: subject.value.trim(), date: date.value, time: time.value, place: place.value.trim() });
      if (!item) D().exams.push(x);
      const ok = save(); render();
      if (ok) toast('Exam saved');
    }, item && (() => removeItem('exams', item)));
  }

  function editTask(item) {
    const text = input(item ? item.text : '', { maxlength: 160 }), due = input(item ? item.due : '', { type: 'date' });
    form(item ? 'Edit task' : 'Add a task', [field('What do you need to do?', text), field('Due date (optional)', due)],
      item ? 'Save changes' : 'Add task', () => {
        if (!text.value.trim()) return 'Write what you need to do.';
        const t = item || { id: L.id(), done: false };
        Object.assign(t, { text: text.value.trim(), due: due.value });
        if (!item) D().tasks.push(t);
        const ok = save(); render();
        if (ok) toast('Task saved');
      }, item && (() => removeItem('tasks', item)));
  }

  /* ---- shared pieces ---- */
  const nextExams = () => D().exams.filter(e => L.daysUntil(e.date, new Date()) >= 0)
    .sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));

  function classRow(c, now) {
    const m = now ? now.getHours() * 60 + now.getMinutes() : -1;
    const state = !now ? '' : m >= L.mins(c.end) ? 'past' : m >= L.mins(c.start) ? 'now' : '';
    return h('li', null, h('button', { type: 'button', class: 'row ' + state, onclick: () => editClass(c) },
      h('span', { class: 'when' }, L.clock(c.start), h('small', null, L.clock(c.end))),
      h('span', { class: 'what' }, c.subject, h('small', null, [state === 'now' ? 'Happening now' : '', /^\d/.test(c.room) ? 'Room ' + c.room : c.room].filter(Boolean).join(', ')))));
  }

  function examRow(e) {
    const n = L.daysUntil(e.date, new Date());
    return h('li', null, h('button', { type: 'button', class: 'row exam', onclick: () => editExam(e) },
      h('span', { class: 'count' + (n >= 0 && n <= 3 ? ' soon' : '') }, n > 1 ? [String(n), h('small', null, 'days')] : L.untilText(n)),
      h('span', { class: 'what' }, e.subject, h('small', null, [L.dayText(e.date), L.clock(e.time), e.place].filter(Boolean).join(', ')))));
  }

  function taskRow(t) {
    const n = t.due ? L.daysUntil(t.due, new Date()) : null;
    const box = h('input', {
      type: 'checkbox', id: 't-' + t.id, onchange: () => {
        t.done = box.checked; save(); render();
        if (t.done) toast('Done: ' + t.text, () => { t.done = false; save(); render(); });
      }
    });
    box.checked = t.done;
    return h('li', { class: 'task' + (t.done ? ' done' : '') }, h('label', { for: box.id }, box,
      h('span', { class: 'what' }, t.text, t.due && h('small', { class: n < 0 && !t.done ? 'late' : null },
        n < 0 && !t.done ? 'Was due ' + L.dayText(t.due) : 'Due ' + L.untilText(n).toLowerCase() + ', ' + L.dayText(t.due)))),
      btn('Edit', () => editTask(t), 'quiet small', { 'aria-label': 'Edit ' + t.text }));
  }
  const taskSort = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');
  const section = (title, action, ...kids) => h('section', null, h('div', { class: 'head' }, h('h2', null, title), action), kids);
  const empty = (text, label, go) => h('div', { class: 'empty' }, h('p', null, text), btn(label, go, 'main'));

  /* ---- the day, drawn on a ruler ---- */
  function ruler(classes, now) {
    let from = 8, to = 16;
    for (const c of classes) { from = Math.min(from, Math.floor(L.mins(c.start) / 60)); to = Math.max(to, Math.ceil(L.mins(c.end) / 60)); }
    const total = (to - from) * 60, at = m => (m - from * 60) / total * 100 + '%';
    const el = h('div', { class: 'ruler', 'aria-hidden': 'true' });
    const blocks = h('div', { class: 'blocks' });
    for (const c of classes) {
      const b = h('div', { class: 'block' }, h('span', null, c.subject));
      b.style.left = at(L.mins(c.start)); b.style.width = (L.mins(c.end) - L.mins(c.start)) / total * 100 + '%';
      blocks.append(b);
    }
    const scale = h('div', { class: 'scale' });
    for (let m = from * 60; m <= to * 60; m += 15) {
      const t = h('i', { class: m % 60 ? m % 30 ? 'q' : 'half' : 'hour' }, m % 60 || m === to * 60 ? null : h('b', null, String(m / 60 % 12 || 12)));
      t.style.left = at(m); scale.append(t);
    }
    const m = now.getHours() * 60 + now.getMinutes();
    el.append(blocks, scale);
    if (m >= from * 60 && m <= to * 60) { const n = h('div', { class: 'needle' }); n.style.left = at(m); el.append(n); }
    return el;
  }

  /* ---- screens ---- */
  function welcome() {
    const name = input('', { maxlength: 60, autocomplete: 'given-name' });
    const pick = level => { D().level = level; D().name = name.value.trim(); D().backupAt = Date.now(); save(); keep(); location.hash = '#home'; render(); };
    return h('div', { class: 'welcome' }, h('div', { class: 'welcome-in' },
      Art.face({ level: 0, score: 25 }), h('h1', { tabindex: -1 }, 'PERAmeter'), h('p', { class: 'slogan' }, 'SHOB PERA EK APP E'),
      h('p', null, 'Your classes, exams, assignments and file tools in one place.'),
      field('Your first name (optional)', name),
      h('fieldset', null, h('legend', null, 'Where do you study?'), h('div', { class: 'levels' },
        [['school', 'School', 'Up to SSC'], ['college', 'College', 'HSC'], ['university', 'University', 'Any degree']]
          .map(l => h('button', { type: 'button', onclick: () => pick(l[0]) }, l[1], h('small', null, l[2]))))),
      h('p', { class: 'note' }, 'No sign-up. What you add stays on this device.')));
  }

  // The coloured top of Study and Me.
  const title = (name, about) => h('div', { class: 'band mood' }, h('div', { class: 'wrap' }, h('div', null, h('h1', { tabindex: -1 }, name), h('p', null, about))));

  // Two weeks without a backup, and enough saved to be worth keeping.
  const backupDue = () => { const d = D(); return Date.now() - d.backupAt > 14 * 864e5 && ['classes', 'exams', 'tasks', 'notes', 'spend', 'decks'].reduce((a, k) => a + d[k].length, 0) >= 5; };

  // The app takes the colour of the day: green, yellow or orange.
  function mood() {
    const m = Calc.pera(D(), new Date()), name = m.empty ? 'sleep' : ['chill', 'normal', 'full'][m.level];
    document.documentElement.dataset.mood = name;
    document.querySelector('meta[name=theme-color]').content = { chill: '#7ed6a5', full: '#ff7f5f' }[name] || '#ffd43a';
    return Object.assign(m, Catalog.MOODS[name]);
  }

  function home() {
    const now = new Date(), today = L.classesOn(D().classes, now.getDay()), exams = nextExams(), m = mood();
    const open = D().tasks.filter(t => !t.done).sort(taskSort);
    const date = L.DAY_NAMES[now.getDay()] + ', ' + now.getDate() + ' ' + L.MONTHS[now.getMonth()];
    const say = h('span', { lang: 'bn-Latn' }, Catalog.joke(m, 'home'));
    const talk = btn([Art.face(m), h('span', { class: 'bubble' }, say)], () => { Catalog.newJokes(); say.textContent = Catalog.joke(m, 'home'); talk.classList.remove('nod'); void talk.offsetWidth; talk.classList.add('nod'); }, 'talk', { 'aria-label': 'Pera meter. Tap for another joke.' });
    return [h('div', { class: 'hero' }, h('div', { class: 'wrap meter-top' }, talk,
      h('div', { class: 'reading' }, h('p', null, (D().name ? D().name + ', it’s ' : '') + date), h('h1', { tabindex: -1 }, h('span', { lang: 'bn-Latn' }, m.title)),
        h('p', { class: 'next' }, m.empty ? 'Add your classes, exams or to-dos and the meter starts measuring your day.' : L.headline(D().classes, now)),
        m.reasons.length > 0 && h('ul', { class: 'reasons', 'aria-label': 'What’s on the meter' }, m.reasons.slice(0, 3).map(r => h('li', null, r))),
        m.level === 2 && h('a', { class: 'button main', href: m.exam || !m.late ? '#focus' : '#study' }, m.exam || !m.late ? 'Start with 25 minutes' : 'Pick one to-do'))),
      today.length > 0 && h('div', { class: 'wrap' }, ruler(today, now))),
    backupDue() && h('div', { class: 'wrap' }, h('div', { class: 'nudge' }, h('p', null, 'Everything you’ve added is only on this device. Keep a backup in case you lose it.'),
      h('div', { class: 'actions' }, h('a', { class: 'button main', href: '#me' }, 'Back up now'), btn('Later', () => { D().backupAt = Date.now() - 11 * 864e5; save(); render(); }, 'quiet')))),
    h('div', { class: 'wrap quick' }, h('div', { class: 'head' }, h('h2', null, 'Quick tools'), h('a', { class: 'more', href: '#tools' }, 'See all ' + Catalog.TOOLS.length)), h('div', { class: 'tiles strip' }, quickTools().map(t => tile(t)))),
    h('div', { class: 'wrap cols' },
      section('Classes today', D().classes.length ? btn('Add class', () => editClass(), 'quiet small') : null,
        today.length ? h('ul', null, today.map(c => classRow(c, now)))
          : D().classes.length ? h('p', { class: 'muted' }, 'Nothing on your routine for ' + L.DAY_NAMES[now.getDay()] + '.')
            : empty('Put your routine in once and it shows up here every week.', 'Add your first class', () => editClass())),
      h('div', null,
        section('To do', btn('Add task', () => editTask(), 'quiet small'),
          open.length ? h('ul', null, open.slice(0, 5).map(taskRow)) : h('p', { class: 'muted' }, 'Nothing waiting. Add homework or an assignment when you get one.'),
          open.length > 5 && h('a', { class: 'more', href: '#study' }, 'See all ' + open.length)),
        section('Next exams', btn('Add exam', () => editExam(), 'quiet small'),
          exams.length ? h('ul', null, exams.slice(0, 3).map(examRow)) : h('p', { class: 'muted' }, 'Add an exam date to start a countdown.'))))];
  }

  let shownDay = new Date().getDay();
  function study() {
    const list = L.classesOn(D().classes, shownDay), all = [...D().exams].sort((a, b) => a.date.localeCompare(b.date));
    const coming = nextExams(), past = all.filter(e => !coming.includes(e)).reverse();
    const open = D().tasks.filter(t => !t.done).sort(taskSort), done = D().tasks.filter(t => t.done);
    const file = btn('Make calendar file', () => work(file, async () => {
      if (!D().classes.length && !coming.length) throw new Error('Add a class or an exam first.');
      saveCard(file, new Blob([Calc.ics(D().classes, coming, new Date())], { type: 'text/calendar' }), 'PERAmeter calendar.ics', 'Calendar file');
    }), 'quiet');
    return [title('Study', 'Your routine, exams and to-dos'), h('div', { class: 'wrap page' },
      section('Class routine', btn('Add class', () => editClass(null, shownDay), 'quiet small'),
        h('div', { class: 'days', role: 'group', 'aria-label': 'Day' }, L.DAYS.map(d => btn(d[1], () => { shownDay = d[0]; render(); document.querySelector('.days [aria-pressed=true]').focus(); }, null,
          { 'aria-pressed': String(d[0] === shownDay), 'aria-label': L.DAY_NAMES[d[0]] }))),
        list.length ? h('ul', null, list.map(c => classRow(c))) : h('p', { class: 'muted' }, 'No classes on ' + L.DAY_NAMES[shownDay] + '.')),
      h('div', { class: 'cols' },
        section('Exams', btn('Add exam', () => editExam(), 'quiet small'),
          coming.length ? h('ul', null, coming.map(examRow)) : h('p', { class: 'muted' }, 'No exams coming up.'),
          past.length > 0 && h('details', null, h('summary', null, 'Past exams (' + past.length + ')'), h('ul', null, past.map(examRow)))),
        section('To do', btn('Add task', () => editTask(), 'quiet small'),
          open.length ? h('ul', null, open.map(taskRow)) : h('p', { class: 'muted' }, 'Nothing waiting.'),
          done.length > 0 && h('details', null, h('summary', null, 'Finished (' + done.length + ')'), h('ul', null, done.map(taskRow))))),
      section('Get reminders', null, h('p', null, 'PERAmeter can’t ring your phone yet, but your calendar can. Tap a class or exam and choose Add to Google Calendar, or make one file with everything and open it in a calendar app that takes .ics files.'),
        h('div', { class: 'spaced' }, file)))];
  }

  /* ---- tools ---- */
  const NS = 'http://www.w3.org/2000/svg';
  function icon(d) {
    const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p);
    return s;
  }
  const toolName = t => t.id === 'gpa' && D().level !== 'university' ? 'GPA calculator' : t.name;
  const tile = (t, joke) => h('a', { class: 'tile g-' + t.group, href: '#' + t.id }, h('span', { class: 'pic' }, icon(t.icon)), h('b', null, toolName(t)), joke && h('small', { lang: 'bn-Latn' }, Catalog.joke(t, 'tile')));

  function tools() {
    const none = h('p', { class: 'muted', hidden: true }, 'No tool matches that. Try a shorter word.');
    const groups = Catalog.GROUPS.map(g => {
      const list = Catalog.TOOLS.filter(t => t.group === g[0]).map(t => ({ t, el: tile(t, true) }));
      return { list, el: h('section', { class: 'stripe g-' + g[0] }, h('div', { class: 'wrap' }, h('h2', null, g[1]), h('div', { class: 'tiles' }, list.map(x => x.el)))) };
    });
    const find = input('', {
      id: 'find', type: 'search', placeholder: 'Find a tool', 'aria-label': 'Find a tool', oninput: () => {
        const q = find.value.trim().toLowerCase(); let any = false;
        for (const g of groups) {
          let n = 0;
          for (const x of g.list) { const hit = q.split(/\s+/).every(w => (toolName(x.t) + ' ' + x.t.about + ' ' + x.t.words).toLowerCase().includes(w)); x.el.hidden = !hit; if (hit) n++; }
          g.el.hidden = !n; if (n) any = true;
        }
        none.hidden = any;
      }
    });
    return [h('div', { class: 'wrap page' }, h('div', { class: 'toolhead' }, h('h1', { tabindex: -1 }, 'Which pera today?'), find), none), h('div', { class: 'toolset' }, groups.map(g => g.el))];
  }

  // The most recent tools first, then ones that suit where the student studies.
  function quickTools() {
    const usual = D().level === 'university' ? ['cover', 'gpa', 'attendance', 'images-pdf', 'merge', 'cv'] : ['gpa', 'images-pdf', 'photo', 'flashcards', 'focus', 'cover'];
    return [...new Set(D().recent.concat(usual))].map(Catalog.get).filter(Boolean).slice(0, 6);
  }

  // Every tool screen: a coloured header, the tool, then its joke.
  function page(...kids) {
    const t = Catalog.get(current());
    return [h('div', { class: 'band g-' + t.group }, h('div', { class: 'wrap' }, h('div', null, h('a', { class: 'back', href: '#tools' }, 'All tools'), h('h1', { tabindex: -1 }, toolName(t)), h('p', null, t.about)), icon(t.icon))),
      h('div', { class: 'wrap body g-' + t.group }, kids, h('p', { class: 'joke' }, h('span', { lang: 'bn-Latn' }, Catalog.joke(t, 'page'))))];
  }

  /* ---- GPA ---- */
  function gpa() { return D().level === 'university' ? uniPage() : schoolPage(); }

  function schoolPage() {
    const g = D().gpa;
    if (!g.school.length) g.school = ['Bangla', 'English', 'Mathematics', 'ICT', '', ''].map(name => ({ name, grade: '', optional: false }))
      .concat({ name: '', grade: '', optional: true });
    const out = h('div', { class: 'result', role: 'status' });
    const show = () => {
      const r = L.schoolGpa(g.school);
      out.replaceChildren(h('span', null, 'GPA'), h('strong', { class: r ? null : 'dash' }, r ? r.gpa.toFixed(2) : '–'),
        h('p', null, !r ? 'Choose your grades to see it.' : r.failed ? 'An F in a main subject makes the whole result F.' : 'From ' + r.counted + (r.counted === 1 ? ' main subject' : ' main subjects')));
    };
    const opts = [['', 'Grade']].concat(L.SCHOOL_SCALE.map(s => [s[0], s[0] + '  (' + s[2] + ')']));
    const row = (r, i) => h('div', { class: 'grow' },
      input(r.name, { id: 'sn' + i, maxlength: 60, placeholder: r.optional ? '4th subject' : 'Subject', 'aria-label': r.optional ? '4th subject name' : 'Subject ' + (i + 1), oninput: e => { r.name = e.target.value; save(); } }),
      select(r.grade, opts, { id: 'sg' + i, 'aria-label': 'Grade for ' + (r.name || (r.optional ? '4th subject' : 'subject ' + (i + 1))), onchange: e => { r.grade = e.target.value; save(); show(); } }),
      r.optional ? h('span') : cross('Remove ' + (r.name || 'subject ' + (i + 1)), () => { g.school.splice(i, 1); save(); render(); }));
    show();
    const idx = r => g.school.indexOf(r);
    return page(h('div', { class: 'split' }, h('div', null,
      h('h2', null, 'Main subjects'), h('p', { class: 'muted' }, 'If a subject has two papers, use the grade for both papers together.'), g.school.filter(r => !r.optional).map(r => row(r, idx(r))),
      btn('Add subject', () => { g.school.splice(g.school.findIndex(r => r.optional) < 0 ? g.school.length : g.school.findIndex(r => r.optional), 0, { name: '', grade: '', optional: false }); save(); render(); }, 'quiet'),
      h('h2', null, '4th subject'), g.school.filter(r => r.optional).map(r => row(r, idx(r)))),
      h('aside', null, out, clearGrades(() => { g.school = []; }), h('p', { class: 'note' }, 'Uses the SSC and HSC 5-point scale. Points above 2 in the 4th subject are added, then the total is divided by your main subjects. Your board’s published result is always the final one.'))));
  }
  const clearGrades = wipe => btn('Clear all', () => {
    const old = JSON.stringify(D().gpa); wipe(); save(); render();
    toast('Grades cleared', () => { D().gpa = JSON.parse(old); save(); render(); });
  }, 'quiet');

  function uniPage() {
    const g = D().gpa;
    if (!g.uni.length) g.uni = [0, 1, 2, 3].map(() => ({ name: '', credit: '3', grade: '', point: '' }));
    const out = h('div', { class: 'result', role: 'status' }), need = h('p', { class: 'need', role: 'status' });
    const warn = h('p', { class: 'error', role: 'status' });
    const off = (v, max) => { const x = L.num(v); return x !== null && (x < 0 || x > max); };
    const show = () => {
      const r = L.uniGpa(g.uni, g.own, g.before);
      warn.textContent = g.uni.some(u => off(u.credit, 30)) ? 'Credits for a course have to be from 0 to 30. That course isn’t counted.'
        : g.own && g.uni.some(u => off(u.point, 4)) ? 'Grade points have to be from 0 to 4. That course isn’t counted.'
          : off(g.before.cgpa, 4) || off(g.target, 4) ? 'A CGPA has to be from 0 to 4.' : '';
      out.replaceChildren(h('span', null, 'This semester'), h('strong', { class: r ? null : 'dash' }, r ? r.gpa.toFixed(2) : '–'),
        h('p', null, r ? r.credits + ' credits from ' + r.counted + (r.counted === 1 ? ' course' : ' courses') : 'Choose your grades to see it.'),
        r && r.cgpa !== null ? h('div', { class: 'cg' }, h('span', null, 'New CGPA'), h('strong', null, r.cgpa.toFixed(2)), h('p', null, r.totalCredits + ' credits in total')) : '');
      const t = L.num(g.target), left = L.num(g.left);
      const cg = r ? (r.cgpa !== null ? r.cgpa : r.gpa) : L.num(g.before.cgpa);
      const done = r ? (r.cgpa !== null ? r.totalCredits : r.credits) : L.num(g.before.credit);
      const n = t !== null && t >= 0 && t <= 4 ? L.neededGpa(cg, done, t, left) : null;
      need.textContent = n === null ? 'Fill in both boxes to see the average you need.'
        : n > 4 ? 'That isn’t reachable in ' + left + ' credits, even with 4.00 in everything.'
          : n <= 0 ? 'You’ll reach that whatever you get, as long as you pass.'
            : 'You need an average of ' + (Math.ceil(n * 100 - 1e-6) / 100).toFixed(2) + ' over your next ' + left + ' credits.';
    };
    const opts = [['', 'Grade']].concat(L.UNI_SCALE.map(s => [s[0], s[0] + '  (' + s[1].toFixed(2) + ')']));
    const set = (o, k) => e => { o[k] = e.target.value; save(); show(); };
    const n = (v, o, k, props) => input(v, Object.assign({ type: 'number', inputmode: 'decimal', min: 0, step: 'any', oninput: set(o, k) }, props));
    const row = (r, i) => h('div', { class: 'grow uni' },
      input(r.name, { id: 'un' + i, maxlength: 60, placeholder: 'Course', 'aria-label': 'Course ' + (i + 1), oninput: set(r, 'name') }),
      n(r.credit, r, 'credit', { id: 'uc' + i, max: 30, 'aria-label': 'Credits for course ' + (i + 1), placeholder: 'Credits' }),
      g.own ? n(r.point, r, 'point', { id: 'up' + i, max: 4, 'aria-label': 'Grade point for course ' + (i + 1), placeholder: '0–4' })
        : select(r.grade, opts, { id: 'ug' + i, 'aria-label': 'Grade for course ' + (i + 1), onchange: set(r, 'grade') }),
      cross('Remove course ' + (i + 1), () => { g.uni.splice(i, 1); save(); render(); }));
    show();
    return page(h('div', { class: 'split' }, h('div', null,
      field('Grading', select(g.own ? 'own' : 'ugc', [['ugc', 'Letter grades (UGC scale, A+ = 4.00)'], ['own', 'I’ll type grade points myself']],
        { id: 'scale', onchange: e => { g.own = e.target.value === 'own'; save(); render(); document.getElementById('scale').focus(); } }), 'If your university has its own scale, type grade points instead.'),
      h('h2', null, 'This semester'), h('div', { class: 'grow uni labels', 'aria-hidden': 'true' }, h('span', null, 'Course'), h('span', null, 'Credits'), h('span', null, g.own ? 'Point' : 'Grade'), h('span')),
      g.uni.map(row),
      btn('Add course', () => { g.uni.push({ name: '', credit: '3', grade: '', point: '' }); save(); render(); }, 'quiet'),
      h('h2', null, 'Before this semester'), h('div', { class: 'pair' },
        field('Credits finished', n(g.before.credit, g.before, 'credit', { id: 'bc' })), field('CGPA so far', n(g.before.cgpa, g.before, 'cgpa', { id: 'bg', max: 4 }))),
      h('h2', null, 'Aim for a CGPA'), h('div', { class: 'pair' },
        field('Target CGPA', n(g.target, g, 'target', { id: 'tg', max: 4 })), field('Credits left', n(g.left, g, 'left', { id: 'tl' }))), warn, need),
      h('aside', null, out, clearGrades(() => { g.uni = []; g.before = { credit: '', cgpa: '' }; g.target = g.left = ''; }),
        h('p', { class: 'note' }, 'An F counts as 0 with its full credits. Rules for retakes differ, so check with your department.'))));
  }

  /* ---- cover page ---- */
  let logo = null, coverOpened = false;
  function cover() {
    const c = D().cover, uni = D().level === 'university';
    if (!c.kind) c.kind = 'Assignment';
    if (!c.style) c.style = 'classic';
    if (!c.byName) c.byName = D().name;
    // A date left from an earlier visit is out of date. One chosen during this visit is kept.
    if (!c.date || (!coverOpened && !(L.daysUntil(c.date, new Date()) >= 0))) c.date = L.isoDay(new Date());
    coverOpened = true;
    const sheet = h('canvas', { width: 840, height: 1188, role: 'img', 'aria-label': 'Preview of your cover page' });
    // Department and course code are hidden for school and college, so leave them off the page too.
    const data = () => uni ? c : Object.assign({}, c, { department: '', code: '' });
    const draw = () => Files.cover(sheet, data(), logo);
    const t = (label, k, props) => field(label, input(c[k], Object.assign({ id: 'c-' + k, maxlength: 200, oninput: e => { c[k] = e.target.value; save(); draw(); } }, props)));
    const file = h('input', {
      type: 'file', id: 'c-logo', accept: 'image/png,image/jpeg,image/webp', onchange: async () => {
        if (!file.files[0]) return;
        try { logo = await Files.image(file.files[0]); render(); } catch (e) { toast(e.message); }
      }
    });
    draw();
    if (document.fonts) document.fonts.load('700 10px Gabarito').then(draw, () => { });
    const go = btn('Make PDF', () => work(go, async () => {
      if (!c.title.trim()) { document.getElementById('c-title').focus(); throw new Error('Add a title first.'); }
      saveCard(go, await Files.coverPdf(data(), logo), fileName(c.title) + ' cover.pdf', 'A4 PDF');
    }), 'main wide');
    return page(h('div', { class: 'split cover' }, h('div', null,
      h('div', { class: 'pair' },
        field('Type', select(c.kind, ['Assignment', 'Lab report', 'Project', 'Term paper', 'Homework', 'Presentation'].map(k => [k, k]), { id: 'c-kind', onchange: e => { c.kind = e.target.value; save(); draw(); } })),
        field('Design', select(c.style, [['classic', 'Classic frame'], ['band', 'Yellow top']], { id: 'c-style', onchange: e => { c.style = e.target.value; save(); draw(); } }))),
      t('Title', 'title'), t(uni ? 'University' : D().level === 'college' ? 'College' : 'School', 'institution'),
      uni && t('Department', 'department'),
      uni ? h('div', { class: 'pair' }, t('Course name', 'course'), t('Course code', 'code')) : t('Subject', 'course'),
      h('div', { class: 'pair' }, t('Teacher’s name', 'toName'), t('Teacher’s position', 'toRole')),
      h('div', { class: 'pair' }, t('Your name', 'byName'), t(uni ? 'Student ID' : 'Roll or ID', 'byId')),
      t(uni ? 'Section or semester' : 'Class and section', 'byClass'), t('Submission date', 'date', { type: 'date' }),
      field(logo ? 'Change logo' : 'Logo (optional)', file), logo && btn('Remove logo', () => { logo = null; render(); }, 'quiet small')),
      h('aside', null, h('div', { class: 'sheet' }, sheet), go)));
  }

  /* ---- shared by the tools ---- */
  const fileName = s => s.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 60) || 'PERAmeter';
  const cross = (label, go) => btn('×', go, 'x', { 'aria-label': label });
  const area = (value, props) => { const t = h('textarea', props); t.value = value; return t; };

  // Runs a job from a button. If it fails, the reason stays under the button until the next try.
  async function work(button, job) {
    if (button.disabled) return;
    let err = button.nextElementSibling;
    if (!err || !err.matches('.error')) { err = h('p', { class: 'error', role: 'alert' }); button.after(err); }
    err.textContent = '';
    if (!button.closest('.ready')) document.querySelectorAll('.ready').forEach(e => e.remove());
    const label = button.textContent;
    button.disabled = true; button.textContent = 'Working…';
    try { const done = await job(); if (done) toast(done); }
    catch (e) { err.textContent = e instanceof RangeError ? 'These files are too large for your device. Try fewer at a time.' : e.message || 'That didn’t work. Try again.'; err.scrollIntoView({ block: 'nearest' }); }
    finally { button.disabled = false; button.textContent = label; }
  }

  /* The finished file, with its own Save button. Browsers trust a fresh tap, so saving works
     even when making the file took a while. */
  let shown = null;
  function saveCard(after, blob, name, about, picture) {
    document.querySelectorAll('.ready').forEach(e => e.remove());
    if (shown) { URL.revokeObjectURL(shown); shown = null; }
    const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
    const tip = h('p', { class: 'note', role: 'status' });
    const save = btn('Save file', () => work(save, async () => {
      await Files.download(blob, name);
      tip.replaceChildren('Check your Downloads. Nothing there? ', btn('Save another way', async () => { try { await Files.downloadAlt(blob, name); } catch (e) { tip.textContent = e.message; } }, 'link'));
    }), 'main');
    let can = false;
    try { can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { /* can't share here */ }
    const share = can && btn('Share', () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') tip.textContent = 'Sharing didn’t work here. Use Save file.'; }), 'quiet');
    const card = h('section', { class: 'ready' }, h('h2', { tabindex: -1 }, 'Your file is ready'), picture && h('img', { src: shown = URL.createObjectURL(blob), alt: 'Your finished picture' }),
      h('p', null, h('b', null, name), h('small', null, about + ', ' + L.size(blob.size))), h('div', { class: 'actions' }, save, share), tip);
    const err = after.nextElementSibling;
    (err && err.matches('.error') ? err : after).after(card);
    card.scrollIntoView({ block: 'nearest' });
    card.querySelector('h2').focus({ preventScroll: true });
  }

  // Copies plain text, or a piece of the page with its italics.
  function copy(text, el) {
    let ok = false;
    const box = el || h('div', { class: 'offscreen' }, text);
    if (!el) document.body.append(box);
    try {
      const r = document.createRange(), s = getSelection(); r.selectNodeContents(box); s.removeAllRanges(); s.addRange(r);
      ok = document.execCommand('copy'); s.removeAllRanges();
    } catch (e) { /* reported below */ }
    if (!el) box.remove();
    toast(ok ? 'Copied' : 'Copying is blocked here. Select the text and copy it yourself.');
  }

  // A file list with ordering. Returns {el, files}.
  function picker(opt) {
    const state = { files: [] }, thumbs = new Map();
    const list = h('ul', { class: 'files' }), err = h('p', { class: 'error', role: 'alert' });
    const inp = h('input', { type: 'file', id: 'pick', accept: opt.accept, multiple: opt.many, onchange: () => { add([...inp.files]); inp.value = ''; } });
    const label = h('strong', null, opt.label);
    const drop = h('label', { class: 'drop', for: 'pick' }, inp, icon('M12 16V5M7 10l5-5 5 5M4 15v5h16v-5'), label, h('small', null, opt.hint));
    // Some phones hand over files with no type and no ending. Let those through; opening them is the real check.
    const fits = f => opt.test.test(f.name) || opt.test.test(f.type) || (!f.type && !/\.\w{2,5}$/.test(f.name));
    const add = files => {
      const good = files.filter(fits);
      err.textContent = good.length < files.length ? opt.wrong : '';
      if (!good.length) return;
      state.files = opt.many ? state.files.concat(good) : good.slice(0, 1);
      draw();
    };
    const move = (i, by) => { const f = state.files.splice(i, 1)[0]; state.files.splice(i + by, 0, f); draw(); };
    const thumb = f => {
      if (!thumbs.has(f)) { const im = h('img', { alt: '' }), u = URL.createObjectURL(f); im.onload = im.onerror = () => URL.revokeObjectURL(u); im.src = u; thumbs.set(f, im); }
      return thumbs.get(f);
    };
    const draw = () => {
      document.querySelectorAll('.ready').forEach(e => e.remove());
      label.textContent = !state.files.length ? opt.label : opt.many ? 'Add more' : 'Choose a different one';
      drop.classList.toggle('has', state.files.length > 0);
      list.replaceChildren(...state.files.map((f, i) => h('li', null, opt.thumbs && thumb(f), h('span', { class: 'what' }, f.name, h('small', null, L.size(f.size))),
        opt.many && state.files.length > 1 && [btn('↑', () => move(i, -1), 'x', { disabled: i === 0, 'aria-label': 'Move ' + f.name + ' up' }), btn('↓', () => move(i, 1), 'x', { disabled: i === state.files.length - 1, 'aria-label': 'Move ' + f.name + ' down' })],
        cross('Remove ' + f.name, () => { state.files.splice(i, 1); draw(); }))));
      if (opt.changed) opt.changed(state.files);
    };
    for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); });
    for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); });
    drop.addEventListener('drop', e => add([...e.dataTransfer.files]));
    state.el = h('div', { class: 'picker' }, drop, err, list);
    return state;
  }

  /* ---- me ---- */
  let install = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (current() === 'me' && D().level && !dialog.open) render(); });
  // Asks the browser not to clear our data when the device runs low on space.
  const keep = () => { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { /* not supported */ } };

  function me() {
    const file = h('input', {
      type: 'file', id: 'restore', accept: '.json,application/json', onchange: async () => {
        const f = file.files[0]; file.value = '';
        if (!f) return;
        const old = Store.backup();
        try {
          if (f.size > 3e7) throw new Error('That file isn’t a backup from this app.');
          const ok = Store.restore(await f.text());
          render();
          if (ok) toast('Backup restored', () => { Store.restore(old); render(); });
        } catch (e) { toast(e.message); }
      }
    });
    return [title('Me', 'Your details, backup and settings'), h('div', { class: 'wrap page' }, h('div', { class: 'narrow' },
      field('Your first name', input(D().name, { id: 'name', maxlength: 60, autocomplete: 'given-name', oninput: e => { D().name = e.target.value; save(); } })),
      field('Where you study', select(D().level, [['school', 'School'], ['college', 'College'], ['university', 'University']], { id: 'level', onchange: e => { D().level = e.target.value; save(); toast('Saved'); } }),
        'This changes the GPA calculator and cover page.'),
      h('h2', null, 'Your data'),
      h('p', null, 'Everything you add is saved in this browser, on this device only. If you clear your browser data it’s gone, so keep a backup.'),
      h('div', { class: 'actions' }, btn('Download backup', e => work(e.currentTarget, async () => { await Files.download(new Blob([Store.backup()], { type: 'application/json' }), 'PERAmeter backup ' + L.isoDay(new Date()) + '.json'); D().backupAt = Date.now(); save(); return 'Backup made. Check your Downloads.'; }), 'main'),
        h('label', { class: 'button quiet', for: 'restore' }, file, 'Restore backup')),
      h('h2', null, 'Start over'), h('p', null, 'Deletes everything you’ve added from this browser: routine, exams, tasks, notes, flashcards, spending, grades, CV and cover page details.'),
      btn('Delete everything', () => form('Delete everything?', [h('p', null, 'This can’t be undone. Download a backup first if you might want any of it.')], 'Delete everything', () => { Store.wipe(); logo = null; location.hash = '#home'; render(); }), 'quiet danger'),
      install && h('div', null, h('h2', null, 'Install'), h('p', null, 'Put PERAmeter on your home screen so it opens like an app.'), h('div', { class: 'spaced' }, btn('Install app', async () => { const p = install; install = null; p.prompt(); await p.userChoice; render(); }, 'main'))),
      h('p', { class: 'privacy' }, h('a', { href: 'privacy.html' }, 'Privacy policy')),
      h('p', { class: 'motto' }, h('strong', null, 'PERAmeter'), 'SHOB PERA EK APP E')))];
  }

  /* ---- moving between screens ---- */
  const SCREENS = { home, study, tools, me, gpa, cover };
  const UI = { h, btn, field, input, select, area, toast, form, page, picker, work, saveCard, save, render: () => render(), fileName, cross, copy };
  for (const make of window.Screens || []) Object.assign(SCREENS, make(UI));
  const TAB = { home: 'home', study: 'study', me: 'me' };
  const current = () => { const r = location.hash.slice(1); return Object.prototype.hasOwnProperty.call(SCREENS, r) ? r : 'home'; };

  function render() {
    const started = !!D().level, r = current();
    if (started && Catalog.get(r) && D().recent[0] !== r) { D().recent = [r].concat(D().recent.filter(x => x !== r)).slice(0, 6); save(); }
    if (started) mood(); else delete document.documentElement.dataset.mood;
    top.hidden = !started;
    main.replaceChildren(...[started ? SCREENS[r]() : welcome()].flat().filter(Boolean));
    for (const a of document.querySelectorAll('[data-tab]')) {
      if (a.dataset.tab === (TAB[r] || 'tools')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    const t = main.querySelector('h1');
    document.title = started && r !== 'home' && t ? t.textContent + ' | PERAmeter' : 'PERAmeter';
  }

  document.getElementById('skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  window.addEventListener('hashchange', () => {
    Catalog.newJokes();
    if (dialog.open) dialog.close();
    render(); window.scrollTo(0, 0);
    const t = main.querySelector('h1'); if (t) t.focus({ preventScroll: true });
  });
  // Keep "starts in 12 min" honest, without disturbing anyone who is using the page.
  const tick = () => { if (D().level && current() === 'home' && !dialog.open && !document.hidden && (document.activeElement === document.body || document.activeElement.tagName === 'H1')) render(); };
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', tick);
  // A file dropped beside the box shouldn't replace the app.
  for (const ev of ['dragover', 'drop']) window.addEventListener(ev, e => e.preventDefault());

  Store.onProblem = toast;
  Store.onChange = () => { if (dialog.open) dialog.close(); render(); };
  Store.load();
  render();
  if (Store.problem) toast(Store.problem);
  if (D().level) keep();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    // Only an update replaces a worker that is already in charge, so a first visit stays quiet.
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('PERAmeter was updated.', () => location.reload(), 'Reload'); });
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();

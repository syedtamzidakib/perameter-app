/* Pure rules and calculations. No page access here, so tests/unit.html can check every function. */
(function () {
  'use strict';

  // SSC / HSC scale used by Bangladesh education boards.
  const SCHOOL_SCALE = [
    ['A+', 5, '80–100'], ['A', 4, '70–79'], ['A-', 3.5, '60–69'], ['B', 3, '50–59'],
    ['C', 2, '40–49'], ['D', 1, '33–39'], ['F', 0, '0–32']
  ];
  // UGC uniform grading scale. Many private universities use their own.
  const UNI_SCALE = [
    ['A+', 4, '80–100'], ['A', 3.75, '75–79'], ['A-', 3.5, '70–74'], ['B+', 3.25, '65–69'],
    ['B', 3, '60–64'], ['B-', 2.75, '55–59'], ['C+', 2.5, '50–54'], ['C', 2.25, '45–49'],
    ['D', 2, '40–44'], ['F', 0, '0–39']
  ];
  // Saturday first, the way the week runs here. Numbers match Date.getDay().
  const DAYS = [[6, 'Sat'], [0, 'Sun'], [1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']];
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];
  const LEVELS = ['school', 'college', 'university'];

  const points = (scale, letter) => {
    const row = scale.find(r => r[0] === letter);
    return row ? row[1] : null;
  };
  // Whole-number arithmetic: avoids results like 3.2449999.
  const int = n => Math.round(n * 100);
  const round2 = (top, bottom) => Math.floor((2 * top + bottom) / (2 * bottom)) / 100;

  /* rows: [{grade, optional}]. The optional (4th) subject adds only its points above 2,
     the total is divided by the main subjects, and the answer never goes past 5. */
  function schoolGpa(rows) {
    const main = [], extra = [];
    for (const r of rows) {
      const p = points(SCHOOL_SCALE, r.grade);
      if (p !== null) (r.optional ? extra : main).push(p);
    }
    if (!main.length) return null;
    if (main.includes(0)) return { gpa: 0, counted: main.length, failed: true };
    const bonus = extra.length ? Math.max(0, extra[0] - 2) : 0;
    const total = int(main.reduce((a, b) => a + b, 0) + bonus);
    return { gpa: Math.min(5, round2(total, main.length)), counted: main.length, failed: false };
  }

  function num(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  /* rows: [{credit, grade, point}]; own = the student types grade points instead of letters.
     before: {credit, cgpa} for the semesters already finished. */
  function uniGpa(rows, own, before) {
    let creditSum = 0, weighted = 0, counted = 0;
    for (const r of rows) {
      const c = num(r.credit), p = own ? num(r.point) : points(UNI_SCALE, r.grade);
      if (c === null || p === null || c <= 0 || c > 30 || p < 0 || p > 4) continue;
      creditSum += int(c); weighted += int(c) * int(p); counted++;
    }
    if (!counted) return null;
    const out = { gpa: round2(weighted, creditSum), credits: creditSum / 100, counted, cgpa: null };
    const bc = num(before && before.credit), bg = num(before && before.cgpa);
    if (bc !== null && bg !== null && bc > 0 && bg >= 0 && bg <= 4) {
      out.cgpa = round2(weighted + int(bc) * int(bg), creditSum + int(bc));
      out.totalCredits = (creditSum + int(bc)) / 100;
    }
    return out;
  }

  // Average needed over the remaining credits to finish on a target CGPA.
  function neededGpa(cgpa, done, target, left) {
    if ([cgpa, done, target, left].some(v => v === null) || left <= 0 || done < 0) return null;
    return (target * (done + left) - cgpa * done) / left;
  }

  /* ---- dates: always the student's own calendar day, never UTC ---- */
  const pad = n => String(n).padStart(2, '0');
  const isoDay = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function parseDay(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  function daysUntil(day, now) {
    const d = parseDay(day);
    if (!d) return null;
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  }
  function dayText(s, withYear) {
    const d = parseDay(s);
    return d ? DAY_NAMES[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' +
      MONTHS[d.getMonth()].slice(0, withYear ? 9 : 3) + (withYear ? ' ' + d.getFullYear() : '') : '';
  }
  function untilText(n) {
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    return n > 0 ? 'In ' + n + ' days' : -n + ' days ago';
  }
  const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
  const mins = s => +s.slice(0, 2) * 60 + +s.slice(3, 5);
  function clock(s) {
    if (!isTime(s)) return '';
    const h = +s.slice(0, 2);
    return (h % 12 || 12) + ':' + s.slice(3, 5) + (h < 12 ? ' am' : ' pm');
  }
  function span(m) {
    const h = Math.floor(m / 60), r = m % 60;
    return [h ? h + ' hr' : '', r || !h ? r + ' min' : ''].filter(Boolean).join(' ');
  }
  const byStart = (a, b) => mins(a.start) - mins(b.start);
  const classesOn = (classes, day) => classes.filter(c => c.day === day).sort(byStart);
  const clash = (classes, c) => classes.find(o => o.id !== c.id && o.day === c.day &&
    mins(o.start) < mins(c.end) && mins(c.start) < mins(o.end)) || null;

  // The one sentence at the top of Home.
  function headline(classes, now) {
    const today = classesOn(classes, now.getDay());
    const m = now.getHours() * 60 + now.getMinutes();
    if (!classes.length) return 'Add your classes to see your day here';
    if (!today.length) return 'No classes today';
    const on = today.find(c => mins(c.start) <= m && m < mins(c.end));
    if (on) return on.subject + ' ends in ' + span(mins(on.end) - m);
    const next = today.find(c => mins(c.start) > m);
    return next ? next.subject + ' starts in ' + span(mins(next.start) - m) : 'Classes are done for today';
  }

  /* "1-3, 5" -> [0,1,2,4]. Throws a sentence the student can act on. */
  function pageList(text, count) {
    const out = [];
    const parts = String(text).split(',').map(s => s.trim()).filter(Boolean);
    if (!parts.length) throw new Error('Type the pages you want, like 1-3, 5.');
    for (const p of parts) {
      const m = /^(\d{1,5})(?:\s*[-–]\s*(\d{1,5}))?$/.exec(p);
      if (!m) throw new Error('“' + p + '” isn’t a page number. Try 1-3, 5.');
      const a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b < 1 || a > count || b > count)
        throw new Error('This PDF has ' + count + (count === 1 ? ' page.' : ' pages.') + ' Check “' + p + '”.');
      if (a > b) throw new Error('Put the smaller page first in “' + p + '”.');
      for (let i = a; i <= b; i++) if (!out.includes(i - 1)) out.push(i - 1);
    }
    return out;
  }

  const size = b => b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

  /* ---- saved data ---- */
  const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const list = (v, max) => Array.isArray(v) ? v.slice(0, max).filter(x => x && typeof x === 'object') : [];
  let last = 0;
  const id = () => (last = Math.max(last + 1, Date.now())).toString(36) + Math.random().toString(36).slice(2, 6);

  const COVER = ['institution', 'department', 'kind', 'title', 'course', 'code', 'toName', 'toRole',
    'byName', 'byId', 'byClass', 'date', 'style'];

  function cleanCv(v) {
    const c = v && typeof v === "object" ? v : {}, out = {};
    for (const k of ["name", "role", "phone", "email", "address", "link"]) out[k] = text(c[k], 200);
    for (const k of ["about", "skills", "langs", "refs"]) out[k] = text(c[k], 1500);
    for (const k of ["edu", "work"]) out[k] = list(c[k], 20).map(x => ({ what: text(x.what, 200), where: text(x.where, 200), when: text(x.when, 200), more: text(x.more, 1500) }));
    return out;
  }

  /* Everything loaded from storage or a backup file passes through here. Unknown or
     damaged values are dropped, so a bad file can't break the app. */
  function clean(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const g = r.gpa && typeof r.gpa === 'object' ? r.gpa : {};
    const c = r.cover && typeof r.cover === 'object' ? r.cover : {};
    const b = g.before && typeof g.before === 'object' ? g.before : {};
    const cover = {};
    for (const k of COVER) cover[k] = text(c[k], 200);
    return {
      v: 1,
      level: LEVELS.includes(r.level) ? r.level : null,
      name: text(r.name, 60),
      classes: list(r.classes, 1000).filter(x => text(x.subject, 60).trim() && Number.isInteger(x.day) &&
        x.day >= 0 && x.day <= 6 && isTime(x.start) && isTime(x.end) && mins(x.end) > mins(x.start))
        .map(x => ({ id: id(), subject: text(x.subject, 60), day: x.day, start: x.start, end: x.end, room: text(x.room, 40) })),
      exams: list(r.exams, 1000).filter(x => text(x.subject, 60).trim() && parseDay(x.date))
        .map(x => ({ id: id(), subject: text(x.subject, 60), date: x.date, time: isTime(x.time) ? x.time : '', place: text(x.place, 60) })),
      tasks: list(r.tasks, 10000).filter(x => text(x.text, 160).trim())
        .map(x => ({ id: id(), text: text(x.text, 160), due: parseDay(x.due) ? x.due : '', done: x.done === true })),
      gpa: {
        school: list(g.school, 30).map(x => ({ name: text(x.name, 60), grade: text(x.grade, 2), optional: x.optional === true })),
        uni: list(g.uni, 30).map(x => ({ name: text(x.name, 60), credit: text(x.credit, 12), grade: text(x.grade, 2), point: text(x.point, 12) })),
        own: g.own === true,
        before: { credit: text(b.credit, 12), cgpa: text(b.cgpa, 12) },
        target: text(g.target, 12), left: text(g.left, 12)
      },
      recent: (Array.isArray(r.recent) ? r.recent : []).filter(x => typeof x === "string" && x.length < 20).slice(0, 6),
      decks: list(r.decks, 300).filter(x => text(x.name, 60).trim()).map(x => ({ id: id(), name: text(x.name, 60), cards: list(x.cards, 2000).filter(k => text(k.q, 500) && text(k.a, 1000)).map(k => ({ q: text(k.q, 500), a: text(k.a, 1000) })) })),
      notes: list(r.notes, 2000).map(x => ({ id: id(), title: text(x.title, 120), body: text(x.body, 50000), at: Number.isFinite(x.at) ? x.at : 0 })),
      spend: list(r.spend, 20000).filter(x => Number.isInteger(x.amount) && x.amount > 0 && x.amount < 1e13 && parseDay(x.date)).map(x => ({ id: id(), amount: x.amount, what: text(x.what, 80), cat: text(x.cat, 30) || "Other", date: x.date })),
      backupAt: Number.isFinite(r.backupAt) && r.backupAt > 0 ? r.backupAt : 0,
      budget: Number.isInteger(r.budget) && r.budget > 0 && r.budget < 1e13 ? r.budget : 0,
      bill: list(r.bill, 60).map(x => ({ name: text(x.name, 40), paid: text(x.paid, 12) })),
      focus: { day: r.focus && parseDay(r.focus.day) ? r.focus.day : "", count: r.focus && Number.isInteger(r.focus.count) && r.focus.count > 0 ? r.focus.count : 0 },
      cv: cleanCv(r.cv),
      cover
    };
  }

  window.Logic = {
    SCHOOL_SCALE, UNI_SCALE, DAYS, DAY_NAMES, MONTHS, LEVELS, schoolGpa, uniGpa, neededGpa, num,
    isoDay, parseDay, daysUntil, dayText, untilText, isTime, mins, clock, span, classesOn, clash,
    headline, pageList, size, clean, id
  };
})();

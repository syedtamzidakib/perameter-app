/* Drawings made in code: the pera meter's face and the rickshaw painting on the welcome screen. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  // s('path', { d: '…' }, child, child)
  function s(tag, props, ...kids) {
    const el = document.createElementNS(NS, tag);
    for (const k of Object.keys(props || {})) el.setAttribute(k, props[k]);
    el.append(...kids.flat());
    return el;
  }
  const p = (d, fill, more) => s('path', Object.assign({ d, fill }, more));
  const line = (d, stroke, width) => p(d, 'none', { stroke, 'stroke-width': width, 'stroke-linecap': 'round' });
  const INK = '#17181c';

  /* The face. meter is what Calc.pera() gives. The needle starts from where it was last time and swings to
     its new place, so it only moves when something changed. */
  let last = -80;
  function face(meter) {
    const l = meter.level, sleep = meter.empty, turn = sleep ? -80 : Math.max(-80, Math.min(80, meter.score * 1.8 - 90));
    const brow = sleep ? '' : ['M94 84q17-12 34 0M172 84q17-12 34 0', 'M94 86h34M172 86h34', 'M94 88l34-12M206 88l-34-12'][l];
    const mouth = sleep ? 'M140 170a10 9 0 1 0 20 0a10 9 0 1 0-20 0' : ['M118 164q32 24 64 0', 'M126 172h48', 'M124 178q26-18 52 0'][l];
    const look = turn / 80 * 8;
    const needle = s('g', { class: 'needle-g' }, p('M143 150L150 32l7 118z', INK), s('circle', { cx: 150, cy: 150, r: 12, fill: INK }));
    needle.style.transform = 'rotate(' + last + 'deg)';
    requestAnimationFrame(() => requestAnimationFrame(() => { needle.style.transform = 'rotate(' + turn + 'deg)'; last = turn; }));
    const eye = x => sleep ? line('M' + (x - 16) + ' 112q16 14 32 0', INK, 6)
      : s('g', { class: 'eye' }, s('ellipse', { cx: x, cy: 112, rx: 17, ry: 20, fill: '#fff' }), s('circle', { cx: x + look, cy: 114, r: 8, fill: INK }));
    return s('svg', { viewBox: '0 0 300 188', 'aria-hidden': 'true', class: 'face' },
      p('M22 153a128 128 0 0 1 256 0', 'none', { stroke: INK, 'stroke-width': 40 }), p('M22 150a128 128 0 0 1 64-111', 'none', { stroke: '#7ed6a5', 'stroke-width': 27 }),
      p('M86 39a128 128 0 0 1 128 0', 'none', { stroke: '#fff', 'stroke-width': 27 }), p('M214 39a128 128 0 0 1 64 111', 'none', { stroke: '#ff3d2e', 'stroke-width': 27 }),
      eye(112), eye(188), line(brow, INK, 6), line(mouth, INK, 7), needle);
  }

  const mirror = (el, w) => { const g = s('g', { transform: 'matrix(-1 0 0 1 ' + w + ' 0)' }); g.append(el); return g; };
  const bird = () => s('g', null, p('M40 118q18-26 44-14 10-14 18-4l10 3-10 5q-4 22-30 22-24 0-46 14 2-14 14-26z', '#e8306d'), p('M56 116q14-14 26-2-10 12-26 2z', '#ffd43a'), s('circle', { cx: 96, cy: 101, r: 2.5, fill: '#fff' }));
  const lotus = () => s('g', null, p('M46 240q-34-6-36-32 24 2 36 32zM46 240q34-6 36-32-24 2-36 32z', '#ff9dbd'), p('M46 240q-26-22-14-46 18 14 14 46zM46 240q26-22 14-46-18 14-14 46z', '#f0437f'), p('M46 240q-14-30 0-54 14 24 0 54z', '#ffd3e2'));

  // A river morning in the style of Dhaka's rickshaw paintings. words go on the ribbon.
  function river(words) {
    const label = s('text', { x: 161, y: 237, 'text-anchor': 'middle', class: 'ribbon' }); label.append(words);
    return s('svg', { viewBox: '0 0 322 258', 'aria-hidden': 'true', class: 'river' },
      p('M0 0h322v258H0z', '#38b6c9'), s('circle', { cx: 161, cy: 118, r: 62, fill: '#ffd43a' }), s('circle', { cx: 161, cy: 118, r: 44, fill: '#ff8a1f' }),
      p('M0 150q40-46 84-18t74-6 80 2 84 6v60H0z', '#138a4c'), p('M0 164q80-20 161-4t161-2v100H0z', '#1762b8'),
      line('M20 190q14-8 28 0M274 186q14-8 28 0M222 206q14-8 28 0M76 208q14-8 28 0', '#8fe0f0', 3),
      p('M112 172q48 26 98 0l-14 22h-70z', '#5e0716'), p('M158 172v-66h5v66z', '#5e0716'), p('M166 108q40 22 34 58h-34z', '#fff'), p('M155 116q-28 22-24 50h24z', '#e8306d'),
      bird(), mirror(bird(), 322), lotus(), mirror(lotus(), 322),
      p('M0 0h322v14H0z', '#c8102e'), Array.from({ length: 14 }, (_, i) => p('M' + i * 23 + ' 13a11.500 13 0 0 0 23 0z', ['#ffd43a', '#fff', '#138a4c'][i % 3])),
      p('M62 222l-16 9 16 13zM260 222l16 9-16 13z', '#e9a800'), p('M62 214h198v34H62z', '#ffd43a'), label);
  }
  window.Art = { face, river };
})();

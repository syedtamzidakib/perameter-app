/* The pera meter's face, drawn in code. */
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

  window.Art = { face };
})();

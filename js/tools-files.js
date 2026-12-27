/* Screens for the PDF, photo and QR tools. */
window.Screens = window.Screens || [];
window.Screens.push(function (U) {
  'use strict';
  const { h, btn, field, input, select, work, saveCard, page, picker, fileName } = U, L = Logic;
  const PDF = { accept: 'application/pdf,.pdf', test: /pdf$/i, wrong: 'Only PDF files work here.' };
  const PIC = { accept: 'image/*', test: /^image\/|\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i, wrong: 'Choose photos here, not other files.' };
  const need = (p, what) => { if (!p.files.length) throw new Error('Choose ' + what + ' first.'); };

  function merge() {
    const p = picker(Object.assign({ many: true, label: 'Choose PDFs', hint: 'Pick two or more. You can add them one at a time.' }, PDF));
    const go = btn('Join PDFs', () => work(go, async () => {
      need(p, 'your PDFs');
      if (p.files.length < 2) throw new Error('Add at least one more PDF to join with this one.');
      saveCard(go, await Files.merge(p.files), fileName(p.files[0].name) + ' joined.pdf', p.files.length + ' files joined');
    }), 'main wide');
    return page(p.el, go);
  }

  // A PDF picker that shows its pages as buttons. chosen() gives page indexes.
  function pagePicker(label, startAll) {
    let count = 0, turn = 0;
    const on = new Set();
    const chips = h('div', { class: 'chips' }), info = h('p', { class: 'note', role: 'status' });
    const typed = input('', { id: 'pages', maxlength: 300, inputmode: 'text' });
    const box = h('div', { class: 'pages', hidden: true }, h('h2', null, label), chips, field('Or type them', typed, 'For example 1-3, 5'));
    const paint = () => chips.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(on.has(i))));
    const toText = () => {
      const s = [...on].sort((a, b) => a - b), out = [];
      for (let i = 0; i < s.length; i++) { let j = i; while (s[j + 1] === s[j] + 1) j++; out.push(j > i ? s[i] + 1 + '-' + (s[j] + 1) : String(s[i] + 1)); i = j; }
      typed.value = out.join(', ');
    };
    typed.addEventListener('input', () => { try { const l = L.pageList(typed.value, count); on.clear(); l.forEach(i => on.add(i)); paint(); } catch (e) { /* still typing */ } });
    const p = picker(Object.assign({
      label: 'Choose a PDF', hint: 'It stays on your device', changed: async files => {
        const mine = ++turn;
        box.hidden = true; info.textContent = ''; on.clear(); typed.value = ''; count = 0;
        if (!files.length) return;
        info.textContent = 'Opening…';
        try {
          const n = (await Files.openPdf(files[0])).getPageCount();
          if (mine !== turn) return;
          count = n; info.textContent = n === 1 ? '1 page' : n + ' pages';
          if (startAll) for (let i = 0; i < n; i++) on.add(i);
          chips.replaceChildren(...Array.from({ length: Math.min(n, 200) }, (_, i) => btn(String(i + 1), () => { if (on.has(i)) on.delete(i); else on.add(i); paint(); toText(); }, null, { 'aria-label': 'Page ' + (i + 1) })));
          paint(); toText(); box.hidden = false;
        } catch (e) { if (mine === turn) info.textContent = e.message; }
      }
    }, PDF));
    p.el.append(info, box);
    p.chosen = () => { need(p, 'a PDF'); if (!count) throw new Error(info.textContent); return L.pageList(typed.value, count); };
    p.count = () => count;
    return p;
  }

  function extract() {
    const p = pagePicker('Which pages?');
    const mode = select('keep', [['keep', 'Keep the chosen pages'], ['drop', 'Remove the chosen pages']], { id: 'mode' });
    const go = btn('Make new PDF', () => work(go, async () => {
      let list = p.chosen();
      if (mode.value === 'drop') { const out = new Set(list); list = Array.from({ length: p.count() }, (_, i) => i).filter(i => !out.has(i)); }
      if (!list.length) throw new Error('That removes every page. Leave at least one.');
      saveCard(go, await Files.extract(p.files[0], list), fileName(p.files[0].name) + ' pages.pdf', list.length + (list.length === 1 ? ' page' : ' pages'));
    }), 'main wide');
    return page(p.el, field('What to do', mode), go);
  }

  function rotate() {
    const p = pagePicker('Pages to turn', true);
    const turn = select('90', [['90', 'To the right'], ['-90', 'To the left'], ['180', 'Upside down']], { id: 'turn' });
    const go = btn('Rotate pages', () => work(go, async () => {
      const list = p.chosen();
      saveCard(go, await Files.rotate(p.files[0], +turn.value, list), fileName(p.files[0].name) + ' rotated.pdf', list.length + (list.length === 1 ? ' page turned' : ' pages turned'));
    }), 'main wide');
    return page(p.el, field('Turn', turn), go);
  }

  function numbers() {
    const p = picker(Object.assign({ label: 'Choose a PDF', hint: 'It stays on your device' }, PDF));
    const start = input('1', { id: 'nstart', type: 'number', inputmode: 'numeric', min: 1 }), skip = select('0', [['0', 'Number every page'], ['1', 'Skip the cover page']], { id: 'nskip' });
    const style = select('n', [['n', '1'], ['of', '1 of 10'], ['page', 'Page 1']], { id: 'nstyle' });
    const go = btn('Add numbers', () => work(go, async () => {
      need(p, 'a PDF');
      const s = Number(start.value);
      if (!Number.isInteger(s) || s < 1 || s > 9999) throw new Error('The first number has to be a whole number, 1 or more.');
      saveCard(go, await Files.numbers(p.files[0], { start: s, skip: +skip.value, style: style.value }), fileName(p.files[0].name) + ' numbered.pdf', 'Numbers added');
    }), 'main wide');
    return page(p.el, h('div', { class: 'pair' }, field('Start from', start), field('Style', style)), field('Cover page', skip), go);
  }

  function imagesPdf() {
    const p = picker(Object.assign({ many: true, label: 'Choose photos', hint: 'One photo becomes one page', thumbs: true }, PIC));
    const paper = select('a4', [['a4', 'A4 page'], ['fit', 'Same shape as the photo']], { id: 'paper' });
    const look = select('photo', [['photo', 'Keep the colours'], ['scan', 'Scanned look (black on white)']], { id: 'look' });
    const go = btn('Make PDF', () => work(go, async () => {
      need(p, 'some photos');
      saveCard(go, await Files.imagesToPdf(p.files, paper.value === 'a4', look.value === 'scan'), fileName(p.files[0].name) + '.pdf', p.files.length + (p.files.length === 1 ? ' page' : ' pages'));
    }), 'main wide');
    return page(p.el, h('div', { class: 'pair' }, field('Page', paper), field('Look', look)), go);
  }

  function photo() {
    const PRESETS = { photo: [300, 300, 100], sign: [300, 80, 60], small: ['', '', 200] };
    const p = picker(Object.assign({ label: 'Choose a photo', hint: 'JPG, PNG or WebP', thumbs: true }, PIC));
    const n = (id, max) => input('', { id, type: 'number', inputmode: 'numeric', min: 1, max });
    const w = n('pw', 8000), hh = n('ph', 8000), kb = n('pk', 50000);
    const type = select('image/jpeg', [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']], { id: 'ptype' });
    const own = h('div', { hidden: true }, h('div', { class: 'pair' }, field('Width in pixels', w), field('Height in pixels', hh)),
      h('div', { class: 'pair' }, field('Largest size in KB', kb), field('Format', type)),
      h('p', { class: 'note' }, 'Leave a box empty if it doesn’t matter. If you set both width and height, the edges are cropped evenly to fit.'));
    const preset = select('photo', [['photo', 'Form photo: 300 × 300, under 100 KB'], ['sign', 'Signature: 300 × 80, under 60 KB'], ['small', 'Same shape, under 200 KB'], ['own', 'Choose my own size']], { id: 'preset', onchange: () => set() });
    const set = () => { const s = PRESETS[preset.value]; own.hidden = !!s; if (s) { [w.value, hh.value, kb.value] = s; type.value = 'image/jpeg'; } };
    set();
    const go = btn('Resize photo', () => work(go, async () => {
      need(p, 'a photo');
      const val = (el, max, name) => {
        if (el.value === '' && !el.validity.badInput) return 0;
        const v = Number(el.value);
        if (!Number.isInteger(v) || v < 1 || v > max) throw new Error(name + ' has to be a whole number from 1 to ' + max + '.');
        return v;
      };
      const r = await Files.photo(p.files[0], { width: val(w, 8000, 'Width'), height: val(hh, 8000, 'Height'), maxKb: val(kb, 50000, 'Size'), type: type.value });
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type.value];
      saveCard(go, r.blob, fileName(p.files[0].name) + ' ' + r.width + 'x' + r.height + '.' + ext, r.width + ' × ' + r.height + ' pixels', true);
    }), 'main wide');
    return page(p.el, field('What is it for?', preset, 'Every form is different, so check the size yours asks for.'), own, go);
  }

  /* ---- clear up a photo ---- */
  const MOST = 2.1e6, MOST_4X = 1e6; // Photo pixels. Larger ones run out of memory on phones.
  function clear() {
    let img = null, whole = true, wish = '4', box = { x: 0, y: 0, w: 0, h: 0 }, running = null;
    const view = h('canvas', { role: 'img', 'aria-label': 'Your photo' }), size = input('40', { id: 'zsize', type: 'range', min: 8, max: 100 });
    const frame = h('div', { class: 'frame', tabindex: 0, role: 'group', 'aria-label': 'Chosen part. Drag it, or use the arrow keys.' });
    const stage = h('div', { class: 'stage' }, view, frame), info = h('p', { class: 'note', role: 'status' });
    const all = btn('Whole photo', () => { whole = true; show(); }), some = btn('Just one part', () => {
      if (whole) { whole = false; place(img.naturalWidth / 2, img.naturalHeight * 0.3); } // faces are usually near the top
      show();
    });
    const part = h('div', null, h('p', { class: 'note' }, 'Drag the box onto the part you want, like a face.'), field('Size of the box', size));
    const times = select('4', [['2', '2 times larger'], ['4', '4 times larger']], { id: 'ztimes', onchange: () => { wish = times.value; } });
    const look = select('0.8', [['0.55', 'A little'], ['0.8', 'Normal'], ['1', 'Strong']], { id: 'zlook' });
    const box1 = h('div', { hidden: true }, h('div', { class: 'chips' }, all, some), stage, part, info, h('div', { class: 'pair' }, field('Make it', times), field('Clean-up', look)));
    const bar = h('i'), left = h('p', { class: 'note', role: 'status' }), state = h('div', { class: 'going', hidden: true }, h('div', { class: 'meter' }, bar), left, btn('Stop', () => { if (running) running.stop = true; }, 'quiet small'));

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    function place(cx, cy) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      if (whole) box = { x: 0, y: 0, w: iw, h: ih };
      else {
        const s = Math.max(16, Math.round(Math.min(iw, ih) * size.value / 100));
        box = { w: Math.min(s, iw), h: Math.min(s, ih) };
        box.x = Math.round(clamp(cx - box.w / 2, 0, iw - box.w)); box.y = Math.round(clamp(cy - box.h / 2, 0, ih - box.h));
      }
      frame.style.left = box.x / iw * 100 + '%'; frame.style.top = box.y / ih * 100 + '%';
      frame.style.width = box.w / iw * 100 + '%'; frame.style.height = box.h / ih * 100 + '%';
      const area = box.w * box.h;
      times.options[1].disabled = area > MOST_4X;
      times.value = area > MOST_4X ? '2' : wish;
      info.textContent = area > MOST ? 'This part is already large. Choose a smaller part, like a face.' : box.w + ' × ' + box.h + ' pixels chosen';
    }
    const middle = () => [box.x + box.w / 2, box.y + box.h / 2];
    function show() {
      all.setAttribute('aria-pressed', String(whole)); some.setAttribute('aria-pressed', String(!whole));
      frame.hidden = part.hidden = whole; place(...middle());
    }
    size.addEventListener('input', () => place(...middle()));
    const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * img.naturalWidth, (e.clientY - r.top) / r.height * img.naturalHeight]; };
    view.addEventListener('click', e => { if (!whole) place(...at(e)); });
    let hold = null;
    frame.addEventListener('pointerdown', e => { const p = at(e), m = middle(); hold = [m[0] - p[0], m[1] - p[1]]; frame.setPointerCapture(e.pointerId); });
    frame.addEventListener('pointermove', e => { if (hold) { const p = at(e); place(p[0] + hold[0], p[1] + hold[1]); } });
    for (const ev of ['pointerup', 'pointercancel']) frame.addEventListener(ev, () => { hold = null; });
    frame.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
      e.preventDefault(); const m = middle(), s = Math.max(1, box.w / 10); place(m[0] + d[0] * s, m[1] + d[1] * s);
    });

    let turn = 0;
    const p = picker(Object.assign({
      label: 'Choose a photo', hint: 'It stays on your device', changed: async files => {
        const mine = ++turn; img = null; box1.hidden = true; if (running) running.stop = true;
        if (!files.length) return;
        try {
          const i = await Files.image(files[0]); if (mine !== turn) return;
          img = i; const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight));
          view.width = Math.max(1, i.naturalWidth * k); view.height = Math.max(1, i.naturalHeight * k); view.getContext('2d').drawImage(i, 0, 0, view.width, view.height);
          stage.style.maxWidth = 'min(100%, calc(62vh * ' + i.naturalWidth / i.naturalHeight + '))';
          whole = i.naturalWidth * i.naturalHeight <= MOST; box = { x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight }; box1.hidden = false; show();
        } catch (e) { if (mine === turn) p.fail = e.message; }
      }
    }, PIC));

    const go = btn('Clear up photo', () => work(go, async () => {
      need(p, 'a photo');
      if (!img) throw new Error(p.fail || 'Your photo is still opening. Try again in a moment.');
      if (box.w * box.h > MOST) throw new Error('This part is already large. Choose “Just one part” and make the box smaller.');
      const mine = running = { stop: false };
      state.hidden = false;
      try {
        const r = await Sharpen.run(img, {
          box, scale: +times.value, strength: +look.value, stopped: () => mine.stop || !go.isConnected, progress: (done, secs) => {
            bar.style.width = done * 100 + '%';
            left.textContent = secs === null ? 'Getting ready. The first time takes longer.' : secs < 1 ? 'Nearly done' : 'About ' + (secs < 90 ? Math.ceil(secs) + ' seconds' : Math.ceil(secs / 60) + ' minutes') + ' left';
          }
        });
        if (!r) return go.isConnected ? 'Stopped' : '';
        const blob = await new Promise((ok, no) => r.after.toBlob(b => b ? ok(b) : no(new Error('This photo is too large for your device. Choose a smaller part.')), 'image/jpeg', .93));
        saveCard(state, blob, fileName(p.files[0].name) + ' clear.jpg', r.after.width + ' × ' + r.after.height + ' pixels');
        document.querySelector('.ready h2').after(compare(r.before, r.after));
      } finally { state.hidden = true; if (running === mine) running = null; }
    }), 'main wide');
    return page(p.el, box1, go, state, h('p', { class: 'note' }, 'It can’t bring back the real original. It cleans the photo and guesses the missing detail, so a very small face may not look exactly like the person. Don’t use it to prove who someone is.'),
      h('p', { class: 'note' }, 'For full quality, ask the sender to send the photo again as a document in WhatsApp.'));
  }
  // Drag to see the old photo on the left and the new one on the right.
  function compare(before, after) {
    const slide = input('50', { id: 'zcompare', type: 'range', min: 0, max: 100, oninput: () => set() });
    const set = () => { after.style.clipPath = 'inset(0 0 0 ' + slide.value + '%)'; mark.style.left = slide.value + '%'; };
    const mark = h('div', { class: 'mark' });
    before.setAttribute('aria-hidden', 'true'); after.setAttribute('role', 'img'); after.setAttribute('aria-label', 'Your cleared-up photo');
    const el = h('div', { class: 'compare' }, h('div', { class: 'both' }, before, after, mark), h('div', { class: 'ends', 'aria-hidden': 'true' }, h('span', null, 'Before'), h('span', null, 'After')), slide);
    slide.setAttribute('aria-label', 'Slide to compare before and after'); set();
    return el;
  }

  let qrState = { kind: 'text', text: '', ssid: '', pass: '', lock: 'WPA' };
  function qr() {
    const q = qrState, c = h('canvas', { width: 600, height: 600, role: 'img', 'aria-label': 'Your QR code' });
    const msg = h('p', { class: 'note', role: 'status' });
    let good = false;
    // Wi-Fi codes need \ ; , : and " escaped.
    const esc = s => s.replace(/([\\;,:"])/g, '\\$1');
    const value = () => q.kind === 'text' ? q.text.trim() : q.ssid ? 'WIFI:T:' + q.lock + ';S:' + esc(q.ssid) + ';' + (q.lock === 'nopass' ? '' : 'P:' + esc(q.pass) + ';') + ';' : '';
    const draw = () => {
      const x = c.getContext('2d'), v = value();
      x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); good = false;
      if (!v) { msg.textContent = 'Fill in the box and your code appears here.'; return; }
      try {
        qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
        const code = qrcode(0, 'M'); code.addData(v); code.make();
        const n = code.getModuleCount(), s = Math.floor(600 / (n + 8)), off = Math.floor((600 - n * s) / 2);
        x.fillStyle = '#000';
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (code.isDark(r, k)) x.fillRect(off + k * s, off + r * s, s, s);
        good = true; msg.textContent = 'Scan it with your phone to check before you print it.';
      } catch (e) { msg.textContent = 'That’s too long for a QR code. Make it shorter.'; }
    };
    const t = (label, k, props) => field(label, input(q[k], Object.assign({ id: 'q-' + k, maxlength: 1500, oninput: e => { q[k] = e.target.value; draw(); } }, props)));
    const textBox = t('Link or text', 'text'), wifi = h('div', null, t('Wi-Fi name', 'ssid'), t('Password', 'pass', { autocapitalize: 'off', spellcheck: 'false' }),
      field('Security', select(q.lock, [['WPA', 'WPA or WPA2 (most common)'], ['WEP', 'WEP'], ['nopass', 'No password']], { id: 'q-lock', onchange: e => { q.lock = e.target.value; draw(); } })));
    const show = () => { textBox.hidden = q.kind !== 'text'; wifi.hidden = q.kind === 'text'; draw(); };
    const kind = select(q.kind, [['text', 'Link or text'], ['wifi', 'Wi-Fi']], { id: 'q-kind', onchange: e => { q.kind = e.target.value; show(); } });
    show();
    const go = btn('Get the picture', () => work(go, async () => {
      if (!good) throw new Error('Fill in the box first.');
      saveCard(go, await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('That didn’t work. Try again.')), 'image/png')), 'QR code.png', 'PNG picture');
    }), 'main wide');
    return page(h('div', { class: 'split even' }, h('div', null, field('Make a code for', kind), textBox, wifi), h('aside', null, h('div', { class: 'sheet' }, c), msg, go)));
  }

  return { merge, extract, rotate, numbers, 'images-pdf': imagesPdf, photo, clear, qr };
});

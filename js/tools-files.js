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

  return { merge, extract, rotate, numbers, 'images-pdf': imagesPdf, photo, qr };
});

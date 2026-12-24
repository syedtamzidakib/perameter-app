/* PDF, photo and cover page work. All of it happens on the student's device. */
(function () {
  'use strict';
  const Files = {};
  let lib = null;

  // The PDF library is large, so it loads only when a PDF tool is used.
  Files.pdfLib = function () {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!lib) lib = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'vendor/pdf-lib.min.js';
      s.onload = () => ok(window.PDFLib);
      s.onerror = () => { lib = null; s.remove(); no(new Error('The PDF tool didn’t load. Check your connection and try again.')); };
      document.head.append(s);
    });
    return lib;
  };

  Files.openPdf = async function (file) {
    const { PDFDocument } = await Files.pdfLib();
    const bytes = await file.arrayBuffer();
    try {
      const doc = await PDFDocument.load(bytes);
      if (!doc.getPageCount()) throw new Error('empty');
      return doc;
    } catch (e) {
      if (/encrypt/i.test(e.message)) throw new Error('“' + file.name + '” is locked with a password. Unlock it first, then try again.');
      throw new Error('“' + file.name + '” couldn’t be opened. It may be damaged or not a real PDF.');
    }
  };

  const pdfBlob = async doc => new Blob([await doc.save()], { type: 'application/pdf' });

  Files.merge = async function (files) {
    const { PDFDocument } = await Files.pdfLib();
    const out = await PDFDocument.create();
    for (const f of files) {
      const src = await Files.openPdf(f);
      for (const p of await out.copyPages(src, src.getPageIndices())) out.addPage(p);
    }
    return pdfBlob(out);
  };

  // pages: page indexes, in the order wanted.
  Files.extract = async function (file, pages) {
    const { PDFDocument } = await Files.pdfLib();
    const src = await Files.openPdf(file), out = await PDFDocument.create();
    for (const p of await out.copyPages(src, pages)) out.addPage(p);
    return pdfBlob(out);
  };

  Files.rotate = async function (file, turn, pages) {
    const { degrees } = await Files.pdfLib();
    const doc = await Files.openPdf(file);
    for (const i of pages) {
      const p = doc.getPage(i);
      p.setRotation(degrees((((p.getRotation().angle + turn) % 360) + 360) % 360));
    }
    return pdfBlob(doc);
  };

  // o: {start, skip, style}. Numbers sit at the bottom centre as the reader sees it, even on rotated pages.
  Files.numbers = async function (file, o) {
    const { StandardFonts, degrees, rgb } = await Files.pdfLib();
    const doc = await Files.openPdf(file), font = await doc.embedFont(StandardFonts.Helvetica), all = doc.getPages();
    const last = o.start + all.length - o.skip - 1;
    if (last < o.start) throw new Error('This PDF only has a cover page, so there’s nothing to number.');
    all.slice(o.skip).forEach((p, i) => {
      const n = o.start + i, t = o.style === 'of' ? n + ' of ' + last : o.style === 'page' ? 'Page ' + n : String(n);
      const b = p.getCropBox(), a = ((p.getRotation().angle % 360) + 360) % 360, side = a % 180 !== 0;
      const wide = side ? b.height : b.width, vx = (wide - font.widthOfTextAtSize(t, 11)) / 2, vy = 22;
      const at = { 0: [vx, vy], 90: [b.width - vy, vx], 180: [b.width - vx, b.height - vy], 270: [vy, b.height - vx] }[a] || [vx, vy];
      p.drawText(t, { x: b.x + at[0], y: b.y + at[1], size: 11, font, color: rgb(.1, .1, .1), rotate: degrees(a) });
    });
    return pdfBlob(doc);
  };

  Files.image = file => new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('“' + file.name + '” couldn’t be opened as a photo. It may be damaged, or a type this browser can’t read, like HEIC. Save it as JPG first.')); };
    img.src = url;
  });

  function canvas(w, h, white) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const x = c.getContext('2d');
    if (!x) throw new Error('This photo is too large for your device.');
    x.imageSmoothingQuality = 'high';
    if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    return c;
  }
  const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => {
    if (!b) no(new Error('This photo is too large for your device.'));
    else if (b.type !== type) no(new Error('Your browser can’t save this format. Choose JPG instead.'));
    else ok(b);
  }, type, q));

  Files.imagesToPdf = async function (files, a4, scan) {
    const { PDFDocument } = await Files.pdfLib();
    const doc = await PDFDocument.create();
    for (const f of files) {
      const img = await Files.image(f);
      const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = canvas(img.naturalWidth * k, img.naturalHeight * k, true);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      if (scan) scanLook(c);
      const pic = await doc.embedJpg(await (await toBlob(c, 'image/jpeg', .88)).arrayBuffer());
      const wide = c.width > c.height;
      const W = a4 ? (wide ? 841.89 : 595.28) : c.width * .5, H = a4 ? (wide ? 595.28 : 841.89) : c.height * .5;
      const m = a4 ? 24 : 0, s = Math.min((W - 2 * m) / c.width, (H - 2 * m) / c.height);
      const w = c.width * s, h = c.height * s;
      doc.addPage([W, H]).drawImage(pic, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    }
    return pdfBlob(doc);
  };

  /* o: {width, height, maxKb, type}. Blank width/height keeps the shape; both set crops from the centre.
     Returns {blob, width, height}. */
  Files.photo = async function (file, o) {
    const img = await Files.image(file);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const fixed = o.width && o.height;
    let w = o.width || (o.height ? iw * o.height / ih : iw), h = o.height || (o.width ? ih * o.width / iw : ih);
    const limit = o.maxKb ? o.maxKb * 1000 : Infinity;
    for (let round = 0; round < 12; round++) {
      const c = canvas(w, h, o.type === 'image/jpeg');
      const s = Math.max(c.width / iw, c.height / ih), sw = c.width / s, sh = c.height / s;
      c.getContext('2d').drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      const done = blob => ({ blob, width: c.width, height: c.height });
      let blob = await toBlob(c, o.type, .9);
      if (blob.size <= limit) return done(blob);
      if (o.type !== 'image/png') {
        let lo = .35, hi = .9, best = null;
        for (let i = 0; i < 6; i++) {
          const q = (lo + hi) / 2;
          blob = await toBlob(c, o.type, q);
          if (blob.size <= limit) { best = blob; lo = q; } else hi = q;
        }
        if (best) return done(best);
      }
      if (fixed) break;
      w = c.width * .8; h = c.height * .8;
    }
    throw new Error('It can’t go under ' + o.maxKb + ' KB with these settings. Allow a bigger file' +
      (o.type === 'image/png' ? ' or choose JPG.' : fixed ? ' or a smaller width and height.' : '.'));
  };

  /* ---- cover page. One drawing is used for the preview and the download, so they always match.
     Units are millimetres on an A4 sheet. ---- */
  Files.cover = function (c, d, logo) {
    const x = c.getContext('2d'), band = d.style === 'band';
    const face = band ? 'Gabarito, sans-serif' : '"Times New Roman", Tinos, serif';
    x.setTransform(c.width / 210, 0, 0, c.width / 210, 0, 0);
    x.fillStyle = '#fff'; x.fillRect(0, 0, 210, 297);
    x.textBaseline = 'alphabetic';

    function lines(t, max) {
      const out = []; let line = '';
      for (const word of t.trim().split(/\s+/)) {
        let w = word;
        if (line && x.measureText(line + ' ' + w).width <= max) { line += ' ' + w; continue; }
        if (line) out.push(line);
        while (x.measureText(w).width > max && w.length > 1) {
          let n = w.length - 1;
          while (n > 1 && x.measureText(w.slice(0, n)).width > max) n--;
          out.push(w.slice(0, n)); w = w.slice(n);
        }
        line = w;
      }
      if (line) out.push(line);
      return out;
    }
    // Draws text, shrinking it until it fits in the lines allowed. Returns the next y.
    function put(t, px, y, max, sz, bold, allow, align) {
      if (!t || !t.trim()) return y;
      let l;
      do {
        x.font = (bold ? '700 ' : '400 ') + sz + 'px ' + face;
        l = lines(t, max);
      } while (l.length > allow && (sz *= .92) > 1.5);
      x.textAlign = align;
      for (const s of l) { x.fillText(s, px, y + sz * .8); y += sz * 1.25; }
      return y;
    }

    const left = 24, mid = 105, align = band ? 'left' : 'center', px = band ? left : mid;
    let y = 30;
    if (band) { x.fillStyle = '#ffd43a'; x.fillRect(0, 0, 210, 108); }
    else {
      x.strokeStyle = '#111'; x.lineWidth = .9; x.strokeRect(12, 12, 186, 273);
      x.lineWidth = .3; x.strokeRect(14, 14, 182, 269);
    }
    x.fillStyle = '#17181c';
    if (logo) {
      const s = Math.min(60 / logo.naturalWidth, 28 / logo.naturalHeight);
      const w = logo.naturalWidth * s, h = logo.naturalHeight * s;
      x.drawImage(logo, band ? left : mid - w / 2, 22, w, h);
      y = 56;
    }
    y = put(d.institution, px, y, 162, 9, true, 2, align);
    put(d.department, px, y + 1.5, 162, 5.8, false, 2, align);

    y = put(d.kind, px, 118, 162, 6.4, false, 1, align) + 3;
    y = put(d.title, px, y, 162, 10.5, true, 3, align) + 4;
    put([d.course, d.code].filter(s => s && s.trim()).join(', '), px, y, 162, 5.8, false, 2, align);

    const col = (px2, head, rows) => {
      if (!rows.some(r => r && r.trim())) return;
      let yy = put(head, px2, 200, 74, 5, false, 1, 'left') + 1.5;
      rows.forEach((r, i) => { yy = put(r, px2, yy, 74, i ? 5 : 5.8, !i, 2, 'left') + .8; });
    };
    x.strokeStyle = '#17181c'; x.lineWidth = .3;
    x.beginPath(); x.moveTo(left, 193); x.lineTo(186, 193); x.stroke();
    col(left, 'Submitted to', [d.toName, d.toRole]);
    col(112, 'Submitted by', [d.byName, d.byId && 'ID: ' + d.byId, d.byClass]);
    const day = Logic.dayText(d.date, true).slice(4);
    put(day && 'Date of submission: ' + day, px, 264, 162, 5, false, 1, align);
    x.setTransform(1, 0, 0, 1, 0, 0);
  };

  Files.coverPdf = async function (d, logo) {
    const { PDFDocument } = await Files.pdfLib();
    const c = canvas(2100, 2970, true);
    Files.cover(c, d, logo);
    const doc = await PDFDocument.create();
    const pic = await doc.embedPng(await (await toBlob(c, 'image/png')).arrayBuffer());
    doc.setTitle(d.title || 'Cover page');
    doc.addPage([595.28, 841.89]).drawImage(pic, { x: 0, y: 0, width: 595.28, height: 841.89 });
    return pdfBlob(doc);
  };

  // Evens out shadows and pushes the page to white, like a scanner does.
  function scanLook(c) {
    const x = c.getContext('2d', { willReadFrequently: true }), w = c.width, hh = c.height;
    const s = canvas(Math.max(1, w / 40), Math.max(1, hh / 40)), big = canvas(w, hh);
    s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    // The paper colour near each spot is the brightest neighbour, not the ink.
    const sx = s.getContext('2d'), sd = sx.getImageData(0, 0, s.width, s.height), src = sd.data.slice(), g = i => .3 * src[i] + .59 * src[i + 1] + .11 * src[i + 2];
    for (let y = 0; y < s.height; y++) for (let k = 0; k < s.width; k++) {
      let m = 1;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const Y = y + dy, X = k + dx; if (Y >= 0 && X >= 0 && Y < s.height && X < s.width) m = Math.max(m, g((Y * s.width + X) * 4)); }
      const i = (y * s.width + k) * 4; sd.data[i] = sd.data[i + 1] = sd.data[i + 2] = m; sd.data[i + 3] = 255;
    }
    sx.putImageData(sd, 0, 0);
    big.getContext('2d').drawImage(s, 0, 0, w, hh);
    const d = x.getImageData(0, 0, w, hh), p = d.data, q = big.getContext('2d').getImageData(0, 0, w, hh).data;
    for (let i = 0; i < p.length; i += 4) {
      const v = (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]) / Math.max(40, q[i]);
      p[i] = p[i + 1] = p[i + 2] = v > .85 ? 255 : v < .45 ? 0 : (v - .45) / .4 * 255;
    }
    x.putImageData(d, 0, 0);
  }

  /* ---- CV. One layout feeds both the preview and the PDF. Points on an A4 page, y from the top. ---- */
  let cvFonts = null;
  async function fonts() {
    if (!cvFonts) { const { PDFDocument, StandardFonts } = await Files.pdfLib(), d = await PDFDocument.create(); cvFonts = [await d.embedFont(StandardFonts.Helvetica), await d.embedFont(StandardFonts.HelveticaBold)]; }
    return cvFonts;
  }
  function cvLayout(c, F) {
    const pages = [[]], L0 = 50, R = 545, W = R - L0; let y = 56;
    const safe = s => { for (const ch of s) { try { F[0].encodeText(ch); } catch (e) { throw new Error('The CV can only use English letters for now. Change “' + ch + '” to continue.'); } } return s; };
    const width = (s, z, b) => F[b ? 1 : 0].widthOfTextAtSize(s, z);
    const room = n => { if (y + n > 796) { pages.push([]); y = 56; } };
    const text = (s, x, z, b, grey) => pages[pages.length - 1].push({ s, x, y, z, b: !!b, grey: !!grey });
    const wrap = (s, z, b, max) => {
      const out = []; let line = '';
      for (let w of s.trim().split(/\s+/)) {
        if (line && width(line + ' ' + w, z, b) <= max) { line += ' ' + w; continue; }
        if (line) out.push(line);
        while (width(w, z, b) > max && w.length > 1) { let n = w.length - 1; while (n > 1 && width(w.slice(0, n), z, b) > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
        line = w;
      }
      if (line) out.push(line);
      return out;
    };
    const para = (s, z, b, grey, max) => { for (const row of safe(s || '').split('\n')) if (row.trim()) for (const l of wrap(row, z, b, max || W)) { room(z * 1.4); text(l, L0, z, b, grey); y += z * 1.4; } };
    const head = s => { room(64); y += 13; text(s, L0, 12.5, true); y += 6; pages[pages.length - 1].push({ rule: true, x: L0, y, w: W }); y += 16; };
    para(c.name, 25, true); y += c.role.trim() ? 0 : -4;
    para(c.role, 13, false, true); y += 2;
    para([c.phone, c.email, c.link, c.address].map(s => s.trim()).filter(Boolean).join('   |   '), 10, false);
    if (c.about.trim()) { head('About me'); para(c.about, 10.5); }
    for (const [k, title] of [['work', 'Experience'], ['edu', 'Education']]) {
      const list = c[k].filter(x => (x.what + x.where + x.when + x.more).trim());
      if (!list.length) continue;
      head(title);
      for (const x of list) {
        const when = safe(x.when.trim()).slice(0, 40), ww = width(when, 10);
        room(44);
        if (when) text(when, R - ww, 10, false, true);
        para(x.what || x.where, 11, true, false, W - ww - 16);
        if (x.what.trim()) para(x.where, 10.5, false, true);
        para(x.more, 10.5); y += 7;
      }
      y -= 5;
    }
    for (const [k, title] of [['skills', 'Skills'], ['langs', 'Languages'], ['refs', 'References']]) if (c[k].trim()) { head(title); para(c[k], 10.5); }
    return pages;
  }
  Files.cvPreview = async function (c, sheet, still) {
    const pages = cvLayout(c, await fonts());
    if (still && !still()) return pages.length;
    const x = sheet.getContext('2d'), k = sheet.width / 595.28;
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, 596, 842); x.textAlign = 'left';
    for (const o of pages[0]) {
      x.fillStyle = o.grey ? '#555' : '#111';
      if (o.rule) x.fillRect(o.x, o.y, o.w, .8); else { x.font = (o.b ? 'bold ' : '') + o.z + 'px Helvetica, Arial, sans-serif'; x.fillText(o.s, o.x, o.y); }
    }
    return pages.length;
  };
  Files.cvPdf = async function (c) {
    const { PDFDocument, StandardFonts, rgb } = await Files.pdfLib(), pages = cvLayout(c, await fonts()), doc = await PDFDocument.create();
    const F = [await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold)];
    doc.setTitle(c.name + ' CV');
    for (const ops of pages) {
      const p = doc.addPage([595.28, 841.89]);
      for (const o of ops) {
        const color = o.grey ? rgb(.33, .33, .33) : rgb(.07, .07, .07);
        if (o.rule) p.drawRectangle({ x: o.x, y: 841.89 - o.y - .8, width: o.w, height: .8, color }); else p.drawText(o.s, { x: o.x, y: 841.89 - o.y, size: o.z, font: F[o.b ? 1 : 0], color });
      }
    }
    return pdfBlob(doc);
  };

  function send(href, name) {
    const a = document.createElement('a');
    a.href = href; a.download = name;
    document.body.append(a); a.click(); a.remove();
  }
  // Puts the whole file inside the link. Slower, but works where a page opened from a phone's Files app can't use the normal way.
  Files.downloadAlt = (blob, name) => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => { send(r.result, name); ok(); };
    r.onerror = () => no(new Error('This file couldn’t be saved. Try again.'));
    r.readAsDataURL(blob);
  });
  Files.download = function (blob, name) {
    if (location.protocol === 'content:') return Files.downloadAlt(blob, name);
    const url = URL.createObjectURL(blob);
    send(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return Promise.resolve();
  };

  window.Files = Files;
})();

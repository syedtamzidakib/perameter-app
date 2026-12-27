/* Makes small, squashed photos larger and clearer with a small neural network (Real-ESRGAN general x4v3).
   It runs on the device's graphics chip, so the photo is never sent anywhere. */
(function () {
  'use strict';
  const CORE = 128, PAD = 16, TILE = CORE + 2 * PAD; // Every piece has the same size, so the graphics programs are prepared only once.
  const PARTS = ['vendor/tf-core.min.js', 'vendor/tf-backend-webgl.min.js', 'vendor/photo-model.js'];
  let net = null;

  const script = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok;
    s.onerror = () => { s.remove(); no(new Error('This tool needs the internet the first time, to load its helper (about 2 MB). Connect and try again.')); };
    document.head.append(s);
  });
  const canvas = (w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (!x) throw new Error('This photo is too large for your device.');
    x.imageSmoothingQuality = 'high'; return [c, x];
  };

  async function load() {
    if (net) return;
    const have = [() => window.tf, () => window.tf && tf.findBackendFactory('webgl'), () => window.SHARP];
    for (let i = 0; i < 3; i++) if (!have[i]()) await script(PARTS[i]);
    let ready = false;
    try { ready = await tf.setBackend('webgl'); await tf.ready(); } catch (e) { /* reported below */ }
    if (!ready) throw new Error('Your browser can’t use the graphics chip, which this tool needs. Try it in Chrome on another device.');
    const raw = atob(window.SHARP), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    let at = 0;
    const floats = n => { const a = new Float32Array(bytes.buffer, at, n); at += n * 4; return a; };
    const layers = [];
    for (let l = 0; l < 34; l++) {
      const i = l ? 64 : 3, o = l === 33 ? 48 : 64, scale = floats(o), bias = floats(o), small = new Int8Array(bytes.buffer, at, 9 * i * o), w = new Float32Array(small.length);
      at += small.length;
      for (let k = 0; k < w.length; k++) w[k] = small[k] * scale[k % o];
      const bend = l < 33 ? tf.tensor(floats(64), [1, 1, 64]) : null;
      at = Math.ceil(at / 4) * 4;
      layers.push([tf.tensor(w, [3, 3, i, o]), tf.tensor(bias, [o]), bend]);
    }
    net = layers;
  }

  // One 160 × 160 piece in, 640 × 640 out.
  async function piece(image) {
    const out = tf.tidy(() => {
      const x = tf.expandDims(tf.div(tf.cast(tf.browser.fromPixels(image), 'float32'), 255), 0);
      let y = x;
      for (const [filter, bias, bend] of net) y = tf.fused.conv2d({ x: y, filter, strides: 1, pad: 'same', bias, activation: bend ? 'prelu' : 'linear', preluActivationWeights: bend });
      const base = tf.image.resizeNearestNeighbor(x, [TILE * 4, TILE * 4]);
      return tf.squeeze(tf.mul(tf.clipByValue(tf.add(tf.depthToSpace(y, 4), base), 0, 1), 255), [0]);
    });
    const d = await out.data();
    out.dispose();
    const side = TILE * 4, px = new ImageData(side, side);
    let bad = false;
    for (let i = 0, k = 0; i < d.length; i += 3, k += 4) { if (d[i] !== d[i]) bad = true; px.data[k] = d[i]; px.data[k + 1] = d[i + 1]; px.data[k + 2] = d[i + 2]; px.data[k + 3] = 255; }
    if (bad) throw new Error('Your device’s graphics chip couldn’t do this. Try it on another device.');
    return px;
  }

  /* o: {box: {x, y, w, h} in photo pixels, scale: 2 or 4, strength: 0 to 1, progress(done, seconds left), stopped()}
     Returns {before, after}: two canvases of the same size, or null if it was stopped. */
  async function run(img, o) {
    const { x, y, w, h } = o.box, k = o.scale, across = Math.ceil(w / CORE), down = Math.ceil(h / CORE);
    o.progress(0, null);
    await load();
    // The part, with its edge pixels carried outwards so there's no dark rim.
    const [src, sx] = canvas(across * CORE + 2 * PAD, down * CORE + 2 * PAD);
    sx.fillStyle = '#fff'; sx.fillRect(0, 0, src.width, src.height);
    sx.drawImage(img, x, y, w, h, PAD, PAD, w, h);
    sx.drawImage(src, PAD, PAD, 1, h, 0, PAD, PAD, h);
    sx.drawImage(src, PAD + w - 1, PAD, 1, h, PAD + w, PAD, src.width - PAD - w, h);
    sx.drawImage(src, 0, PAD, src.width, 1, 0, 0, src.width, PAD);
    sx.drawImage(src, 0, PAD + h - 1, src.width, 1, 0, PAD + h, src.width, src.height - PAD - h);

    const [before, bx] = canvas(w * k, h * k), [after, ax] = canvas(w * k, h * k);
    bx.drawImage(src, PAD, PAD, w, h, 0, 0, w * k, h * k);
    ax.drawImage(before, 0, 0);
    ax.globalAlpha = o.strength;
    const [cut, cx] = canvas(TILE, TILE), [mid, mx] = canvas(CORE * 4, CORE * 4), total = across * down;
    let started = 0;
    for (let n = 0; n < total; n++) {
      if (o.stopped()) return null;
      const c = n % across, r = Math.floor(n / across);
      cx.drawImage(src, c * CORE, r * CORE, TILE, TILE, 0, 0, TILE, TILE);
      mx.putImageData(await piece(cut), -PAD * 4, -PAD * 4);
      ax.drawImage(mid, c * CORE * k, r * CORE * k, CORE * k, CORE * k);
      // The first piece is slow because the chip is getting ready, so it isn't used for the estimate.
      if (n === 0) started = performance.now();
      o.progress((n + 1) / total, n ? (performance.now() - started) / n * (total - n - 1) / 1000 : null);
      await new Promise(ok => setTimeout(ok));
    }
    return o.stopped() ? null : { before, after };
  }
  window.Sharpen = { run };
})();

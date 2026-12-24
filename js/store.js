/* Saves everything in this browser. Nothing here talks to a server. */
(function () {
  'use strict';
  // These two names are from before the app was called PERAmeter. Changing them would lose saved data.
  const KEY = 'khata.v1';
  const BROKEN = 'khata.unreadable';
  const Store = { data: null, problem: '', onProblem: null, onChange: null };

  Store.load = function () {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      Store.data = Logic.clean(raw ? JSON.parse(raw) : null);
    } catch (e) {
      // Keep the unreadable copy instead of silently overwriting it.
      try { if (raw) localStorage.setItem(BROKEN, raw); } catch (e2) { /* storage is blocked */ }
      Store.data = Logic.clean(null);
      Store.problem = raw
        ? 'Your saved data couldn’t be read, so the app started fresh. If you have a backup file, restore it from Me.'
        : 'This browser is blocking storage, so nothing you add will be kept after you close the page.';
    }
  };

  Store.save = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(Store.data));
      return true;
    } catch (e) {
      if (Store.onProblem) Store.onProblem('That wasn’t saved. This browser’s storage is full or blocked.');
      return false;
    }
  };

  Store.backup = () => JSON.stringify(Object.assign({ app: 'perameter' }, Store.data), null, 2);

  Store.restore = function (text) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { throw new Error('That file isn’t a backup from this app.'); }
    if (!raw || !['perameter', 'khata'].includes(raw.app)) throw new Error('That file isn’t a backup from this app.');
    Store.data = Logic.clean(raw);
    return Store.save();
  };

  Store.wipe = function () {
    try { localStorage.removeItem(KEY); localStorage.removeItem(BROKEN); } catch (e) { /* nothing stored */ }
    Store.data = Logic.clean(null);
  };

  // Another tab changed something: use the newer copy rather than overwriting it later.
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    Store.load();
    if (Store.onChange) Store.onChange();
  });

  window.Store = Store;
})();

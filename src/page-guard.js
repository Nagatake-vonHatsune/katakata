// Runs in the head of index.html and teacher/index.html, before anything else is asked for (put there by vite.config.ts).
// A script or style of the page can fail in the seconds an update goes out, or a wrong copy of it can be kept on the phone. Then: fetch the
// page's files afresh (the service worker replaces its kept copies, see sw-template.js) and open the page again. Four tries at most, a little
// longer each time, then a rest of five minutes, so a file that stays missing never makes the page reload without end. Nothing happens
// while there is no network, and only files are fetched again: the learner's progress is never touched.
(function () {
  var KEY = 'kk-retry', TRIES = 4, REST = 5 * 60 * 1000, done = false;
  /** true: a good answer, false: a wrong one, null: no answer at all. */
  function fresh(url) {
    return fetch(url, { cache: 'reload' }).then(function (r) {
      return r.text().then(function (body) { return r.ok && !!body && (/\/$/.test(url) || !/text\/html/.test(r.headers.get('Content-Type') || '')); });
    }).catch(function () { return null; });
  }
  function again() {
    var n = 0;
    if (done || navigator.onLine === false) return;
    done = true;
    try {
      var last = (sessionStorage.getItem(KEY) || '').split(' ');
      if (Date.now() - last[1] < REST) n = +last[0];
      if (n >= TRIES) return;
      sessionStorage.setItem(KEY, n + 1 + ' ' + Date.now());
    } catch (_) { return; }
    setTimeout(function () {
      var urls = [].map.call(document.querySelectorAll('script[src], link[rel~="modulepreload"], link[rel~="stylesheet"]'), function (x) { return x.src || x.href; });
      Promise.all(urls.map(fresh)).then(function (files) {
        if (files.every(function (f) { return f === null; })) return; // no network after all: keep what is on the screen
        // A file is still wrong: the page may be from another release than its files, so fetch the page itself too.
        return (files.indexOf(false) < 0 ? Promise.resolve() : fresh(location.href.split(/[?#]/)[0])).then(function () { location.reload(); });
      });
    }, n * 2000);
  }
  addEventListener('error', function (e) {
    var el = e.target;
    if (el && (el.tagName === 'SCRIPT' || (el.tagName === 'LINK' && /preload|stylesheet/.test(el.rel)))) again();
  }, true);
  // An empty style sheet, or a page that came in its place, is no error to the browser.
  addEventListener('load', function () {
    [].forEach.call(document.querySelectorAll('link[rel~="stylesheet"]'), function (l) {
      var empty = !l.sheet;
      try { empty = empty || !l.sheet.cssRules.length; } catch (_) {}
      if (empty) again();
    });
  });
})();

// The site's only behaviour: the phone menu, the "open now" line (only once the shop has given its hours) and the
// menu page's section links. No network request, no storage, no tracker. Everything still shows without it.
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var DAY_NAMES = {
    vi: ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };

  /** The shop's clock (Asia/Ho_Chi_Minh, whatever the visitor's time zone): { day: 0..6, min: minutes since midnight }. */
  function vnClock(date) {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
    var p = {};
    for (var i = 0; i < parts.length; i++) p[parts[i].type] = parts[i].value;
    return { day: DAYS[p.weekday], min: (Number(p.hour) % 24) * 60 + Number(p.minute) };
  }
  function toMin(s) {
    var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(s));
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  }

  /**
   * Open or closed at `date` for rows [{ days, open, close }]; a row whose close is not after its open runs past
   * midnight. Returns { open: true, until } or { open: false, at, day } (day null = later today), or null.
   */
  function openState(rows, date) {
    if (!rows || !rows.length) return null;
    var now = vnClock(date);
    var D = now.day;
    var M = now.min;
    var yesterday = (D + 6) % 7;
    var i, r, o, c;
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      o = toMin(r.open);
      c = toMin(r.close);
      if (c <= o && r.days.indexOf(yesterday) !== -1 && M < c) return { open: true, until: r.close };
    }
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      if (r.days.indexOf(D) === -1) continue;
      o = toMin(r.open);
      c = toMin(r.close);
      if (c > o ? M >= o && M < c : M >= o) return { open: true, until: r.close };
    }
    for (var k = 0; k < 8; k++) {
      var day = (D + k) % 7;
      var best = null;
      for (i = 0; i < rows.length; i++) {
        r = rows[i];
        o = toMin(r.open);
        if (r.days.indexOf(day) === -1 || (k === 0 && o <= M)) continue;
        if (best === null || o < toMin(best)) best = r.open;
      }
      if (best !== null) return { open: false, at: best, day: k === 0 ? null : day };
    }
    return null;
  }
  window.BMHA = { vnClock: vnClock, toMin: toMin, openState: openState };

  function showStatus() {
    var src = document.getElementById('hours-data');
    var els = document.querySelectorAll('[data-hours-status]');
    if (!src || !els.length) return;
    var rows;
    try {
      rows = JSON.parse(src.textContent);
    } catch (e) {
      return;
    }
    var s = openState(rows, new Date());
    if (!s) return;
    var lang = document.documentElement.lang === 'en' ? 'en' : 'vi';
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.querySelector('[data-text]').textContent = s.open
        ? el.getAttribute('data-open-until') + ' ' + s.until
        : el.getAttribute('data-closed-opens') + ' ' + s.at + (s.day === null ? '' : ', ' + DAY_NAMES[lang][s.day]);
      el.classList.toggle('is-closed', !s.open);
      el.hidden = false;
    }
  }

  function menuButton() {
    var btn = document.querySelector('.menu-btn');
    var panel = document.getElementById('site-nav');
    if (!btn || !panel) return;
    var label = btn.querySelector('.sr-only');
    function set(open) {
      btn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('open', open);
      label.textContent = btn.getAttribute(open ? 'data-close' : 'data-open');
    }
    btn.addEventListener('click', function () {
      set(btn.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        set(false);
        btn.focus();
      }
    });
  }

  function sectionLinks() {
    var links = document.querySelectorAll('.side a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    function mark(id) {
      for (var i = 0; i < links.length; i++) {
        var on = links[i].getAttribute('href') === '#' + id;
        links[i].classList.toggle('on', on);
      }
    }
    mark(links[0].getAttribute('href').slice(1));
    var io = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) mark(entries[i].target.id);
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    var cats = document.querySelectorAll('.cat');
    for (var j = 0; j < cats.length; j++) io.observe(cats[j]);
  }

  function start() {
    menuButton();
    showStatus();
    sectionLinks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

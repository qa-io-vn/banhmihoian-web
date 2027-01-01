// Home: the stamp behind Pan turns over, Việt Nam and Ecopark, five seconds each, while it is on the screen. The visitor can choose
// a side (the map then stays on it) or stop the turning; with "reduce motion" it does not turn by itself. Without this script the
// map of Việt Nam shows and the buttons stay hidden.
(function () {
  'use strict';
  var block = document.querySelector('[data-pan]');
  if (!block) return;
  var EACH = 5000;
  var SEEN = 0.4; // the share of the card that must be on the screen
  var card = block.querySelector('.pan-the');
  var row = block.querySelector('.pan-nut');
  var sides = Array.prototype.slice.call(row.querySelectorAll('[data-mat]'));
  var pause = row.querySelector('.pan-dung');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stopped = calm.matches;
  var seen = !('IntersectionObserver' in window);
  var turning = false;
  var timer = 0;

  function show(side) {
    block.classList.toggle('is-ep', side === 'ep');
    sides.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mat') === side));
    });
  }
  function turn() {
    block.classList.add('is-lat');
    show(block.classList.contains('is-ep') ? 'vn' : 'ep');
    timer = window.setTimeout(turn, EACH);
  }
  // a link on the card that has the focus must not turn away from under it
  function update() {
    var go = !stopped && seen && !document.hidden && !card.contains(document.activeElement);
    if (go === turning) return;
    turning = go;
    window.clearTimeout(timer);
    if (go) timer = window.setTimeout(turn, EACH);
    block.classList.toggle('is-chay', go);
  }
  function stop(yes) {
    stopped = yes;
    block.classList.toggle('is-dung', yes);
    pause.setAttribute('aria-label', pause.getAttribute(yes ? 'data-chay' : 'data-dung'));
    update();
  }

  sides.forEach(function (b) {
    b.addEventListener('click', function () {
      var side = b.getAttribute('data-mat');
      if ((side === 'ep') !== block.classList.contains('is-ep')) block.classList.add('is-lat');
      stop(true);
      show(side);
    });
  });
  pause.addEventListener('click', function () {
    stop(!stopped);
  });
  card.addEventListener('focusin', update);
  card.addEventListener('focusout', function () {
    window.setTimeout(update, 0);
  });
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', function () {
    if (calm.matches) stop(true);
  });
  if (!seen) {
    new IntersectionObserver(
      function (entries) {
        // the ratio too: some browsers say "intersecting" until the last pixel has left
        var last = entries[entries.length - 1];
        seen = last.isIntersecting && last.intersectionRatio >= SEEN;
        update();
      },
      { threshold: SEEN },
    ).observe(card);
  }
  stop(stopped);
  row.hidden = false;
})();

// Draws the dashed path through a .trail list of devlogs. As you scroll, a rat
// hops from dot to dot and the one it lands on lights up. On the devlogs page,
// the [data-view] buttons swap the trail for a plain list (choice is saved).
// Without JS the list still reads fine on its own.
(function () {
  var asset = document.currentScript.src.replace(/scripts\/trail\.js.*$/, 'resources/kob-images/Rat.gif');
  var NS = 'http://www.w3.org/2000/svg';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.trail').forEach(function (trail) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'trail-path');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(NS, 'path');
    svg.appendChild(path);
    trail.prepend(svg);

    var rat = document.createElement('img');
    rat.className = 'rat';
    rat.src = asset;
    rat.alt = '';
    trail.appendChild(rat);

    var stops = [], current = null, at = null, hop = null;

    function build() {
      if (!trail.classList.contains('trail')) return;
      stops = Array.prototype.slice.call(trail.querySelectorAll('.card'))
        .filter(function (c) { return c.offsetHeight > 0; })
        .map(function (c) {
          var body = c.querySelector('.card-body');
          return { card: c, x: c.offsetLeft + 12, y: c.offsetTop + 18, end: c.offsetTop + body.offsetTop + body.offsetHeight };
        });
      rat.hidden = !stops.length;
      path.setAttribute('d', stops.map(function (s, i) {
        if (!i) return 'M' + s.x + ',' + s.y;
        // straight down beside the text, then across in the gap below it
        var a = stops[i - 1], mid = (a.end + s.y) / 2 + 4;
        return 'V' + a.end + ' C' + a.x + ',' + mid + ' ' + s.x + ',' + mid + ' ' + s.x + ',' + s.y;
      }).join(' '));
      update(true);
    }

    function pose(x, y, flip) {
      return 'translate(' + x + 'px,' + y + 'px) scaleX(' + flip + ')';
    }

    // instant: the layout moved, so put the rat back on its dot without a hop
    function update(instant) {
      if (!stops.length || !trail.classList.contains('trail')) return;
      var line = window.innerHeight * 0.55 - trail.getBoundingClientRect().top;
      var stop = stops[0];
      stops.forEach(function (s) { if (s.y <= line) stop = s; });
      var page = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) stop = stops[stops.length - 1];
      if (stop.card === current && !instant) return;

      if (current) current.classList.remove('is-current');
      current = stop.card;
      current.classList.add('is-current');

      var x = stop.x - 24, y = stop.y - 62;
      var from = at;
      if (hop && hop.playState === 'running') {
        // interrupted mid-air: carry on from where the rat is now
        var m = new DOMMatrix(getComputedStyle(rat).transform);
        from = { x: m.e, y: m.f };
      }
      if (hop) hop.cancel();
      var flip = from && x < from.x ? -1 : 1;
      rat.style.transform = pose(x, y, flip);
      if (!instant && from && !still.matches) {
        hop = rat.animate([
          { transform: pose(from.x, from.y, flip), easing: 'ease-out' },
          { transform: pose((from.x + x) / 2, Math.min(from.y, y) - 36, flip), easing: 'ease-in' },
          { transform: pose(x, y, flip) }
        ], { duration: 420 });
      }
      at = { x: x, y: y };
    }

    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; update(false); });
    }, { passive: true });
    document.addEventListener('filterchange', build);
    new ResizeObserver(build).observe(trail);

    var KEY = 'rhs-devlog-view';
    var buttons = document.querySelectorAll('[data-view]');
    if (!buttons.length) return;

    function show(view) {
      trail.classList.toggle('trail', view !== 'list');
      trail.classList.toggle('entry-list', view === 'list');
      buttons.forEach(function (b) {
        var on = b.dataset.view === view;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      build();
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        show(b.dataset.view);
        try { localStorage.setItem(KEY, b.dataset.view); } catch (e) { /* private mode */ }
      });
    });

    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    show(saved === 'list' ? 'list' : 'trail');
  });
})();

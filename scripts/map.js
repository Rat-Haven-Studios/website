// Homepage hero: a pixel terrain map of the island the logo sits on.
//  - the tide moves the shoreline slowly
//  - a rat walks the route between the game flags
// With reduced motion on, the map is drawn still and the rat stays home.
(function () {
  var hero = document.querySelector('.map-hero');
  if (!hero) return;

  var canvas = hero.querySelector('.map-terrain');
  var island = hero.querySelector('.island');
  var ctx = canvas.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  var CELL = 6;          // css pixels per map pixel
  var BANDS = 6;         // land colors, --land-1 to --land-6
  var SEA_FLOOR = -0.35; // how deep the depth rings go

  var cols, rows, base, image, colors;

  // ---------- terrain ----------
  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
    var bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
    return top * (1 - v) + bottom * v;
  }

  function build() {
    var h = hero.getBoundingClientRect(), i = island.getBoundingClientRect();
    cols = Math.ceil(h.width / CELL);
    rows = Math.ceil(h.height / CELL);
    canvas.width = cols;
    canvas.height = rows;
    image = ctx.createImageData(cols, rows);
    base = new Float32Array(cols * rows);

    var cx = (i.left - h.left + i.width / 2) / CELL, cy = (i.top - h.top + i.height / 2) / CELL;
    var rx = i.width / 2 / CELL, ry = i.height / 2 / CELL;
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var dx = (x - cx) / rx, dy = (y - cy) / ry;
        var d = Math.sqrt(dx * dx + dy * dy);
        // sampled in island units so the coastline is the same at every size
        var n = noise(dx * 2.6 + 40, dy * 2.6 + 11) * 0.65 + noise(dx * 6 + 7, dy * 6 + 90) * 0.35;
        base[y * cols + x] = Math.max(SEA_FLOOR, 1.12 - 1.12 * d + (n - 0.5) * 0.85);
      }
    }
  }

  function readColors() {
    var css = getComputedStyle(document.documentElement);
    function rgb(name) {
      var hex = parseInt(css.getPropertyValue(name).trim().slice(1), 16);
      return [hex >> 16, (hex >> 8) & 255, hex & 255];
    }
    colors = { land: [], line: rgb('--contour'), shoal: rgb('--shoal') };
    for (var b = 1; b <= BANDS; b++) colors.land.push(rgb('--land-' + b));
  }

  // Above sea: 1..BANDS. Below: 0, -1, -2... one step per depth ring.
  function levelAt(x, y, tide) {
    var h = base[y * cols + x] + tide;
    return h > 0 ? Math.min(BANDS, Math.ceil(h * BANDS)) : Math.ceil(h / 0.13);
  }

  function draw(time) {
    var tide = still.matches ? 0 : Math.sin(time / 2600) * 0.05;
    var px = image.data;
    var above = new Int8Array(cols);

    for (var y = 0; y < rows; y++) {
      var left = 0;
      for (var x = 0; x < cols; x++) {
        var level = levelAt(x, y, tide);
        var edge = (x > 0 && left !== level) || (y > 0 && above[x] !== level);
        var o = (y * cols + x) * 4;
        var c = null;
        if (level > 0 || (edge && Math.max(left, above[x]) > 0)) {
          c = edge ? colors.line : colors.land[level - 1];
        } else if (edge) {
          c = colors.shoal;
        }
        px[o + 3] = c ? 255 : 0;
        if (c) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; }
        left = level;
        above[x] = level;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  // ---------- route and rat ----------
  var svgPath = hero.querySelector('.route path');
  var rat = hero.querySelector('.rat');
  var flags = Array.prototype.slice.call(hero.querySelectorAll('.landmark'));
  var stops = [], length = 0;

  function buildRoute() {
    var pts = flags.map(function (f) { return [f.offsetLeft, f.offsetTop]; });
    if (pts.length < 2) return;
    var cx = island.clientWidth / 2, cy = island.clientHeight / 2;
    var d = 'M' + pts[0];
    stops = [0];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      // bow each leg, alternating in and out from the island center
      var k = i % 2 ? 0.2 : -0.16;
      d += ' Q' + (mx + (mx - cx) * k) + ',' + (my + (my - cy) * k) + ' ' + b;
      svgPath.setAttribute('d', d);
      stops.push(svgPath.getTotalLength());
    }
    length = stops[stops.length - 1];
  }

  var walk = { leg: 0, dir: 1, at: 0, rest: 1500 };

  function moveRat(dt) {
    if (!length) return;
    if (walk.rest > 0) {
      walk.rest -= dt;
    } else {
      var goal = stops[walk.leg + walk.dir];
      walk.at += walk.dir * dt * 0.045;
      if ((goal - walk.at) * walk.dir <= 0) {
        walk.at = goal;
        walk.leg += walk.dir;
        walk.rest = 1800;
        if (walk.leg === 0 || walk.leg === stops.length - 1) walk.dir *= -1;
      }
    }
    var p = svgPath.getPointAtLength(walk.at);
    var q = svgPath.getPointAtLength(Math.max(0, Math.min(length, walk.at + walk.dir * 6)));
    var flip = q.x < p.x - 0.5 ? -1 : 1;
    rat.style.transform = 'translate(' + (p.x - 24) + 'px,' + (p.y - 46) + 'px) scaleX(' + flip + ')';
  }

  // ---------- loop ----------
  var visible = true, last = 0, lastDraw = 0, frame = 0;

  function tick(time) {
    frame = 0;
    if (!visible || still.matches) return;
    var dt = Math.min(60, time - last);
    last = time;
    moveRat(dt);
    // the tide only needs a few frames a second
    if (time - lastDraw > 120) {
      draw(time);
      lastDraw = time;
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (still.matches) { draw(0); return; }
    if (!frame && visible) frame = requestAnimationFrame(tick);
  }

  function setup() {
    build();
    buildRoute();
    draw(lastDraw);
    start();
  }

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    start();
  }).observe(hero);

  still.addEventListener('change', start);

  readColors();
  new ResizeObserver(setup).observe(hero);
})();

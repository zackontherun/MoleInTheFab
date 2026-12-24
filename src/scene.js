/* Animated backdrop scene. Exposes window.Scene.
   A night skyline of chip fabs behind the app: sky glow, sweeping searchlights, lit windows,
   rooftop beacons, rising data motes and passing light streaks, under a static film grain and vignette. One <canvas> at 1x, ~24 fps,
   paused when the tab is hidden, a single still frame under prefers-reduced-motion.
   API (every call is safe at any time and a no-op on failure):
     Scene.mount()            create the canvas (runs by itself on load)
     Scene.setMood(name)      'calm' | 'tense' | 'spy' | 'loyal' | 'over' | 'late' | 'hr' | 'victory' | 'heist';
                              null or 'auto' = follow the screen ('hr' adds a slow red/violet siren wash)
     Scene.getMood()          current mood name ('vote' while a vote or nomination is on)
     Scene.getEdition()       'starter' | 'classic' | 'afterhours' | null, read from main.game's ed-* class
     Scene.pulse(kind)        brief flash: 'good' | 'bad' | 'gold'
     Scene.pause() / Scene.resume() / Scene.unmount()                                        */
(function () {
  'use strict';
  var Scene = window.Scene = window.Scene || {};
  var MOODS = {
    calm:  { top: [3, 6, 14],  hz: [12, 32, 58],  g1: [56, 210, 200], g2: [70, 110, 255], p: [140, 215, 255], beam: [150, 210, 255] },
    tense: { top: [8, 5, 12],  hz: [58, 30, 34],  g1: [255, 170, 70], g2: [200, 60, 90],  p: [255, 205, 120], beam: [255, 200, 140] },
    spy:   { top: [12, 4, 14], hz: [80, 14, 46],  g1: [255, 60, 120], g2: [150, 30, 170], p: [255, 130, 165], beam: [255, 120, 160] },
    loyal: { top: [2, 10, 12], hz: [8, 54, 46],  g1: [62, 224, 161], g2: [34, 180, 230], p: [150, 250, 205], beam: [160, 255, 220] },
    over:  { top: [8, 6, 22],  hz: [52, 38, 96],  g1: [180, 150, 255], g2: [255, 190, 90], p: [255, 225, 150], beam: [210, 190, 255] },
    late:  { top: [12, 5, 20], hz: [86, 30, 76],  g1: [255, 110, 180], g2: [120, 70, 220], p: [255, 170, 210], beam: [255, 160, 210] },
    hr:    { top: [10, 4, 22], hz: [70, 16, 64],  g1: [170, 110, 255], g2: [255, 50, 90],  p: [210, 170, 255], beam: [200, 150, 255] },
    // finales: the winners' colours. Loyal = emerald and gold, spies = deep red, rose and black.
    victory: { top: [2, 10, 8], hz: [12, 56, 38], g1: [62, 224, 161], g2: [255, 196, 90], p: [255, 222, 140], beam: [255, 228, 160] },
    heist:   { top: [8, 1, 4],  hz: [74, 6, 22],  g1: [225, 29, 72],  g2: [255, 93, 130], p: [255, 120, 150], beam: [255, 80, 110] },
    // a vote is on: warmer, a little tense
    vote:    { top: [10, 5, 12], hz: [54, 24, 30], g1: [255, 150, 80], g2: [220, 60, 110], p: [255, 200, 140], beam: [255, 190, 150] }
  };
  // Each edition has its own night: the calm palette, and a tint over every other mood.
  //   starter = cool teal and blue, classic = brass and boardroom green, afterhours = neon magenta and violet (+ rain)
  var ED = {
    starter:    { top: [2, 8, 18],  hz: [8, 44, 66],  g1: [40, 214, 200], g2: [56, 120, 255], p: [140, 228, 255], beam: [150, 222, 255] },
    classic:    { top: [8, 8, 5],   hz: [50, 34, 12], g1: [220, 150, 60], g2: [20, 130, 90], p: [255, 214, 150], beam: [255, 210, 150] },
    afterhours: { top: [14, 3, 22], hz: [96, 16, 92], g1: [255, 56, 188], g2: [116, 70, 255], p: [255, 150, 232], beam: [255, 120, 224] }
  };
  var ED_SWEEP = { starter: 1, classic: 0.7, afterhours: 1.2 };
  var SWEEP = { hr: 3.2, tense: 1.6, spy: 1.3, heist: 1.4, victory: 0.8, vote: 1.5 }; // searchlight speed per mood
  var KEYS = ['top', 'hz', 'g1', 'g2', 'p', 'beam'];
  var FLASH = { good: [62, 224, 161], bad: [255, 80, 120], gold: [255, 200, 110] };
  var cv = null, ctx = null, W = 0, H = 0, DPR = 1;
  var fin = null, far = null, near = null, bgc = null, bctx = null, lastBg = -1, tier = 0, slow = 0, iv = 0, glow = null, gctx = null, sprite = null, spriteKey = '';
  var beacons = [], flick = [], motes = [], streaks = [];
  var cur = clone(MOODS.calm), target = MOODS.calm, moodName = 'calm', manual = null;
  var siren = 0, sirenSpr = null;
  var raf = 0, last = 0, t0 = 0, running = false, reduced = false, lastAuto = 0, flash = 0, flashC = FLASH.gold, sheetOpen = false, sweepT = 0;
  var mq = null;
  var edName = null, rain = [], rainAmt = 0;

  function clone(m) { var o = {}; KEYS.forEach(function (k) { o[k] = m[k].slice(); }); return o; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function layer(w, h, seed, opts) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), r = rng(seed), x = -10 * DPR;
    var out = [];
    while (x < w) {
      var bw = (opts.minW + r() * opts.varW) * DPR;
      var kind = r();
      var bh = (opts.minH + r() * opts.varH) * h;
      if (kind < 0.25) bh *= 0.55; // wide, low fab hall
      if (kind < 0.25) bw *= 1.8;
      var top = h - bh;
      var grad = g.createLinearGradient(0, top, 0, h);
      grad.addColorStop(0, opts.c1); grad.addColorStop(1, opts.c2);
      g.fillStyle = grad;
      g.fillRect(x, top, bw, bh);
      // rim light along the roof
      g.fillStyle = opts.rim; g.fillRect(x, top, bw, Math.max(1, DPR));
      if (kind < 0.25) {
        // stacks on a fab hall
        var n = 1 + (r() * 3 | 0);
        for (var s = 0; s < n; s++) {
          var sx = x + bw * (0.15 + 0.7 * r()), sh = (12 + r() * 26) * DPR, sw = (3 + r() * 3) * DPR;
          g.fillStyle = opts.c1; g.fillRect(sx, top - sh, sw, sh);
          if (opts.beacons && r() < 0.6) out.push({ x: sx + sw / 2, y: top - sh - 2 * DPR, ph: r() * 6.28 });
        }
        // long strip windows (clean-room glow)
        g.fillStyle = opts.strip;
        for (var yy = top + 8 * DPR; yy < h - 6 * DPR; yy += 10 * DPR) g.fillRect(x + 4 * DPR, yy, bw - 8 * DPR, 1.5 * DPR);
      } else {
        if (kind > 0.85) { // tower with antenna
          var ah = (10 + r() * 22) * DPR;
          g.fillStyle = opts.c1; g.fillRect(x + bw / 2 - DPR / 2, top - ah, Math.max(1, DPR), ah);
          if (opts.beacons) out.push({ x: x + bw / 2, y: top - ah, ph: r() * 6.28 });
        }
        var cw = 3 * DPR, ch = 4 * DPR, gx = 6 * DPR, gy = 8 * DPR;
        for (var wy = top + 6 * DPR; wy < h - 4 * DPR; wy += gy) {
          for (var wx = x + 4 * DPR; wx < x + bw - 6 * DPR; wx += gx) {
            var q = r();
            if (q < opts.lit) {
              g.fillStyle = q < opts.lit * 0.25 ? opts.cool : opts.warm;
              g.fillRect(wx, wy, cw, ch);
              if (opts.flick && r() < 0.035 && flick.length < 26) flick.push({ x: wx, y: wy + (H - h), w: cw, h: ch, ph: r() * 6.28, sp: 0.4 + r() * 1.2 });
            }
          }
        }
      }
      x += bw + (opts.gap * r()) * DPR;
    }
    if (opts.beacons) beacons = beacons.concat(out.map(function (b) { b.y += H - h; return b; }));
    return c;
  }

  function build() {
    beacons = []; flick = [];
    var fh = Math.round(H * 0.42), nh = Math.round(H * 0.3);
    far = layer(W, fh, 7, { minW: 18, varW: 34, minH: 0.35, varH: 0.6, gap: 4, c1: 'rgba(14,24,44,0.92)', c2: 'rgba(8,14,28,0.98)', rim: 'rgba(160,200,255,0.10)', warm: 'rgba(255,210,140,0.22)', cool: 'rgba(150,215,255,0.22)', strip: 'rgba(140,220,255,0.10)', lit: 0.26, beacons: true, flick: false });
    far.y = H - fh;
    near = layer(W, nh, 23, { minW: 26, varW: 46, minH: 0.3, varH: 0.65, gap: 10, c1: 'rgba(7,12,24,0.98)', c2: 'rgba(3,6,14,1)', rim: 'rgba(190,220,255,0.16)', warm: 'rgba(255,205,130,0.5)', cool: 'rgba(140,220,255,0.45)', strip: 'rgba(120,240,220,0.16)', lit: 0.2, beacons: true, flick: true });
    near.y = H - nh;
    var ng = near.getContext('2d'), hzg = ng.createLinearGradient(0, 0, 0, nh);
    hzg.addColorStop(0, 'rgba(3,6,14,0)'); hzg.addColorStop(1, 'rgba(3,6,14,0.6)');
    ng.fillStyle = hzg; ng.fillRect(0, 0, W, nh);
    bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; bctx = bgc.getContext('2d');
    fin = finish();
    lastBg = -1;
    glow = document.createElement('canvas');
    glow.width = Math.max(8, Math.round(W / 16)); glow.height = Math.max(8, Math.round(glow.width * H / W));
    gctx = glow.getContext('2d');
    var r = rng(99), area = (W * H) / (DPR * DPR);
    var n = Math.max(14, Math.min(28, Math.round(area / 12000)));
    motes = [];
    for (var i = 0; i < n; i++) motes.push({ x: r() * W, y: r() * H, s: (0.6 + r() * 1.8) * DPR, v: (4 + r() * 10) * DPR, a: 0.25 + r() * 0.6, ph: r() * 6.28, dr: (6 + r() * 14) * DPR });
    streaks = [];
    for (var k = 0; k < 4; k++) streaks.push(newStreak(r, true));
    rain = [];
    var rr = rng(51), nr = Math.max(36, Math.min(80, Math.round(area / 6000)));
    for (var d = 0; d < nr; d++) rain.push({ x: rr() * W * 1.2, y: rr() * H, l: (9 + rr() * 16) * DPR, v: (420 + rr() * 300) * DPR });
  }
  // Film finish: a static grain tile and a soft vignette, baked once per resize into one canvas.
  // Laid over the slow layer (sky, glows, beams, skyline), so the grain sits over the scene and under the UI, and never animates.
  function finish() {
    try {
      var f = document.createElement('canvas'); f.width = W; f.height = H;
      var g = f.getContext('2d'), N = 96, tile = document.createElement('canvas'); tile.width = tile.height = N;
      var tg = tile.getContext('2d'), im = tg.createImageData(N, N), d = im.data, r = rng(1234);
      for (var i = 0; i < d.length; i += 4) {
        var v = r(), lightGrain = v < 0.5, a = r();
        d[i] = d[i + 1] = d[i + 2] = lightGrain ? 255 : 0;
        d[i + 3] = a < 0.45 ? 0 : (lightGrain ? 6 + a * 16 : 10 + a * 22) | 0;
      }
      tg.putImageData(im, 0, 0);
      g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H);
      var cx = W / 2, cy = H * 0.4, R = Math.sqrt(W * W + H * H) * 0.62;
      var vg = g.createRadialGradient(cx, cy, R * 0.42, cx, cy, R);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.55, 'rgba(1,2,6,0.28)'); vg.addColorStop(1, 'rgba(0,0,0,0.62)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      return f;
    } catch (e) { return null; }
  }
  function newStreak(r, initial) {
    r = r || Math.random;
    var dir = r() < 0.5 ? 1 : -1;
    return { y: H * (0.18 + r() * 0.42), x: initial ? r() * W : (dir > 0 ? -80 * DPR : W + 80 * DPR), v: dir * (30 + r() * 50) * DPR, len: (40 + r() * 90) * DPR, a: 0.25 + r() * 0.35 };
  }

  function makeSprite(c) {
    var key = (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0);
    if (key === spriteKey && sprite) return;
    spriteKey = key;
    sprite = sprite || document.createElement('canvas');
    var s = 32; sprite.width = sprite.height = s;
    var g = sprite.getContext('2d'), gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, rgba(c, 0.9)); gr.addColorStop(1, rgba(c, 0));
    g.clearRect(0, 0, s, s); g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }

  function step(dt) {
    var k = Math.min(1, dt * 1.6);
    KEYS.forEach(function (key) { for (var i = 0; i < 3; i++) cur[key][i] += (target[key][i] - cur[key][i]) * k; });
    if (flash > 0) flash = Math.max(0, flash - dt * 0.9);
    siren += ((moodName === 'hr' ? 1 : 0) - siren) * Math.min(1, dt * 2);
    rainAmt += ((edName === 'afterhours' ? 1 : 0) - rainAmt) * Math.min(1, dt * 1.2);
  }
  // A soft radial glow, drawn once and scaled: the HR siren wash costs two blits a frame.
  function sirenSprite() {
    if (sirenSpr) return sirenSpr;
    sirenSpr = document.createElement('canvas'); sirenSpr.width = sirenSpr.height = 64;
    var g = sirenSpr.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return sirenSpr;
  }
  var sirenTint = {};
  function tinted(key, c) {
    if (sirenTint[key]) return sirenTint[key];
    var t = document.createElement('canvas'); t.width = t.height = 64;
    var g = t.getContext('2d'); g.drawImage(sirenSprite(), 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(0, 0, 64, 64);
    return (sirenTint[key] = t);
  }

  // Slow layer: sky, drifting glows, searchlights, far skyline. Redrawn ~10 times a second.
  function drawBg(t) {
    var c = cur, g = bctx;
    var sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, rgba(c.top, 1));
    sky.addColorStop(0.55, rgba([(c.top[0] + c.hz[0]) / 2, (c.top[1] + c.hz[1]) / 2, (c.top[2] + c.hz[2]) / 2], 1));
    sky.addColorStop(0.8, rgba(c.hz, 1));
    sky.addColorStop(1, rgba(c.top, 1));
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    var gw = glow.width, gh = glow.height;
    gctx.globalCompositeOperation = 'source-over';
    gctx.clearRect(0, 0, gw, gh);
    gctx.globalCompositeOperation = 'lighter';
    var blobs = [
      [0.25 + 0.15 * Math.sin(t * 0.05), 0.25 + 0.08 * Math.cos(t * 0.04), 0.65, c.g1, 0.24],
      [0.78 + 0.12 * Math.cos(t * 0.045), 0.55 + 0.1 * Math.sin(t * 0.035), 0.7, c.g2, 0.2],
      [0.5, 0.82, 0.8, c.hz, 0.4]
    ];
    if (flash > 0) blobs.push([0.5, 0.45, 1.1, flashC, flash * 0.55]);
    blobs.forEach(function (b) {
      var cx = b[0] * gw, cy = b[1] * gh, rad = b[2] * Math.max(gw, gh);
      var gr = gctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, rgba(b[3], b[4])); gr.addColorStop(1, rgba(b[3], 0));
      gctx.fillStyle = gr; gctx.fillRect(0, 0, gw, gh);
    });
    g.globalCompositeOperation = 'lighter';
    g.imageSmoothingEnabled = true;
    g.drawImage(glow, 0, 0, W, H);
    var baseY = H * 0.86, ts = sweepT;
    for (var i = 0; i < 2; i++) {
      var ox = W * (i ? 0.78 : 0.2), ang = -Math.PI / 2 + Math.sin(ts * (0.07 + i * 0.03) + i * 2) * 0.5;
      var L = H * 0.95, spread = 0.07;
      var x1 = ox + Math.cos(ang - spread) * L, y1 = baseY + Math.sin(ang - spread) * L;
      var x2 = ox + Math.cos(ang + spread) * L, y2 = baseY + Math.sin(ang + spread) * L;
      var bg = g.createLinearGradient(ox, baseY, (x1 + x2) / 2, (y1 + y2) / 2);
      bg.addColorStop(0, rgba(c.beam, 0.16)); bg.addColorStop(1, rgba(c.beam, 0));
      g.fillStyle = bg;
      g.beginPath(); g.moveTo(ox, baseY); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.drawImage(far, 0, far.y);
    g.drawImage(near, 0, near.y); // the near skyline is static: baked into the slow layer
    if (fin) g.drawImage(fin, 0, 0); // film grain + vignette ride on the slow layer: no per-frame cost
  }

  // Fast layer: one blit of the slow layer, then streaks, motes, flickering windows, beacons.
  function draw(t, dt) {
    var c = cur;
    if (lastBg < 0 || t - lastBg > 0.2 || t < lastBg) { drawBg(t); lastBg = t; }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bgc, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (var s = 0; s < streaks.length; s++) {
      var st = streaks[s];
      st.x += st.v * dt;
      if ((st.v > 0 && st.x - st.len > W) || (st.v < 0 && st.x + st.len < 0)) { streaks[s] = newStreak(); continue; }
      var tail = st.x - Math.sign(st.v) * st.len;
      var lg = ctx.createLinearGradient(tail, st.y, st.x, st.y);
      lg.addColorStop(0, rgba(c.p, 0)); lg.addColorStop(1, rgba(c.p, st.a));
      ctx.fillStyle = lg; ctx.fillRect(Math.min(tail, st.x), st.y, st.len, Math.max(1, DPR * 1.2));
    }
    makeSprite(c.p);
    for (var m = 0; m < motes.length; m++) {
      var o = motes[m];
      o.y -= o.v * dt;
      if (o.y < -10) { o.y = H + 10; o.x = Math.random() * W; }
      var px = o.x + Math.sin(t * 0.3 + o.ph) * o.dr;
      var a = o.a * (0.55 + 0.45 * Math.sin(t * 1.3 + o.ph));
      var sz = o.s * 6;
      ctx.globalAlpha = Math.max(0, a);
      ctx.drawImage(sprite, px - sz / 2, o.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
    for (var f = 0; f < flick.length; f++) {
      var fw = flick[f], fa = 0.5 + 0.5 * Math.sin(t * fw.sp + fw.ph);
      ctx.fillStyle = 'rgba(255,215,150,' + (fa * 0.55).toFixed(3) + ')';
      ctx.fillRect(fw.x, fw.y, fw.w, fw.h);
    }
    for (var b = 0; b < beacons.length; b++) {
      var be = beacons[b], ba = Math.max(0, Math.sin(t * 1.8 + be.ph));
      if (ba < 0.05) continue;
      var bs = 10 * DPR * (0.6 + ba * 0.6);
      ctx.globalAlpha = ba * 0.9;
      ctx.drawImage(redSprite(), be.x - bs / 2, be.y - bs / 2, bs, bs);
    }
    if (rainAmt > 0.02 && rain.length) {
      // After Hours: thin rain, one stroked path a frame
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(215,185,255,' + (0.2 * rainAmt).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, DPR);
      ctx.beginPath();
      for (var rd = 0; rd < rain.length; rd++) {
        var dr = rain[rd];
        dr.y += dr.v * dt; dr.x -= dr.v * dt * 0.16;
        if (dr.y > H || dr.x < -20) { dr.y = -dr.l - Math.random() * H * 0.3; dr.x = Math.random() * W * 1.2; }
        ctx.moveTo(dr.x, dr.y); ctx.lineTo(dr.x - dr.l * 0.16, dr.y + dr.l);
      }
      ctx.stroke();
    }
    if (siren > 0.02) {
      // alternating siren wash from the two top corners
      var ph = Math.sin(t * 3.4), r1 = Math.max(0, ph), r2 = Math.max(0, -ph), R = Math.max(W, H) * 0.9;
      ctx.globalAlpha = siren * (0.1 + 0.32 * r1);
      ctx.drawImage(tinted('r', [255, 40, 90]), -R / 2, -R / 2, R, R);
      ctx.globalAlpha = siren * (0.1 + 0.32 * r2);
      ctx.drawImage(tinted('v', [120, 80, 255]), W - R / 2, -R / 2, R, R);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  var red = null;
  function redSprite() {
    if (red) return red;
    red = document.createElement('canvas'); red.width = red.height = 24;
    var g = red.getContext('2d'), gr = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    gr.addColorStop(0, 'rgba(255,240,240,1)'); gr.addColorStop(0.25, 'rgba(255,70,90,0.9)'); gr.addColorStop(1, 'rgba(255,40,70,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 24, 24);
    return red;
  }

  function autoMood() {
    try {
      var q = function (s) { return document.querySelector(s); };
      var ph = '';
      try { ph = (window.__mole && window.__mole.S && window.__mole.S.phase) || ''; } catch (e) { }
      // only a role card the player can actually see (never one still face-down)
      var cards = document.querySelectorAll('#app .roleCard,#veil .roleCard');
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].closest('.fx-flip:not(.is-flipped)')) continue;
        return cards[i].classList.contains('bad') ? 'spy' : 'loyal';
      }
      if (q('.ng-takeover')) return 'hr';
      // an order's outcome reveal: the night takes the winning side's colour for a moment
      if (q('.ng-reveal--smuggle')) return 'heist';
      if (q('.ng-reveal--deliver')) return 'victory';
      if (q('.ng-finale--spy')) return 'heist';
      if (q('.ng-finale--loyal')) return 'victory';
      if (q('#app .ng-case')) return 'hr';
      if (q('#app .ending,#app .over') || ph === 'over') return 'over';
      if (q('#app .hrClock,#app .say.hr,#app .receipt.diverted') || ph === 'inquiry' || ph === 'hr') return 'tense';
      var g = q('main.game'), gc = g ? ' ' + g.className + ' ' : '';
      if (/ ph-(vote|nominate) /.test(gc) || ph === 'vote') return 'vote';
      if (q('.late')) return 'late';
    } catch (e) { }
    return 'calm';
  }
  // The game asks for broad moods; sharpen them from what is on screen
  // ('over' becomes the winners' colours, the HR case file gets the siren).
  function refine(name) {
    try {
      if (name === 'over') {
        if (document.querySelector('#app .ng-finale--loyal')) return 'victory';
        if (document.querySelector('#app .ng-finale--spy')) return 'heist';
      }
      if ((name === 'tense' || name === 'calm') && document.querySelector('#app .ng-case')) return 'hr';
    } catch (e) { }
    return name;
  }
  // Which edition is on screen: the game root's ed-* class (null off the game screens = Starter's night).
  function readEd() {
    try {
      var g = document.querySelector('main.game');
      if (!g) return null;
      var c = ' ' + g.className + ' ';
      if (c.indexOf(' ed-classic ') >= 0) return 'classic';
      if (c.indexOf(' ed-afterhours ') >= 0) return 'afterhours';
      if (c.indexOf(' ed-starter ') >= 0) return 'starter';
      return document.querySelector('.late') ? 'afterhours' : null;
    } catch (e) { return null; }
  }
  function mix(a, b, w) {
    var o = {};
    KEYS.forEach(function (k) { o[k] = [0, 1, 2].map(function (i) { return a[k][i] + (b[k][i] - a[k][i]) * w; }); });
    return o;
  }
  function paletteFor(name, ed) {
    var m = MOODS[name] || MOODS.calm, e = ED[ed];
    if (!e) return m;
    if (name === 'calm' || name === 'late') return e;
    // the mood leads, the edition still shows through (less so for the finales and HR)
    return mix(m, e, name === 'victory' || name === 'heist' ? 0.2 : name === 'hr' ? 0.26 : 0.4);
  }
  function applyMood(name, instant) {
    name = refine(name);
    moodName = MOODS[name] ? name : 'calm';
    target = paletteFor(moodName, edName);
    if (instant) cur = clone(target);
  }

  function resize() {
    if (!cv) return;
    DPR = 1; // soft backdrop behind glass: 1x reads as depth of field and keeps phones cool
    var w = Math.max(1, cv.clientWidth || window.innerWidth), h = Math.max(1, cv.clientHeight || window.innerHeight);
    W = Math.round(w * DPR); H = Math.round(h * DPR);
    cv.width = W; cv.height = H;
    build();
    if (!running || reduced) still();
  }
  function still() {
    try { if (!ctx || !bgc) return; cur = clone(target); lastBg = -1; draw(12, 0); } catch (e) { }
  }
  function frame(now) {
    raf = 0;
    if (!running || !cv) return;
    raf = requestAnimationFrame(frame);
    var gap = now - last;
    // ~24 fps (the motion is slow and soft); ~12 fps on a struggling device; ~6 fps under a sheet
    if (gap < (sheetOpen ? 160 : tier ? 80 : 40)) return;
    // Performance governor: if frames keep arriving late, step down (12 fps, then a still frame).
    if (!sheetOpen) iv = iv * 0.9 + gap * 0.1;
    if (!sheetOpen && iv > (tier ? 160 : 90)) { if (++slow > 40) { slow = 0; iv = 0; tier++; if (tier > 1) { stop(); still(); reducedAuto(true); return; } } } else slow = 0;
    var dt = Math.min(0.1, gap / 1000 || 0.033);
    last = now;
    try {
      if (now - lastAuto > 500) {
        lastAuto = now; sheetOpen = !!document.querySelector('#veil .sheet,.ng-reveal,.ng-takeover'); // covered: ~6 fps is plenty
        var a = manual == null ? autoMood() : refine(manual), e = readEd();
        if (a !== moodName || e !== edName) { edName = e; applyMood(a); }
      }
      sweepT += dt * (SWEEP[moodName] || 1) * (ED_SWEEP[edName] || 1);
      step(dt);
      draw((now - t0) / 1000, dt);
    } catch (e) { stop(); }
  }
  function start() {
    if (!cv || reduced || tier > 1 || document.hidden || running) return;
    running = true; last = performance.now(); if (!t0) t0 = last;
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  var autoTimer = 0;
  function reducedAuto(force) {
    // still frame mode: follow mood changes without animating
    clearInterval(autoTimer);
    if (!reduced && !force) return;
    autoTimer = setInterval(function () {
      if (document.hidden) return;
      var a = manual == null ? autoMood() : refine(manual), e = readEd(); if (a !== moodName || e !== edName) { edName = e; applyMood(a, true); still(); }
    }, 1000);
  }

  Scene.mount = function () {
    try {
      if (cv && cv.isConnected) return true;
      if (!document.body) return false;
      cv = document.createElement('canvas');
      cv.id = 'ngScene'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:0;pointer-events:none;display:block';
      document.body.insertBefore(cv, document.body.firstChild);
      ctx = cv.getContext('2d', { alpha: false });
      if (!ctx) { cv.remove(); cv = null; return false; }
      mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      reduced = !!(mq && mq.matches);
      var onMq = function () { reduced = !!(mq && mq.matches); if (reduced) { stop(); still(); } else start(); reducedAuto(); };
      if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
      var rt = 0;
      window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { try { resize(); } catch (e) { } }, 150); });
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
      edName = readEd();
      applyMood(autoMood(), true);
      resize();
      if (reduced) { still(); reducedAuto(); } else start();
      return true;
    } catch (e) { try { stop(); } catch (_) { } return false; }
  };
  Scene.setMood = function (name) {
    try {
      var st = reduced || tier > 1;
      if (name == null || name === 'auto') { manual = null; lastAuto = 0; applyMood(autoMood(), st); }
      else { manual = String(name); applyMood(manual, st); }
      if (st) still();
    } catch (e) { }
  };
  Scene.getMood = function () { return moodName; };
  Scene.getEdition = function () { return edName; };
  Scene.pulse = function (kind) { try { flashC = FLASH[kind] || FLASH.gold; flash = 1; } catch (e) { } };
  Scene.pause = function () { try { stop(); } catch (e) { } };
  Scene.resume = function () { try { start(); } catch (e) { } };
  Scene.unmount = function () { try { stop(); clearInterval(autoTimer); if (cv) cv.remove(); cv = null; ctx = null; } catch (e) { } };
  Scene.moods = Object.keys(MOODS);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { Scene.mount(); });
  else Scene.mount();
})();

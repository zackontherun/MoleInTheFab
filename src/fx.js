/* Sound, haptics and screen transitions. Exposes window.FX.
   Sounds are synthesised with Web Audio (no audio files). Every call is wrapped so it can never throw. */
(() => {
  'use strict';
  const MUTE_KEY = 'mole.fx.muted';
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  let muted = safe(() => localStorage.getItem(MUTE_KEY) === '1', false);
  let ctx = null, master = null;

  // ---------- audio context: iOS only starts audio after a user gesture ----------
  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    return ctx;
  }
  const GESTURES = ['pointerdown', 'touchend', 'keydown', 'click'];
  function unlock() {
    safe(() => {
      const c = ensureCtx(); if (!c) return;
      if (c.state !== 'running' && c.resume) c.resume();
      // a one-sample silent buffer wakes the iOS audio session
      const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
      if (c.state === 'running') GESTURES.forEach((e) => document.removeEventListener(e, unlock, true));
    });
  }
  safe(() => {
    GESTURES.forEach((e) => document.addEventListener(e, unlock, true));
    document.addEventListener('visibilitychange', () => safe(() => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume(); }));
  });

  // ---------- tiny synth ----------
  // one oscillator with an attack/decay envelope, optional pitch slide and low-pass sweep
  function tone(t0, o) {
    const c = ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + (o.slide || o.d));
    const peak = o.v || 0.2, a = o.a || 0.005, d = o.d || 0.2, hold = o.hold || 0;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    if (hold) g.gain.setValueAtTime(peak, t0 + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + d);
    let out = g;
    if (o.lp) {
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t0);
      if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, t0 + a + hold + d);
      g.connect(f); out = f;
    }
    osc.connect(g); out.connect(master);
    osc.start(t0); osc.stop(t0 + a + hold + d + 0.05);
  }
  // a noise burst for clicks, swishes and stamps
  function noise(t0, o) {
    const c = ctx, d = o.d || 0.1, len = Math.max(1, Math.floor(c.sampleRate * d));
    const buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = o.hp ? 'highpass' : 'bandpass'; f.frequency.value = o.hp || o.bp || 2000; f.Q.value = o.q || 1;
    g.gain.setValueAtTime(o.v || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + d + 0.02);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // midi note number to Hz

  const SOUNDS = {
    tap: (t) => tone(t, { f: 1400, to: 900, d: 0.045, v: 0.05 }),
    tick: (t) => { tone(t, { f: 1800, d: 0.03, v: 0.05, type: 'triangle' }); noise(t, { d: 0.02, hp: 4000, v: 0.03 }); },
    turn: (t) => { noise(t, { d: 0.18, bp: 1200, q: 0.7, v: 0.05 }); tone(t + 0.02, { f: N(76), d: 0.18, v: 0.05, type: 'triangle' }); },
    vote: (t) => { tone(t, { f: 520, to: 380, d: 0.08, v: 0.12, type: 'triangle' }); noise(t, { d: 0.04, bp: 2500, v: 0.05 }); },
    reveal: (t) => {
      noise(t, { d: 0.35, bp: 3000, q: 0.5, v: 0.05 });
      [72, 76, 79, 84].forEach((m, i) => tone(t + 0.06 + i * 0.07, { f: N(m), d: 0.5, v: 0.09, type: 'triangle' }));
    },
    approve: (t) => [76, 80, 83].forEach((m, i) => tone(t + i * 0.08, { f: N(m), d: 0.35, v: 0.12, type: 'triangle' })),
    reject: (t) => { tone(t, { f: N(57), d: 0.22, v: 0.14, type: 'square', lp: 1200 }); tone(t + 0.14, { f: N(53), d: 0.4, v: 0.14, type: 'square', lp: 900, lpTo: 300 }); },
    deliver: (t) => {
      noise(t, { d: 0.05, bp: 5000, v: 0.08 });
      tone(t + 0.03, { f: N(91), d: 0.5, v: 0.1 }); tone(t + 0.03, { f: N(91) * 2.01, d: 0.25, v: 0.03 });
      tone(t + 0.15, { f: N(96), d: 0.8, v: 0.1 }); tone(t + 0.15, { f: N(96) * 2.01, d: 0.3, v: 0.03 });
    },
    smuggle: (t) => {
      tone(t, { f: 110, to: 70, d: 0.9, v: 0.18, type: 'sawtooth', lp: 900, lpTo: 120 });
      tone(t, { f: 116.5, to: 74, d: 0.9, v: 0.12, type: 'sawtooth', lp: 700, lpTo: 100 });
      noise(t, { d: 0.5, bp: 400, q: 0.6, v: 0.06 });
    },
    alarm: (t) => [880, 660, 880, 660].forEach((f, i) => tone(t + i * 0.16, { f, d: 0.13, hold: 0.02, v: 0.09, type: 'triangle', lp: 3000 })),
    win: (t) => {
      [72, 76, 79, 84].forEach((m, i) => tone(t + i * 0.11, { f: N(m), d: 0.3, v: 0.12, type: 'triangle' }));
      [72, 76, 79, 84].forEach((m) => tone(t + 0.48, { f: N(m), d: 1.3, hold: 0.1, v: 0.06, type: 'triangle' }));
      noise(t + 0.48, { d: 0.6, hp: 6000, v: 0.03 });
    },
    lose: (t) => {
      [67, 66, 65].forEach((m, i) => tone(t + i * 0.3, { f: N(m), d: 0.28, v: 0.12, type: 'sawtooth', lp: 1100 }));
      tone(t + 0.9, { f: N(64), to: N(62), d: 1.0, slide: 0.9, v: 0.12, type: 'sawtooth', lp: 1000, lpTo: 300 });
    },
  };

  function sound(name) {
    safe(() => {
      if (muted || document.hidden || !SOUNDS[name]) return;
      const c = ensureCtx(); if (!c) return;
      if (c.state !== 'running') { if (c.resume) c.resume(); if (c.state !== 'running') return; }
      SOUNDS[name](c.currentTime + 0.01);
    });
  }

  // ---------- haptics (iOS Safari has no vibrate, so this is a no-op there) ----------
  const BUZZ = { tap: 8, select: 12, success: [20, 40, 30], warn: [40, 60, 40], error: [60, 40, 60], alarm: [80, 50, 80, 50, 80], win: [30, 60, 30, 60, 90], lose: [140] };
  function haptic(kind) { safe(() => { const p = BUZZ[kind] != null ? BUZZ[kind] : kind; if (p && navigator.vibrate) navigator.vibrate(p); }); }

  const reduced = () => safe(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, false);

  // ---------- confetti on a temporary canvas, removed when done ----------
  let stopConfetti = null;
  function confetti(side) {
    safe(() => {
      if (reduced() || document.hidden) return;
      if (stopConfetti) stopConfetti();
      const cv = document.createElement('canvas');
      cv.className = 'fx-confetti'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000';
      document.body.appendChild(cv);
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const g = cv.getContext('2d'); if (!g) { cv.remove(); return; }
      g.scale(dpr, dpr);
      const cols = side === 'spy' ? ['#ff5d73', '#ff92a9', '#ffd166', '#c4163f', '#fff2ce'] : ['#74e5af', '#6bc7db', '#ffd166', '#fff2ce', '#3fb886'];
      const P = [];
      for (let i = 0; i < 110; i++) {
        const left = i % 2 === 0;
        P.push({ x: left ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.3), vx: (left ? 1 : -1) * (3 + Math.random() * 5), vy: -(8 + Math.random() * 7),
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length] });
      }
      const t0 = performance.now(); let raf = 0, done = false;
      const stop = () => { if (done) return; done = true; cancelAnimationFrame(raf); cv.remove(); if (stopConfetti === stop) stopConfetti = null; };
      stopConfetti = stop;
      const step = (now) => safe(() => {
        if (done) return;
        const t = now - t0;
        g.clearRect(0, 0, W, H);
        g.globalAlpha = t > 2000 ? Math.max(0, 1 - (t - 2000) / 600) : 1;
        for (const p of P) {
          p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); g.restore();
        }
        if (t < 2600) raf = requestAnimationFrame(step); else stop();
      });
      raf = requestAnimationFrame(step);
      setTimeout(stop, 4000); // backstop if frames stop (tab hidden)
    });
  }

  // ---------- motion rules the animations rely on (the designer owns the look in theme.css) ----------
  safe(() => {
    const css = `
.fx-flip{perspective:1200px}
.fx-flip-in{display:grid;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}
.fx-flip.is-flipped .fx-flip-in{transform:rotateY(180deg)}
.fx-back,.fx-front{grid-area:1/1;min-width:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.fx-front{transform:rotateY(180deg);visibility:hidden}
.fx-flip.is-flipped .fx-front{visibility:visible}
.fx-flip.is-flipped .fx-back{visibility:hidden}
.fx-back{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:300px;width:100%;margin:0;border:2px solid #ffc778;border-radius:20px;padding:24px;color:#fff2ce;text-align:center;
 background:radial-gradient(circle at 50% 35%,#1d4d50,#09292b 70%);box-shadow:inset 0 0 0 6px #09292b,inset 0 0 0 7px #ffc77855;font:inherit;cursor:pointer}
.fx-back:active{transform:none}
#seen[hidden]{display:none!important}
.fx-back .fx-seal{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;border:2px solid #ffc778;font-weight:800;font-size:22px;letter-spacing:.06em;color:#ffc778}
.fx-back strong{font-size:22px}.fx-back small{opacity:.8;font-size:14px}
@media (prefers-reduced-motion:no-preference){
 .fx-enter{animation:fxEnter .42s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--fx-t,0ms)}
 .fx-screen{animation:fxFade .32s ease-out both;animation-delay:var(--fx-t,0ms)}
 .fx-stagger>*{animation:fxPop .34s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(var(--fx-t,0ms) + 160ms + var(--fx-i,0) * 140ms)}
 .fx-pip{animation:fxPip .8s cubic-bezier(.3,1.5,.5,1) both;animation-delay:calc(var(--fx-t,0ms) + 300ms)}
 .fx-back .fx-seal{animation:fxPulse 2.4s ease-in-out infinite}
 .fx-flipping .fx-flip-in{animation:fxFlip .72s both;animation-delay:var(--fx-ft,0ms)}
 .fx-flipping .fx-front{animation:fxShow .72s both;animation-delay:var(--fx-ft,0ms)}
 .fx-flipping .fx-back{animation:fxHide .72s both;animation-delay:var(--fx-ft,0ms)}
}
@keyframes fxFlip{0%{transform:rotateY(0) scale(1);animation-timing-function:cubic-bezier(.55,0,.45,1)}75%{transform:rotateY(192deg) scale(1.03);animation-timing-function:ease-out}100%{transform:rotateY(180deg) scale(1)}}
@keyframes fxShow{0%,36%{visibility:hidden}37%,100%{visibility:visible}}
@keyframes fxHide{0%,36%{visibility:visible}37%,100%{visibility:hidden}}
@keyframes fxEnter{from{opacity:0;transform:translateY(16px) scale(.985)}}
@keyframes fxFade{from{opacity:0;transform:translateY(8px)}}
@keyframes fxPop{from{opacity:0;transform:scale(.55) translateY(6px)}}
@keyframes fxPip{0%{transform:scale(.2);filter:brightness(2.4)}55%{transform:scale(1.6,2.2);filter:brightness(1.8)}100%{transform:none;filter:none}}
@keyframes fxPulse{50%{box-shadow:0 0 0 8px #ffc77822}}`;
    const s = document.createElement('style'); s.id = 'fx-style'; s.textContent = css;
    // first in <head>, so the base styles and theme.css can restyle any of it
    const h = document.head || document.documentElement; h.insertBefore(s, h.firstChild);
  });

  const FX = window.FX || {};
  Object.assign(FX, { sound, haptic, confetti, unlock, reduced, sounds: Object.keys(SOUNDS) });
  Object.defineProperty(FX, 'muted', {
    configurable: true, enumerable: true,
    get: () => muted,
    set: (v) => { muted = !!v; safe(() => localStorage.setItem(MUTE_KEY, muted ? '1' : '0')); if (!muted) unlock(); },
  });
  window.FX = FX;
})();

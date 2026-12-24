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
      // behind the page content (#app sits at z-index 1) and above the backdrop scene; never takes a tap
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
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
@keyframes fxPulse{50%{box-shadow:0 0 0 8px #ffc77822}}
#app{position:relative;z-index:1}
.fx-confetti{z-index:0!important;pointer-events:none!important}
.sheet>.x{z-index:60}
.ng-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

/* ---- game-over finale ---- */
.ng-finale{position:relative;isolation:isolate;text-align:center;padding:6px 2px 4px;margin:0 0 8px;--fin-c:143,216,255;--fin-ink:#eef3f8}
.ng-finale--loyal{--fin-c:62,224,161;--fin-ink:#c8ffe7}
.ng-finale--spy{--fin-c:255,93,130;--fin-ink:#ffd0dc}
.ng-finale::before{content:'';position:absolute;left:50%;top:-40px;width:min(460px,130%);height:380px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(var(--fin-c),.42),transparent);z-index:-1;pointer-events:none}
.ng-finale__hero{position:relative;width:min(200px,54vw);aspect-ratio:1;margin:6px auto 14px;border-radius:26px;overflow:hidden;transform:rotate(-2.5deg);
 box-shadow:0 0 0 2px #fff3d6,0 0 0 7px rgba(var(--fin-c),.55),0 28px 60px -14px rgba(0,0,0,.85),0 0 90px 14px rgba(var(--fin-c),.38)}
.ng-finale__hero svg{display:block;width:100%;height:100%}
.ng-finale__hero::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 32%,rgba(255,240,205,.38) 48%,transparent 64%);transform:translateX(-130%);pointer-events:none}
.ng-finale__tag{display:block;font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;color:#ffc778}
.ng-finale__title{font-family:QuarkDisplay,Georgia,serif;font-size:clamp(38px,11.5vw,52px);line-height:.98;letter-spacing:-.02em;margin:8px 0 8px;color:var(--fin-ink);text-shadow:0 0 34px rgba(var(--fin-c),.85),0 3px 0 rgba(0,0,0,.35)}
.ng-finale__score{font-weight:700;font-size:15px;opacity:.92;margin:0 0 16px;font-variant-numeric:tabular-nums}
.ng-finale__score i{display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.55;vertical-align:middle;margin:0 9px}
.ng-finale__spies{display:flex;justify-content:center;gap:10px;margin:10px 0 4px;perspective:1100px}
.ng-finale__card{flex:0 1 112px;min-width:0;aspect-ratio:3/4.15;position:relative}
.ng-finale__in{position:relative;width:100%;height:100%;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transition:transform .72s cubic-bezier(.3,1.25,.5,1)}
.ng-finale__card.is-flipped .ng-finale__in{transform:rotateY(180deg)}
.ng-finale__card.is-still .ng-finale__in{transition:none}
.ng-finale__back,.ng-finale__face{position:absolute;inset:0;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.ng-finale__back{color:#ffc778;border:1.5px solid #ffc778;background:repeating-linear-gradient(45deg,rgba(255,199,120,.07) 0 6px,transparent 6px 12px),radial-gradient(circle at 50% 35%,#1d4d50,#09292b 72%);box-shadow:inset 0 0 0 5px #09292b,inset 0 0 0 6px rgba(255,199,120,.35),0 14px 28px -10px rgba(0,0,0,.8)}
.ng-finale__back small{font:700 9px/1 ui-monospace,monospace;letter-spacing:.2em;text-transform:uppercase;opacity:.8}
.ng-finale__face{transform:rotateY(180deg);padding:8px 6px 9px;color:#142f2e;background:linear-gradient(180deg,#fff7e2,#f0dfb8);box-shadow:0 0 0 2px #ffd0dc,0 0 0 5px rgba(var(--fin-c),.55),0 16px 32px -10px rgba(0,0,0,.85),0 0 34px rgba(255,93,130,.45)}
.ng-finale__face svg{width:84%;height:auto;aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 2px rgba(20,47,46,.18)}
.ng-finale__face b{font-size:13px;line-height:1.1;max-width:100%;overflow-wrap:anywhere;color:#142f2e}
.ng-finale__face em{font-style:normal;font-size:9.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;background:#c4163f;color:#fff;border-radius:999px;padding:2px 8px}
.ng-ending{text-align:center}
@media (prefers-reduced-motion:no-preference){
 .ng-finale__hero{animation:ngHero .9s cubic-bezier(.2,1.25,.35,1) both;animation-delay:var(--fin-t,0ms)}
 .ng-finale:not(.is-settled) .ng-finale__hero::after{animation:ngSheen 1.6s .7s ease-in-out both}
 .ng-finale__tag,.ng-finale__title,.ng-finale__score{animation:ngRise .6s cubic-bezier(.2,.8,.2,1) both}
 .ng-finale__tag{animation-delay:calc(var(--fin-t,0ms) + 250ms)}
 .ng-finale__title{animation-delay:calc(var(--fin-t,0ms) + 380ms)}
 .ng-finale__score{animation-delay:calc(var(--fin-t,0ms) + 520ms)}
 .ng-finale__card{animation:ngDeal .5s cubic-bezier(.2,1.3,.4,1) both;animation-delay:calc(var(--fin-t,0ms) + 620ms + var(--k,0) * 90ms)}
}
@keyframes ngHero{0%{opacity:0;transform:scale(.55) rotate(-10deg)}100%{opacity:1;transform:rotate(-2.5deg)}}
@keyframes ngSheen{to{transform:translateX(130%)}}
@keyframes ngRise{from{opacity:0;transform:translateY(14px)}}
@keyframes ngDeal{from{opacity:0;transform:translateY(-26px) rotate(-6deg) scale(.9)}}

/* ---- files: a folder with a tab, a label and a stamp in normal flow (layout only; theme.css owns the look) ---- */
.ng-file{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;min-width:0;min-height:88px;margin-top:10px;padding:14px 6px 10px;box-sizing:border-box;border:0;font:inherit;color:inherit;text-align:center}
.ng-file__tab{position:absolute;left:0;top:-9px;width:46%;height:11px;pointer-events:none}
.ng-file__label{font-weight:800;font-size:14px;line-height:1.1}
.ng-file .ng-stamp{position:static;transform:rotate(-8deg);white-space:nowrap;pointer-events:none}
.ng-file--hidden .ng-file__label{visibility:hidden}
.ng-file__cta{display:block;margin-top:2px;font-size:13px;line-height:1.1}
.ng-file__to{position:absolute;top:-10px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:4}
button.ng-file{cursor:pointer}
.ng-file--mini{min-height:58px;padding:8px 2px 6px;gap:3px;pointer-events:none}
.ng-file--mini .ng-file__label{font-size:11px}
.ng-file--mini .ng-stamp{font-size:8px}
.stage .files{width:100%;box-sizing:border-box}
.files>.ng-file{align-self:stretch}
.mailCount .files{width:100%}
/* ---- stamp vote buttons ---- */
.ng-stampbtn{position:relative;--stamp:#ffc778}
.ng-stampbtn--back{--stamp:#3ee0a1}.ng-stampbtn--block{--stamp:#ff5d82}
.ng-stampbtn.is-slammed{animation:ngSlam .34s cubic-bezier(.2,.9,.3,1.3) both}
.ng-stampbtn.is-slammed::after{content:'';position:absolute;inset:-3px;border-radius:inherit;border:3px solid var(--stamp);pointer-events:none;animation:ngRing .4s ease-out both}
@keyframes ngSlam{0%{transform:scale(1)}30%{transform:scale(.88) rotate(-2deg);filter:brightness(1.5)}100%{transform:scale(1);filter:none}}
@keyframes ngRing{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(1.18)}}

/* ---- HR takeover ---- */
.ng-takeover{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:24px;text-align:center;color:#fff3dc;cursor:pointer;overflow:hidden;
 background:radial-gradient(120% 80% at 50% 38%,rgba(196,22,63,.62),rgba(10,6,14,.97) 72%),#0a0610;animation:ngTkIn .26s ease-out both}
.ng-takeover::before{content:'';position:absolute;inset:-50%;background:repeating-linear-gradient(-45deg,rgba(255,209,102,.07) 0 22px,transparent 22px 44px);pointer-events:none}
.ng-takeover::after{content:'';position:absolute;top:0;bottom:0;width:60%;left:-60%;background:radial-gradient(closest-side,rgba(255,60,100,.45),transparent);pointer-events:none}
.ng-takeover__in{position:relative;max-width:420px}
.ng-takeover__face svg{width:118px;height:118px;border-radius:50%;box-shadow:0 0 0 3px #ffd0dc,0 0 0 8px rgba(255,93,130,.6),0 0 70px 14px rgba(255,93,130,.55)}
.ng-takeover__kicker{display:block;margin-top:20px;font:700 12px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.24em;text-transform:uppercase;color:#ffc778}
.ng-takeover__title{font-family:QuarkDisplay,Georgia,serif;font-size:clamp(40px,12.5vw,60px);line-height:.96;letter-spacing:-.02em;margin:10px 0 14px;color:#fff;text-shadow:0 0 34px rgba(255,93,130,.95),0 4px 0 #5a0d22}
.ng-takeover__sub{font-size:17px;line-height:1.35;max-width:30ch;margin:0 auto;opacity:.94}
.ng-takeover__skip{display:block;margin-top:28px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.55}
.ng-takeover.is-leaving{animation:ngTkOut .26s ease-in both}
.ng-takeover--quick,.ng-takeover--quick.is-leaving{animation:fxFade .15s ease-out both}
.ng-takeover--quick.is-leaving{animation-direction:reverse}
@media (prefers-reduced-motion:no-preference){
 .ng-takeover:not(.ng-takeover--quick)::after{animation:ngSiren 1.1s ease-in-out infinite}
 .ng-takeover:not(.ng-takeover--quick) .ng-takeover__face{animation:ngTkFace .55s cubic-bezier(.2,1.5,.4,1) both}
 .ng-takeover:not(.ng-takeover--quick) .ng-takeover__title{animation:ngTkTitle .5s .12s cubic-bezier(.2,1.2,.3,1) both}
 .ng-takeover:not(.ng-takeover--quick) .ng-takeover__sub,.ng-takeover:not(.ng-takeover--quick) .ng-takeover__kicker{animation:ngRise .45s .25s ease-out both}
}
@keyframes ngTkIn{from{opacity:0}}
@keyframes ngTkOut{to{opacity:0;transform:scale(1.04)}}
@keyframes ngSiren{0%{left:-60%}100%{left:100%}}
@keyframes ngTkFace{0%{opacity:0;transform:scale(.4) rotate(-12deg)}100%{opacity:1;transform:none}}
@keyframes ngTkTitle{0%{opacity:0;transform:scale(1.5);letter-spacing:.08em;filter:blur(6px)}100%{opacity:1;transform:none;filter:none}}

/* ---- one scoreboard, status on the avatar ---- */
.race i.ng-pw{position:relative;overflow:visible}
.race i.ng-pw svg{position:absolute;left:50%;top:50%;width:17px;height:17px;padding:2.5px;box-sizing:border-box;transform:translate(-50%,-50%);color:#ffe3a0;background:#0d1626;border-radius:50%;box-shadow:0 0 0 1px rgba(255,199,120,.55)}
.race i.ng-pw.filled svg{color:#0d1626;background:#ffe3a0}
.ng-meta{margin:-4px 4px 10px;justify-content:center}
.pl .ng-badge{position:absolute;top:31px;left:calc(50% + 11px);width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;z-index:2;color:#0b1220;background:#e9eef5;box-shadow:0 0 0 2px #0a1220,0 2px 6px rgba(0,0,0,.5)}
.pl .ng-badge--alt{left:auto;right:calc(50% + 11px)}
.pl .ng-badge svg{width:12px;height:12px}
.pl .ng-badge span{font:800 11px/1 QuarkSans,system-ui,sans-serif}
.table.many .pl .ng-badge{top:24px;left:calc(50% + 8px);width:18px;height:18px}
.table.many .pl .ng-badge--alt{left:auto;right:calc(50% + 8px)}
.ng-badge--lead{background:linear-gradient(180deg,#ffe7ad,#f2b54a)!important;color:#3a2a00!important}
.ng-badge--team{background:linear-gradient(180deg,#c9fff4,#5eead4)!important;color:#033a33!important}
.ng-badge--suspended{background:#c9b8ff!important;color:#1e0b57!important}
.ng-badge--out{background:#5b6472!important;color:#eef3f8!important}
.ng-badge--mail{background:#ffd88a!important;color:#4a2f00!important}
.ng-badge--off{background:#ff8aa4!important;color:#3d0716!important}
.pl.ng-ring--team>svg{box-shadow:0 0 0 2px #e6fffb,0 0 0 4px #5eead4,0 0 18px 2px rgba(94,234,212,.5)}
.pl.ng-ring--suspended>svg{box-shadow:0 0 0 2px #c9b8ff,0 0 0 4px rgba(201,184,255,.35);filter:saturate(.55)}
.pl.ng-ring--out>svg{box-shadow:0 0 0 2px #5b6472}
.race i.ng-pip--next{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28)}

/* ---- key moments: the HR case file (layout only; theme.css owns the look) ---- */
.ng-siren{display:inline-grid;place-items:center;width:30px;height:30px;vertical-align:middle}
.ng-siren svg{width:100%;height:100%;display:block}
.ng-ico{display:inline-grid;place-items:center;width:1.05em;height:1.05em;vertical-align:-.12em;color:#ffd88a}
.ng-ico svg{width:100%;height:100%}
.ng-case{position:relative;text-align:center;padding:2px 0 4px}
.ng-case__hr{position:relative;width:112px;height:112px;margin:2px auto 10px}
.ng-case__spot{position:absolute;left:50%;top:50%;width:230px;height:230px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(255,226,170,.32),rgba(255,93,130,.12) 60%,transparent);pointer-events:none}
.ng-case__hr>svg{position:relative;width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 3px #ffe3a0,0 0 0 7px rgba(255,93,130,.45),0 18px 36px -12px rgba(0,0,0,.8)}
.ng-case__hr .ng-siren{position:absolute;right:-6px;bottom:2px;width:38px;height:38px;border-radius:50%;background:#1a0a12;box-shadow:0 0 0 2px #ffc778,0 0 18px rgba(255,77,109,.7);padding:5px;box-sizing:border-box}
.ng-case--compact .ng-case__hr{width:76px;height:76px}
.ng-case--compact .ng-case__hr .ng-siren{width:30px;height:30px;padding:4px}
.ng-case__kicker{display:block;font:700 10.5px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.2em;text-transform:uppercase;color:#ffc778}
.ng-case__title{margin:4px 0 4px;font-family:QuarkDisplay,Georgia,serif;font-size:clamp(28px,8.4vw,36px);line-height:1.02;letter-spacing:-.01em}
.ng-case__sub{margin:0 auto 12px;max-width:34ch;font-size:15px;line-height:1.35;opacity:.92}
.ng-case__rule{text-align:center;margin:8px 0}
.ng-case__note{display:block;margin-top:4px}
.ng-evidence{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 8px;text-align:center}
.ng-evidence__card{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:12px 8px 12px;border-radius:16px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.ng-evidence__face svg{width:62px;height:62px;border-radius:50%;display:block;box-shadow:0 0 0 2px rgba(255,255,255,.4)}
.ng-evidence__name{font-size:15px;line-height:1.15;max-width:100%;overflow-wrap:anywhere}
.ng-evidence__tag{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.7}
.ng-evidence__say{margin:4px 0 0;font-size:14.5px;line-height:1.3;font-weight:700}
.ng-evidence__card--live .ng-evidence__say,.ng-evidence__card--writing .ng-evidence__say{font-weight:400;font-style:italic;opacity:.75}
.ng-evidence__card--clash{box-shadow:inset 0 0 0 1.5px rgba(255,93,130,.6)}
.ng-evidence__card--match{box-shadow:inset 0 0 0 1.5px rgba(62,224,161,.5)}
.ng-evidence__card--sealed .ng-evidence__say{color:#9ff0cb}
.ng-evidence__verdict{text-align:center;font-weight:700;margin:4px 0 10px}
.ng-verdict{position:relative;display:flex;justify-content:center;gap:14px;margin:6px 0 14px;padding:8px 0}
.ng-verdict__who{display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:700}
.ng-verdict__who svg{width:84px;height:84px;border-radius:50%;display:block}
.ng-verdict--out .ng-verdict__who svg{filter:saturate(.55)}
.ng-verdict>.ng-stamp,.ng-hero-item .ng-stamp{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) rotate(-12deg);font:800 18px/1 QuarkSans,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;padding:6px 10px 5px;border:3px solid currentColor;border-radius:8px;background:rgba(255,255,255,.88);white-space:nowrap;pointer-events:none;color:#d6173f}
.ng-stamp--good{color:#14995f!important}
.ng-hero-item .ng-stamp{left:auto;right:12px;top:48px;transform:rotate(9deg);font-size:15px;padding:5px 8px 4px;z-index:2}
.ng-thinking{display:inline-flex;gap:4px;align-items:center;vertical-align:middle;margin-left:4px}
.ng-thinking i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35}
/* ---- the thing being decided, and the waiting state ---- */
.ng-hero-item{position:relative;margin:6px 0 12px;text-align:center}
.ng-hero-item__ticket{position:relative;display:grid;justify-items:center;gap:2px;padding:16px 14px 18px;border-radius:18px;overflow:hidden;color:#fff3dc;background:linear-gradient(160deg,#3b2a12,#1a1208 70%);box-shadow:inset 0 0 0 1.5px rgba(255,199,120,.55),0 18px 36px -18px rgba(0,0,0,.9)}
.ng-hero-item__no{font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;color:#ffc778}
.ng-hero-item__chip svg{width:64px;height:64px;display:block;margin:6px 0 2px}
.ng-hero-item__cust{font-size:22px;line-height:1.1}
.ng-hero-item__val{font-family:QuarkDisplay,Georgia,serif;font-size:44px;line-height:1;color:#ffd27e}
.ng-hero-item__qty{font-size:14px;opacity:.85}
.ng-hero-item__perf{position:absolute;left:12px;right:12px;bottom:8px;border-top:2px dashed rgba(255,199,120,.3)}
.ng-hero-item__files{display:flex;gap:10px;margin:6px 0 4px}
.ng-hero-item__files svg{width:64px;height:64px}
.ng-hero-item__pair{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:-14px;position:relative}
.ng-hero-item__who{display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:700;font-size:13px}
.ng-hero-item__who svg{width:58px;height:58px;border-radius:50%;display:block;box-shadow:0 0 0 3px #1a1208,0 0 0 5px rgba(255,199,120,.7)}
.ng-hero-item__plus{font-style:normal;font-weight:800;font-size:20px;color:#ffc778;margin-bottom:16px}
.ng-hero-item--compact .ng-hero-item__ticket{grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;column-gap:12px;justify-items:start;align-items:center;padding:12px 14px 14px;text-align:left}
.ng-hero-item--compact .ng-hero-item__no{grid-column:2/4}
.ng-hero-item--compact .ng-hero-item__chip{grid-row:1/3;grid-column:1}
.ng-hero-item--compact .ng-hero-item__chip svg{width:44px;height:44px;margin:0}
.ng-hero-item--compact .ng-hero-item__cust{grid-column:2;font-size:18px}
.ng-hero-item--compact .ng-hero-item__val{grid-column:3;grid-row:1/3;font-size:30px}
.ng-hero-item--compact .ng-hero-item__qty{display:none}
.ng-hero-item--compact.ng-hero-item--files .ng-hero-item__ticket{display:flex;justify-content:center;gap:12px}
.ng-hero-item--compact .ng-hero-item__files svg{width:38px;height:38px}
.ng-hero-item--compact .ng-hero-item__pair{margin-top:8px}
.ng-hero-item--compact .ng-hero-item__who svg{width:44px;height:44px}
.ng-waiting{display:flex;flex-direction:column;align-items:center;gap:8px;margin:8px 0 6px;text-align:center}
.ng-waiting__face{position:relative}
.ng-waiting__face>svg{width:76px;height:76px;border-radius:50%;display:block;box-shadow:0 0 0 3px rgba(255,255,255,.75),0 0 0 7px rgba(143,216,255,.25)}
.ng-waiting__face .ng-thinking{position:absolute;right:-18px;top:-6px;margin:0;padding:7px 9px;border-radius:14px 14px 14px 4px;background:#eef3f8;color:#142f2e}
.ng-waiting__text{margin:0}
.ng-waiting--mini{flex-direction:row;justify-content:center;gap:16px;margin:10px 0 4px;text-align:left}
.ng-waiting--mini .ng-waiting__face>svg{width:46px;height:46px;box-shadow:0 0 0 2px rgba(255,255,255,.7)}
.ng-waiting--mini .ng-waiting__face .ng-thinking{right:-16px;top:-10px;padding:5px 7px}
.ng-waiting--mini .ng-thinking i{width:5px;height:5px}
.ng-finale__winners{margin:2px 0 14px}
.ng-finale__winlabel{display:block;font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;color:var(--fin-ink);opacity:.85;margin-bottom:8px}
.ng-finale__winfaces{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 10px}
.ng-finale__winner{display:flex;flex-direction:column;align-items:center;gap:3px;width:58px;font-size:11.5px;font-weight:700;line-height:1.1;overflow-wrap:anywhere}
.ng-finale__winner svg{width:52px;height:52px;border-radius:50%;display:block;box-shadow:0 0 0 2px var(--fin-ink),0 0 0 5px rgba(var(--fin-c),.5),0 0 22px rgba(var(--fin-c),.6)}
.ng-finale__face{position:relative}
.ng-finale__face .ng-stamp{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-16deg);font:800 15px/1 QuarkSans,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:5px 7px 4px;border:2.5px solid currentColor;border-radius:6px;background:rgba(255,247,226,.86);color:#c4163f;white-space:nowrap;pointer-events:none}
.ng-finale__face .ng-stamp--won{color:#8a1230}
.ng-finale__card--caught .ng-finale__face svg{filter:grayscale(.55) contrast(1.05)}
.ng-finale--loyal .ng-finale__face{box-shadow:0 0 0 2px #ffd0dc,0 0 0 5px rgba(255,93,130,.35),0 16px 32px -10px rgba(0,0,0,.85)}
.ng-finale--loyal .ng-finale__face em{background:#5b6472}
@media (prefers-reduced-motion:no-preference){
 .ng-thinking i{animation:ngThink 1.2s ease-in-out infinite}
 .ng-thinking i:nth-child(2){animation-delay:.18s}.ng-thinking i:nth-child(3){animation-delay:.36s}
 .ng-case__spot{animation:ngSpot 3.2s ease-in-out infinite alternate}
 .ng-finale__winner{animation:ngRise .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--fin-t,0ms) + 560ms + var(--k,0) * 70ms)}
 .ng-finale__card.is-flipped:not(.is-still) .ng-finale__face .ng-stamp{animation:ngCaught .45s .5s cubic-bezier(.2,1.4,.4,1) both}
}
@keyframes ngThink{0%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@keyframes ngSpot{from{opacity:.7;transform:translate(-50%,-50%) scale(.94)}to{opacity:1;transform:translate(-50%,-50%) scale(1.06)}}
@keyframes ngCaught{0%{opacity:0;transform:translate(-50%,-50%) rotate(-28deg) scale(2.4)}100%{opacity:1;transform:translate(-50%,-50%) rotate(-16deg) scale(1)}}

/* ---- round 4 hooks: layout only, theme.css owns the look ---- */
.ng-centre{display:flex;flex-direction:column;justify-content:center;flex:1 0 auto;min-height:0}
.ng-verdict-stamp{grid-column:1/-1;justify-self:center;align-self:center;display:flex;justify-content:center;margin-top:8px;position:relative;z-index:3}
.ng-verdict-stamp b{display:inline-block;white-space:nowrap}
.ng-idcard{gap:4px}
.ng-idcard__co{font-size:9px;letter-spacing:.2em;text-transform:uppercase;line-height:1}
.ng-idcard__photo{width:58%;max-width:66px;aspect-ratio:1;overflow:hidden;border-radius:10px}
.ng-idcard__photo svg{display:block;width:100%;height:100%}
.ng-idcard__name{max-width:100%;font-size:12.5px;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ng-idcard__bar{display:block;width:70%;height:10px}
.ng-spyface__word{display:block;font-size:26px;line-height:1;letter-spacing:.14em}
.ng-finale__team{margin:14px 0 4px}
.ng-orders{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0 0 14px;padding:0}
.ng-order{display:flex;flex-direction:column;align-items:center;gap:2px;width:26px;font-style:normal;font-size:10px;line-height:1}
.ng-order svg{display:block;width:20px;height:20px}
.ng-awards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
.ng-awards__head{grid-column:1/-1;margin:0;text-align:center}
.ng-award{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:12px 8px;text-align:center}
.ng-award:only-of-type,.ng-award:last-child:nth-of-type(odd){grid-column:1/-1}
.ng-award__face svg{display:block;width:60px;height:60px;border-radius:50%}
.ng-award__title{font-size:14px;line-height:1.15}
.ng-award__who{font-size:12px}
.ng-award__line{margin:2px 0 0;font-size:12.5px;line-height:1.3}
.ng-fired{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center}
.ng-fired__portrait{position:relative;display:grid;place-items:center;margin:4px auto 10px}
.ng-fired__portrait svg{display:block;width:min(170px,44vw);height:auto;aspect-ratio:1;border-radius:50%;filter:grayscale(1)}
.ng-fired__portrait .ng-stamp{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%) rotate(-14deg);white-space:nowrap}
.ng-fired__box svg{display:block;width:min(150px,40vw);height:auto;margin:8px auto 0}
.ng-transit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr);align-items:center;gap:4px;margin:10px 0}
.ng-transit__who{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.ng-transit__who svg{display:block;width:min(80px,21vw);height:auto;aspect-ratio:1;border-radius:50%}
.ng-transit__who small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ng-transit__road{display:flex;flex-direction:column;align-items:center;min-width:0;overflow:hidden}
.ng-transit__truck{display:block;width:100%;height:auto}
.ng-transit__label{font-size:11px;letter-spacing:.16em;text-transform:uppercase}
ol.seats.ng-lobby{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px}
ol.seats.ng-lobby>li.ng-lobby__seat{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px 10px;min-width:0;text-align:center}
.ng-lobby__face svg{display:block;width:60px;height:60px;border-radius:50%}
.ng-lobby__name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
.ng-lobby__tags{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;min-height:18px}
.ng-lobby__tags em{margin:0}
ol.seats.ng-lobby .ng-lobby__x{position:absolute;top:2px;right:2px;width:32px;height:32px;padding:0}

/* ---- round 5 hooks: layout only, theme.css owns the look ---- */
/* the outcome reveal: a framed scene over a dimmed copy of itself (a minimal dark backdrop so it reads before theme.css styles it) */
.ng-reveal{position:fixed;inset:0;z-index:12000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px 20px calc(28px + env(safe-area-inset-bottom,0px));box-sizing:border-box;overflow:hidden;text-align:center;cursor:pointer;color:#fff6e4;background:#04060c;animation:ngTkIn .28s ease-out both}
.ng-reveal__bg{position:absolute;inset:-6%;opacity:.42;pointer-events:none}
.ng-reveal__bg svg{display:block;width:100%;height:100%}
.ng-reveal__bg::after{content:'';position:absolute;inset:0;background:radial-gradient(70% 55% at 50% 42%,transparent,rgba(4,6,12,.92))}
.ng-reveal__art{position:relative;width:min(92vw,480px);aspect-ratio:3/2;border-radius:22px;overflow:hidden;flex:0 0 auto}
.ng-reveal__art svg{display:block;width:100%;height:100%}
.ng-reveal__in{position:relative;max-width:440px}
.ng-reveal__kicker{display:block;font:700 12px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.22em;text-transform:uppercase;color:#ffc778}
.ng-reveal__title{font-family:QuarkDisplay,Georgia,serif;font-size:clamp(46px,14.5vw,72px);line-height:.95;letter-spacing:-.02em;margin:8px 0 10px}
.ng-reveal__sub{margin:0;font-size:17px;line-height:1.35}
.ng-reveal__tap{display:block;margin-top:22px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.55}
.ng-reveal--deliver .ng-reveal__art{box-shadow:0 0 0 2px #b9ffd9,0 0 0 7px rgba(46,224,138,.4),0 30px 80px -20px rgba(46,224,138,.6)}
.ng-reveal--smuggle .ng-reveal__art{box-shadow:0 0 0 2px #ffd0dc,0 0 0 7px rgba(255,45,85,.45),0 30px 80px -20px rgba(255,45,85,.7)}
.ng-reveal--deliver .ng-reveal__title{color:#e6fff1;text-shadow:0 0 34px rgba(46,224,138,.9)}
.ng-reveal--smuggle .ng-reveal__title{color:#ffe6eb;text-shadow:0 0 34px rgba(255,45,85,.95)}
.ng-reveal.is-leaving{animation:ngTkOut .28s ease-in both}
.ng-reveal--quick,.ng-reveal--quick.is-leaving{animation:fxFade .15s ease-out both}
.ng-reveal--quick.is-leaving{animation-direction:reverse}
@media (prefers-reduced-motion:no-preference){
 .ng-reveal:not(.ng-reveal--quick) .ng-reveal__art{animation:ngRvArt .6s cubic-bezier(.2,1.2,.35,1) both}
 .ng-reveal:not(.ng-reveal--quick) .ng-reveal__title{animation:ngTkTitle .5s .22s cubic-bezier(.2,1.2,.3,1) both}
 .ng-reveal:not(.ng-reveal--quick) .ng-reveal__kicker,.ng-reveal:not(.ng-reveal--quick) .ng-reveal__sub{animation:ngRise .45s .34s ease-out both}
}
@keyframes ngRvArt{0%{opacity:0;transform:scale(.7) rotate(-3deg)}100%{opacity:1;transform:none}}
/* big choices on the play screen */
.ng-choices{display:grid;gap:12px;margin:12px 0 4px}
.game>.stage>.ng-choices{margin-top:auto}
button.ng-choice.big{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:14px;width:100%;margin-top:0;text-align:left}
.ng-choice__icon{flex:0 0 auto;width:56px;height:56px}
.ng-choice__icon svg{display:block;width:100%;height:100%}
.ng-choice__text{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
.ng-choice__text small{display:block}
/* a file's call to action is a small icon */
.ng-file .ng-file__cta{display:grid;place-items:center;width:22px;height:22px;margin-top:2px}
.ng-file .ng-file__cta svg{display:block;width:100%;height:100%}
/* the transit hero: the lorry scene across the top, the deciding pair under it (main-prefixed so it outranks the older road layout) */
main .ng-transit.ng-transit--scene{grid-template-columns:minmax(0,1fr) minmax(0,1fr);row-gap:0;column-gap:8px;padding-top:4px}
main .ng-transit.ng-transit--scene>.ng-transit__road{grid-column:1/-1;grid-row:1;display:block;width:100%;height:auto;min-height:0!important;margin:0;aspect-ratio:32/15;border-radius:18px;overflow:hidden;position:relative}
main .ng-transit.ng-transit--scene>.ng-transit__road::before,main .ng-transit.ng-transit--scene>.ng-transit__road::after{display:none}
main .ng-transit.ng-transit--scene>.ng-transit__road>svg.ng-transit__scene{display:block;width:100%;height:100%;filter:none;animation:none;margin:0}
main .ng-transit.ng-transit--scene>.ng-transit__road>.ng-transit__label{position:absolute;left:0;right:0;top:8px;bottom:auto}
main .ng-transit.ng-transit--scene>.ng-transit__who{grid-row:2;margin-top:-10px;position:relative;z-index:1;max-width:none}
main .ng-transit.ng-transit--scene>.ng-transit__who:last-child{grid-column:2}
main .ng-transit.ng-transit--scene>.ng-transit__who>svg{width:min(76px,20vw)}
/* inline thinking dots stay in the line of text, inside the card */
.ng-thinking.ng-thinking--inline{position:static;display:inline-flex;margin-left:6px;padding:0;background:none;box-shadow:none;vertical-align:middle}
.ng-transit__note{position:relative}
/* vote chips: 7 or more fit in a tight two-column grid */
.votes.ng-chips--many{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;justify-content:stretch}
.votes.ng-chips--many>span{min-width:0;padding:2px 8px 2px 2px;font-size:12.5px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.votes.ng-chips--many>span svg{flex:0 0 auto;width:22px;height:22px}
.votes.ng-chips--many em{margin-left:auto;font-size:10.5px}
/* finale: one role word per spy card, CAUGHT under the face, a gap between winners */
.ng-finale .ng-finale__card .ng-finale__face .ng-stamp.ng-spyface__stamp{position:static;left:auto;top:auto;transform:rotate(-6deg);margin-top:2px;font-size:clamp(11px,3.4vw,14px)}
.ng-finale__card.is-flipped:not(.is-still) .ng-finale__face .ng-stamp.ng-spyface__stamp{animation-name:ngCaughtB}
@keyframes ngCaughtB{0%{opacity:0;transform:rotate(-20deg) scale(2.2)}100%{opacity:1;transform:rotate(-6deg) scale(1)}}
.ng-spyface__word.ng-spyface__word--long{font-size:19px;letter-spacing:.08em}
.ng-finale .ng-finale__winfaces.ng-finale__winfaces--spaced{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 10px}
.ng-finale .ng-finale__winfaces.ng-finale__winfaces--spaced>.ng-finale__winner{margin-left:0}
/* ---- round 6 hooks: layout only, theme.css owns the look ---- */
/* every portrait is a fixed square (round where the theme rounds it), never stretched into an oval */
.ng-case__hr,.ng-takeover__face{aspect-ratio:1/1;height:auto!important}
.ng-case__hr>svg,.ng-takeover__face>svg{display:block;width:100%!important;height:auto!important;aspect-ratio:1/1;object-fit:cover}
:is(.pl,.pk,.passAv,.chk,.ng-evidence__face,.ng-hero-item__who,.ng-waiting__face,.ng-transit__who,.ng-verdict__who,.ng-award__face,.rArt,.meChar)>svg{aspect-ratio:1/1;object-fit:cover;flex-shrink:0}
/* the HR seal sits in the same circle as a portrait */
svg.ng-hrseal{display:block;aspect-ratio:1/1}
/* evidence tag: role and record on their own lines, separate from the note */
.ng-evidence__tag{display:block}
.ng-evidence__tagline{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ng-evidence__say{clear:both}
/* the verdict stamp has its own row in the ticket, below the chips line */
.ng-hero-item__verdict{grid-column:2;display:flex;justify-content:center;align-items:center;min-height:46px;margin:10px 0 2px;position:relative;z-index:3}
.ng-hero-item__verdict>.ng-verdict-stamp{margin:0!important;grid-column:auto!important;justify-self:auto!important}
/* line-up: big cards standing in rows; it takes the free height so the pick fills the card */
.ng-lineup{position:relative;flex:1 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:center;gap:12px 10px;margin:8px 0 4px}
.ng-lineup>.ng-lineup__p{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0;min-height:120px}
.ng-lineup>.ng-lineup__p>svg{aspect-ratio:1/1}
/* the order's painted outcome under the receipt (Starter result) */
.ng-outcome{width:100%;margin:6px 0 10px}
.ng-outcome>.ng-outcome__scene{display:block;width:100%;height:auto;aspect-ratio:3/2;max-height:260px;border-radius:16px}
/* a desk edge with a lamp and a mug under the folders */
.ng-deskset{position:relative}
.ng-desk{position:relative;z-index:0;height:86px;margin:-44px -14px 6px;pointer-events:none}
.ng-desk>svg{display:block;width:100%;height:100%}
.mailCount .files{position:relative;z-index:1}
.game>.stage>.files:has(+.ng-desk){margin-bottom:0;z-index:1}
.game>.stage>.ng-desk--under{margin:-48px -14px auto}

`;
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

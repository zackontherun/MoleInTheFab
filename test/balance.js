// How often do the Spies win? node test/balance.js [games per cell]
// Two kinds of table, both simulated. Neither replaces real players.
//   bots:     the bots that ship in the game (botStep is lifted from src/ui.js).
//   thinkers: Loyal players who work out who the Spies could be from the thefts and, if
//             the rules show them, from who voted for what. `sharp` is how closely they follow it.
const fs = require('node:fs'), path = require('node:path');
const M = require(process.env.ENGINE || '../src/engine');
const ui = fs.readFileSync(process.env.UI || path.join(__dirname, '../src/ui.js'), 'utf8');
const N = +process.argv[2] || 2000;
const start = ui.indexOf('  function botStep() {'), end = ui.indexOf('  // ---------- sheets in game', start);
if (start < 0 || end < 0) throw Error('botStep not found');
let seed = 1;
const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const Rnd = Object.assign(Object.create(Math), { random: R });
for (const k of ['max', 'min', 'floor']) Rnd[k] = Math[k];
const botStep = new Function('M', 'Math', 'S', ui.slice(start, end) + '; return botStep();');
const names = n => Array.from({ length: n }, (_, i) => 'P' + i);
const deal = (n, g, opts) => M.newGame(names(n), g * 7 + n, { starter: true, ...opts });
const cont = S => M.act(S, M.alive(S)[0], 'cont');

function botGame(n, g, opts) {
  const S = deal(n, g, opts); S.players.forEach(p => { p.bot = true; });
  for (let k = 0; S.phase !== 'over'; k++) {
    if (k > 3000) throw Error('stuck ' + S.phase);
    if (['voted', 'result', 'inquired', 'fired'].includes(S.phase)) cont(S); else botStep(M, Rnd, S);
  }
  return S;
}

const combos = (n, k, from = 0) => k === 0 ? [[]] : Array.from({ length: n - from }, (_, i) => i + from).flatMap(i => combos(n, k - 1, i + 1).map(c => [i, ...c]));
// opts.named: the table sees who voted which way. opts.spy: 'loud' Spies back each other, 'quiet' ones vote like a Loyal player.
function thinkGame(n, g, { named, spy, sharp, steal = .8 }, opts) {
  const S = deal(n, g, opts), spies = S.players.flatMap((p, i) => M.isSpy(p.role) ? [i] : []);
  const worlds = combos(n, spies.length).map(c => ({ in: new Set(c), w: 1 }));
  const hits = (w, pair) => pair.filter(i => w.in.has(i)).length;
  // chance that a pair holds no Spy, from seat i's chair (a Loyal player knows their own card)
  const clean = (i, pair) => { let a = 0, b = 0; for (const w of worlds) if (!w.in.has(i)) { b += w.w; if (!hits(w, pair)) a += w.w; } return b ? a / b : 0; };
  const spyOdds = (i, j) => { let a = 0, b = 0; for (const w of worlds) if (!w.in.has(i)) { b += w.w; if (w.in.has(j)) a += w.w; } return b ? a / b : 0; };
  const noisy = x => x + (R() - .5) * (1 - sharp);
  const best = (xs, f) => xs.map(x => [f(x), x]).sort((a, b) => b[0] - a[0])[0][1];
  const asLoyal = (i, pair, alt) => {
    if (alt) return noisy(clean(i, pair)) >= noisy(clean(i, alt));
    const free = M.alive(S).filter(j => !(S.susp[j] != null && S.nom < S.susp[j]));
    const all = free.flatMap((a, x) => free.slice(x + 1).map(b => clean(i, [a, b]))).sort((a, b) => b - a);
    return noisy(clean(i, pair)) >= all[Math.floor(all.length * .4)];
  };
  for (let k = 0; S.phase !== 'over'; k++) {
    if (k > 3000) throw Error('stuck ' + S.phase);
    const al = M.alive(S), isSpy = i => spies.includes(i);
    let e = null;
    if (S.phase === 'roles') al.forEach(i => M.act(S, i, 'seen'));
    else if (S.phase === 'nominate') {
      const L = S.lead, c = M.partnerChoices(S), loyal = c.filter(i => !isSpy(i));
      // a Spy leader takes the Loyal teammate the table trusts most
      const watcher = al.find(i => !isSpy(i) && i !== L);
      e = M.act(S, L, 'nominate', isSpy(L) ? best(loyal.length ? loyal : c, i => noisy(-spyOdds(watcher, i))) : best(c, i => noisy(clean(L, [L, i]))));
    } else if (S.phase === 'vote') {
      const pair = [S.lead, S.partner], alt = S.alternative, dirty = p => p.some(isSpy);
      const v = al.map(i => {
        if (!isSpy(i)) return asLoyal(i, pair, alt);
        if (alt && dirty(pair) !== dirty(alt)) return dirty(pair);
        if (spy === 'loud') return dirty(pair) ? R() < .9 : R() < .35;
        // quiet: vote the way an innocent player in that seat would, but help when it is close to free
        return dirty(pair) && pair.includes(i) ? true : asLoyal(al.find(j => !isSpy(j)), pair, alt) || (dirty(pair) && R() < .35);
      });
      al.forEach((i, x) => { e = e || M.act(S, i, 'vote', v[x]); });
      if (named && !alt) for (const w of worlds) {
        const h = hits(w, pair) > 0;
        al.forEach((i, x) => { if (pair.includes(i)) return; const p = w.in.has(i) ? (h ? .8 : .4) : .55; w.w *= Math.pow(v[x] ? p : 1 - p, Math.max(0, sharp)); });
      }
    } else if (S.phase === 'play') {
      const pair = [S.lead, S.partner], both = pair.every(isSpy);
      pair.forEach((i, x) => { e = e || M.act(S, i, 'play', isSpy(i) && !(both && x) && (S.leaks >= (S.spyWin || M.WIN) - 1 || S.launches >= (S.loyalWin || M.WIN) - 1 || R() < steal) ? 1 : 0); });
      const stolen = S.projects.at(-1).kind === 'leak';
      for (const w of worlds) { const h = hits(w, pair); w.w *= stolen ? (h ? 1 : 0) : Math.pow(.25, h); }
      const sum = worlds.reduce((a, w) => a + w.w, 0); worlds.forEach(w => { w.w /= sum; });
    } else if (S.phase === 'inquiry') {
      const { lead: L, partner: P } = S.ship;
      S.players.forEach((_, i) => {
        let c;
        if (isSpy(i)) c = isSpy(L) && isSpy(P) ? 'none' : isSpy(L) ? 'partner' : 'lead';
        else if (i === L) c = 'partner'; else if (i === P) c = 'lead';
        else c = noisy(spyOdds(i, L)) >= noisy(spyOdds(i, P)) ? 'lead' : 'partner';
        e = e || M.act(S, i, 'inq', c);
      });
    } else e = cont(S);
    if (e) throw Error(e + ' in ' + S.phase);
  }
  return S;
}

function rate(n, play) { let w = 0, r = 0; for (let g = 1; g <= N; g++) { const S = play(n, g); w += S.winner === 'spy'; r += S.projects.length; } return { spy: w / N, len: r / N }; }
const pct = x => (x * 100).toFixed(0).padStart(4) + '%';
module.exports = { botGame, thinkGame, rate, pct, N };
if (require.main === module) {
  if (process.argv.includes('--bots')) {
    console.log('Loyal wins (%)', ...[5,6,7,8,9,10]);
    for (const [mode, opts] of Object.entries({ Standard: {}, AfterHours: { starter: false, afterHours: true }, Classic: { starter: false } })) {
      console.log(mode, ...[5,6,7,8,9,10].map(n => {
        let wins = 0;
        for (let g = 1; g <= N; g++) wins += botGame(n, g, opts).winner === 'eng';
        return (100 * wins / N).toFixed(2);
      }));
    }
    return;
  }
  const rows = { 'game bots': (n, g) => botGame(n, g) };
  for (const sharp of [.4, .7, .95]) for (const spy of ['loud', 'quiet']) for (const named of [true, false])
    rows[`sharp ${sharp} ${spy} spies, ${named ? 'named votes' : 'count only '}`] = (n, g) => thinkGame(n, g, { named, spy, sharp });
  console.log('Spy win rate, ' + N + ' games a cell'.padEnd(22), ...[5, 6, 7, 8, 9, 10].map(n => String(n).padStart(5)));
  for (const [k, f] of Object.entries(rows)) console.log(k.padEnd(42), ...[5, 6, 7, 8, 9, 10].map(n => pct(rate(n, f).spy)));
}

// Random-play simulation: every game must end, no illegal states, no secret leaks in views.
const M = require('../src/engine.js');
const N = +process.argv[2] || 3000;
let wins = { eng: 0, spy: 0, none: 0 }, reasons = {}, rounds = 0, maxSteps = 0;
for (let g = 0; g < N; g++) {
  const n = 5 + (g % 6);
  const S = M.newGame(Array.from({ length: n }, (_, i) => 'P' + i), g + 1);
  let r = (g * 9301 + 49297) % 233280; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  let steps = 0;
  // role counts
  const cnt = { eng: 0, mole: 0, fixer: 0 }; S.players.forEach((p) => cnt[p.role]++);
  if (cnt.eng !== M.ROLE_COUNTS[n][0] || cnt.mole !== M.ROLE_COUNTS[n][1] || cnt.fixer !== 1) throw new Error('roles ' + JSON.stringify(cnt));
  while (S.phase !== 'over') {
    if (++steps > 5000) throw new Error('stuck in ' + S.phase + ' game ' + g);
    const al = M.alive(S);
    const spy = (i) => M.isSpy(S.players[i].role);
    let e = null;
    switch (S.phase) {
      case 'roles': e = M.act(S, S.seen.length, 'seen'); break;
      case 'nominate': { const c = M.partnerChoices(S); e = M.act(S, S.lead, 'nominate', c[Math.floor(rnd() * c.length)]); break; }
      case 'vote': for (const i of al) e = e || M.act(S, i, 'vote', rnd() < 0.62); break;
      case 'voted': case 'result': case 'inquired': case 'fired': e = M.act(S, al[0], 'cont'); break;
      case 'give': { const a = Math.floor(rnd() * 4); let b = Math.floor(rnd() * 4); if (b === a) b = (a + 1) % 4; e = M.act(S, S.lead, 'give', [a, b]); break; }
      case 'play': {
        for (const [who, seat] of [['lead', S.lead], ['partner', S.partner]]) {
          if (S.phase !== 'play' || S.plays[who] != null) continue;
          const two = who === 'lead' ? S.hand.keep : S.hand.give;
          let k;
          if (!spy(seat)) k = two[0] === 'C' ? 0 : two[1] === 'C' ? 1 : 0;
          else k = rnd() < 0.7 ? (two[0] === 'L' ? 0 : two[1] === 'L' ? 1 : 0) : Math.floor(rnd() * 2);
          e = e || M.act(S, seat, 'play', k);
        }
        break;
      }
      case 'inquiry': for (const i of al) { if (S.phase !== 'inquiry') break; e = e || M.act(S, i, 'inq', ['lead', 'partner', 'none'][Math.floor(rnd() * 3)]); } break;
      case 'power': {
        const pw = S.power;
        if (pw.kind === 'peek') e = M.act(S, pw.by, 'powerDone');
        else { const o = al.filter((i) => i !== pw.by); e = M.act(S, pw.by, 'target', o[Math.floor(rnd() * o.length)]); if (!e && S.phase === 'power') e = M.act(S, pw.by, 'powerDone'); }
        break;
      }
      default: throw new Error('phase ' + S.phase);
    }
    if (e) throw new Error(`act error "${e}" in ${S.phase} game ${g}`);
    // card conservation
    const total = S.deck.length + S.discard.length + (S.hand && (S.phase === 'give' || S.phase === 'play') ? 4 : 0);
    if (total !== 20) throw new Error('cards ' + total + ' in ' + S.phase + ' game ' + g);
    // secret check: an engineer's view never holds others' roles
    for (let i = 0; i < n; i++) {
      const v = M.viewFor(S, i); const js = JSON.stringify(v.players);
      if (S.phase !== 'over' && /"role":"(eng|mole|fixer)"/.test(js)) throw new Error('role leak in players');
      if (S.players[i].role === 'eng' && v.me.knows.length) throw new Error('eng knows');
      if (v.me.four && i !== S.lead) throw new Error('four leak');
    }
    const pub = JSON.stringify(M.viewFor(S, -1));
    if (/"four"|"keep"|"give":\[/.test(pub)) throw new Error('public leak');
    if (S.phase === 'give' || S.phase === 'play') { if (JSON.parse(pub).ship && JSON.parse(pub).ship.cards) throw new Error('ship cards visible early'); }
  }
  maxSteps = Math.max(maxSteps, steps);
  wins[S.winner]++; rounds += S.nom;
  const k = S.why.split('.')[0].replace(/^\S+ (was|left)/, 'X $1'); reasons[k] = (reasons[k] || 0) + 1;
}
console.log('games', N, 'wins', wins, 'avg rounds', (rounds / N).toFixed(1), 'max steps', maxSteps);
console.log(reasons);

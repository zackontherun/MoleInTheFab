// Random-play simulation: every game must end, no illegal states, no secret leaks in views.
const M = require('../src/engine.js');
const afterHours = process.argv.includes('--night');
const starter = process.argv.includes('--starter');
const direct = starter || afterHours;
const N = +process.argv[2] || 3000;
let wins = { eng: 0, spy: 0, none: 0 }, reasons = {}, rounds = 0, maxSteps = 0; let maxH = 0; const mailN = {}, idle = {}, idleNoJob = {}, games = {};
for (let g = 0; g < N; g++) {
  const n = 5 + (g % 6);
  const S = M.newGame(Array.from({ length: n }, (_, i) => 'P' + i), g + 1, { afterHours, starter });
  if (direct && (S.night || S.missionsOn || S.players.some((p) => p.mission != null))) throw new Error('starter game has extras');
  let r = (g * 9301 + 49297) % 233280; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  let steps = 0; const seenH = []; let lastH = '';
  // role counts
  const cnt = { eng: 0, mole: 0, fixer: 0 }; S.players.forEach((p) => cnt[p.role]++);
  if (cnt.eng !== M.ROLE_COUNTS[n][0] || cnt.mole !== M.ROLE_COUNTS[n][1] + Number(direct) || cnt.fixer !== Number(!direct)) throw new Error('roles ' + JSON.stringify(cnt));
  while (S.phase !== 'over') {
    if (++steps > 5000) throw new Error('stuck in ' + S.phase + ' game ' + g);
    if (S.headline && S.headline !== lastH) { if (seenH.includes(S.headline)) throw new Error('headline repeated in game ' + g); seenH.push(S.headline); lastH = S.headline; maxH = Math.max(maxH, seenH.length); }
    if (direct && (S.grid || S.hand || S.power || S.mail || S.stmtShown || S.night || S.deck.length || S.discard.length || ['hr','give','power','mail','fired','receipt'].includes(S.phase))) throw Error('advanced phase in Starter');
    if (direct && S.scandal) throw new Error('scandal in starter game');
    const al = M.alive(S);
    const spy = (i) => M.isSpy(S.players[i].role);
    let e = null;
    switch (S.phase) {
      case 'roles': e = M.act(S, S.seen.length, 'seen'); break;
      case 'nominate': { const c = M.partnerChoices(S); e = M.act(S, S.lead, 'nominate', c[Math.floor(rnd() * c.length)]); break; }
      case 'vote': for (const i of al) e = e || M.act(S, i, 'vote', rnd() < 0.62); break;
      case 'voted': case 'result': case 'inquired': case 'fired': e = M.act(S, al[0], 'cont'); break;
      case 'mail': {
        if (direct) throw new Error('mailroom in starter game');
        const pub = M.viewFor(S, -1);
        if (JSON.stringify(pub).includes('mailCount') || JSON.stringify(pub.mail).includes('count')) throw new Error('mail count leaked');
        const c0 = S.mail.clerks[0];
        if (M.viewFor(S, c0).me.mailCount !== S.hand.four.filter((x) => x === 'L').length) throw new Error('mail count wrong');
        if (S.mail.clerks.includes(S.lead) || S.mail.clerks.includes(S.partner)) throw new Error('clerk on team');
        mailN[S.players.length] = (mailN[S.players.length] || 0) + 1;
        for (const i of S.mail.clerks) e = e || M.act(S, i, 'mailSeen');
        break;
      }
      case 'give': { const a = Math.floor(rnd() * 4); let b = Math.floor(rnd() * 4); if (b === a) b = (a + 1) % 4; e = M.act(S, S.lead, 'give', [a, b]); break; }
      case 'play': {
        for (const [who, seat] of [['lead', S.lead], ['partner', S.partner]]) {
          if (S.phase !== 'play' || S.plays[who] != null) continue;
          if (direct) {
            e = e || M.act(S, seat, 'play', spy(seat) && rnd() < 0.75 ? 1 : 0);
            continue;
          }
          const two = who === 'lead' ? S.hand.keep : S.hand.give;
          let k;
          if (!spy(seat)) k = two[0] === 'C' ? 0 : two[1] === 'C' ? 1 : 0;
          else k = rnd() < 0.7 ? (two[0] === 'L' ? 0 : two[1] === 'L' ? 1 : 0) : Math.floor(rnd() * 2);
          e = e || M.act(S, seat, 'play', k);
        }
        break;
      }
      case 'hr': {
        const sh = S.ship;
        for (const [who, seat] of [['lead', sh.lead], ['partner', sh.partner]]) { if (S.phase === 'hr' && S.stmt[who] == null) e = e || M.act(S, seat, 'stmt', M.STMTS[Math.floor(rnd() * 3)]); }
        if (S.phase === 'hr') { const pub0 = M.viewFor(S, -1); if (pub0.stmtShown) throw new Error('stmt early'); }
        break;
      }
      case 'receipt': {
        const r = S.night.receipt;
        if (S.hand.give.slice().sort().join('') !== r.files) throw Error('bad handoff');
        for (const i of al) {
          if (M.viewFor(S, i).night.receipt.files) throw Error('premature receipt');
          if ((M.viewFor(S, i).me.copy != null) !== (i === S.night.ex)) throw Error('ex copy');
          e = e || M.act(S, i, 'release', rnd() < .5);
        }
        for (let i = 0; i < n; i++) if (S.players[i].out && S.players[i].why !== 'left') e = e || M.act(S, i, 'release', false);
        if (S.phase !== 'inquiry') throw Error('no inquiry');
        const night = M.viewFor(S, -1).night;
        if (night.ex != null || night.receipt.ballots || (!r.open && (night.date != null || night.receipt.files))) throw Error('secret tie exposed');
        if (r.open && (night.date !== S.night.date || night.receipt.files !== r.files)) throw Error('bad release');
        break;
      }
      case 'inquiry': for (const i of S.players.map((p, k) => k).filter((k) => S.players[k].why !== 'left')) { if (S.phase !== 'inquiry') break; e = e || M.act(S, i, 'inq', ['lead', 'partner', 'none'][Math.floor(rnd() * 3)]); } break;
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
    const total = S.deck.length + S.discard.length + (S.hand && (S.phase === 'mail' || S.phase === 'give' || S.phase === 'play') ? 4 : 0);
    if (total !== (direct ? 0 : M.CLASSIC_DECK[n][0] + M.CLASSIC_DECK[n][1])) throw new Error('cards ' + total + ' in ' + S.phase + ' game ' + g);
    // secret check: an engineer's view never holds others' roles
    for (let i = 0; i < n; i++) {
      const v = M.viewFor(S, i); const js = JSON.stringify(v.players);
      if (S.phase !== 'over' && /"role":"(eng|mole|fixer)"/.test(js)) throw new Error('role leak in players');
      if (S.players[i].role === 'eng' && v.me.knows.length) throw new Error('eng knows');
      if (v.me.four && i !== S.lead) throw new Error('four leak');
    }
    const pub = JSON.stringify(M.viewFor(S, -1));
    if (/\{[LPX]\}/.test(pub)) throw new Error('unfilled template');
    if (S.phase !== 'over' && /"mission"|"missions":\[/.test(pub)) throw new Error('mission leak');
    if (/"four"|"keep"|"give":\[/.test(pub)) throw new Error('public leak');
    if (direct && S.phase !== 'over' && /"saboteurs"|"played":\s*[01]/.test(pub)) throw Error('choice leak');
    if (S.phase === 'give' || S.phase === 'play') { if (JSON.parse(pub).ship && JSON.parse(pub).ship.cards) throw new Error('ship cards visible early'); }
  }
  maxSteps = Math.max(maxSteps, steps);
  wins[S.winner]++; rounds += S.nom;
  games[n] = (games[n] || 0) + 1;
  if (S.players.some((p) => p.st.teams === 0)) idle[n] = (idle[n] || 0) + 1;
  if (S.players.some((p) => p.st.teams === 0 && p.st.clerk === 0)) idleNoJob[n] = (idleNoJob[n] || 0) + 1;
  const k = S.why.split('.')[0].replace(/^\S+ (was|left)/, 'X $1'); reasons[k] = (reasons[k] || 0) + 1;
}
console.log('games', N, 'wins', wins, 'avg rounds', (rounds / N).toFixed(1), 'max steps', maxSteps);
console.log(reasons);
console.log('players | someone never shipped | someone never shipped or worked the mailroom');
Object.keys(games).forEach((n) => console.log(n, ((idle[n] || 0) / games[n] * 100).toFixed(1) + '%', ((idleNoJob[n] || 0) / games[n] * 100).toFixed(1) + '%'));
// engineers can never ship leaky when holding a clean file
{ const S = M.newGame(['a','b','c','d','e'], 7); const eng = S.players.findIndex((p) => p.role === 'eng');
  S.phase = 'play'; S.lead = eng; S.partner = (eng + 1) % 5; S.hand = { four: ['C','L','C','L'], keep: ['L','C'], give: ['C','L'] }; S.plays = {};
  const e = M.act(S, eng, 'play', 0); if (!e) throw new Error('engineer shipped leaky'); console.log('engineer rule ok:', e); }
console.log('headlines: no repeats in any game, most in one game ' + maxH);

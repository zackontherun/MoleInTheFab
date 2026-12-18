// Mole in the Fab: game rules. Pure state + actions, no DOM.
// The host (or the one shared phone) keeps the full state; each phone only sees viewFor(S, seat).
(function (root) {
  'use strict';

  const ROLE_COUNTS = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] }; // [engineers, moles] + 1 Fixer
  const MIN = 5, MAX = 10, WIN = 5, DEADLOCK = 3, DECK_CLEAN = 11, DECK_LEAK = 9;
  const SUSPEND_FOR = 2; // missed rounds

  // Powers the Lead gets when a shipment moves a track to this mark.
  const POWERS = {
    launch: { 2: 'check', 4: 'fire' },
    leak: { 2: 'check', 3: 'peek', 4: 'fire' },
  };

  function rng(seed) {
    let a = seed >>> 0 || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rand(S) {
    // keep the random stream inside the state so a saved game resumes the same way
    const r = rng(S.seed + S.ticks * 7919)();
    S.ticks++;
    return r;
  }
  function shuffle(S, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand(S) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function newGame(names, seed) {
    const n = names.length;
    if (n < MIN || n > MAX) throw new Error('Need 5 to 10 players');
    const S = {
      v: 1, seed: (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) >>> 0, ticks: 0,
      players: names.map((name) => ({ name: String(name).slice(0, 14), role: 'eng', out: false, why: '' })),
      deck: [], discard: [],
      launches: 0, leaks: 0, grid: 0,
      nom: 0, lead: 0, partner: null, lastTeam: [], susp: {},
      phase: 'roles', seen: [], votes: {}, voteShown: null,
      hand: null, plays: {}, ship: null, inq: {}, inqShown: null,
      power: null, privateSeen: {}, peeked: null, checks: [],
      log: [], winner: null, why: '', headline: '',
    };
    const [e, m] = ROLE_COUNTS[n];
    const roles = [];
    for (let i = 0; i < e; i++) roles.push('eng');
    for (let i = 0; i < m; i++) roles.push('mole');
    roles.push('fixer');
    shuffle(S, roles);
    roles.forEach((r, i) => { S.players[i].role = r; });
    for (let i = 0; i < DECK_CLEAN; i++) S.deck.push('C');
    for (let i = 0; i < DECK_LEAK; i++) S.deck.push('L');
    shuffle(S, S.deck);
    S.lead = Math.floor(rand(S) * n);
    S.log.push('The board meets. Somebody in this room is selling chip secrets to China.');
    return S;
  }

  const alive = (S) => S.players.map((p, i) => i).filter((i) => !S.players[i].out);
  const suspended = (S, i) => S.susp[i] != null && S.nom < S.susp[i];
  const isSpy = (role) => role === 'mole' || role === 'fixer';
  const fixerOf = (S) => S.players.findIndex((p) => p.role === 'fixer');

  // Who each role knows at the start.
  function knows(S, seat) {
    const me = S.players[seat];
    if (!me) return [];
    const n = S.players.length;
    if (me.role === 'mole') return S.players.map((p, i) => ({ p: i, role: p.role })).filter((x) => x.p !== seat && isSpy(x.role));
    if (me.role === 'fixer' && n <= 6) return S.players.map((p, i) => ({ p: i, role: p.role })).filter((x) => x.role === 'mole');
    return [];
  }

  function partnerChoices(S) {
    const lead = S.lead;
    const base = alive(S).filter((i) => i !== lead);
    let list = base.filter((i) => !suspended(S, i) && !S.lastTeam.includes(i));
    if (!list.length) list = base.filter((i) => !suspended(S, i));
    if (!list.length) list = base;
    return list;
  }

  function nextLead(S, from) {
    const n = S.players.length;
    for (let k = 1; k <= n; k++) {
      const i = (from + k) % n;
      if (!S.players[i].out && !suspended(S, i)) return i;
    }
    for (let k = 1; k <= n; k++) {
      const i = (from + k) % n;
      if (!S.players[i].out) return i;
    }
    return from;
  }

  function draw(S, k) {
    if (S.deck.length < k) {
      S.deck = S.deck.concat(shuffle(S, S.discard));
      S.discard = [];
      S.log.push('The file cabinet is reshuffled.');
    }
    return S.deck.splice(0, k);
  }

  const CLEAN_LINES = [
    'The new chip ships on time. The stock jumps 6%.',
    'A clean launch. Reviewers call it "suspiciously good".',
    'Benchmarks crushed. The CEO does a victory lap in the canteen.',
    'Factory yields are up. Nobody touched the secret sauce.',
    'Launch party! The free bubble tea is actually free.',
  ];
  const LEAK_LINES = [
    'Chip blueprints turn up on a USB stick bound for China.',
    'A "printer repair man" walks out with the wafer recipe. It is on its way to China.',
    'Design files are found inside a shipment of mooncakes headed to China.',
    'A copy of the chip plans is emailed to China as "holiday photos".',
    'Someone faxed the whole roadmap to China. Who still owns a fax?',
  ];
  const pick = (S, arr) => arr[Math.floor(rand(S) * arr.length)];

  function endGame(S, winner, why) {
    S.winner = winner; S.why = why; S.phase = 'over';
    S.log.push(why);
  }

  function checkTracks(S) {
    if (S.launches >= WIN) { endGame(S, 'eng', 'Five clean launches. The company is safe and the spies are out of a job. Engineers win!'); return true; }
    if (S.leaks >= WIN) { endGame(S, 'spy', 'Five chip secrets reached China. The CEO is hauled in front of Senator Hoot\'s Congress committee and loses everything. Spies win!'); return true; }
    return false;
  }

  function startRound(S) {
    S.nom++;
    S.partner = null; S.votes = {}; S.voteShown = null; S.hand = null; S.plays = {}; S.inq = {}; S.inqShown = null;
    S.power = null; S.privateSeen = {}; S.peeked = null;
    S.phase = 'nominate';
  }

  function afterShipment(S) {
    // called when the result screen is dismissed
    const sh = S.ship;
    if (sh.kind === 'leak' && !sh.deadline) { S.phase = 'inquiry'; S.inq = {}; S.inqShown = null; return; }
    afterInquiry(S);
  }
  function afterInquiry(S) {
    const sh = S.ship;
    if (!sh.deadline) {
      const track = sh.kind === 'clean' ? 'launch' : 'leak';
      const mark = sh.kind === 'clean' ? S.launches : S.leaks;
      const pw = POWERS[track][mark];
      if (pw && !S.players[sh.lead].out) {
        S.power = { kind: pw, by: sh.lead, target: null, result: null };
        if (pw === 'peek') {
          if (S.deck.length < 3) { S.deck = S.deck.concat(shuffle(S, S.discard)); S.discard = []; }
          S.power.result = S.deck.slice(0, 3);
        }
        S.phase = 'power';
        return;
      }
    }
    nextRound(S);
  }
  function nextRound(S) {
    S.lead = nextLead(S, S.lead);
    startRound(S);
  }

  function resolveShipment(S, cards, deadline) {
    const leaky = cards.filter((c) => c === 'L').length;
    const kind = leaky ? 'leak' : 'clean';
    const before = S.leaks;
    S.ship = { cards: cards.slice(), kind, leaky, deadline: !!deadline, lead: S.lead, partner: S.partner };
    if (kind === 'clean') { S.launches++; S.headline = pick(S, CLEAN_LINES); } else { S.leaks++; S.headline = pick(S, LEAK_LINES); }
    S.log.push(deadline
      ? `Deadline! A file shipped with no team: ${kind === 'clean' ? 'clean launch' : 'a leak to China'}.`
      : `${S.players[S.lead].name} and ${S.players[S.partner].name} shipped ${kind === 'clean' ? 'a clean launch' : (leaky === 2 ? 'TWO leaky files' : 'a leaky file')}.`);
    S.phase = 'result';
    if (checkTracks(S)) return;
    if (!deadline && kind === 'leak' && before >= 3) {
      const fx = fixerOf(S);
      if (fx === S.lead || fx === S.partner) {
        endGame(S, 'spy', `${S.players[fx].name} was the Fixer. With 3 secrets already out, they slipped onto a team that leaked and walked out with the master files. Spies win!`);
      }
    }
  }

  const ACTIONS = {
    seen(S, seat) {
      if (S.phase !== 'roles') return 'Not now';
      if (!S.seen.includes(seat)) S.seen.push(seat);
      if (S.seen.length >= S.players.length) startRound(S);
      return null;
    },
    nominate(S, seat, p) {
      if (S.phase !== 'nominate') return 'Not now';
      if (seat !== S.lead) return 'Only the Lead picks';
      if (!partnerChoices(S).includes(p)) return 'That person cannot be picked';
      S.partner = p; S.votes = {}; S.phase = 'vote';
      return null;
    },
    vote(S, seat, yes) {
      if (S.phase !== 'vote') return 'Not now';
      if (S.players[seat].out) return 'Out of the game';
      S.votes[seat] = !!yes;
      const need = alive(S);
      if (need.every((i) => S.votes[i] != null)) {
        const backs = need.filter((i) => S.votes[i]).length;
        const ok = backs > need.length - backs;
        S.voteShown = { votes: { ...S.votes }, ok, backs, blocks: need.length - backs, lead: S.lead, partner: S.partner };
        S.log.push(`Vote on ${S.players[S.lead].name} + ${S.players[S.partner].name}: ${backs} back, ${need.length - backs} block. ${ok ? 'Approved.' : 'Blocked.'}`);
        S.phase = 'voted';
      }
      return null;
    },
    unvote(S, seat) {
      if (S.phase !== 'vote') return 'Not now';
      delete S.votes[seat];
      return null;
    },
    cont(S, seat) {
      // any player moves the table on from a public screen
      if (S.phase === 'voted') {
        const v = S.voteShown;
        if (v.ok) {
          S.grid = 0;
          S.lastTeam = [S.lead, S.partner];
          S.hand = { four: draw(S, 4), give: null, keep: null };
          S.phase = 'give';
        } else {
          S.grid++;
          if (S.grid >= DEADLOCK) {
            S.grid = 0; S.lastTeam = [];
            const c = draw(S, 1);
            S.partner = null;
            resolveShipment(S, c, true);
            S.discard.push(...c);
          } else nextRound(S);
        }
        return null;
      }
      if (S.phase === 'result') { afterShipment(S); return null; }
      if (S.phase === 'inquired') { afterInquiry(S); return null; }
      if (S.phase === 'fired') { nextRound(S); return null; }
      return 'Not now';
    },
    give(S, seat, idx) {
      if (S.phase !== 'give') return 'Not now';
      if (seat !== S.lead) return 'Only the Lead';
      if (!Array.isArray(idx) || idx.length !== 2 || idx[0] === idx[1] || idx.some((i) => !(i >= 0 && i < 4))) return 'Pick two files';
      const four = S.hand.four;
      S.hand.give = idx.map((i) => four[i]);
      S.hand.keep = [0, 1, 2, 3].filter((i) => !idx.includes(i)).map((i) => four[i]);
      S.plays = {}; S.phase = 'play';
      return null;
    },
    play(S, seat, i) {
      if (S.phase !== 'play') return 'Not now';
      const who = seat === S.lead ? 'lead' : seat === S.partner ? 'partner' : null;
      if (!who) return 'Not on the team';
      if (S.plays[who] != null) return 'Already played';
      if (!(i === 0 || i === 1)) return 'Pick a file';
      S.plays[who] = i;
      if (S.plays.lead != null && S.plays.partner != null) {
        const a = S.hand.keep[S.plays.lead], b = S.hand.give[S.plays.partner];
        const shipped = shuffle(S, [a, b]);
        S.discard.push(...S.hand.four);
        resolveShipment(S, shipped, false);
      }
      return null;
    },
    inq(S, seat, choice) {
      if (S.phase !== 'inquiry') return 'Not now';
      if (S.players[seat].out) return 'Out of the game';
      if (!['lead', 'partner', 'none'].includes(choice)) return 'Pick one';
      S.inq[seat] = choice;
      const need = alive(S);
      if (need.every((i) => S.inq[i] != null)) {
        const c = { lead: 0, partner: 0, none: 0 };
        need.forEach((i) => { c[S.inq[i]]++; });
        let out = 'none';
        if (c.lead > c.partner && c.lead > c.none) out = 'lead';
        else if (c.partner > c.lead && c.partner > c.none) out = 'partner';
        const who = out === 'none' ? null : (out === 'lead' ? S.ship.lead : S.ship.partner);
        if (who != null && !S.players[who].out) {
          S.susp[who] = S.nom + 1 + SUSPEND_FOR;
          S.log.push(`Inquiry: ${S.players[who].name} is suspended for 2 rounds.`);
        } else S.log.push('Inquiry: nobody is suspended.');
        S.inqShown = { counts: c, out, who, votes: { ...S.inq } };
        S.phase = 'inquired';
      }
      return null;
    },
    target(S, seat, p) {
      if (S.phase !== 'power') return 'Not now';
      const pw = S.power;
      if (seat !== pw.by) return 'Only the Lead';
      if (pw.kind === 'peek') return 'Nothing to pick';
      if (pw.target != null) return 'Already picked';
      if (p === seat || !S.players[p] || S.players[p].out) return 'Pick someone else';
      pw.target = p;
      if (pw.kind === 'check') {
        pw.result = isSpy(S.players[p].role) ? 'spy' : 'eng';
        S.checks.push({ by: seat, target: p, side: pw.result });
        S.log.push(`${S.players[seat].name} ran a background check on ${S.players[p].name}.`);
      } else if (pw.kind === 'fire') {
        S.players[p].out = true; S.players[p].why = 'fired';
        S.log.push(`${S.players[seat].name} fired ${S.players[p].name}.`);
        if (S.players[p].role === 'fixer') { endGame(S, 'eng', `${S.players[p].name} was the Fixer! Security walks them out. Engineers win!`); return null; }
        S.phase = 'fired';
      }
      return null;
    },
    powerDone(S, seat) {
      if (S.phase !== 'power') return 'Not now';
      const pw = S.power;
      if (seat !== pw.by) return 'Only the Lead';
      if (pw.kind === 'check' && pw.target == null) return 'Pick someone first';
      if (pw.kind === 'fire') return 'Pick someone first';
      nextRound(S);
      return null;
    },
    remove(S, seat, p) {
      // host removes a player who left an online game
      if (S.phase === 'over' || !S.players[p] || S.players[p].out) return 'Not now';
      S.players[p].out = true; S.players[p].why = 'left';
      S.log.push(`${S.players[p].name} left the game.`);
      if (S.players[p].role === 'fixer') { endGame(S, 'eng', `${S.players[p].name} left, and they were the Fixer. Engineers win by default.`); return null; }
      if (alive(S).length < 3) { endGame(S, 'none', 'Too few players are left to carry on.'); return null; }
      // unblock whatever was waiting on them
      if (S.phase === 'roles') { if (!S.seen.includes(p)) S.seen.push(p); if (S.seen.length >= S.players.length) startRound(S); return null; }
      if ((S.phase === 'give' || S.phase === 'play' || S.phase === 'vote') && (S.lead === p || S.partner === p)) {
        if (S.hand && S.phase !== 'vote') S.discard.push(...S.hand.four);
        S.log.push('The shipment is called off.');
        nextRound(S); return null;
      }
      if (S.phase === 'vote') { delete S.votes[p]; return recount(S); }
      if (S.phase === 'inquiry') { delete S.inq[p]; return recountInq(S); }
      if ((S.phase === 'nominate' && S.lead === p) || (S.phase === 'power' && S.power.by === p)) { nextRound(S); return null; }
      if (S.phase === 'nominate' && S.partner === p) S.partner = null;
      return null;
    },
  };
  function recount(S) {
    const need = alive(S);
    if (need.length && need.every((i) => S.votes[i] != null)) {
      const i = need[0], v = S.votes[i]; delete S.votes[i]; return ACTIONS.vote(S, i, v);
    }
    return null;
  }
  function recountInq(S) {
    const need = alive(S);
    if (need.length && need.every((i) => S.inq[i] != null)) {
      const i = need[0], v = S.inq[i]; delete S.inq[i]; return ACTIONS.inq(S, i, v);
    }
    return null;
  }

  function act(S, seat, name, arg) {
    const f = ACTIONS[name];
    if (!f) return 'Unknown move';
    if (S.phase === 'over' && name !== 'remove') return 'The game is over';
    if (seat !== -1 && !S.players[seat]) return 'No such player';
    return f(S, seat, arg);
  }

  // What one phone may see. seat -1 = the shared table screen (no secrets).
  function viewFor(S, seat) {
    const over = S.phase === 'over';
    const V = {
      n: S.players.length,
      players: S.players.map((p, i) => ({
        name: p.name, av: p.av, out: p.out, why: p.why,
        susp: suspended(S, i) && !p.out,
        role: over ? p.role : null,
      })),
      launches: S.launches, leaks: S.leaks, grid: S.grid, deckLeft: S.deck.length,
      nom: S.nom, lead: S.lead, partner: S.partner, lastTeam: S.lastTeam.slice(),
      phase: S.phase, seen: S.seen.slice(),
      voted: Object.keys(S.votes).map(Number), voteShown: S.voteShown,
      inqd: Object.keys(S.inq).map(Number), inqShown: S.inqShown,
      ship: S.ship && (S.phase === 'result' || S.phase === 'inquiry' || S.phase === 'inquired' || over) ? S.ship : (S.ship ? { ...S.ship, cards: null } : null),
      headline: S.headline,
      power: S.power ? { kind: S.power.kind, by: S.power.by, target: S.power.kind === 'fire' ? S.power.target : (S.power.target != null ? S.power.target : null) } : null,
      played: { lead: S.plays.lead != null, partner: S.plays.partner != null },
      choices: S.phase === 'nominate' ? partnerChoices(S) : [],
      log: S.log.slice(-30),
      winner: S.winner, why: S.why,
      checksPublic: S.checks.map((c) => ({ by: c.by, target: c.target })),
      me: null,
    };
    if (seat >= 0 && S.players[seat]) {
      const p = S.players[seat];
      const me = { seat, role: p.role, knows: knows(S, seat), checks: S.checks.filter((c) => c.by === seat), myVote: S.votes[seat], myInq: S.inq[seat] };
      if (S.phase === 'give' && seat === S.lead) me.four = S.hand.four.slice();
      if (S.phase === 'play' && seat === S.lead) { me.two = S.hand.keep.slice(); me.played = S.plays.lead; }
      if (S.phase === 'play' && seat === S.partner) { me.two = S.hand.give.slice(); me.played = S.plays.partner; }
      if (S.phase === 'power' && seat === S.power.by) { me.power = { ...S.power }; }
      V.me = me;
    }
    return V;
  }

  const api = { newGame, act, viewFor, alive, partnerChoices, knows, isSpy, ROLE_COUNTS, MIN, MAX, WIN, POWERS, DEADLOCK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Mole = api;
})(typeof window !== 'undefined' ? window : globalThis);

// Internal Affairs: game rules. Pure state + actions, no DOM.
// The host (or the one shared phone) keeps the full state; each phone only sees viewFor(S, seat).
(function (root) {
  'use strict';

  const ROLE_COUNTS = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] }; // [engineers, moles] + 1 Fixer
  const MIN = 5, MAX = 10, WIN = 5, DEADLOCK = 3, DECK_CLEAN = 11, DECK_LEAK = 9;
  // Thefts the Spies need in chip sales, by table size. Loyal players always need WIN deliveries.
  // Tuned with test/balance.js: six and eight have the fewest Spies for their size, so they rarely reach five.
  const SPY_WIN = { 5: 5, 6: 3, 7: 5, 8: 4, 9: 5, 10: 5 };
  const SUSPEND_FOR = 2; // missed rounds
  const stories = typeof module !== 'undefined' && module.exports ? require('./afterhours.js') : root.AfterHours;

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

  function newGame(names, seed, opts) {
    opts = opts || {};
    const n = names.length;
    const direct = Boolean(opts.starter || opts.afterHours);
    if (n < MIN || n > MAX) throw new Error('Need 5 to 10 players');
    const S = {
      v: 1, seed: (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) >>> 0, ticks: 0,
      players: names.map((name) => ({ name: String(name).slice(0, 14), role: 'eng', out: false, why: '', mission: null,
        st: { backs: 0, blocks: 0, teams: 0, leakTeams: 0, cleanTeams: 0, leakBacked: 0, inq: 0, susp: 0, leadsOk: 0, clerk: 0 } })),
      deck: [], discard: [],
      launches: 0, leaks: 0, grid: 0,
      nom: 0, lead: 0, partner: null, lastTeam: [], susp: {},
      phase: 'roles', seen: [], votes: {}, voteShown: null,
      hand: null, plays: {}, ship: null, inq: {}, inqShown: null,
      power: null, privateSeen: {}, peeked: null, checks: [],
      log: [], winner: null, why: '', headline: '',
      used: {}, stmt: null, stmtShown: null, scandal: null, awards: null, missionsOn: opts.missions !== false && !direct, starter: !!opts.starter,
    };
    // Keep the saved role and score keys compatible with previous matches.
    if (direct) {
      S.direct = true;
      S.adult = Boolean(opts.afterHours && !opts.starter);
      S.projects = [];
      S.ballots = [];
      S.blocks = 0;
      S.runoff = opts.runoff !== false;
      // Matches saved before 3.1 have none of these and finish under their old rules.
      S.spyWin = opts.spyWin || SPY_WIN[n];
      S.rest = opts.rest !== false;           // nobody from the last order can be picked for the next
      S.secretVotes = opts.secretVotes !== false; // the table sees the count, names come out at the end
      // A separate roll keeps the story independent of the deal and the stream of game actions.
      if (S.adult) S.affair = stories.pickAffair(opts.recentAffairs, rng(S.seed ^ 0x68b1731e)());
    }
    const [e, m] = ROLE_COUNTS[n];
    const roles = [];
    for (let i = 0; i < e; i++) roles.push('eng');
    for (let i = 0; i < m; i++) roles.push('mole');
    roles.push(S.direct ? 'mole' : 'fixer');
    shuffle(S, roles);
    roles.forEach((r, i) => { S.players[i].role = r; });
    if (!S.direct) {
      for (let i = 0; i < DECK_CLEAN; i++) S.deck.push('C');
      for (let i = 0; i < DECK_LEAK; i++) S.deck.push('L');
      shuffle(S, S.deck);
    }
    S.lead = Math.floor(rand(S) * n);
    if (S.missionsOn) { const ms = shuffle(S, MISSIONS.map((m, i) => i)); S.players.forEach((p, i) => { p.mission = ms[i % ms.length]; }); }
    if (direct) {
      // A rejected team leaves the same order pending. Neither price nor chat affects play.
      S.orders = shuffle(S, stories.orders.map((_, i) => i)).slice(0, WIN * 2 - 1);
      S.log.push(`${e} Loyal Employees and ${n - e} Spies. ${WIN} deliveries or ${S.spyWin} thefts wins.`);
    } else S.log.push('The board meets. Somebody in this room is selling chip secrets to China.');
    return S;
  }

  const alive = (S) => S.players.map((p, i) => i).filter((i) => !S.players[i].out);
  const suspended = (S, i) => S.susp[i] != null && S.nom < S.susp[i];
  const spyGoal = (S) => S.spyWin || WIN;
  const COUNT = { 3: 'Three', 4: 'Four', 5: 'Five' };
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
    let list = base.filter((i) => !suspended(S, i) && (S.direct || !S.lastTeam.includes(i)));
    if (!list.length) list = base.filter((i) => !suspended(S, i));
    if (!list.length) list = base;
    const alt = S.alternative;
    const last = S.rest && S.projects.at(-1);
    if (last) {
      // Skip the rest at a depleted table, or when it would leave a runoff with one pair twice.
      const rested = list.filter(i => i !== last.lead && i !== last.partner);
      if (rested.some(i => !(alt && alt.includes(lead) && alt.includes(i)))) list = rested;
    }
    // A runoff needs two distinct pairs. Only one pair can be legal at a depleted table.
    if (alt && list.length > 1 && alt.includes(lead)) list = list.filter(i => !alt.includes(i));
    return list;
  }

  function nextLead(S, from) {
    const n = S.players.length;
    for (let k = 1; k <= n; k++) {
      const i = (from + k) % n;
      if (!S.players[i].out && (S.direct ? !(S.nom + 1 < S.susp[i]) : !suspended(S, i))) return i;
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
    'The new chip ships on time. The stock jumps 6%. Dex takes full credit on stage.',
    'A clean launch. Reviewers call it "suspiciously good". Dex calls it "my vision".',
    'Benchmarks crushed. Dex does a victory lap around the canteen in socks.',
    'Factory yields are up. Nobody touched the secret sauce, not even Dex.',
    'Launch party! The free bubble tea is actually free this time.',
    '{L} and {P} ship a flawless chip. Dex renames it after himself.',
    'The chip passes every test. Dex announces a sequel before lunch.',
    'Clean launch. Dex sends a company-wide email that just says "LEGENDS".',
    'A spotless shipment. Dex tries to ring the stock exchange bell. It is a Saturday.',
    'The new chip runs so cool that Dex uses it to chill his kopi.',
    'Clean launch. Analysts upgrade the stock. Dex upgrades his office chair to a throne.',
    '{L} and {P} deliver early. Dex asks if they can deliver yesterday next time.',
    'A perfect chip. Dex calls it "a moonshot". It is a phone chip.',
    'Clean launch. Dex gives everyone a bonus of one free parking hour.',
    'The chip ships with zero bugs. QA is suspicious and runs the tests again.',
    'Clean launch. Dex films a victory video. It has 14 views, all from Dex.',
    'Shipment clean. Dex promises the board "infinite growth". Finance quietly sighs.',
    'Clean files only. Dex is so proud he tries to hug the server rack.',
    'A smooth launch. Dex announces a company song. Nobody asked for a company song.',
    '{L} and {P} ship clean. Dex forgets their names in the thank-you speech.',
    'The chip is a hit. Dex orders a gold-plated wafer for his desk.',
    'Clean launch. The canteen celebrates with extra chilli. Auntie Mei approves.',
    'Clean shipment. Dex declares a public holiday. HR says he can\'t do that.',
    'The launch goes perfectly. Dex insists it was his idea in the shower.',
    'Clean chip, happy customers. Dex releases a limited-edition company hoodie at S$400.',
    'A clean launch. The stock rises. Dex buys a second, smaller yacht.',
    'Clean launch. Dex gives a 90-minute speech. The chip took 40 minutes to explain.',
    'Shipment clean. Dex high-fives the intern so hard the intern files a report.',
    'A clean launch. Dex calls it "disruptive". It just works normally.',
    'Clean launch. Dex starts a podcast about leadership. Episode 1 is 4 hours long.',
    'Clean files. Dex celebrates by updating his LinkedIn headline to "Visionary".',
    'A clean chip ships. Dex tries to take the whole team out for dinner and forgets his wallet.',
    'The chip ships on time. Dex rings a gong in the lobby. Nobody knows where the gong came from.',
    '{L} and {P} ship clean files. Dex gives them a certificate signed by Dex, about Dex.',
    'Clean launch. Dex declares the chip "carbon neutral" because he turned off one light.',
    'A flawless shipment. Dex orders a cake shaped like the chip. It is mostly icing.',
    'Clean launch. The board sends flowers. Dex keeps them all in his office.',
    'The chip beats every rival. Dex tweets "Too easy" and then gets stuck in the lift.',
    'Clean files. Dex celebrates with a 12-course team lunch that he leaves after course 2.',
    'A clean chip ships. Dex calls an all-hands meeting just to say "Good job, me".',
    'Clean launch. Dex unveils a new logo. It is the old logo, but bigger.',
    '{L} and {P} ship it clean. Dex asks if they would like to be on his podcast. They would not.',
    'The launch goes smoothly. Dex mistakes the success for a sign he should learn the saxophone.',
    'Clean shipment. Customers queue overnight. Dex gives them each a signed photo of his car.',
    'Benchmarks are off the charts. Dex asks IT to make the charts taller.',
    'A clean launch. Dex adds "Chief Genius Officer" to his business card.',
    'Clean chip, no drama. The office plant finally stops looking nervous.',
    'The chip ships. Dex announces free kopi for life. Finance changes it to free kopi on Fridays.',
    'Clean launch. Dex wears sunglasses indoors for the whole week.',
    '{L} and {P} ship a perfect chip. Dex takes them to karaoke and hogs the mic for 3 hours.',
    'A smooth launch. Dex starts calling himself "The Wafer Whisperer".',
    'Clean launch. Analysts are thrilled. Dex frames the analyst report next to his baby photo.',
    'The chip is so fast that Dex\'s emails now arrive before he finishes typing them.',
    'Clean files. Dex celebrates by buying the whole floor a single, shared pizza.',
    'A clean launch. Dex hires a marching band. The neighbours file a noise complaint.',
    'Shipment clean. Dex holds a press conference to announce that he is humble.',
    'Clean launch. Dex unlocks the executive toilet for one day only. Morale soars.',
    'The chip is a hit. Dex names the next one "Dex 2: The Dexening".',
    'Clean launch. The stock hits a record. Dex shouts "to the moon" at a confused pigeon.',
  ];
  const LEAK_LINES = [
    'Chip blueprints turn up on a USB stick bound for China.',
    'A "printer repair man" walks out with the wafer recipe. It is on its way to China.',
    'Design files are found inside a shipment of mooncakes headed to China.',
    'A copy of the chip plans is emailed to China as "holiday photos".',
    'Someone faxed the whole roadmap to China. Who still owns a fax?',
    'The chip design leaks to China. Dex blames the office plant.',
    'Secret files reach China in a bubble tea delivery bag. The pearls were a cover.',
    'A leak! The blueprints were hidden in Dex\'s "World\'s Best CEO" mug, which he left at the airport.',
    'Chip plans reach China. Dex holds a press conference to say he is "deeply unbothered".',
    'Designs leak to China via a very long WhatsApp voice note.',
    'A leak to China. The files were zipped, password "password123". Dex picked it.',
    'The roadmap reaches China inside a karaoke song list. Track 7 is the wafer recipe.',
    '{L} and {P} ship a leak. Dex asks whether China at least said thank you.',
    'Leak! The chip plans were printed on the back of the canteen menu.',
    'Chip secrets reach China. Dex tells investors it is "free marketing".',
    'Blueprints leak via a drone disguised as a durian. Security did not check the durian.',
    'A leak to China. Dex responds by changing his own laptop wallpaper. Problem solved, he says.',
    'Secrets leak inside a stack of Dex\'s autographed headshots. Nobody wanted the headshots.',
    'The chip design reaches China on a shared Google Drive link set to "anyone with the link".',
    'Leak! The files were taped under a table at the company dinner and dance.',
    'Chip plans reach China. Dex announces a task force made up entirely of himself.',
    '{L} and {P} ship a leaky file. The board demands answers. Dex demands lunch.',
    'A leak to China. The files went out in an "out of office" auto-reply.',
    'Designs leak to China in a box of pineapple tarts. Auntie Mei is furious about the tarts.',
    'Secrets reach China. Dex tells the press the leak was "a beta test of transparency".',
    'A leak! Someone screen-shared the chip plans on a public livestream. It had 3 viewers. One was China.',
    'Chip secrets go to China. Dex hires a crisis consultant, who is also his cousin.',
    'Leak! The wafer recipe was hidden in a crossword in the company newsletter.',
    'A leak to China. Dex says it is fine because he "never reads emails anyway".',
    'Blueprints reach China in the claw of a claw machine. Somebody won big.',
    'Leak! The chip plans were in the "Lost and Found" box for three weeks.',
    'Chip designs leak to China. Dex changes the company motto to "Trust Nobody (Except Dex)".',
    'Chip plans reach China folded into a paper aeroplane. It flew further than expected.',
    'A leak! The blueprints were saved as the lock-screen wallpaper on the office TV.',
    'Design files go to China inside a pack of nasi lemak. The sambal was not part of the plan.',
    '{L} and {P} ship a leak. Dex suggests a team-building retreat to "heal".',
    'Secrets reach China. Dex\'s response is a 3-word memo: "Not my fault".',
    'Leak! The chip recipe was hidden in the lyrics of the company anthem.',
    'Blueprints reach China on a smartwatch that was set to "share everything".',
    'A leak to China. The files rode out in a shipment of novelty stress balls.',
    'Chip designs reach China in a group chat called "Weekend Hiking Kakis".',
    'Leak! The roadmap was printed on the gift-wrap for the office Secret Santa.',
    'Secrets go to China. Dex blames Mercury being in retrograde.',
    'A leak! The files were in a QR code on a durian stall\'s menu board.',
    '{L} and {P} ship a leaky file. Dex asks whether "leaky" is a good thing now.',
    'Chip plans reach China in a robot vacuum that got lost on purpose.',
    'A leak to China. The password was Dex\'s birthday. Everyone knows Dex\'s birthday.',
    'Design files leak via a very suspicious "pen pal" programme run by the canteen.',
    'Leak! The blueprints were embroidered onto the company\'s new batch of tote bags.',
    'Secrets reach China in a hamper of bird\'s nest drinks. Very healthy, very illegal.',
    'A leak to China. Dex announces a ban on USB sticks, then loses his own USB stick.',
    'Chip plans go to China tucked inside a jumbo red packet. Nobody opens a red packet at work.',
    'Leak! The wafer recipe was the answer to the office pub quiz. China won the pub quiz.',
    'Blueprints reach China via a carrier pigeon wearing a tiny lanyard.',
    'A leak! Someone uploaded the chip plans as a "study guide" on a homework website.',
    'Secrets reach China. Dex orders new locks for every door, except the one that was open.',
    'Chip designs reach China inside a cardboard cut-out of Dex. Fitting, says the board.',
    'A leak to China. Dex tries to fix it by turning the whole company off and on again.',
    '{L} and {P} ship a leak. Senator Hoot schedules a hearing and cancels his holiday.',
  ];
  const SCANDALS = [
    ['Dex replied-all to 40,000 staff with a voice note of himself singing karaoke.', '{X}, give a heartfelt 15-second apology on Dex\'s behalf.'],
    ['Dex tried to expense a superyacht as a "floating team-building venue".', '{X}, explain to the board why the yacht was essential to the business.'],
    ['Dex announced a chip that doesn\'t exist yet, live on TV, with a price.', 'This round, the Lead must explain out loud why their Partner pick is "aligned with the vision".'],
    ['Dex gave his personal hairstylist a company badge and stock options.', '{X}, name who you\'d trust least with the company credit card, and say why.'],
    ['A group chat leaks: Dex called the board "my unpaid interns".', '{X}, become Dex\'s spokesperson and answer one question from the table in character.'],
    ['Dex fired the security team for "negative energy", then rehired them as consultants at double pay.', 'On three, everyone points at their top spy suspect. {X} explains the result.'],
    ['Dex posted the factory wifi password on social media "for transparency".', '{X}, accuse someone dramatically. They get 10 seconds to reply.'],
    ['Dex skipped the earnings call to judge a durian-eating contest.', '{X}, give a 15-second earnings update using only buzzwords.'],
    ['Dex gave the annual keynote entirely in Comic Sans.', '{X}, defend the person you trust most, then decide if you really mean it.'],
    ['Dex made the company mascot a board director with full voting rights.', 'Before the vote, {X} must say which player is "most likely to be the mascot\'s puppet".'],
    ['Dex spent the R&D budget on a statue of himself for the lobby.', '{X}, propose a new company rule. The table votes on it for fun.'],
    ['Dex locked himself out of his office and told the press the Spies did it.', '{X}, name two players you\'d never put on a team together, and say why.'],
    ['Dex launched a coin named DexCoin. It is already worth less than a kopi.', '{X}, pitch DexCoin to the table in 15 seconds. Zero laughing allowed.'],
    ['Dex hired a life coach for his golden retriever and billed it to HR.', '{X}, reveal one thing you noticed this game that nobody has mentioned yet.'],
  ];
  const MISSIONS = [
    { id: 'boot', name: 'Corporate Bootlicker', text: 'Defend Dex out loud three times during the game.' },
    { id: 'linked', name: 'LinkedIn Influencer', text: 'Say "synergy", "alignment" and "thought leadership" in the discussion.' },
    { id: 'manager', name: 'Useless Middle Manager', text: 'Get the table to "take it offline" or delay a decision.' },
    { id: 'taichi', name: 'Taichi Master', text: 'Push a suspicion off yourself and onto someone else.' },
    { id: 'politician', name: 'Office Politician', text: 'Defend someone publicly, then vote against them later.' },
    { id: 'consultant', name: 'Management Consultant', text: 'Explain something obvious using a made-up framework.' },
    { id: 'future', name: 'Future CEO', text: 'Be Lead on 2 teams that get approved.', track: true },
    { id: 'yes', name: 'Yes Man', text: 'Back every team you vote on (at least 3 votes).', track: true },
    { id: 'hr', name: 'HR Nightmare', text: 'End up on 2 teams that face an inquiry.', track: true },
    { id: 'gate', name: 'Gatekeeper', text: 'Block at least 4 teams.', track: true },
  ];
  const STMTS = ['CC', 'CL', 'LL'];
  const STMT_TXT = { CC: '2 clean files', CL: '1 clean and 1 leaky file', LL: '2 leaky files' };
  const pick = (S, arr) => arr[Math.floor(rand(S) * arr.length)];
  // pick without repeating within one game
  function fresh(S, key, arr) {
    const used = S.used[key] || (S.used[key] = []);
    let free = arr.map((x, i) => i).filter((i) => !used.includes(i));
    if (!free.length) { used.length = 0; free = arr.map((x, i) => i); }
    const i = free[Math.floor(rand(S) * free.length)];
    used.push(i);
    return i;
  }
  const fill = (S, t, L, P, X) => t.replace(/\{L\}/g, L != null ? S.players[L].name : 'The team').replace(/\{P\}/g, P != null ? S.players[P].name : 'friend').replace(/\{X\}/g, X != null ? S.players[X].name : 'Someone');

  function endGame(S, winner, why) {
    S.winner = winner; S.why = why; S.phase = 'over';
    S.log.push(why);
    S.awards = S.direct ? salesReview(S) : review(S);
  }
  function salesReview(S) {
    const awards = [];
    const best = (score, title, line) => {
      const eligible = S.players.map((p, i) => ({ i, value: score(p, i) }))
        .filter(x => x.value > 0 && !awards.some(a => a.p === x.i))
        .sort((a,b) => b.value - a.value);
      if (eligible.length) awards.push({ p: eligible[0].i, title, line: line(eligible[0].value) });
    };
    const times=n=>n===1?'once':n===2?'twice':n+' times';
    best((p,i) => p.role==='mole' ? S.projects.filter((r,j)=>r.saboteurs.includes(i) && S.projects.slice(0,j).some(x=>x.kind==='clean' && [x.lead,x.partner].includes(i))).length : 0,
      'Excellent references', n=>`Helped deliver, then left ${n} shipment${n===1?'':'s'} off the books.`);
    best(p => p.role==='eng' && p.st.leakBacked>=2 ? p.st.leakBacked : 0, 'A vote of confidence',
      n=>`Backed ${n} shipments that went missing.`);
    best(p => p.role==='eng' ? p.st.susp : 0, 'Cleared on appeal',
      n=>`Suspended ${times(n)}. Loyal all along.`);
    best(p => p.st.cleanTeams>=2 ? p.st.cleanTeams : 0, 'On the record',
      n=>`Delivered ${n} orders. Dex signed the thank-you card.`);
    return awards.slice(0,3);
  }

  function missionDone(S, p) {
    const m = MISSIONS[p.mission]; if (!m || !m.track) return null;
    const st = p.st;
    if (m.id === 'future') return st.leadsOk >= 2;
    if (m.id === 'yes') return st.backs >= 3 && st.blocks === 0;
    if (m.id === 'hr') return st.inq >= 2;
    if (m.id === 'gate') return st.blocks >= 4;
    return null;
  }
  // The end-of-game performance review: funny awards from what people actually did.
  function review(S) {
    const P = S.players.map((p, i) => ({ i, p, st: p.st }));
    const out = [], used = new Set();
    const best = (score, min) => {
      const c = shuffle(S, P.filter((x) => !used.has(x.i))).map((x) => ({ x, s: score(x) })).filter((y) => y.s >= min);
      c.sort((u, w) => w.s - u.s);
      return c.length ? c[0].x : null;
    };
    const add = (x, title, line) => { if (!x) return; used.add(x.i); out.push({ p: x.i, title, line }); };
    const spyTeams = best((x) => (isSpy(x.p.role) ? x.st.leakTeams : -1), 1);
    add(spyTeams, 'Outstanding Achievement in Betrayal', `On ${spyTeams && spyTeams.st.leakTeams} leaky shipment${spyTeams && spyTeams.st.leakTeams > 1 ? 's' : ''} while demanding "more transparency".`);
    const eom = best((x) => x.st.leakBacked, 2);
    add(eom, 'Employee of the Month', `Backed ${eom && eom.st.leakBacked} teams that went on to leak to China. Very supportive.`);
    const blocker = best((x) => x.st.blocks, 3);
    add(blocker, 'Most Politically Dangerous', `Blocked ${blocker && blocker.st.blocks} teams. Somehow still employed.`);
    const hr = best((x) => x.st.susp * 2 + x.st.inq, 2);
    add(hr, 'HR\'s Most Frequent Visitor', `Faced ${hr && hr.st.inq} inquir${hr && hr.st.inq === 1 ? 'y' : 'ies'}. HR has a chair with their name on it.`);
    const work = best((x) => (x.p.role === 'eng' ? x.st.cleanTeams : -1), 2);
    add(work, 'Actually Did Their Job', `Shipped ${work && work.st.cleanTeams} clean chips. Dex took credit for all of them.`);
    const ghost = P.filter((x) => !used.has(x.i) && x.st.teams === 0 && !x.p.out);
    if (ghost.length) add(ghost[Math.floor(rand(S) * ghost.length)], 'Corporate Survivor', 'Never shipped a single file. Kept full salary and benefits.');
    if (!S.night) out.push({ p: -1, title: stories.ceo + ', CEO', line: S.winner === 'spy' ? 'Now "on sabbatical". Has asked HR if the yacht counts as a home office.' : 'Gave himself a bonus for "personally stopping the spies". Was at a durian contest.' });
    return out;
  }

  function checkTracks(S) {
    if (S.launches >= WIN) { endGame(S, 'eng', 'Five clean launches. The company is safe and the spies are out of a job. Loyal Employees win!'); return true; }
    if (S.leaks >= WIN) { endGame(S, 'spy', 'Five chip secrets reached China. The CEO is hauled in front of Senator Hoot\'s Congress committee and loses everything. Spies win!'); return true; }
    return false;
  }

  function startRound(S) {
    S.nom++;
    if (S.direct) S.ship = null;
    S.partner = null; S.votes = {}; S.voteShown = null; S.hand = null; S.plays = {}; S.inq = {}; S.inqShown = null;
    S.power = null; S.privateSeen = {}; S.peeked = null; S.stmt = null; S.stmtShown = null; S.scandal = null; S.mail = null;
    if (S.night && [1, 3, 5].includes(S.nom)) {
      const chapter = (S.nom + 1) / 2;
      const [dex, reply] = stories.threads[S.night.story][chapter];
      S.night.feed.push({ round: S.nom, dex, reply });
    }
    if (!S.night && !S.direct && !S.starter && S.nom >= 3 && S.nom % 3 === 0) {
      const k = fresh(S, 'scandal', SCANDALS);
      const al = alive(S);
      const x = al[Math.floor(rand(S) * al.length)];
      S.scandal = { text: SCANDALS[k][0], prompt: fill(S, SCANDALS[k][1], null, null, x), who: x };
      S.log.push('CEO scandal: ' + SCANDALS[k][0]);
    }
    S.phase = 'nominate';
  }

  function afterShipment(S) {
    // called when the result screen is dismissed
    const sh = S.ship;
    if (sh.kind === 'leak' && !sh.deadline) {
      S.stmt = {}; S.stmtShown = null; S.inq = {}; S.inqShown = null; S.phase = S.direct ? 'inquiry' : 'hr';
      [sh.lead, sh.partner].forEach((i) => { S.players[i].st.inq++; });
      return;
    }
    afterInquiry(S);
  }
  function afterInquiry(S) {
    if (S.direct) { nextRound(S); return; }
    const sh = S.ship;
    if (!sh.deadline) {
      const track = sh.kind === 'clean' ? 'launch' : 'leak';
      const mark = sh.kind === 'clean' ? S.launches : S.leaks;
      const pw = POWERS[track][mark];
      let by = null;
      if (pw) {
        if (!S.players[sh.lead].out && !suspended(S, sh.lead)) by = sh.lead;
        else if (sh.partner != null && !S.players[sh.partner].out && !suspended(S, sh.partner)) {
          by = sh.partner;
          S.log.push(`${S.players[sh.lead].name} is suspended, so ${S.players[by].name} takes the power instead.`);
        } else S.log.push('Both of the team are suspended, so the power is lost in the scandal.');
      }
      if (pw && by != null) {
        S.power = { kind: pw, by, target: null, result: null };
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
    S.lead = nextLead(S, S.turnLead ?? S.lead);
    delete S.turnLead;
    startRound(S);
  }

  // Use the same order for the results, the inquiry and the final reveal.
  function orderFor(S, index) {
    const id = S.orders ? S.orders[index] : index; // earlier Starter saves
    return stories.orders[id];
  }
  function activeOrder(S) {
    const done = ['result', 'inquiry', 'inquired', 'over'].includes(S.phase);
    return orderFor(S, Math.max(0, S.projects.length - (done ? 1 : 0)));
  }

  // Only the pair and the destination are public. Two Spies can steal a batch only once.
  // Name a witness using only public votes, handling history and previous questions.
  function chooseWitness(S) {
    const prior=S.projects.filter(r=>r.kind==='leak');
    if (prior.some(r=>[S.lead,S.partner].some(i=>r.lead===i || r.partner===i))) return undefined;
    // With secret votes the witness is any bystander, so being asked gives nothing away.
    const pool = alive(S).filter(i=>i!==S.lead && i!==S.partner && (S.secretVotes || S.votes[i]));
    const bot = i=>Number(S.botMode ? i!==0 : !!S.players[i].bot);
    const asked = i=>prior.filter(r=>r.witness===i).length;
    const distance = i=>(i-S.lead+S.players.length)%S.players.length;
    return pool.sort((a,b)=>bot(a)-bot(b) || asked(a)-asked(b) ||
      S.players[a].st.teams-S.players[b].st.teams || distance(a)-distance(b))[0];
  }


  function resolveProject(S) {
    const { lead, partner } = S;
    const saboteurs = [S.plays.lead ? lead : null, S.plays.partner ? partner : null].filter(i => i != null);
    const leak = saboteurs.length > 0;
    const kind = leak ? 'leak' : 'clean';
    const order = orderFor(S, S.projects.length);
    const pool = S.adult ? stories.afterDark : stories.banter;
    const chat = fresh(S, 'sale-' + kind, pool[kind]);
    S.projects.push({ round: S.nom, lead, partner, kind, chat, saboteurs, witness: leak ? chooseWitness(S) : undefined });
    S.ship = { lead, partner, kind };
    if (leak) S.leaks++; else S.launches++;
    for (const i of [lead, partner]) {
      const st = S.players[i].st;
      st.teams++;
      if (leak) st.leakTeams++; else st.cleanTeams++;
    }
    if (leak) for (const i of alive(S)) if (S.votes[i]) S.players[i].st.leakBacked++;
    S.log.push(`Round ${S.nom} · ${S.players[lead].name} + ${S.players[partner].name} · ${order.customer} · ${leak ? 'Stolen' : 'Delivered'}`);
    S.phase = 'result';
    if (S.launches >= WIN) endGame(S, 'eng', 'Five customers got their chips. The Spies are out of a job.');
    else if (S.leaks >= spyGoal(S)) endGame(S, 'spy', COUNT[spyGoal(S)] + ' shipments smuggled to China. HR is going to need a bigger meeting room.');
  }

  function resolveShipment(S, cards, deadline) {
    const leaky = cards.filter((c) => c === 'L').length;
    const kind = leaky ? 'leak' : 'clean';
    const before = S.leaks;
    S.ship = { cards: cards.slice(), kind, leaky, deadline: !!deadline, lead: S.lead, partner: S.partner };
    const L = deadline ? null : S.lead, P = deadline ? null : S.partner;
    if (kind === 'clean') { S.launches++; S.headline = fill(S, CLEAN_LINES[fresh(S, 'c', CLEAN_LINES)], L, P); }
    else { S.leaks++; S.headline = fill(S, LEAK_LINES[fresh(S, 'l', LEAK_LINES)], L, P); }
    if (S.night) {
      S.headline = stories.incidents[fresh(S, 'gossip', stories.incidents)];
      S.night.feed.push({ round: S.nom, headline: S.headline, kind });
    }
    if (!deadline) {
      [S.lead, S.partner].forEach((i) => { const st = S.players[i].st; st.teams++; if (kind === 'leak') st.leakTeams++; else st.cleanTeams++; });
      if (kind === 'leak' && S.voteShown) Object.keys(S.voteShown.votes).forEach((i) => { if (S.voteShown.votes[i]) S.players[i].st.leakBacked++; });
    }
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

  // Mailroom: idle players who saw the 4 files arrive and know how many were leaky.
  function startMail(S) {
    const team = [S.lead, S.partner];
    const pool = alive(S).filter((i) => !team.includes(i));
    const want = S.players.length >= 8 ? 2 : 1;
    const ranked = pool.map((i) => ({ i, k: S.players[i].st.teams + S.players[i].st.clerk + rand(S) * 0.9 })).sort((a, b) => a.k - b.k);
    const clerks = ranked.slice(0, want).map((x) => x.i).sort((a, b) => a - b);
    if (!clerks.length) { S.phase = 'give'; return; }
    clerks.forEach((i) => { S.players[i].st.clerk++; });
    S.mail = { clerks, count: S.hand.four.filter((c) => c === 'L').length, seen: [] };
    S.log.push(`Mailroom: ${clerks.map((i) => S.players[i].name).join(' and ')} saw the 4 files arrive.`);
    S.phase = 'mail';
  }
  function mailCheck(S) {
    if (S.phase !== 'mail') return null;
    if (S.mail.clerks.every((i) => S.mail.seen.includes(i) || S.players[i].out)) S.phase = 'give';
    return null;
  }
  // Fired players still vote in HR inquiries. Only players who left are skipped.
  function inquirers(S) { return S.players.map((p, i) => i).filter((i) => S.players[i].why !== 'left'); }

  // Only expose the two files passed, never the individual shipping decisions.
  // Phones see who is done but never the ballots or their weighted totals.
  function countReceipts(S) {
    const r = S.night.receipt, eligible = inquirers(S);
    if (!eligible.every(i => r.ballots[i] != null)) return null;
    r.open = eligible.reduce((sum, i) =>
      sum + (i === S.night.date ? 3 : 1) * (r.ballots[i] ? 1 : -1), 0) > 0;
    S.log.push(r.open ? 'Dex’s chat went public. The handoff was ' + STMT_TXT[r.files] + '.' : 'The table buried Dex’s chat. His ex still has a copy.');
    S.phase = 'inquiry';
    return null;
  }

  function nightView(S, over) {
    const n = S.night, r = n.receipt, thread = stories.threads[n.story];
    const v = { title: thread[0], feed: n.feed };
    if (r) {
      v.receipt = { round: r.round, open: r.open, done: Object.keys(r.ballots).map(Number),
        eligible: inquirers(S), lead: r.lead, partner: r.partner };
      if (r.open || over) v.receipt.files = r.files;
    }
    if (over || (r && r.open)) v.date = n.date;
    if (over) { v.ex = n.ex; v.lastWord = thread[4]; }
    return v;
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
        const alt = S.direct && S.alternative;
        let swapped = false;
        if (alt && need.filter(i => !S.votes[i]).length > need.length / 2) {
          // After the runoff store each ballot relative to the winning pair.
          S.turnLead = S.lead;
          [S.lead, S.partner] = alt;
          need.forEach(i => { S.votes[i] = !S.votes[i]; });
          swapped = true;
        }
        const backs = need.filter((i) => S.votes[i]).length;
        const ok = !!alt || backs > need.length - backs;
        S.voteShown = { votes: { ...S.votes }, ok, backs, blocks: need.length - backs, lead: S.lead, partner: S.partner };
        if (S.direct) {
          if (alt) {
            S.voteShown.final = true;
            S.voteShown.swapped = swapped;
            delete S.alternative;
          }
          (S.ballots ||= []).push({ ...S.voteShown, round: S.nom, order: S.projects.length + 1 });
        }
        need.forEach((i) => { if (S.votes[i]) S.players[i].st.backs++; else S.players[i].st.blocks++; });
        if (ok) S.players[S.lead].st.leadsOk++;
        const who = (yes) => need.filter((i) => !!S.votes[i] === yes).map((i) => S.players[i].name).join(', ') || 'nobody';
        S.log.push(`Vote on ${S.players[S.lead].name} + ${S.players[S.partner].name}: ${ok ? 'approved' : 'blocked'}${S.secretVotes ? ` ${backs}–${need.length - backs}.` : `. Back: ${who(true)}. Block: ${who(false)}.`}`);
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
        if (S.direct) {
          if (v.ok) {
            S.phase = 'play';
            S.blocks = 0;
          } else {
            S.blocks = (S.blocks || 0) + 1;
            if (S.runoff && S.blocks >= 2) S.alternative = [S.lead, S.partner];
            nextRound(S);
          }
          return null;
        }
        if (v.ok) {
          S.grid = 0;
          S.lastTeam = [S.lead, S.partner];
          S.hand = { four: draw(S, 4), give: null, keep: null };
          if (S.starter) S.phase = 'give'; else startMail(S);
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
    mailSeen(S, seat) {
      if (S.phase !== 'mail') return 'Not now';
      if (!S.mail.clerks.includes(seat)) return 'Only the mailroom';
      if (!S.mail.seen.includes(seat)) S.mail.seen.push(seat);
      return mailCheck(S);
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
      if (S.direct) {
        if (i !== 0 && i !== 1) return 'Choose a destination';
        if (i && S.players[seat].role !== 'mole') return 'Only Spies can smuggle chips';
        S.plays[who] = i;
        if (S.plays.lead != null && S.plays.partner != null) resolveProject(S);
        return null;
      }
      if (!(i === 0 || i === 1)) return 'Pick a file';
      const two = who === 'lead' ? S.hand.keep : S.hand.give;
      if (S.players[seat].role === 'eng' && two[i] === 'L' && two.includes('C')) return 'Loyal Employees must ship a clean file when they have one';
      S.plays[who] = i;
      if (S.plays.lead != null && S.plays.partner != null) {
        const a = S.hand.keep[S.plays.lead], b = S.hand.give[S.plays.partner];
        const shipped = shuffle(S, [a, b]);
        S.discard.push(...S.hand.four);
        resolveShipment(S, shipped, false);
      }
      return null;
    },
    stmt(S, seat, c) {
      if (S.phase !== 'hr') return 'Not now';
      const sh = S.ship;
      const who = seat === sh.lead ? 'lead' : seat === sh.partner ? 'partner' : null;
      if (!who) return 'Only the team gives a statement';
      if (S.stmt[who] != null) return 'Already given';
      if (!STMTS.includes(c)) return 'Pick one';
      S.stmt[who] = c;
      return stmtCheck(S);
    },
    release(S, seat, publish) {
      if (S.phase !== 'receipt' || !inquirers(S).includes(seat)) return 'Not your ballot';
      const r = S.night.receipt;
      if (typeof publish !== 'boolean' || r.ballots[seat] != null) return 'Invalid ballot';
      r.ballots[seat] = publish;
      return countReceipts(S);
    },
    inq(S, seat, choice) {
      if (S.phase !== 'inquiry') return 'Not now';
      if (S.players[seat].why === 'left') return 'Out of the game';
      if (!['lead', 'partner', 'none'].includes(choice)) return 'Pick one';
      S.inq[seat] = choice;
      const need = inquirers(S);
      if (need.every((i) => S.inq[i] != null)) {
        const c = { lead: 0, partner: 0, none: 0 };
        need.forEach((i) => { c[S.inq[i]]++; });
        let out = 'none';
        if (c.lead > c.partner && c.lead > c.none) out = 'lead';
        else if (c.partner > c.lead && c.partner > c.none) out = 'partner';
        const who = out === 'none' ? null : (out === 'lead' ? S.ship.lead : S.ship.partner);
        if (who != null && !S.players[who].out) {
          S.susp[who] = S.nom + 1 + SUSPEND_FOR; S.players[who].st.susp++;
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
        if (S.players[p].role === 'fixer') { endGame(S, 'eng', `${S.players[p].name} was the Fixer! Security walks them out. Loyal Employees win!`); return null; }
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
      if (S.phase === 'over' || !S.players[p] || S.players[p].why === 'left') return 'Not now';
      if (S.players[p].out) {
        // a fired player leaves: they only had an inquiry vote
        S.players[p].why = 'left';
        S.log.push(`${S.players[p].name} left the game.`);
        if (S.phase === 'receipt') return countReceipts(S);
        if (S.phase === 'inquiry') { delete S.inq[p]; return recountInq(S); }
        return null;
      }
      S.players[p].out = true; S.players[p].why = 'left';
      S.log.push(`${S.players[p].name} left the game.`);
      if (S.players[p].role === 'fixer') { endGame(S, 'eng', `${S.players[p].name} left, and they were the Fixer. Loyal Employees win by default.`); return null; }
      if (alive(S).length < 3) { endGame(S, 'none', 'Too few players are left to carry on.'); return null; }
      if (S.direct) {
        const remaining = alive(S);
        if (!remaining.some(i => isSpy(S.players[i].role))) { endGame(S, 'eng', 'All the Spies have left.'); return null; }
        if (remaining.every(i => isSpy(S.players[i].role))) { endGame(S, 'spy', 'All the Loyal Employees have left.'); return null; }
        if (S.alternative?.includes(p) || (S.alternative && [S.lead, S.partner].includes(p))) {
          delete S.alternative;
          S.blocks = 0;
          if (S.phase === 'vote') { nextRound(S); return null; }
        }
        if (S.phase === 'voted' && [S.lead, S.partner].includes(p)) { S.blocks = 0; nextRound(S); return null; }
        if (S.phase === 'roles' && S.lead === p) S.lead = nextLead(S, p);
        // Keep a pair available when departures leave a very small table.
        if (remaining.filter(i => !suspended(S, i)).length < 2) {
          const first = remaining.filter(i => suspended(S, i)).sort((a,b) => S.susp[a] - S.susp[b])[0];
          delete S.susp[first];
        }
      }
      // unblock whatever was waiting on them
      if (S.phase === 'roles') { if (!S.seen.includes(p)) S.seen.push(p); if (S.seen.length >= S.players.length) startRound(S); return null; }
      if ((S.phase === 'mail' || S.phase === 'give' || S.phase === 'play' || S.phase === 'vote') && (S.lead === p || S.partner === p)) {
        if (S.hand && S.phase !== 'vote') S.discard.push(...S.hand.four);
        S.log.push('The shipment is called off.');
        nextRound(S); return null;
      }
      if (S.phase === 'vote') { delete S.votes[p]; return recount(S); }
      if (S.phase === 'receipt') return countReceipts(S);
      if (S.phase === 'mail') return mailCheck(S);
      if (S.phase === 'inquiry') { delete S.inq[p]; return recountInq(S); }
      if (S.phase === 'hr') return stmtCheck(S);
      if ((S.phase === 'nominate' && S.lead === p) || (S.phase === 'power' && S.power.by === p)) { nextRound(S); return null; }
      if (S.phase === 'nominate' && S.partner === p) S.partner = null;
      return null;
    },
  };
  function stmtCheck(S) {
    const sh = S.ship;
    const gone = (i) => S.players[i].out;
    if ((S.stmt.lead != null || gone(sh.lead)) && (S.stmt.partner != null || gone(sh.partner))) {
      const a = S.stmt.lead, b = S.stmt.partner;
      S.stmtShown = { lead: a || null, partner: b || null, match: a != null && a === b };
      const say = (c) => STMT_TXT[c] || 'no statement';
      S.log.push(`HR statements: ${S.players[sh.lead].name} says they passed ${say(a)}; ${S.players[sh.partner].name} says they got ${say(b)}.`);
      S.phase = 'inquiry'; S.inq = {}; S.inqShown = null;
      if (S.night && !S.night.receipt) {
        S.night.receipt = { round: S.nom, lead: sh.lead, partner: sh.partner,
          ballots: {}, open: null, files: S.hand.give.slice().sort().join('') };
        S.phase = 'receipt';
      }
    }
    return null;
  }
  function recount(S) {
    const need = alive(S);
    if (need.length && need.every((i) => S.votes[i] != null)) {
      const i = need[0], v = S.votes[i]; delete S.votes[i]; return ACTIONS.vote(S, i, v);
    }
    return null;
  }
  function recountInq(S) {
    const need = inquirers(S);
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
    // Names stay off every phone until the game is over. The counts are always public.
    const hush = (b) => b && S.secretVotes && !over ? { ...b, votes: {} } : b;
    const V = {
      n: S.players.length,
      players: S.players.map((p, i) => ({
        name: p.name, av: p.av, out: p.out, why: p.why, bot: !!p.bot,
        susp: suspended(S, i) && !p.out,
        returns: suspended(S,i) && !p.out ? S.susp[i] : null,
        role: over ? p.role : null,
      })),
      launches: S.launches, leaks: S.leaks, grid: S.grid, deckLeft: S.deck.length,
      nom: S.nom, lead: S.lead, partner: S.partner, lastTeam: S.lastTeam.slice(),
      phase: S.phase, seen: S.seen.slice(),
      voted: Object.keys(S.votes).map(Number), voteShown: hush(S.voteShown),
      inqd: Object.keys(S.inq).map(Number), inqShown: hush(S.inqShown),
      ship: S.ship && (S.phase === 'result' || S.phase === 'hr' || S.phase === 'receipt' || S.phase === 'inquiry' || S.phase === 'inquired' || over) ? S.ship : (S.ship ? { ...S.ship, cards: null } : null),
      headline: S.headline,
      power: S.power ? { kind: S.power.kind, by: S.power.by, target: S.power.kind === 'fire' ? S.power.target : (S.power.target != null ? S.power.target : null) } : null,
      played: { lead: S.plays.lead != null, partner: S.plays.partner != null },
      choices: S.phase === 'nominate' ? partnerChoices(S) : [],
      log: S.log.slice(-30),
      winner: S.winner, why: S.why,
      checksPublic: S.checks.map((c) => ({ by: c.by, target: c.target })),
      scandal: S.scandal,
      night: S.night ? nightView(S, over) : null,
      starter: !!S.starter,
      direct: !!S.direct,
      ballots: S.ballots?.map(hush) || [], secretVotes: !!S.secretVotes,
      spyWin: spyGoal(S), rest: !!S.rest, resting: S.rest && S.projects.length ? [S.projects.at(-1).lead, S.projects.at(-1).partner] : [], blocks: S.blocks || 0,
      alternative: S.alternative?.slice(), runoff: !!S.runoff,
      adult: !!S.adult,
      // Only completed shipments release messages. Neither the script ID nor future replies are sent.
      gossip: S.adult && stories.affairs[S.affair]
        ? stories.affairs[S.affair].scenes.slice(0, stories.beats(S.projects, over, spyGoal(S)))
        : undefined,
      order: S.direct ? activeOrder(S) : undefined,
      projects: S.direct ? S.projects.map(({ round, lead, partner, kind, chat, saboteurs, witness }, index) =>
        ({ round, lead, partner, kind, chat, ...(witness!=null?{witness}:{}), order: orderFor(S, index),
           ...(over ? { saboteurs: saboteurs.slice() } : {}) })) : undefined,
      stmtDone: S.stmt ? { lead: S.stmt.lead != null, partner: S.stmt.partner != null } : null,
      stmtShown: S.stmtShown,
      mail: S.mail ? { clerks: S.mail.clerks.slice(), seen: S.mail.seen.slice() } : null,
      fresh: S.players.map((p) => p.st.teams === 0),
      awards: over ? S.awards : null,
      missions: over ? S.players.map((p) => (p.mission != null ? { ...MISSIONS[p.mission], done: missionDone(S, p) } : null)) : null,
      me: null,
    };
    if (seat >= 0 && S.players[seat]) {
      const p = S.players[seat];
      const me = { seat, role: p.role, knows: knows(S, seat), checks: S.checks.filter((c) => c.by === seat), myVote: S.votes[seat], myInq: S.inq[seat] };
      if (S.phase === 'give' && seat === S.lead) me.four = S.hand.four.slice();
      if (S.direct && (seat === S.lead || seat === S.partner)) {
        me.played = seat === S.lead ? S.plays.lead : S.plays.partner;
      } else if (S.phase === 'play') {
        if (seat === S.lead) { me.two = S.hand.keep.slice(); me.played = S.plays.lead; }
        if (seat === S.partner) { me.two = S.hand.give.slice(); me.played = S.plays.partner; }
      }
      if (S.phase === 'power' && seat === S.power.by) { me.power = { ...S.power }; }
      if (S.phase === 'hr' && S.stmt) { if (seat === S.ship.lead) me.myStmt = S.stmt.lead; if (seat === S.ship.partner) me.myStmt = S.stmt.partner; }
      if (S.mail && S.mail.clerks.includes(seat)) me.mailCount = S.mail.count;
      if (p.mission != null) me.mission = MISSIONS[p.mission];
      if (S.night) {
        if (seat === S.night.date) me.tie = 'date';
        if (seat === S.night.ex) {
          me.tie = 'ex';
          if (S.night.receipt) me.copy = S.night.receipt.files;
        }
      }
      V.me = me;
    }
    return V;
  }

  const api = { STMTS, STMT_TXT, MISSIONS, newGame, act, viewFor, alive, partnerChoices, knows, isSpy, ROLE_COUNTS, MIN, MAX, WIN, SPY_WIN, POWERS, DEADLOCK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Mole = api;
})(typeof window !== 'undefined' ? window : globalThis);

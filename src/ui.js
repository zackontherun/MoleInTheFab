/* Internal Affairs: screens, pass-and-play, online rooms. */
(() => {
  'use strict';
  const M = window.Mole;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const PREFS = 'mole.prefs.v1', SAVE = 'mole.game.v1', SESS = 'mole.online.v1', PUBC = 'mole.pubcast.v2', DRAFT = 'mole.castdraft.v1', GHT = 'mole.ghtoken.v1';
  // the cast everyone plays with lives in cast.json on the site; the admin edits a draft on their own phone, then publishes it
  const GH = { owner: 'Zackontherun', repo: 'MoleInTheFab', path: 'cast.json', branch: 'main' };
  let PUB = store.get(PUBC, []);
  if (!Array.isArray(PUB)) PUB = [];
  let castFromHost = false;
  const ownCast = () => { Art.setCast(screen === 'cast' ? draftNow() : PUB); castFromHost = false; };
  const draftNow = () => { const d = store.get(DRAFT, null); return Array.isArray(d) ? d : PUB; };
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify(Art.castOf())); return true; } catch (e) { return false; } };
  const sameCast = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  async function loadPub() {
    try {
      const r = await fetch(`cast.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json(); const list = j && Array.isArray(j.cast) ? j.cast : null;
      if (!list) return;
      Art.setCast(list); const clean = Art.castOf(); Art.setCast(screen === 'cast' ? draftNow() : PUB);
      if (sameCast(clean, PUB)) return;
      PUB = clean; try { localStorage.setItem(PUBC, JSON.stringify(PUB)); } catch (e) { /* full: still used this visit */ }
      if (castFromHost || screen === 'cast') return;
      Art.setCast(PUB);
      if (screen === 'home' || screen === 'setup' || screen === 'lobby') render(); else if (screen === 'game') render0();
    } catch (e) { /* offline or no file: keep what we have */ }
  }
  const prefs = store.get(PREFS, {});
  const savePrefs = () => store.set(PREFS, prefs);
  // Tips are on for a first game. Once a game has been finished on this phone they default to off; the Menu toggle always wins.
  const tipsOn = () => prefs.tips === true || (prefs.tips !== false && !prefs.finished);
  const CEO = window.AfterHours.ceo, CO = 'Quarkwell Chips';

  // Mode is fixed when a game is dealt. Old saved games keep their original rules.
  // Starter rules are the default until someone picks another edition.
  const edMode = () => prefs.ed || (prefs.night === true ? 'night' : prefs.night === false ? 'classic' : 'starter');
  const afterHours = () => edMode() === 'night';
  const starterOn = () => edMode() === 'starter';
  const salesMode = () => starterOn() || afterHours();
  const edition = (night, starter) => starter ? 'Standard' : night ? 'After Hours · 18+' : 'Classic';
  function deal(names, secretVotes = true) {
    hrClock = null;
    const recentAffairs = Array.isArray(prefs.recentAffairs) ? prefs.recentAffairs : [];
    const match = M.newGame(names, undefined, { afterHours: afterHours(), starter: starterOn(), recentAffairs, secretVotes });
    if (match.adult) {
      prefs.recentAffairs = recentAffairs.concat(match.affair).slice(-5);
      savePrefs();
    }
    return match;
  }
  const bubbleIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3h18q5 0 5 5v12q0 5-5 5H14l-8 5v-5q-4 0-4-5V8q0-5 5-5" fill="#ff81ab"/><path d="M16 21C4 13 12 6 16 11c4-5 12 2 0 10" fill="#351c40"/></svg>`;
  function modeHtml() {
    const options = [
      ['starter','Standard','Sell chips and catch the Spies.'],
      ['night','After Hours · 18+','Same rules. A private affair goes public.'],
      ['classic','Classic','Original file game with extra roles.']
    ];
    return `<div class="edPanel" role="group" aria-label="Game edition">${options.map(([id,title,tip]) =>
      `<button data-edition="${id}" aria-pressed="${edMode()===id}">${title}<small>${tip}</small></button>`).join('')}</div>`;
  }
  function bindModes(m,redraw) {
    m.querySelectorAll('[data-edition]').forEach(b => b.onclick = () => {
      prefs.ed = b.dataset.edition; prefs.night = afterHours(); savePrefs(); redraw();
    });
  }
  function beginLesson() {
    closeSheet(); T = { k: 0 }; screen = 'learn'; render();
  }
  function sms(record, title) {
    return `<section class="dm"><div class="dmTop">${bubbleIcon}<b>${esc(title)}</b><span>Round ${record.round}</span></div>
      <p><b>${CEO}</b>${esc(record.dex)}</p><p class="reply"><b>Night Shift</b>${esc(record.reply)}</p>${record.round === 1 ? '<small>Two players secretly play the lover and the ex. Either could be a spy.</small>' : ''}</section>`;
  }
  function newMessage(v) {
    const n = v.night;
    const chat = n && n.feed.find(x => x.dex && x.round === v.nom);
    if (!chat) return '';
    if (v.phase === 'nominate') return sms(chat, n.title);
    // Bot nominations can be over in under a second. Hold the messages on the vote.
    if (v.phase === 'vote' && ((MODE === 'local' && S.botMode && v.lead !== 0) || (MODE === 'online' && NET.seat !== v.lead))) return sms(chat, n.title);
    return '';
  }
  function privateTie(me) {
    if (!me.tie) return '';
    return me.tie === 'date'
      ? `<div class="confide"><b>Your secret role · Night Shift</b>You play the engineer having an affair with Dex. Bury his chat to keep your cover. Your ballot counts triple. Your team still comes first.</div>`
      : `<div class="confide"><b>Your secret role · The Ex</b>You dated Dex. Your tablet still gets his messages. At the first HR hearing you’ll see the real handoff. Try to get the chat published.${me.copy ? `<strong>Private copy · ${esc(M.STMT_TXT[me.copy])}</strong>` : ''}</div>`;
  }
  function receiptVote(v, me, statements) {
    const r = v.night.receipt, done = r.eligible.filter(i => r.done.includes(i));
    if (!me || done.includes(me.seat) || !r.eligible.includes(me.seat)) {
      return `<div class="say"><h2>Secret ballot</h2><p>${done.length} of ${r.eligible.length} votes sealed</p><p>Waiting for ${r.eligible.filter(i => !done.includes(i)).map(i => esc(nm(v, i))).join(', ')}.</p></div>`;
    }
    const tip = me.tie === 'date' ? 'You’re Night Shift. Bury it to protect your cover.'
      : me.tie === 'ex' ? `Your private copy shows ${M.STMT_TXT[me.copy]}. You can tell the truth or bluff.`
      : 'You have one vote. Protect the secret or find out who lied?';
    return `<div class="say"><h2>Dex sent the wrong attachment</h2><p>He meant to send a hotel pin. Night Shift got the exact two files passed to the Partner.</p></div>
      ${statements}<div class="confide"><b>Private · ${esc(nm(v, me.seat))}</b>${esc(tip)}</div>
      <p class="small">Majority wins. Night Shift has three votes. A tie buries the chat.</p>
      <button class="go big" data-release="1">Publish the chat<small>Reveal the handoff and who plays Night Shift</small></button>
      <button class="ghost big" data-release="0">Bury it<small>The Ex can bluff about their private copy</small></button>`;
  }
  function receiptResult(v, recap = false) {
    const r = v.night && v.night.receipt;
    if (!r || r.open == null || (!recap && r.round !== v.nom)) return '';
    const canRead = r.open || v.phase === 'over';
    const line = canRead ? `${esc(nm(v, r.lead))} passed ${esc(nm(v, r.partner))} <b>${esc(M.STMT_TXT[r.files])}</b>.` : 'The Ex has a copy. Anyone can claim to be the Ex. Who do you believe?';
    const copy = !recap && !r.open && v.me && v.me.copy ? `<strong>Your copy · ${esc(M.STMT_TXT[v.me.copy])}</strong>` : '';
    return `<div class="confide"><b>Round ${r.round} · ${r.open ? 'Published' : 'Buried'}</b>${line} ${r.open ? `${esc(nm(v, v.night.date))} plays Night Shift. That reveals no allegiance.` : ''}${copy}</div>`;
  }
  function finalChat(v) {
    const n = v.night;
    if (!n) return '';
    const outcome = n.receipt && n.receipt.open != null ? (n.receipt.open ? 'The Ex got the chat published.' : 'Night Shift kept the affair under wraps.') : 'No completed ballot. The chat stayed private.';
    return `<div class="dm finale"><div class="dmTop">${bubbleIcon}<b>Mrs Marlow joined the chat</b></div>
      <p>${esc(n.lastWord)}</p></div>
      <div class="confide"><b>The secret cast</b>Night Shift played by ${esc(nm(v, n.date))}<br>The Ex played by ${esc(nm(v, n.ex))}<strong>${outcome}</strong></div>${receiptResult(v, true)}`;
  }
  function archive(v) {
    const n = v.night;
    openSheet(`<h2>Dex’s messages</h2><p class="small">Night Shift is the engineer Dex is sleeping with. Either side can play Night Shift or the Ex.</p>
      ${n.feed.length ? n.feed.map(x => x.dex ? sms(x, n.title) : `<div class="confide"><b>Round ${x.round} · ${x.kind === 'clean' ? 'Clean launch' : 'Leak'}</b>${esc(x.headline)}</div>`).join('') : '<p>First message arrives in round one.</p>'}
      ${receiptResult(v, true)}<button class="go big" id="backToTable">Back to the table</button>`, (m, close) => { $('#backToTable', m).onclick = close; });
  }

  const ROLE = {
    eng: { name: 'Loyal Employee', team: 'Loyal team', art: 'eng', goal: 'Ship 5 clean chip launches, or fire the Fixer. Always ship a clean file when you have one.' },
    mole: { name: 'Spy', team: 'Spy team', art: 'mole', goal: 'Get 5 chip secrets to China, and keep the Fixer hidden. You may ship leaky files, but play it cool.' },
    fixer: { name: 'The Fixer', team: 'Spy team (the boss)', art: 'fixer', goal: 'Stay hidden. Spies win at 5 leaks. From the 4th leak on, if you are on the team that ships a leak, you walk out with the master files and the spies win at once.' },
  };
  const POWER_TXT = { check: 'Background check', peek: 'Peek at the next 3 files', fire: 'Fire someone' };

  // ---------- app state ----------
  let screen = 'home';
  let MODE = null; // 'local' | 'online'
  let S = null; // full state (local game, or host)
  let holder = null; // local: whose private screen is open
  let V = null; // online guest: last view from host
  let NET = null; // online: { host, code, seat, ... }
  let sheetOpen = false;
  let localSetup = null;
  let tallies = {}; // local show-of-hands entry
  let hrClock = null; // { key, end, skip } 30-second defence clock after HR statements
  const CLOCK = 30;

  // ---------- small helpers ----------
  const av = (i) => Art.avatar(i == null ? 0 : i);
  const nm = (Vv, i) => (Vv.players[i] ? Vv.players[i].name : '?');
  function toast(t) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d);
    setTimeout(() => d.classList.add('go'), 2200); setTimeout(() => d.remove(), 2700);
  }
  function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  // ---------- sheets (popups); every sheet has a way out ----------
  function coverScreen() {
    if (screen !== 'game' || !curView() || curView().phase === 'over' || $('#shield')) return;
    const b = document.createElement('button');
    b.id = 'shield';
    b.textContent = 'Private game · Tap to reveal';
    b.onclick = () => b.remove();
    document.body.appendChild(b);
    b.focus();
  }
  function openSheet(html, bind, opt = {}) {
    closeSheet();
    const w = document.createElement('div');
    w.className = 'veil'; w.id = 'veil';
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}${opt.noX ? '' : '<button class="x" id="sx" aria-label="Close" style="z-index:60">×</button>'}</div>`;
    document.body.appendChild(w);
    sheetOpen = true;
    const close = () => { closeSheet(); if (opt.onClose) opt.onClose(); };
    // the × goes last in the sheet (and on top), so a card or an animation inside can never cover it
    if (!opt.noX) $('#sx', w).onclick = (e) => { e.stopPropagation(); close(); };
    w.addEventListener('click', (e) => { if (e.target === w && !opt.stay) close(); });
    if (bind) bind(w.firstElementChild, close);
  }
  function closeSheet() { const w = $('#veil'); if (w) w.remove(); sheetOpen = false; }
  function confirmSheet(title, text, yes, onYes) {
    openSheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="ghost" id="no">Cancel</button><button class="bad" id="yes">${esc(yes)}</button></div>`, (m, close) => {
      $('#no', m).onclick = close; $('#yes', m).onclick = () => { closeSheet(); onYes(); };
    });
  }

  // ---------- how to play ----------
  const HOW = [
    { art: () => `<div class="trio">${Art.role('ceo')}${Art.role('congress')}</div>`, h: `Welcome to ${CO}`, t: `A trillion-dollar chip company run by ${CEO}, a man who should never have been given company-wide email. Spies are smuggling chip secrets to China. If 5 get out, he gets dragged in front of Senator Hoot\'s Congress committee and loses everything.` },
    { art: () => `<div class="trio">${Art.role('eng')}${Art.role('mole')}${Art.role('fixer')}</div>`, h: 'Secret teams', t: 'Most players are Loyal Employees. A few are Spies, and one is the Fixer, their hidden boss. Spies know each other and the Fixer. Loyal Employees know nothing.' },
    { art: () => `<div class="trio files">${Art.file('C')}${Art.file('L')}${Art.file('C')}${Art.file('L')}</div>`, h: 'Ship a chip', t: 'Each round a Lead picks a Partner and everyone votes. If approved, the Lead draws 4 files, passes 2 to the Partner, and each secretly ships 1. Two clean files = a launch. Any leaky file = a secret goes to China. Players not on the team take turns in the mailroom, secretly counting the leaky files in the 4.' },
    { art: () => `<div class="trio">${Art.rocket()}${Art.ship()}</div>`, h: 'HR has entered the chat', t: 'After a leak, the Lead and Partner each tell HR in secret which files changed hands. The stories are shown side by side, then a 30-second HR clock gives them time to explain. Then argue, suspend a suspect, run checks and fire people. Loyal Employees win with 5 launches or by firing the Fixer. Spies win with 5 leaks.' },
  ];
  const RULES = `
    <h3>Players and roles</h3>
    <p>5 to 10 players. ${Object.entries(M.ROLE_COUNTS).map(([n, [e, m]]) => `${n} players: ${e} Loyal Employees, ${m} ${m > 1 ? 'Spies' : 'Spy'}, 1 Fixer`).join('. ')}.</p>
    <p>Spies see who the other Spies and the Fixer are. With 5 or 6 players the Fixer also sees the Spies. With 7 or more the Fixer knows nobody.</p>
    <h3>A round</h3>
    <ol><li><b>Pick a team.</b> The Lead (it moves round the table) picks a Partner. Last round's shipping team can't be picked again, and suspended players can't be picked.</li>
    <li><b>Vote.</b> Everyone votes Back or Block at the same time. More Backs than Blocks and the team goes ahead. Otherwise the next person becomes Lead and the deadlock meter goes up. At 3 deadlocks the top file ships by itself, with no powers.</li>
    <li><b>Mailroom.</b> One player who isn't on the team (two players with 8 or more) secretly sees how many of the 4 files are leaky, but not which ones. It goes to whoever has had the fewest turns on a team or in the mailroom. They can share the number or lie about it.</li>
    <li><b>Split the files.</b> The Lead draws 4 files, keeps 2 and passes 2 to the Partner without showing anyone.</li>
    <li><b>Ship.</b> The Lead and the Partner each secretly ship 1 of their 2. The 2 shipped files are shuffled and shown. Both clean: a launch. Any leaky file: a secret goes to China. Loyal Employees must ship a clean file if they have one. Spies can ship either.</li>
    <li><b>HR statements.</b> After a leak, the Lead says in secret which 2 files they passed, and the Partner says which 2 they got. Lying is allowed. Both statements are shown at once. Then a 30-second HR clock runs while they explain themselves and everyone grills them.</li>
    <li><b>Inquiry.</b> The table, fired players included, then votes to suspend the Lead, the Partner or nobody. A suspended player sits out of teams for the next 2 rounds.</li></ol>
    <h3>Powers for the Lead</h3>
    <p>If the Lead is suspended in the inquiry, the power goes to the Partner. If both are suspended, it's lost. Launch 2: background check (secretly see one player's team). Launch 4: fire one player. Leak 2: background check. Leak 3: peek at the next 3 files. Leak 4: fire one player. A fired player can't be on a team or vote on teams, but still votes in HR inquiries. Nobody learns their role, unless it was the Fixer.</p>
    <h3>Winning</h3>
    <p><b>Loyal Employees</b> win with 5 clean launches, or by firing the Fixer.</p>
    <p><b>Spies</b> win with 5 secrets in China. From the 4th leak on, if the Fixer is on the team when a leak ships, the spies win at once.</p>
    <h3>Extras</h3>
    <p>Starter and After Hours use the simpler chip sales rules. Classic keeps the original file game.</p>
    <p><b>Previous After Hours saves only</b> All stories involve fictional adults. Night Shift and the Ex are secret parts independent of your spy or Loyal Employee card. At the first HR inquiry, vote privately to publish the true two-file handoff and reveal Night Shift. Night Shift has three votes, everyone else has one. A tie buries it. The Ex sees the files either way and can lie. This changes the evidence, never the win conditions.</p>
    <p><b>Classic.</b> Every few rounds ${CEO} does something silly and one player gets a small job, like a public apology.</p>
    <p><b>Side missions.</b> Everyone gets a secret silly mission, like saying "synergy" three times. It's just for laughs and never changes who wins. Results show at the end with the performance review.</p>
    <p><b>Classic deck by starting player count</b> (clean / leaky files)<br>${Object.entries(M.CLASSIC_DECK).map(([n, files]) => n + ' players · ' + files.join(' / ')).join('<br>')}<br> Talk, bluff and accuse out loud: the phones only keep the secrets.</p>`;
  function howSheet(onDone) {
    const night = screen === 'game' ? Boolean(curView()?.night) : afterHours();
    if (screen === 'game' ? curView()?.direct : (screen==='home' || salesMode())) {
      const adult = screen === 'game' ? curView()?.adult : screen!=='home' && afterHours();
      openSheet(`<h2>${adult ? 'After Hours · 18+' : 'How to play'}</h2>
        ${screen==='home'?'<button class="go big" id="learn">Learn in one round<small>Try both sides of a theft</small></button>':''}
        <p><b>Loyal Employees</b> win by delivering enough orders. <b>Spies</b> win by smuggling enough shipments to China first.${screen === 'game' ? ` In this match that’s <b>${curView().loyalWin} deliveries</b> against <b>${curView().spyWin} thefts</b>.` : ' The scoreboard shows how many each side needs. It changes with the number of players to keep the race even.'}</p>
        <ol class="steps">
          <li><b>Pick two.</b> The leader chooses a teammate. Vote to approve the pair. If they lack a majority, the next leader picks.${screen !== 'game' || curView()?.runoff ? ' After two rejections, choose between the last pair and a new pair. A tie picks the new pair.' : ''}</li>
          <li><b>Send the chips.</b> Both decide in private. Loyal players always deliver. Spies know each other and can deliver to earn trust. One Spy can steal the whole shipment.</li>
          <li><b>Question a theft.</b> Hear both sides, then vote to suspend one suspect or nobody. Most votes wins. A tie suspends nobody.</li>
        </ol>
        <p class="small">Suspended players miss two team picks, even rejected ones. They can still vote.${screen !== 'game' ? ' Votes are secret until the game ends, unless you share one phone.' : curView()?.secretVotes ? ' Votes are secret until the game ends.' : ''}${adult ? ' Staff gossip never reveals a Spy.' : ''}</p>
        <button class="go big" id="next">Got it</button>`, (m, close) => {
          $('#next', m).onclick = close;
          if ($('#learn',m)) $('#learn',m).onclick = beginLesson;
        }, { onClose: onDone });
      return;
    }
    const pages = HOW.slice();
    const starter = screen === 'game' ? Boolean(curView()?.starter) : starterOn();
    if (starter) pages[2] = { ...HOW[2], t: HOW[2].t.replace(/ Players not on the team take turns in the mailroom.*$/, '') };
    if (night) {
      pages[0] = { ...HOW[0], h: 'After Hours · 18+', t: 'Dex is sleeping with a chip engineer. His wife is reading his messages. Somebody is selling the blueprints to China. Your job is to catch the spies.' };
      pages.push({ art: HOW[0].art, h: 'One very bad attachment', t: 'At the first HR inquiry, vote to expose the two files passed and whoever plays Night Shift, Dex’s lover. Night Shift gets three votes. Ties bury the chat. The Ex keeps a copy and can bluff. Both can be on either team.' });
    }
    let k = 0;
    const draw = () => openSheet(`<div class="how"><div class="howArt">${pages[k].art()}</div><h2>${esc(pages[k].h)}</h2><p>${esc(pages[k].t)}</p>
      <div class="dots">${pages.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row">${k ? '<button class="ghost" id="prev">Back</button>' : ''}<button class="go" id="next">${k < pages.length - 1 ? 'Next' : 'Got it'}</button></div>
      <details><summary>All the rules</summary>${RULES}</details></div>`, (m, close) => {
      $('#next', m).onclick = () => { if (k < pages.length - 1) { k++; draw(); } else { close(); } };
      const p = $('#prev', m); if (p) p.onclick = () => { k--; draw(); };
    }, { onClose: onDone });
    draw();
  }

  // ---------- avatar picker ----------
  function meetCast(current = null, onPick = botSheet, onClose) {
    const picking = Boolean(onClose);
    openSheet(`<div class="castHead"><h2>${picking ? 'Pick a character' : 'Meet the cast'}</h2>
      ${picking ? '<button class="link" id="randomFace">Random</button>' : '<button class="link" id="cast">Edit cast</button>'}</div>
      <p class="small">${picking ? 'Pick your look. Your secret role stays separate.' : 'Tap a face to play as them against the bots.'}</p>
      <div class="avGrid">${Art.CHARS.map((c, i) => `<button class="avPick${i === current ? ' on' : ''}" data-i="${i}">${av(i)}<b>${esc(c.name)}</b><small>${esc(c.line)}</small></button>`).join('')}</div>`, m => {
        const choose = i => { closeSheet(); onPick(i); };
        m.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => choose(+b.dataset.i); });
        if (picking) $('#randomFace', m).onclick = () => choose(null);
        else $('#cast', m).onclick = () => { closeSheet(); screen = 'cast'; Art.setCast(draftNow()); render(); };
      }, { onClose });
  }

  // ---------- rendering ----------
  const app = () => $('#app');
  let lastDecision='';
  function render() {
    const a = app();
    const view = screen==='game' ? curView() : null;
    const decision = view ? [view.match,view.nom,view.phase].join('/') : '';
    const same = decision && lastDecision===decision;
    const oldTop = window.scrollY;
    const historyOpen = same && a.querySelector('.projects[open]');
    const clueOpen = same && a.querySelector('.secretTip[open]');
    lastDecision = decision;
    if (castFromHost && (!NET || NET.host)) ownCast();
    if (screen !== 'game') $('#shield')?.remove();
    if (screen === 'home') a.innerHTML = homeHtml();
    else if (screen === 'cast') a.innerHTML = castHtml();
    else if (screen === 'setup') a.innerHTML = setupHtml();
    else if (screen === 'lobby') a.innerHTML = lobbyHtml();
    else if (screen === 'game') a.innerHTML = gameHtml();
    else if (screen === 'learn') a.innerHTML = learnHtml();
    if (historyOpen && a.querySelector('.projects')) a.querySelector('.projects').open=true;
    if (clueOpen && a.querySelector('.secretTip')) a.querySelector('.secretTip').open=true;
    if (same && a.querySelector('.game')) a.querySelector('.game').classList.add('noReplay');
    bindScreen();
    fxAfterRender(view);
    finaleSchedule();
    if (view && view.phase === 'over' && !prefs.finished) { prefs.finished = 1; savePrefs(); }
    if(!keepScroll) window.scrollTo(0,same && ['vote','inquiry','result','over'].includes(view.phase) ? oldTop : 0);
    keepScroll = false;
    scheduleBots();
  }
  let keepScroll = false;

  // ---------- feel: sounds, haptics, motion and backdrop mood ----------
  // Everything here fires once per real change (a new screen, phase or phone holder), never on a plain re-render.
  // Re-renders inside the animation window keep the classes with a negative delay, so animations continue instead of restarting.
  let fxKey = '', fxAt = 0, fxPrev = null, fxPip = [], fxTimers = [], fxMood = '', roleFlip = null, roleFlipAt = 0;
  const FXW = 1800; // ms an entrance animation may still be running
  const fx = (fn) => { try { if (window.FX) fn(window.FX); } catch (e) { /* effects must never break the game */ } };
  function fxMood_(mood) {
    if (mood === fxMood) return;
    fxMood = mood;
    try { if (window.Scene && typeof window.Scene.setMood === 'function') window.Scene.setMood(mood); } catch (e) { /* scene is optional */ }
  }
  function fxMySeat() { return MODE === 'local' ? (S && S.botMode ? 0 : null) : (NET ? NET.seat : null); }
  function fxPhase(v, prev) {
    const ph = v.phase, was = prev && prev.phase;
    // ticks stop when the screen moves on; the verdict and the confetti always finish
    const later = (ms, f, keep) => { const t = setTimeout(() => fx(f), ms); if (!keep) fxTimers.push(t); };
    const me = fxMySeat();
    switch (ph) {
      case 'vote': fx(F => { F.sound('turn'); if (me != null && v.me && v.me.myVote == null && !(v.players[me] && v.players[me].out)) F.haptic('select'); }); break;
      case 'voted': {
        const n = v.voteShown ? v.voteShown.backs + v.voteShown.blocks : 0;
        for (let k = 0; k < n; k++) later(160 + k * 140, F => F.sound('tick'));
        later(Math.min(900, 200 + n * 140), F => { F.sound(v.voteShown && v.voteShown.ok ? 'approve' : 'reject'); F.haptic(v.voteShown && v.voteShown.ok ? 'success' : 'warn'); }, true);
        break;
      }
      case 'result': fx(F => { const leak = v.ship && v.ship.kind === 'leak'; F.sound(leak ? 'smuggle' : 'deliver'); F.haptic(leak ? 'error' : 'success'); }); if (was && was !== 'result' && v.ship) reveal(v); break;
      case 'hr': fx(F => { F.sound('alarm'); F.haptic('alarm'); }); if (was) takeover(v); break;
      case 'inquiry': fx(F => { if (was === 'hr') F.sound('vote'); else { F.sound('alarm'); F.haptic('alarm'); } }); if (v.direct && was && was !== 'inquiry') takeover(v); break;
      case 'inquired': fx(F => F.sound(v.inqShown && v.inqShown.who != null ? 'reject' : 'turn')); break;
      case 'fired': fx(F => { F.sound('reject'); F.haptic('error'); }); break;
      case 'power': fx(F => F.sound('reveal')); break;
      case 'over': {
        const side = v.winner === 'spy' ? 'spy' : 'loyal';
        const mine = me != null && v.players[me] ? v.players[me].role : null;
        const won = mine == null || v.winner == null || (v.winner === 'eng') === (mine === 'eng');
        fx(F => { F.sound(won ? 'win' : 'lose'); F.haptic(won ? 'win' : 'lose'); });
        if (v.winner) later(350, F => { if (screen === 'game') F.confetti(side); }, true);
        break;
      }
      default: if (was) fx(F => F.sound('turn'));
    }
  }
  function fxMoodFor(v) {
    if (!v) return 'calm';
    if (v.phase === 'over') return 'over';
    if (v.phase === 'hr') return 'hr';
    if (['vote', 'inquiry', 'receipt'].includes(v.phase)) return 'tense';
    if (v.phase === 'result' && v.ship) return v.ship.kind === 'leak' ? 'spy' : 'loyal';
    return 'calm';
  }
  function fxAfterRender(v) {
    try {
      const a = app(); if (!a) return;
      const now = Date.now();
      const key = screen + '|' + (v ? [v.match, v.nom, v.phase, MODE === 'local' ? holder : ''].join('/') : '');
      const prev = fxPrev;
      const sameGame = prev && v && prev.n === v.n && prev.screen === 'game';
      if (key !== fxKey) {
        const screenChanged = !fxKey || fxKey.split('|')[0] !== screen;
        fxKey = key; fxAt = now; fxPip = [];
        fxTimers.forEach(clearTimeout); fxTimers = [];
        if (!v || v.phase !== 'result') dropReveal(); // the reveal never outlives its moment
        if (v && sameGame) {
          const sel = (k, n) => `.race .${k} span i:nth-child(${n})`;
          if (v.launches > prev.launches) fxPip.push(sel('launch', v.launches));
          if (v.leaks > prev.leaks) fxPip.push(sel('leak', v.leaks));
        }
        if (v && !document.hidden && (!prev || prev.phase !== v.phase || !sameGame)) fxPhase(v, sameGame ? prev : null);
        if (screenChanged) fxAt = -now; // marks a screen change for the class below
      }
      if (v && v.phase !== 'roles') roleFlip = null;
      // in a game the mood follows the phase (never the private role card); elsewhere the scene picks its own
      fxMood_(screen === 'game' ? fxMoodFor(v) : 'auto');
      fxPrev = v ? { phase: v.phase, launches: v.launches, leaks: v.leaks, n: v.n, screen } : { screen };
      const started = Math.abs(fxAt), t = now - started;
      if (t > FXW) return;
      a.style.setProperty('--fx-t', -t + 'ms');
      const add = (el, c) => { if (el) el.classList.add(c); };
      if (fxAt < 0) add(a.firstElementChild, 'fx-screen');
      else if (screen === 'game') add($('#stage', a), 'fx-enter');
      const votes = $('.stage .votes', a);
      if (votes && v && v.phase === 'voted') { add(votes, 'fx-stagger'); [...votes.children].forEach((el, i) => el.style.setProperty('--fx-i', i)); }
      fxPip.forEach(sel => add($(sel, a), 'fx-pip'));
    } catch (e) { /* effects must never break the game */ }
  }
  // "HR has entered the chat": a full-screen takeover for about 1.6 s on a real phase change. Tap to skip.
  function takeover(v) {
    try {
      const old = document.querySelector('.ng-takeover'); if (old) old.remove();
      const quick = !!(window.FX && window.FX.reduced());
      const sh = v.direct ? { lead: v.lead, partner: v.partner } : (v.ship || {});
      const pair = sh.lead != null && sh.partner != null ? `${esc(nm(v, sh.lead))} and ${esc(nm(v, sh.partner))}` : '';
      const d = document.createElement('div');
      d.className = 'ng-takeover' + (quick ? ' ng-takeover--quick' : '');
      d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'assertive');
      d.innerHTML = `<div class="ng-takeover__in"><div class="ng-takeover__face">${Art.hrSeal()}</div>
        <span class="ng-takeover__kicker">${esc(CO)} · HR</span>
        <h2 class="ng-takeover__title">HR has entered the chat</h2>
        <p class="ng-takeover__sub">${pair ? `${pair}, ${v.direct ? 'explain where the chips went.' : 'HR wants your statements.'}` : 'Everyone, stay where you are.'}</p>
        <small class="ng-takeover__skip">Tap to skip</small></div>`;
      let gone = false;
      const done = () => { if (gone) return; gone = true; d.classList.add('is-leaving'); setTimeout(() => d.remove(), quick ? 150 : 260); };
      d.addEventListener('click', (e) => { e.stopPropagation(); done(); });
      document.body.appendChild(d);
      setTimeout(done, quick ? 700 : 1600);
      try { if (window.Scene && window.Scene.pulse) window.Scene.pulse('bad'); } catch (e) { /* scene is optional */ }
    } catch (e) { /* effects must never break the game */ }
  }

  // An order's outcome as an event: a full-screen illustrated reveal for about 2.4 s on a real change to 'result'. Tap to skip.
  let revealGone = null;
  function dropReveal() { if (revealGone) revealGone(); }
  function reveal(v) {
    try {
      dropReveal();
      document.querySelectorAll('.ng-reveal').forEach((el) => el.remove());
      const sh = v.ship || {};
      const leak = sh.kind === 'leak';
      const kind = leak ? 'smuggle' : 'deliver';
      const quick = !!(window.FX && window.FX.reduced());
      const o = v.order || {};
      const kicker = v.direct ? `Order ${String((v.projects || []).length).padStart(2, '0')}${o.customer ? ' · ' + esc(o.customer) : ''}` : `Round ${Math.max(1, v.nom)}${sh.deadline ? ' · Deadline ship' : ''}`;
      const title = v.direct ? (leak ? 'Smuggled' : 'Delivered') : !leak ? 'Clean launch!' : sh.leaky === 2 ? 'Double leak!' : 'Leak!';
      const sub = v.direct ? (leak ? 'To China · Spies +1' : 'To customer · Loyal Employees +1') : (leak ? 'Secrets in China +1' : 'Launches +1');
      const pairSeats = sh.lead != null ? [sh.lead, sh.partner] : v.direct ? [v.lead, v.partner] : [];
      const faces = pairSeats.map(i => i != null && v.players[i] ? v.players[i].av : null);
      const art = (cls) => Art.scene(kind, { sign: v.direct ? 'Delivered' : 'Launched', cls, faces });
      const d = document.createElement('div');
      d.className = `ng-reveal ng-reveal--${kind}${quick ? ' ng-reveal--quick' : ''}`;
      d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'assertive');
      d.innerHTML = `<div class="ng-reveal__bg" aria-hidden="true">${art('ng-reveal__bgart')}</div>
        <div class="ng-reveal__art">${art('ng-reveal__scene')}</div>
        <div class="ng-reveal__in"><span class="ng-reveal__kicker">${kicker}</span><h2 class="ng-reveal__title">${esc(title)}</h2><p class="ng-reveal__sub">${esc(sub)}</p><small class="ng-reveal__tap">Tap to continue</small></div>`;
      let gone = false, hold = 0;
      const done = () => { if (gone) return; gone = true; clearTimeout(hold); if (revealGone === done) revealGone = null; d.classList.add('is-leaving'); setTimeout(() => d.remove(), quick ? 150 : 280); };
      revealGone = done;
      d.addEventListener('click', (e) => { e.stopPropagation(); done(); });
      document.body.appendChild(d);
      hold = setTimeout(done, 2400);
      try { if (window.Scene && window.Scene.pulse) window.Scene.pulse(leak ? 'bad' : 'good'); } catch (e) { /* scene is optional */ }
    } catch (e) { /* effects must never break the game */ }
  }

  // ---------- game-over finale: a painted hero, then the Spies flip face up one by one ----------
  let finale = { key: '', at: 0 }, finaleTimers = [];
  const FIN_FIRST = 1100, FIN_STEP = 650, FIN_FLIP = 720;
  // which edition a view belongs to, for per-edition looks (ed-*) and finales (.ng-finale--ed-*)
  const edKey = (v) => (v && (v.adult || v.night)) ? 'afterhours' : (v && v.direct) ? 'starter' : 'classic';
  // Classic sends no shipment history, so this phone keeps the order it saw them in (the engine's log is the backup).
  let shipSeq = { id: '', list: [] };
  function trackShips(v) {
    if (!v || v.direct) return;
    const id = v.players.map(p => p.name + ':' + p.av).join(',');
    const n = v.launches + v.leaks;
    if (shipSeq.id !== id || n === 0 || shipSeq.list.length > n) shipSeq = { id, list: [] };
    if (v.ship && v.ship.kind && v.ship.cards && shipSeq.list.length === n - 1) shipSeq.list.push(v.ship.kind);
  }
  // the orders in the sequence they happened: 'clean' | 'leak'; exact for Starter and After Hours
  function orderSeq(v) {
    if (v.projects) return v.projects.map(r => r.kind === 'leak' ? 'leak' : 'clean');
    const n = v.launches + v.leaks;
    const fromLog = (v.log || []).map(l => /shipped (a clean launch|TWO leaky files|a leaky file)|Deadline! A file shipped with no team: (clean launch|a leak to China)/.exec(l))
      .filter(Boolean).map(m => /clean/.test(m[1] || m[2]) ? 'clean' : 'leak');
    if (fromLog.length === n) return fromLog;
    if (shipSeq.list.length === n) return shipSeq.list.slice();
    return null; // unknown order: show the totals only
  }
  const ORDER_OK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#1f9d61"/><path d="M5.6 10.4l3 3 5.8-6.6" stroke="#eafff3" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ORDER_LEAK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#d62839"/><path d="M10 4.2c2.6 3.8 3.8 5.5 3.8 7.4a3.8 3.8 0 0 1-7.6 0c0-1.9 1.2-3.6 3.8-7.4z" fill="#fff0f0"/></svg>';
  function ordersStrip(v) {
    const seq = orderSeq(v);
    const list = seq || [...Array(v.launches).fill('clean'), ...Array(v.leaks).fill('leak')];
    if (!list.length) return '';
    const word = k => k === 'clean' ? (v.direct ? 'Delivered' : 'Clean launch') : (v.direct ? 'Smuggled' : 'Leaked');
    return `<div class="ng-orders${seq ? '' : ' ng-orders--totals'}" role="list" aria-label="${seq ? 'Every order, in sequence' : 'Every order'}">${list.map((k, i) =>
      `<i class="ng-order ng-order--${k}" role="listitem" style="--k:${i}" title="${seq ? `#${i + 1} · ` : ''}${word(k)}">${k === 'clean' ? ORDER_OK : ORDER_LEAK}<b>${i + 1}</b><span class="ng-sr">${word(k)}</span></i>`).join('')}</div>`;
  }
  // The performance review as award cards: the engine's own titles, topped up from the public record in Starter and After Hours.
  function awardList(v) {
    const list = (v.awards || []).map(w => ({ p: w.p, title: w.title, line: w.line }));
    if (!v.direct || list.length >= 3) return list;
    const used = new Set(list.map(w => w.p)), titles = new Set(list.map(w => w.title));
    const top = (score, min) => v.players.map((p, i) => ({ i, s: score(p, i) })).filter(x => x.s >= min && !used.has(x.i)).sort((a, b) => b.s - a.s)[0];
    const add = (x, title, line) => { if (!x || list.length >= 3 || titles.has(title)) return; used.add(x.i); titles.add(title); list.push({ p: x.i, title, line: line(x.s) }); };
    const pl = n => n === 1 ? '' : 's';
    const on = (r, i) => r.lead === i || r.partner === i;
    add(top((p, i) => M.isSpy(p.role) ? v.projects.filter(r => r.kind === 'leak' && on(r, i)).length : 0, 1), 'Best poker face', n => `On ${n} stolen shipment${pl(n)}. Never blinked.`);
    const calls = (i) => v.ballots.filter(b => b.votes[i] != null).map(b => ({ b, r: v.projects.find(r => r.round === b.round && r.lead === b.lead && r.partner === b.partner) })).filter(x => x.r);
    add(top((p, i) => p.role === 'eng' ? calls(i).filter(({ b, r }) => !!b.votes[i] === (r.kind === 'clean')).length : 0, 2), 'Hawk eye',
      n => `Called ${n} shipments right before they left the building.`);
    add(top((p, i) => v.projects.filter(r => r.kind === 'clean' && on(r, i)).length, 1), 'Office MVP', n => `On ${n} delivered order${pl(n)}. Dex took the credit.`);
    return list;
  }
  function awardsHtml(v) {
    const list = awardList(v);
    if (!list.length) return '';
    return `<section class="ng-awards" aria-label="${esc(CO)} performance review"><h3 class="ng-awards__head">${esc(CO)} performance review</h3>${list.map((w, k) => {
      const p = w.p >= 0 ? v.players[w.p] : null;
      return `<article class="ng-award${p ? '' : ' ng-award--ceo'}${p && M.isSpy(p.role) ? ' ng-award--spy' : p ? ' ng-award--loyal' : ''}" style="--k:${k}">
        <div class="ng-award__face">${p ? av(p.av) : Art.role('ceo')}</div><b class="ng-award__title">${esc(w.title)}</b>${p ? `<small class="ng-award__who">${esc(p.name)}</small>` : ''}<p class="ng-award__line">${esc(w.line)}</p></article>`;
    }).join('')}</section>`;
  }
  function finaleHtml(v) {
    const spyWin = v.winner === 'spy';
    const key = [v.players.map(p => p.name).join(','), (v.projects || []).length, v.nom, v.winner, v.why].join('|');
    if (finale.key !== key) finale = { key, at: Date.now() };
    const quick = !!(window.FX && window.FX.reduced());
    const t = Date.now() - finale.at;
    const tile = spyWin ? 3 : 2; // staff.webp row 4: painted chip (loyal) and fedora with sunglasses (spies)
    const spies = v.players.map((p, i) => ({ p, i })).filter(x => M.isSpy(x.p.role));
    const title = v.direct ? caseSummary(v).title : spyWin ? 'Spies win!' : v.winner === 'eng' ? 'Loyal Employees win!' : 'Game over';
    const side = spyWin ? 'spy' : 'loyal';
    const loyalWin = v.winner === 'eng';
    // each Spy starts as an ordinary staff ID badge, then flips to the SPY face
    const cards = spies.map((x, k) => {
      const at = FIN_FIRST + k * FIN_STEP;
      const up = quick || t >= at;
      const now = up && (quick || t >= at + FIN_FLIP);
      const role = ROLE[x.p.role] ? ROLE[x.p.role].name : 'Spy';
      const word = role.replace(/^The /, '').toUpperCase(); // the card says its role once: SPY, or FIXER
      const fate = loyalWin ? ' ng-finale__card--caught' : spyWin ? ' ng-finale__card--won' : '';
      return `<div class="ng-finale__card ng-finale__card--${side}${fate}${up ? ' is-flipped' : ''}${now ? ' is-still' : ''}" data-k="${k}" data-at="${at}" style="--k:${k}">
        <div class="ng-finale__in"><div class="ng-finale__back ng-idcard" aria-hidden="true"><strong class="ng-idcard__co">Quarkwell</strong><div class="ng-idcard__photo">${av(x.p.av)}</div>
          <strong class="ng-idcard__name">${esc(x.p.name)}</strong><small>Staff · No. ${String(x.i + 1).padStart(3, '0')}</small><i class="ng-idcard__bar"></i></div>
        <div class="ng-finale__face ng-spyface"><strong class="ng-spyface__word${word.length > 3 ? ' ng-spyface__word--long' : ''}">${esc(word)}</strong>${av(x.p.av)}<b class="ng-spyface__name">${esc(x.p.name)}</b>${loyalWin ? '<b class="ng-stamp ng-spyface__stamp">Caught</b>' : ''}</div></div></div>`;
    }).join('');
    // Loyal win: the winning faces, then the caught Spies. Spy win: the Spies' ID cards are the winners row.
    const loyalRow = loyalWin ? (() => { const w = v.players.filter(p => !M.isSpy(p.role)); return `<div class="ng-finale__winners ng-finale__winners--loyal" aria-label="Winners"><span class="ng-finale__winlabel">Winners · Loyal team</span>
      <div class="ng-finale__winfaces ng-finale__winfaces--spaced">${w.map((p, k) => `<span class="ng-finale__winner" style="--k:${k}">${av(p.av)}<small>${esc(p.name)}</small></span>`).join('')}</div></div>`; })() : '';
    const spyRow = spyWin
      ? `<div class="ng-finale__team ng-finale__team--won" aria-label="Winners · Spy team"><span class="ng-finale__winlabel">Winners · Spy team</span><div class="ng-finale__spies ng-finale__spies--spy">${cards}</div></div>`
      : `<div class="eyebrow ng-finale__spylabel">${loyalWin ? 'The Spies · caught' : 'The Spies'}</div><div class="ng-finale__spies ng-finale__spies--${side}">${cards}</div>`;
    return `<section class="ng-finale ng-finale--${side} ng-finale--ed-${edKey(v)}${t > 2600 || quick ? ' is-settled' : ''}" style="--fin-t:${-Math.min(t, 4000)}ms">
      <div class="ng-finale__hero" aria-hidden="true"><svg viewBox="${tile * 40 + .4} 120.4 39.2 39.2"><use href="#castFaces"/></svg></div>
      <span class="ng-finale__tag">Case closed · ${v.direct ? `${v.projects.length} orders` : `Round ${Math.max(1, v.nom)}`}</span>
      <h2 class="ng-finale__title">${esc(title)}</h2>
      <div class="ng-finale__score">${v.launches} ${v.direct ? 'delivered' : 'launches'} <i></i> ${v.leaks} ${v.direct ? 'smuggled' : 'leaked'}</div>
      ${ordersStrip(v)}
      ${loyalRow}${spyRow}
    </section>`;
  }
  // flip whichever cards are still face down when their moment comes; survives re-renders
  function finaleSchedule() {
    finaleTimers.forEach(clearTimeout); finaleTimers = [];
    const a = app(); if (!a) return;
    a.querySelectorAll('.ng-finale__card:not(.is-flipped)').forEach((c) => {
      const k = c.dataset.k, wait = finale.at + (+c.dataset.at) - Date.now();
      finaleTimers.push(setTimeout(() => {
        const el = app() && app().querySelector(`.ng-finale__card[data-k="${k}"]`);
        if (!el || el.classList.contains('is-flipped')) return;
        el.classList.add('is-flipped');
        fx(F => { F.sound('reveal'); F.haptic('select'); });
        try { if (window.Scene && window.Scene.pulse) window.Scene.pulse('bad'); } catch (e) { /* optional */ }
      }, Math.max(0, wait)));
    });
  }

  // Three staff badges use the same atlas as the table. Real player photos stay in the game.
  function employeeCard(i,number,featured=false) {
    const x=40*(i%4),y=40*Math.floor(i/4);
    return `<span class="staffID" aria-hidden="true"><span class="employee"><b>QW</b><i></i>${number}</span>
      <svg viewBox="${x+.45} ${y+.45} 39.1 39.1"><use href="#castFaces"/></svg>
      ${featured?`<strong>${esc(Art.BASE[i].name)}</strong>`:'<span class="redacted"></span>'}<i class="bars"></i></span>`;
  }
  function homeHtml() {
    const saved=store.get(SAVE,null), backup=recovery(), sess=savedGuest();
    return `<main class="cover">
      <header><div class="company"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#f7c983" stroke-width="1.8"><path d="M6 2v4M12 2v4M18 2v4M6 18v4M12 18v4M18 18v4M2 6h4M2 12h4M2 18h4M18 6h4M18 12h4M18 18h4"/><rect x="5" y="5" width="14" height="14" rx="2"/><circle cx="12" cy="12" r="3.1"/><path d="M13.5 13.5l3 3"/></svg>QUARKWELL</div>
        <button id="how"><span aria-hidden="true">?</span>How to play</button></header>
      <h1>Internal<br><i>Affairs</i></h1>
      <button class="staffCards" aria-label="Meet the cast" id="roster">${employeeCard(9,'071')}${employeeCard(1,'028')}${employeeCard(7,'004',true)}</button>
      <p class="hook">The chips are missing.<br>The paperwork is in order.</p>
      <div class="facts">Bluffing game<i></i>5–10 players<i></i>20–30 min</div>
      ${backup && !NET ? `<button class="resume" id="recover">Restore room ${esc(backup.code)}</button>` : ''}
      ${sess?.code && !NET ? `<button class="resume" id="rejoin">Rejoin room ${esc(sess.code)}</button>` : ''}
      ${saved && saved.phase !== 'over' ? '<button class="resume" id="resume">Resume saved game</button>' : ''}
      <nav class="entry">
        <button class="go" id="online">Host a game<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
        <button class="ghost" id="join">Join with a code</button>
      </nav>
      <div class="extras"><button class="subtle" id="bots">Practise with bots</button><button class="subtle" id="meet">Meet the cast</button></div>
    </main>`;
  }
  function pubBoxHtml() {
    const draft = !sameCast(Art.castOf(), PUB);
    const tok = !!store.get(GHT, '');
    return `<div class="pubBox ${draft ? 'dirty' : ''}"><b>${draft ? 'You have changes nobody else sees yet.' : 'Everyone has this cast.'}</b>
        <button class="go" id="publish" ${draft ? '' : 'disabled'}>Publish to everyone</button>
        ${draft ? '<button class="ghost sm" id="discard">Undo my changes</button>' : ''}
        <button class="ghost sm" id="tokB">${tok ? 'Publishing key: saved' : 'Set up publishing key'}</button></div>`;
  }
  function bindPubBox() {
    const on = (sel, f) => { const el = $(sel); if (el) el.onclick = f; };
    on('#tokB', () => keySheet());
    on('#discard', () => confirmSheet('Undo your changes?', 'The cast goes back to what everyone has now.', 'Undo changes', () => { store.del(DRAFT); Art.setCast(PUB); render(); }));
    on('#publish', () => {
      if (!store.get(GHT, '')) { keySheet(); return; }
      confirmSheet('Publish to everyone?', 'Every phone that opens the game gets this cast within a minute or two.', 'Publish', async () => {
        const b = $('#publish'); if (b) { b.disabled = true; b.textContent = 'Publishing…'; }
        const r = await publishCast();
        if (r.ok) { render(); toast('Published. Other phones get it within a minute or two.'); return; }
        render(); const err = $('#err'); if (err) { err.textContent = PUB_ERR[r.err] || PUB_ERR.net; err.scrollIntoView && err.scrollIntoView({ block: 'center' }); }
        if (r.err === 'auth' || r.err === 'nokey') keySheet();
      });
    });
  }
  function castHtml() {
    return `<main class="cast"><header class="bar"><button class="ghost sm" id="back">Close</button><h2>Characters</h2><span></span></header>
      <p class="hint">Players are dealt these characters at random each game. Edit names, lines and pictures here, then tap Publish so every phone gets them. Until you publish, changes stay on this phone only.</p>
      ${pubBoxHtml()}
      <ol class="castList">${Art.CHARS.map((c, i) => `<li>
        <button class="avBtn big" data-pic="${i}" aria-label="Change picture">${av(i)}</button>
        <div class="castF"><input data-cn="${i}" maxlength="18" value="${esc(c.name)}" placeholder="${esc(Art.BASE[i].name)}" aria-label="Character ${i + 1} name">
        <input data-cl="${i}" maxlength="60" value="${esc(c.line)}" placeholder="A short line about them" aria-label="Character ${i + 1} line">
        <div class="castB"><button class="ghost sm" data-pic="${i}">${c.img ? 'Change picture' : 'Add picture'}</button>${c.img ? `<button class="ghost sm" data-nopic="${i}">Drawn picture</button>` : ''}${Art.isEdited(i) ? `<button class="ghost sm" data-reset="${i}">Original</button>` : ''}</div></div>
      </li>`).join('')}</ol>
      <p class="err" id="err" aria-live="polite"></p>
      <button class="ghost" id="resetAll">Back to the original cast</button>
      <button class="go big" id="done2">Close</button>
      <input type="file" id="picIn" accept="image/*" hidden>
    </main>`;
  }
  // ---- publishing cast.json to the repo with the admin's own GitHub key ----
  const b64 = (str) => { const by = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(bin); };
  async function publishCast() {
    const tok = store.get(GHT, '');
    if (!tok) return { err: 'nokey' };
    const list = Art.castOf();
    const body = JSON.stringify({ v: 1, cast: list });
    if (body.length > 900000) return { err: 'big' };
    const url = `https://api.github.com/repos/${GH.owner}/${GH.repo}/contents/${GH.path}`;
    const hd = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${tok}`, 'X-GitHub-Api-Version': '2022-11-28' };
    try {
      let sha;
      const g = await fetch(`${url}?ref=${GH.branch}&t=${Date.now()}`, { headers: hd, cache: 'no-store' });
      if (g.status === 401) return { err: 'auth' };
      if (g.ok) { const j = await g.json(); sha = j.sha; } else if (g.status !== 404) return { err: g.status === 403 ? 'perm' : 'net' };
      const put = await fetch(url, { method: 'PUT', headers: { ...hd, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Update the game cast', content: b64(body + '\n'), branch: GH.branch, ...(sha ? { sha } : {}) }) });
      if (put.status === 401) return { err: 'auth' };
      if (put.status === 403 || put.status === 404) return { err: 'perm' };
      if (put.status === 409 || put.status === 422) return { err: 'clash' };
      if (!put.ok) return { err: 'net' };
      PUB = list; try { localStorage.setItem(PUBC, JSON.stringify(PUB)); } catch (e) { /* ignore */ }
      store.del(DRAFT);
      return { ok: true };
    } catch (e) { return { err: 'net' }; }
  }
  const PUB_ERR = {
    nokey: 'Set up the publishing key first.',
    auth: 'GitHub did not accept the publishing key. It may be mistyped or expired. Tap the key button to paste a new one.',
    perm: 'The key works but cannot change MoleInTheFab. Give it Contents: Read and write on that repo.',
    clash: 'Someone published at the same moment. Tap Publish again.',
    big: 'The pictures are too big together. Use the drawn picture for a few characters and try again.',
    net: 'Could not reach GitHub. Check your connection and try again.',
  };
  function keySheet() {
    const has = !!store.get(GHT, '');
    openSheet(`<h2>Publishing key</h2><p class="small">Only you need this. It's a GitHub key that lets this phone update the cast file on your site. It stays on this phone.</p>
      <ol class="steps"><li>On GitHub, open Settings, then Developer settings, then Personal access tokens, then <b>Fine-grained tokens</b>.</li><li>Tap <b>Generate new token</b>. Under Repository access pick <b>Only select repositories</b> and choose <b>MoleInTheFab</b>.</li><li>Under Permissions, set <b>Contents</b> to <b>Read and write</b>. Leave everything else alone.</li><li>Generate it, copy it and paste it below.</li></ol>
      <input id="tokIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${has ? 'Key saved. Paste a new one to replace it' : 'Paste the key here'}" aria-label="Publishing key">
      <p class="err" id="kerr"></p>
      <button class="go big" id="tokSave">Save key</button>${has ? '<button class="ghost" id="tokDel">Forget the key on this phone</button>' : ''}<button class="ghost" id="tokX">Close</button>`, (m, close) => {
      $('#tokX', m).onclick = close;
      $('#tokSave', m).onclick = () => {
        const v = ($('#tokIn', m).value || '').trim();
        if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v)) { $('#kerr', m).textContent = 'That does not look like a GitHub key. It starts with github_pat_.'; return; }
        store.set(GHT, v); close(); render(); toast('Key saved on this phone');
      };
      const d = $('#tokDel', m); if (d) d.onclick = () => { store.del(GHT); close(); render(); toast('Key removed from this phone'); };
    });
  }
  // shrink a chosen photo to a small square so it saves and sends quickly
  function picToData(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file); const im = new Image();
      im.onload = () => { try { const N = 128, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const x = cv.getContext('2d'); const sz = Math.min(im.naturalWidth, im.naturalHeight); x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.drawImage(im, (im.naturalWidth - sz) / 2, (im.naturalHeight - sz) / 2, sz, sz, 0, 0, N, N); URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.82)); } catch (e) { no(e); } };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error('img')); };
      im.src = url;
    });
  }
  function castChanged(rerender) {
    const err = $('#err');
    if (!saveDraft()) { if (err) err.textContent = 'This phone is out of space for pictures. Try fewer or smaller ones.'; }
    else if (err) err.textContent = '';
    const pb = $('.pubBox'); if (pb && !rerender) { pb.outerHTML = pubBoxHtml(); bindPubBox(); }
    if (rerender) { const y = window.scrollY; render(); window.scrollTo && window.scrollTo(0, y); }
  }
  function castMsgs(send) { send({ t: 'castReset' }); Art.castOf().forEach((c, i) => { if (Art.isEdited(i)) send({ t: 'castOne', i, c }); }); }
  function castToAll() { if (!NET || !NET.host) return; NET.seats.forEach((s) => { if (s.c) castMsgs((m) => s.c.send(m)); }); hostSync(); }

  function setupHtml() {
    const P = localSetup;
    const n = P.length;
    return `<main class="setup"><header class="bar"><button class="ghost sm" id="back">Back</button><h2>Who's playing?</h2><span></span></header>
      <p class="modeLabel">${edition(afterHours(), starterOn())}</p>
      <p class="hint">Sit in a circle in this order. ${n < M.MIN ? `Add ${M.MIN - n} more.` : salesMode() ? `${M.ROLE_COUNTS[n][0]} Loyal Employees and ${n - M.ROLE_COUNTS[n][0]} Spies.` : `${n} players: ${M.ROLE_COUNTS[n][0]} Loyal Employees, ${M.ROLE_COUNTS[n][1]} ${M.ROLE_COUNTS[n][1] > 1 ? 'Spies' : 'Spy'}, 1 Fixer.`}</p>
      <ol class="seats">${P.map((p, i) => `<li><span class="avBtn mys">${Art.mystery()}</span><input data-nm="${i}" maxlength="14" value="${esc(p.name)}" placeholder="Name" aria-label="Player ${i + 1} name">${n > M.MIN ? `<button class="rm" data-rm="${i}" aria-label="Remove">×</button>` : '<span></span>'}</li>`).join('')}</ol>
      <div class="row">${n < M.MAX ? '<button class="ghost" id="add">+ Add player</button>' : ''}</div>
      <p class="fine">Everyone gets a random character when the cards are dealt.</p>
      <p class="err" id="err"></p>
      <button class="go big" id="start">Deal secret roles</button>
    </main>`;
  }

  function lobbyHtml() {
    const L = NET.lobby || { players: [] };
    const host = NET.host;
    const n = L.players.length;
    const link = `${location.origin}${location.pathname}?join=${NET.code}&v=${APP_VER}`;
    return `<main class="lobby"><header class="bar"><button class="ghost sm" id="leave">Leave</button><h2>Room</h2><span></span></header>
      <p class="modeLabel">${edition(L.night, L.starter)}${L.night ? '' : ''}</p>
      <div class="code"><small>Room code</small><b>${esc(NET.code)}</b><div class="share"><button class="ghost sm" id="copy">Copy invite link</button><button class="ghost sm" id="qr">Show QR</button></div></div>
      ${host && NET.room && NET.room.relays != null ? `<p class="fine netStat">v${APP_VER} · ${NET.room.relays ? 'online relays ready: ' + NET.room.relays + ' of 2' : 'relays not reachable, direct link only'}</p>` : ''}
      <p class="hint"><b>${L.players.filter(p=>p.online).length}/${n} connected</b> · ${L.players.some(p=>!p.online) ? 'Waiting for offline players to return.' : n < M.MIN ? `Need ${M.MIN - n} more${host ? ' or add bots' : ''}.` : 'Ready to play'}</p>
      ${L.recap ? `<details class="recap"><summary>Last game · ${esc(L.recap.score)}</summary><p>${esc(L.recap.line)}</p></details>` : ''}
      <ol class="seats lob ng-lobby">${L.players.map((p, i) => `<li class="ng-lobby__seat${p.online ? '' : ' off'}${p.bot ? ' ng-lobby__seat--bot' : ''}${i === NET.seat ? ' ng-lobby__seat--you' : ''}" style="--k:${i}"><span class="ng-lobby__face">${av(p.av)}</span><b class="ng-lobby__name" title="${esc(p.name)}">${esc(p.name)}</b><span class="ng-lobby__tags">${i === 0 ? '<em>host</em>' : ''}${i === NET.seat ? '<em>you</em>' : ''}${p.bot ? '<em class="ng-lobby__bot">bot</em>' : ''}${p.online ? '' : '<em>offline</em>'}</span>${host && i > 0 ? `<button class="rm ng-lobby__x" data-kick="${i}" aria-label="Remove ${esc(p.name)}">×</button>` : ''}</li>`).join('')}</ol>
      ${host && n < M.MAX ? `<button class="ghost big" id="addbot">+ Add a bot<small>${n < M.MIN ? 'Fill empty seats. Bots play on your phone.' : 'Bots play on your phone.'}</small></button>` : ''}
      ${host ? `<button class="go big" id="ostart" ${n < M.MIN || n > M.MAX || L.players.some(p=>!p.online) ? 'disabled' : ''}>Start with ${n} players</button>` : '<p class="wait">Waiting for the host to start…</p>'}
      <p class="fine">${host ? 'Keep this tab open while hosting. If you refresh, tap Restore room.' : 'Share the code with your friends. Keep this tab open to rejoin.'}</p>
      <input type="hidden" id="link" value="${esc(link)}">
    </main>`;
  }

  // ---------- game screen ----------
  function curView() {
    if (MODE === 'local') return M.viewFor(S, holder == null ? -1 : holder);
    if (NET && NET.host) return withOnline(M.viewFor(S, 0));
    return V;
  }
  function withOnline(v) {
    if (NET?.host) {
      v.online = NET.seats.map(s => !!s.online);
      v.deadline = NET.deadline || 0;
      v.hostNow = Date.now();
      v.match = NET.match;
    }
    return v;
  }
  // local mode: which seat must hold the phone right now
  function needSeat(v) {
    if (v.phase === 'receipt') return v.night.receipt.eligible.find(i => !v.night.receipt.done.includes(i)) ?? null;
    if (v.phase === 'roles') { for (let i = 0; i < v.n; i++) if (!v.seen.includes(i)) return i; return null; }
    if (v.phase === 'mail' && v.mail) { const c = v.mail.clerks.find((i) => !v.mail.seen.includes(i) && !v.players[i].out); return c != null ? c : null; }
    if (v.phase === 'give') return v.lead;
    if (v.phase === 'play') return !v.played.lead ? v.lead : v.partner;
    if (v.phase === 'hr' && v.stmtDone) {
      if (!v.stmtDone.lead && !v.players[v.ship.lead].out) return v.ship.lead;
      if (!v.stmtDone.partner && !v.players[v.ship.partner].out) return v.ship.partner;
    }
    if (v.phase === 'power' && v.power) {
      if (v.power.kind === 'peek') return v.power.by;
      if (v.power.kind === 'check' && v.power.target != null) return v.power.by;
    }
    return null;
  }

  // Public order information is identical on every phone, including during a re-vote.
  const chipIcon = `<svg viewBox="0 0 56 56" aria-hidden="true">
    <g fill="none" stroke="#efa73d" stroke-width="4" stroke-linecap="round">
      <path d="M16 5v46M24 5v46M32 5v46M40 5v46M5 16h46M5 24h46M5 32h46M5 40h46"/>
    </g>
    <rect x="9" y="9" width="38" height="38" rx="8" fill="#122c44" stroke="#356687" stroke-width="2"/>
    <rect x="15" y="15" width="26" height="26" rx="5" fill="#204666" stroke="#6bc7db"/>
    <path d="M19 34l5-13h2l5 13m-10-4h8m6-9v13" stroke="#fff2ce" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  const qty = order => order.quantity.toLocaleString('en-US');
  const price = order => '$' + order.millions + 'M';
  function orderSlip(order, n) {
    return `<div class="orderSlip">${chipIcon}<div><small>Order ${n} · 1 point</small>
      <b>${esc(order.customer)}</b></div><div><strong>${price(order)}</strong>
      <span>${qty(order)} AI chips</span></div></div>`;
  }
  // The sitcom always uses the original cast, even at a table with custom names and photos.
  function gossipFace(author) {
    if (author === CEO) return Art.role('ceo');
    const i = Art.BASE.findIndex(c => c.name === author);
    return i >= 0 ? Art.avatar(i, true) : Art.role('wife');
  }
  function officeGossip(lines, label) {
    return `<section class="salesChat adult gossip"><header>${bubbleIcon} Staff chat <small>${esc(label)}</small></header>
      ${lines.map(([author, text]) => author === 'System' ? `<div class="systemLine">${esc(text)}</div>` : `<div class="gLine${author === CEO ? ' boss' : ''}">
        ${gossipFace(author)}<p><b>${esc(author)}</b> ${esc(text)}</p></div>`).join('')}</section>`;
  }
  const gossipLabel = i => ['All staff', 'Replies', 'Later that night', 'The morning after'][i];
  function readGossip(v) {
    openSheet(`<h2>Dex’s group chat</h2><p class="small">Public chat · Safe to show the table</p>
      ${v.gossip.map((lines, i) => officeGossip(lines, gossipLabel(i))).join('')}
      <button class="go big" id="backToTable">Back to the game</button>`,
      (m, close) => { m.parentNode.classList.add('publicChat'); $('#backToTable', m).onclick = close; });
  }
  function salesChat(v, record) {
    if (v.adult && v.gossip?.length) {
      const before = window.AfterHours.beats(v.projects.slice(0,-1), false);
      const chapter = v.gossip.length-1;
      return v.gossip.length > before ? officeGossip(v.gossip[chapter], gossipLabel(chapter)) : '';
    }
    if (v.direct && v.projects.length % 2 === 0) return '';
    if (!record?.order || record.chat == null) return '';
    const pool = v.adult ? window.AfterHours.afterDark : window.AfterHours.banter;
    const lines = pool[record.kind][record.chat % pool[record.kind].length];
    if (!lines) return '';
    const { order } = record;
    const fields = { lead: nm(v, record.lead), partner: nm(v, record.partner), client: order.customer, qty: qty(order), price: price(order) };
    const format = t => esc(t.replace(/\{(lead|partner|client|qty|price)\}/g, (_,key) => fields[key]));
    return `<section class="salesChat${v.adult ? ' adult' : ''}"><header>${bubbleIcon} Office chat <small>${v.adult ? 'After Hours · 18+' : 'Quarkwell Chips'}</small></header>
      ${lines.map(([author, line], i) => `<p class="${i%2 ? 'reply' : ''}"><b>${format(author)}</b> ${format(line)}</p>`).join('')}</section>`;
  }
  // A Classic file as a stamped document. kind 'C' | 'L'; hidden = face down.
  // opt: tag 'div' | 'button', attrs (extra attributes, already escaped), pick (selectable), picked, cls, extra (inner HTML)
  function fileArt(kind, opt = {}) {
    const k = opt.hidden || !kind ? 'hidden' : kind === 'C' ? 'clean' : 'leak';
    const tag = opt.tag === 'button' ? 'button' : 'div';
    // one state word per file: the stamp. A face-down file keeps its plain label.
    const label = k === 'hidden' ? '<span class="ng-file__label">File</span>' : `<span class="ng-sr">${k === 'clean' ? 'Clean file' : 'Leaky file'}</span>`;
    return `<${tag}${tag === 'button' ? ' type="button"' : ''} class="ng-file ng-file--${k}${opt.pick ? ' ng-file--pick' : ''}${opt.picked ? ' is-picked' : ''}${opt.cls ? ' ' + opt.cls : ''}"${opt.attrs || ''}>`
      + `<span class="ng-file__tab" aria-hidden="true"></span>${label}${k === 'hidden' ? '' : `<b class="ng-stamp" aria-hidden="true">${k === 'clean' ? 'CLEAN' : 'LEAKY'}</b>`}${opt.extra || ''}</${tag}>`;
  }
  // the call to action on a file is an icon, never a word: ship (arrow), picked (check), pick (empty ring), locked (padlock)
  const FILE_CTA = {
    ship: '<svg viewBox="0 0 20 20"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    picked: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.8 10.4 8.7 13.2 14.4 7.2" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pick: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="2" fill="none" opacity=".6"/></svg>',
    locked: '<svg viewBox="0 0 20 20"><rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor"/><path d="M7 9V6.6a3 3 0 0 1 6 0V9" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  };
  function fileCta(kind) {
    return `<span class="ng-file__cta ng-file__cta--${kind}" aria-hidden="true">${FILE_CTA[kind]}</span>`;
  }
  const NG_ICON = {
    lead: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 12.5 1.2 5l3.6 2.6L8 2.6l3.2 5L14.8 5 14 12.5z" fill="currentColor"/></svg>',
    team: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5.6" cy="5.4" r="2.6" fill="currentColor"/><circle cx="10.8" cy="5.4" r="2.6" fill="currentColor" opacity=".75"/><path d="M1 14q.4-4.6 4.6-4.6T10.2 14zM8 14q.4-4.6 2.8-4.6T15 14z" fill="currentColor"/></svg>',
    out: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    suspended: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3" width="2.8" height="10" rx="1" fill="currentColor"/><rect x="9.2" y="3" width="2.8" height="10" rx="1" fill="currentColor"/></svg>',
    mail: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="3.5" width="13" height="9" rx="1.6" fill="currentColor"/><path d="M2 4.5 8 9l6-4.5" stroke="#1a1206" stroke-width="1.3" fill="none"/></svg>',
    off: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6.2q6-5 12 0M4.4 8.8q3.6-3 7.2 0" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="8" cy="12" r="1.5" fill="currentColor"/><path d="M2.5 2.5l11 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10 10l4 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    peek: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8q7-8 14 0-7 8-14 0z" fill="currentColor"/><circle cx="8" cy="8" r="2.4" fill="#0b1220"/></svg>',
    fire: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="12" r="2.4" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="12" r="2.4" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M5.6 10.4 12 1.5M10.4 10.4 4 1.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };
  // ---------- key moments: one "case file" layout for HR and the inquiry ----------
  // An inline siren badge replaces the 🚨 emoji everywhere in the HR flow.
  const SIREN = `<span class="ng-siren" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 20v-6.5a7 7 0 0 1 14 0V20z" fill="#ff4d6d"/><path d="M8.2 19v-5.4a3.8 3.8 0 0 1 3.8-3.8" stroke="#ffd0dc" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".85"/><rect x="3" y="19.2" width="18" height="3.3" rx="1.2" fill="#ffc778"/><path d="M12 1.6v2.6M3.6 5.2l1.9 1.8M20.4 5.2l-1.9 1.8M1 11.6h2.4M20.6 11.6H23" stroke="#ffc778" stroke-width="1.8" stroke-linecap="round"/></svg></span>`;
  const NG_MAIL = `<span class="ng-ico" aria-hidden="true">${NG_ICON.mail}</span>`;
  // title, sub: already escaped HTML. The narrator is the HR Department seal, never a cast face (cast faces are players).
  function caseHtml(title, sub, body = '', mod = '') {
    return `<section class="ng-case${mod ? mod.split(' ').map(m => ' ng-case--' + m).join('') : ''}"><div class="ng-case__hr"><span class="ng-case__spot" aria-hidden="true"></span>${Art.hrSeal()}${SIREN}</div>
      <span class="ng-case__kicker">${esc(CO)} · HR case file</span>
      <h2 class="ng-case__title">${title}</h2>${sub ? `<p class="ng-case__sub">${sub}</p>` : ''}${body}</section>`;
  }
  // cards: [{ seat, tag, say (escaped HTML), mod }]
  function evidenceHtml(v, cards, mod = '') {
    cards = cards.filter(c => c.seat != null && v.players[c.seat]);
    return `<div class="ng-evidence${mod ? ' ng-evidence--' + mod : ''}">${cards.map(c => `<div class="ng-evidence__card${c.mod ? ' ng-evidence__card--' + c.mod : ''}">
      <div class="ng-evidence__face">${av(v.players[c.seat].av)}</div><b class="ng-evidence__name">${esc(nm(v, c.seat))}</b>${c.tag ? `<small class="ng-evidence__tag">${c.tag.split(' · ').map(t => `<span class="ng-evidence__tagline">${esc(t)}</span>`).join('')}</small>` : ''}
      <p class="ng-evidence__say">${c.say}</p></div>`).join('')}</div>`;
  }
  // The inquiry's outcome: the suspended player (or the cleared pair) under a stamp.
  function verdictHtml(v, who, pair) {
    const seats = who == null ? pair.filter(i => i != null) : [who];
    return `<div class="ng-verdict ng-verdict--${who == null ? 'none' : 'out'}">${seats.map(i => `<span class="ng-verdict__who">${av(v.players[i].av)}<small>${esc(nm(v, i))}</small></span>`).join('')}<b class="ng-stamp ng-stamp--${who == null ? 'good' : 'bad'}">${who == null ? 'No action' : 'Suspended'}</b></div>`;
  }
  // The fired gag: a cardboard box with a desk plant and a mug.
  const FIRED_BOX = `<svg viewBox="0 0 120 100" aria-hidden="true">
    <path d="M37 44q-15-16-7-34 9 13 9 32" fill="#2e8f55"/><path d="M41 44q1-24 19-33-3 19-15 35" fill="#5fcf86"/><path d="M35 46q-19-4-27-19 17 1 29 16" fill="#3fae6a"/>
    <path d="M29 40h20l-2 14H31z" fill="#c8643b"/><rect x="27.5" y="37" width="23" height="5" rx="1.5" fill="#dd7a4e"/>
    <rect x="67" y="31" width="21" height="24" rx="3.5" fill="#f4f1ea"/><path d="M88 36q9 0 9 7.5T88 51" stroke="#f4f1ea" stroke-width="3.6" fill="none"/>
    <text x="77.5" y="46" font-size="8.5" font-weight="900" text-anchor="middle" fill="#c4163f" font-family="QuarkSans,system-ui,sans-serif">#1</text>
    <path d="M72 27q-3-4 0-8M79 26q-3-4 0-8" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M15 50h90l-5-8H20z" fill="#9a6634"/>
    <path d="M12 50h96l-6 46H18z" fill="#d9a066"/><path d="M12 50 3 63h29l6-13z" fill="#c38a52"/><path d="M108 50l9 13H88l-6-13z" fill="#c38a52"/>
    <path d="M15 58h90" stroke="#b9824a" stroke-width="2.4"/><rect x="40" y="66" width="40" height="15" rx="2" fill="#f6e2bd"/>
    <text x="60" y="76.5" font-size="7.4" font-weight="800" text-anchor="middle" fill="#6b4320" letter-spacing=".6" font-family="QuarkSans,system-ui,sans-serif">PERSONAL</text></svg>`;
  // "Shipment in transit": the deciding pair with a truck between them. The road moves (SVG transform only); still for reduced motion.
  function transitHtml(v, a, b) {
    const still = !!(window.FX && window.FX.reduced && window.FX.reduced());
    const anim = (vals, dur) => still ? '' : `<animateTransform attributeName="transform" type="translate" values="${vals}" dur="${dur}" repeatCount="indefinite"/>`;
    const who = (i) => `<span class="ng-transit__who">${v.players[i] ? av(v.players[i].av) : Art.mystery()}<small>${esc(nm(v, i))}</small></span>`;
    const truck = Art.scene('transit', { anim: false, cls: 'ng-transit__scene', faces: [a, b].map(i => v.players[i] ? v.players[i].av : null) });
    return `<div class="ng-transit ng-transit--scene" role="img" aria-label="Shipment in transit: ${esc(nm(v, a))} and ${esc(nm(v, b))} decide in secret">${who(a)}<div class="ng-transit__road">${truck}<small class="ng-transit__label">In transit</small></div>${who(b)}</div>`;
  }
  const thinking = '<span class="ng-thinking" aria-hidden="true"><i></i><i></i><i></i></span>';
  // the same dots inside a line of text: stays in the text flow, never floats off the card
  const thinkingInline = '<span class="ng-thinking ng-thinking--inline" aria-hidden="true"><i></i><i></i><i></i></span>';
  // A nicer "someone else is deciding" state: their portrait and an animated thinking indicator.
  // mini: a smaller, inline face for when the big ticket above already shows that player
  function waitingHtml(v, seat, text, mini = false) {
    const p = seat != null && v.players[seat];
    return `<div class="ng-waiting${mini ? ' ng-waiting--mini' : ''}" role="status"><div class="ng-waiting__face">${p ? av(p.av) : Art.mystery()}${thinking}</div><p class="ng-waiting__text wait">${text}</p></div>`;
  }
  // The thing being decided, drawn big inside the action card: the order as a ticket, with the pair.
  // seats: portraits to show (null = an empty seat still to be picked). stamp: [text, 'good'|'bad'].
  function heroItem(v, seats = [], stamp = null, compact = false) {
    const faces = seats.length ? `<div class="ng-hero-item__pair">${seats.map(i => i != null && !v.players[i] ? null : i).map(i => `<span class="ng-hero-item__who">${i == null ? Art.mystery() : av(v.players[i].av)}<small>${i == null ? '?' : esc(nm(v, i))}</small></span>`).join('<i class="ng-hero-item__plus" aria-hidden="true">+</i>')}</div>` : '';
    // the verdict sits below the key text, never on top of it
    const st = stamp ? `<div class="ng-hero-item__verdict"><div class="ng-verdict-stamp ng-verdict-stamp--${stamp[1]}"><b>${esc(stamp[0])}</b></div></div>` : '';
    if (!v.direct) {
      // Classic decides a chip launch: two face-down files from the pile.
      return `<div class="ng-hero-item ng-hero-item--files${compact ? ' ng-hero-item--compact' : ''}"><div class="ng-hero-item__ticket">
        <span class="ng-hero-item__no">Round ${Math.max(1, v.nom)} · Chip launch</span>
        <div class="ng-hero-item__files" aria-hidden="true">${Art.back()}${Art.back()}</div>
        <span class="ng-hero-item__qty">4 files drawn · 2 ship</span>${st}</div>${faces}</div>`;
    }
    const o = v.order, n = v.projects.length + (['result', 'inquiry', 'inquired'].includes(v.phase) ? 0 : 1);
    return `<div class="ng-hero-item${compact ? ' ng-hero-item--compact' : ''}"><div class="ng-hero-item__ticket">
      <span class="ng-hero-item__no">Order ${String(n).padStart(2, '0')} · 1 point</span>
      <span class="ng-hero-item__chip" aria-hidden="true">${chipIcon}</span>
      <b class="ng-hero-item__cust">${esc(o.customer)}</b>
      <strong class="ng-hero-item__val">${price(o)}</strong>
      <span class="ng-hero-item__qty">${qty(o)} AI chips</span>
      <i class="ng-hero-item__perf" aria-hidden="true"></i>${st}</div>${faces}</div>`;
  }
  // One scoreboard for every edition: two pip tracks. Classic marks its powers on the pips.
  function raceTrack(n, name, cls, powers, goal = 5) {
    const pips = Array.from({ length: goal }, (_, i) => {
      const pw = powers && powers[i + 1];
      return `<i data-n="${i + 1}" class="${i < n ? 'filled' : i === n ? 'ng-pip--next' : ''}${pw ? ` ng-pw ng-pw--${pw}` : ''}"${pw ? ` title="${esc(POWER_TXT[pw])}"` : ''}>${pw ? NG_ICON[pw] : ''}</i>`;
    }).join('');
    const pwText = powers ? Object.keys(powers).filter(k => powers[k]).map(k => `${k}: ${POWER_TXT[powers[k]]}`).join(', ') : '';
    return `<div class="${cls}"><strong>${name}</strong><b>${n}/${goal}</b><span aria-hidden="true">${pips}</span>${pwText ? `<small class="ng-sr">Powers at ${esc(pwText)}</small>` : ''}</div>`;
  }
  function starterScore(launches, leaks, goal = 5, loyalGoal = 5) {
    return `<section class="race">${raceTrack(launches, 'Delivered', 'launch', null, loyalGoal)}${raceTrack(leaks, 'Smuggled', 'leak', null, goal)}</section>`;
  }
  function starterRole(v, me) {
    const loyal = me.role === 'eng';
    const allies = me.knows.map(k => `<span>${av(v.players[k.p].av)}${esc(nm(v, k.p))}</span>`).join('');
    return `<div class="roleCard basic ${loyal ? 'good' : 'bad'}">
      <div class="rArt">${av(v.players[me.seat].av)}</div>
      <b>${esc(nm(v, me.seat))}, you’re a</b>
      <h2>${loyal ? 'Loyal Employee' : 'Spy'}</h2>
      <p>${loyal ? `Get <b>${v.loyalWin} orders</b> to their customers before the Spies steal <b>${v.spyWin}</b>. You always deliver, so choose a teammate you trust.` : `Smuggle <b>${v.spyWin} shipments to China</b> with your fellow Spies. You can also deliver an order to gain trust.`}</p>
      ${allies ? `<div class="knows"><b>Fellow Spies</b>${allies}</div>` : `<p class="small">There are ${v.n - M.ROLE_COUNTS[v.n][0]} hidden Spies. Only they can steal a shipment.</p>`}
    </div>`;
  }
  function privateMove(loyal, local, order, hero = '') {
    return `<div class="say"><span class="eyebrow">Private · ${loyal ? 'Loyal Employee' : 'Spy'}</span>
      <h2>${loyal ? 'Confirm delivery' : 'Where do the chips go?'}</h2>
      <p>${loyal ? 'If this shipment goes missing, you’ll know your teammate stole it.' : 'One Spy can divert the whole shipment. Delivering instead may win you some trust.'}</p></div>${hero}
      <div class="ng-choices${loyal ? ' ng-choices--one' : ''}">
      <button class="big deliver ng-choice ng-choice--deliver" data-play="0"><span class="ng-choice__icon" aria-hidden="true">${Art.icon('deliver')}</span><span class="ng-choice__text">Deliver to customer<small>${esc(order.customer)} · ${qty(order)} chips</small></span></button>
      ${loyal ? '' : `<button class="big sabotage ng-choice ng-choice--smuggle" data-play="1"><span class="ng-choice__icon" aria-hidden="true">${Art.icon('smuggle')}</span><span class="ng-choice__text">Smuggle to China<small>Steal this shipment for the Spies</small></span></button>`}</div>
      ${local ? '<button class="link" id="hide">Hide my screen</button>' : ''}`;
  }
  function hint(text) {
    return !tipsOn() || !text ? '' : `<p class="brief">${text}</p>`;
  }
  function recordFor(v, seat, before = Infinity) {
    const games = v.projects.filter(r => r.round < before && [r.lead, r.partner].includes(seat));
    if (!v.projects.length) return '';
    if (!games.length) return 'First turn';
    const missing = games.filter(r => r.kind === 'leak').length;
    return missing ? `${missing} of ${games.length} stolen` : `${games.length} delivered`;
  }
  function projectLog(v) {
    if (!v.projects.length) return '';
    const over = v.phase === 'over';
    const replay = v.adult && v.gossip?.length
      ? `<button class="link readGossip" id="readGossip">${bubbleIcon} Staff chat history</button>` : '';
    return `${replay}<details class="projects"><summary>${over && v.leaks ? 'Who stole the chips?' : 'Order history'} · ${v.projects.length}</summary>
      ${v.projects.slice().reverse().map((r,i) => `<div><span>#${v.projects.length - i}</span><b>${esc(nm(v,r.lead))} + ${esc(nm(v,r.partner))}</b>
      <em class="${r.kind}">${r.kind === 'clean' ? 'Delivered' : 'Stolen'}</em>
      <small>${esc(r.order.customer)} · ${price(r.order)}${over && r.saboteurs.length ? ` · Stolen by ${r.saboteurs.map(i => esc(nm(v,i))).join(' &amp; ')}` : ''}</small></div>`).join('')}</details>`;
  }
  // Secret votes come out here, once the game is over. Spies are marked so the table can argue about it.
  function voteReveal(v) {
    if (!v.ballots.length) return '';
    const who = (b, yes) => Object.keys(b.votes).filter(i => !!b.votes[i] === yes)
      .map(i => `<span${M.isSpy(v.players[i].role) ? ' class="spy"' : ''}>${esc(nm(v,i))}</span>`).join(', ') || 'Nobody';
    return `<details class="projects ng-votelog"><summary>Who voted for what? · ${v.ballots.length}</summary>
      ${v.ballots.map(b => { const r = b.ok && v.projects.find(r => r.round === b.round);
        return `<div><span>#${b.order}</span><b>${pairNames(v,[b.lead,b.partner])}</b><em class="${r ? r.kind : ''}">${r ? r.kind === 'leak' ? 'Stolen' : 'Delivered' : 'Rejected'}</em>
        <small>For: ${who(b,true)}<br>${b.final ? 'Other pair' : 'Against'}: ${who(b,false)}</small></div>`; }).join('')}
      <p class="small">Spies are in pink.</p></details>`;
  }
  const onOrder = (r,i) => r.lead === i || r.partner === i;
  const pairNames = (v,ids) => ids.map(i=>esc(nm(v,i))).join(' + ');
  function playerRecord(v,i) {
    const rows = v.ballots.filter(b=>b.votes[i] != null).reverse();
    return `<p class="small">${recordFor(v,i) || 'No completed orders yet'}</p>` +
      (rows.length ? `<details class="voteRecord"><summary>${v.secretVotes ? 'How they voted' : 'Public votes'} · ${rows.length}</summary>${rows.map(b=>{
        const r = v.projects.find(x=>x.round===b.round);
        return `<p><b>#${b.order} · ${b.votes[i]?'Backed':b.final?'Preferred the other pair':'Rejected'}</b><br>${pairNames(v,[b.lead,b.partner])} · ${r ? r.kind==='leak' ? 'Stolen':'Delivered' : b.ok ? 'Approved':'Rejected'}</p>`;
      }).join('')}</details>` : '');
  }
  function evidence(v) {
    const pair = [v.lead,v.partner];
    const prior = [...v.projects].reverse();
    const r = prior.find(r=>r.kind==='leak' && pair.some(i=>onOrder(r,i))) || prior.find(r=>pair.some(i=>onOrder(r,i)));
    if (!r) return 'One Spy can steal the order. If you reject this pair, who would you pick?';
    const b = v.ballots.find(b=>b.round===r.round);
    const backers = b ? Object.keys(b.votes).filter(i=>b.votes[i]).map(i=>esc(nm(v,i))) : [];
    return `Order ${v.projects.indexOf(r)+1} · ${pairNames(v,[r.lead,r.partner])} · ${r.kind==='leak'?'Stolen':'Delivered'}${backers.length?`<br>Backed by ${backers.join(', ')}`:b?`<br>Approved ${b.backs}–${b.blocks}`:''}`;
  }
  function hrQuestion(v) {
    for (const i of [v.lead,v.partner]) {
      const lost=v.projects.filter(r=>r.kind==='leak' && onOrder(r,i));
      const different = new Set(lost.map(r=>r.lead===i?r.partner:r.lead)).size;
      if (different>1) return `${esc(nm(v,i))}, ${lost.length} orders missing with ${different} different partners. What should we make of that?`;
      if (lost.length>1) return v.secretVotes ? 'Same pair, another missing order. Who still wants to vouch for them?' : 'Same pair, another missing order. Who backed them both times?';
    }
    const bystander=v.projects.at(-1).witness;
    if (bystander!=null && !v.players[bystander].out) {
      const backed = v.projects.filter(r => r.kind==='leak' && v.ballots.some(b=>b.round===r.round && b.votes[bystander])).length;
      const name=esc(nm(v,bystander));
      if (v.secretVotes) return `${name}, you weren’t on this one. Which of them would you trust with the next order?`;
      if (backed>1) return `${name}, you backed ${backed} orders that went missing. Who keeps convincing you?`;
      return `${name}, you backed them. Which one would you trust with the next order?`;
    }
    return 'You both signed for it. Tell us where the chips went.';
  }
  function punchline(v) {
    if(!v.adult) return '';
    if(v.phase==='voted' && !v.voteShown.ok && v.blocks===1 && !v.projects.length)
      return '<p class="quip">Minutes of the meeting · No chips have moved.</p>';
    if(v.phase==='inquired' && v.inqShown.who!=null && v.leaks===1)
      return `<p class="quip">HR · ${esc(nm(v,v.inqShown.who))}, your pass still works at the canteen.</p>`;
    return '';
  }
  function receipt(v) {
    const stolen=v.ship.kind==='leak';
    const spyPoint=v.leaks===v.spyWin-1, loyalPoint=v.launches===v.loyalWin-1;
    const outcome=stolen?'Smuggled':'Delivered';
    const line=loyalPoint && spyPoint ? `${v.launches}–${v.leaks}. The next order decides the game.` :
      loyalPoint || spyPoint ? (spyPoint?'One more theft and the Spies win.':'One more delivery and the Loyal Employees win.') :
      stolen ? 'At least one of the pair is a Spy.' : 'Both chose delivery. A Spy can do that too.';
    return `<div class="receipt ${stolen?'diverted':'received'}">
      <div class="receiptMeta"><b>Order ${String(v.projects.length).padStart(2,'0')}</b><span>${esc(v.order.customer)} · ${price(v.order)}</span></div>
      <h2 class="stamp">${outcome}</h2>
      <strong>${stolen?'To China · Spies +1':'To customer · Loyal Employees +1'}</strong>
      <div class="handled">${pairNames(v,[v.lead,v.partner])}</div></div>
      <p class="resultReason">${line}</p>`;
  }
  // Facts used by both the live reveal and the keepsake. Read these only at game over.
  function caseSummary(v) {
    const last=v.projects.at(-1);
    const lines=[];
    if(last && (v.launches===v.loyalWin || v.leaks===v.spyWin)){
      const names=ids=>ids.map(i=>nm(v,i)).join(' and ');
      if(last.kind==='leak'){
        lines.push(`${names(last.saboteurs)} stole the final shipment.`);
        if(last.saboteurs.length===1) {
          const thief=last.saboteurs[0];
          const clean=v.projects.filter(r=>r.kind==='clean' && onOrder(r,thief)).length;
          if(clean)lines.push(`${nm(v,thief)} delivered ${clean} earlier order${clean===1?'':'s'}.`);
        }
      } else lines.push(`${names([last.lead,last.partner])} delivered the winning order.`);
      const backers=v.players.map((p,i)=>({i, count:v.projects.filter(r=>r.kind==='leak' && !onOrder(r,i) && v.ballots.some(b=>b.round===r.round && b.votes[i])).length}))
        .filter(a=>v.players[a.i].role==='eng' && a.count>=2).sort((a,b)=>b.count-a.count);
      if(backers.length) {
        const a=backers[0];
        lines.push(`${nm(v,a.i)} backed ${a.count} pairs that lost chips. Still loyal.`);
      } else if (lines.length === 1) {
        const spy = [last.lead,last.partner].find(i=>v.players[i].role==='mole');
        const ballot = v.ballots.find(b=>b.round===last.round);
        if (last.kind==='clean' && spy!=null) lines.push(`${nm(v,spy)} was a Spy and chose delivery.`);
        else if (ballot && ballot.blocks===0) lines.push('Everyone approved the final pair.');
        else if (ballot && ballot.backs===ballot.blocks+1) lines.push('One vote decided the final pair.');
        else if (last.kind==='leak' && last.saboteurs.length===1) {
          const thief=last.saboteurs[0];
          const count=v.projects.filter(r=>r.saboteurs?.includes(thief)).length;
          if(count>1) lines.push(`${nm(v,thief)} smuggled ${count} of the ${v.leaks} missing shipments.`);
        }
      }
    } else lines.push(v.why);
    return {title:v.winner==='eng'?'Loyal Employees win':v.winner==='spy'?'Spies win':'Game over', lines};
  }
  function ending(v) {
    const {lines}=caseSummary(v);
    return `${finaleHtml(v)}<div class="ending ng-ending ${v.winner==='eng'?'goodT':'badT'}"><p>${esc(lines.slice(0,2).join(' '))}</p>
      ${lines.length>2?`<p class="aside">${esc(lines[2])}</p>`:''}
      <button id="keepsake" class="ghost big">View match card</button></div>`;
  }
  // A finished game's public record only. No join codes, photos, tokens or hidden votes.
  // Drawn small (720x900) the moment the sheet opens, in the winning side's colours, and never left on "Preparing…".
  function matchCard(v) {
    if (v.phase!=='over' || !v.direct) return;
    const {title,lines}=caseSummary(v);
    const spies=v.players.filter(p=>p.role==='mole');
    const spyWin=v.winner==='spy';
    const atlas=new Image();
    atlas.src=$('#castFaces').getAttribute('href');
    openSheet(`<h2>Match card</h2>
      <p class="small">Includes player names and the final reveal.</p>
      <canvas id="souvenir" class="ng-matchcard ng-matchcard--${spyWin?'spy':'loyal'}" width="720" height="900" aria-label="${esc(title)}"></canvas>
      <p class="err" id="cardError" aria-live="polite"></p>
      <a id="saveCard" download="Internal-Affairs.jpg" class="go big" aria-busy="true">Preparing…</a>`, m=>{
      const canvas=$('#souvenir',m), download=$('#saveCard',m);
      let ready=false, drawn=false;
      const finish=href=>{ if (ready || !m.isConnected) return; ready=true; download.href=href; download.textContent='Save match card'; download.removeAttribute('aria-busy'); };
      const fail=()=>{ if (ready) return; ready=true; $('#cardError',m).textContent='Couldn’t prepare this card. Your results are still on the table.'; canvas.remove(); download.remove(); };
      // the button works as soon as the card is drawn: a tap before the background export encodes it there and then
      download.addEventListener('click',e=>{
        if (ready) return;
        if (!drawn) { e.preventDefault(); return; }
        try { finish(canvas.toDataURL('image/jpeg',.92)); } catch(err) { e.preventDefault(); fail(); }
      });
      const draw=faces=>{
        const c=canvas.getContext('2d');
        c.setTransform(720/540,0,0,720/540,0,0);
        // winner's palette: emerald for the Loyal team, deep red and rose for the Spies
        const pal=spyWin
          ? {top:'#6b1430',bottom:'#1a050c',accent:'#ffb3c4',strong:'#ff5d82',grid:'#ff9db306'}
          : {top:'#0f6248',bottom:'#03201a',accent:'#b3ead2',strong:'#3ee0a1',grid:'#c8ffe706'};
        const paper='#fff6de',gold='#ffcb7e',ink='#142f2e';
        const font=(size,face='QuarkSans',weight='700')=>{c.font=weight+' '+size+'px '+face+', sans-serif';};
        const write=(s,x,y,col=paper,align='center',width=475)=>{ c.fillStyle=col; c.textAlign=align; c.fillText(s,x,y,width); };
        const rule=y=>{c.fillStyle='#fcf3ce42'; c.fillRect(30,y,480,1);};
        const wash=c.createLinearGradient(0,0,470,650);
        wash.addColorStop(0,pal.top);wash.addColorStop(1,pal.bottom);
        c.fillStyle=wash;c.fillRect(0,0,540,675);
        const glow=c.createRadialGradient(270,130,10,270,130,300);
        glow.addColorStop(0,pal.strong+'55');glow.addColorStop(1,pal.strong+'00');
        c.fillStyle=glow;c.fillRect(0,0,540,675);
        c.fillStyle=pal.grid;for(let i=12;i<540;i+=26)c.fillRect(i,0,1,675);
        font(13);write('Q U A R K W E L L',30,41,gold,'left');
        write('CASE CLOSED     /     '+v.projects.length+' ORDERS',510,41,pal.accent,'right');
        rule(59);
        font(46,'QuarkDisplay');write(title,270,120);
        font(19);write(v.launches+' delivered    /    '+v.leaks+' smuggled',270,158,gold);
        const gap=spies.length>=4?115:140;
        const size=spies.length>=4?104:127;
        const tile=faces ? faces.naturalWidth/4 : 0;
        font(13);write(spyWin?'T H E   S P I E S   G O T   A W A Y':'T H E   S P I E S   W E R E   C A U G H T',270,206,pal.accent);
        spies.forEach((p,i)=>{
          const n=p.av ?? i;
          const offset=i-(spies.length-1)/2;
          c.save(); c.translate(270+gap*offset,319); c.rotate(offset*.055);
          c.shadowColor='#05050599'; c.shadowBlur=15;c.shadowOffsetY=8;
          c.fillStyle=paper;c.beginPath();
          c.roundRect(-size/2,-85,size,170,7);c.fill();
          c.shadowColor='transparent';
          c.fillStyle=ink;c.fillRect(-11,-77,22,4);
          if (faces) c.drawImage(faces,n%4*tile+3,Math.floor(n/4)*tile+3,tile-6,tile-6,8-size/2,-65,size-16,size-16);
          else { c.fillStyle=pal.top; c.beginPath(); c.arc(0,-65+(size-16)/2,(size-16)/2,0,7); c.fill(); }
          font(16); write(p.name,0,size-62,ink,'center',size-12);
          c.fillStyle=ink;
          for(let j=0;j<34;j++)c.fillRect(j*2.2-37,71,(j+n)%3===0?1.9:1,6);
          if (!spyWin) { // a red CAUGHT stamp across each unmasked Spy
            c.save(); c.translate(0,-8); c.rotate(-.32);
            font(20,'QuarkSans','800'); c.beginPath(); c.roundRect(-size*.44,-17,size*.88,31,5);
            c.fillStyle='#fff6dee6'; c.fill(); c.strokeStyle='#c4163f'; c.lineWidth=3.5; c.stroke();
            c.fillStyle='#c4163f'; c.textAlign='center'; c.fillText('CAUGHT',0,6,size*.78);
            c.restore();
          }
          c.restore();
        });
        const step=Math.min(45,432/Math.max(v.projects.length,1));
        v.projects.forEach((r,i)=>{
          const x=270+(i-(v.projects.length-1)/2)*step;
          c.beginPath();c.roundRect(x-step*.42,431,step*.84,8,3);
          c.fillStyle=r.kind==='clean'?'#89d9ab':'#fb8f7b';c.fill();
        });
        font(21);write(lines[0],270,487,paper,'center',464);
        font(17,'QuarkSans','400');lines.slice(1).forEach((s,i)=>write(s,270,517+27*i,pal.accent,'center',465));
        rule(578);
        font(35,'QuarkDisplay');write('Internal',267,633,paper,'right');
        font(35,'QuarkDisplay','italic 700');write('Affairs',275,633,gold,'left');
      };
      const exportCard=()=>{
        // toBlob first; if it's slow (or missing), a data URL after 1.5 s so the button never sticks
        if (ready) return;
        const late=setTimeout(()=>{ if (ready) return; try { finish(canvas.toDataURL('image/jpeg',.92)); } catch(e) { fail(); } },1500);
        try {
          canvas.toBlob(b=>{ clearTimeout(late); if (ready) return; if (b) finish(URL.createObjectURL(b)); else { try { finish(canvas.toDataURL('image/jpeg',.92)); } catch(e) { fail(); } } },'image/jpeg',.92);
        } catch(e) { clearTimeout(late); try { finish(canvas.toDataURL('image/jpeg',.92)); } catch(e2) { fail(); } }
      };
      try {
        // draw as soon as the portraits decode off the main thread (never more than 600 ms), then export
        const wait=Promise.race([Promise.all([atlas.decode().then(()=>true,()=>false),document.fonts.ready]),new Promise(r=>setTimeout(()=>r(null),600))]);
        wait.then(res=>{
          if (!m.isConnected) return;
          try {
            draw((res && res[0]) || (atlas.complete && atlas.naturalWidth>0) ? atlas : null);
            drawn=true; download.textContent='Save match card'; download.removeAttribute('aria-busy');
            setTimeout(()=>{ if (m.isConnected) exportCard(); },400); // after the sheet has slid in
          } catch(e) { fail(); }
        });
      } catch(e) { fail(); }
    });
  }


  function pair(v) {
    return `<div class="duo">${[v.lead,v.partner].map(i => `<div>${av(v.players[i].av)}<b>${esc(nm(v,i))}</b><small>${recordFor(v,i,v.nom)}</small></div>`).join('<strong>+</strong>')}</div>`;
  }
  function deduction(v) {
    const me = v.me;
    if (me?.played === 0) {
      const other = me.seat === v.lead ? v.partner : v.lead;
      return 'You chose delivery. <b>' + esc(nm(v,other)) + ' must have stolen the chips.</b> ' + (me.role === 'mole' ? 'Can you protect your fellow Spy?' : 'The others didn’t see your choice.');
    }
    if (me && me.role === 'mole') return me.played === 1
      ? 'You smuggled the chips. The group only knows who handled the order. What’s your alibi?'
      : 'Can you protect your fellow Spies without giving yourself away?';
    return 'At least one of these two is a Spy. You can vote to suspend nobody.';
  }
  function botLine(v, i, j) {
    const who = esc(nm(v, j));
    const earlier = v.projects.filter(r => r.round < v.nom);
    const prior = earlier.find(r => r.kind === 'leak' && [r.lead, r.partner].includes(j));
    const alibi = earlier.find(r => r.kind === 'clean' && [r.lead, r.partner].includes(i));
    const replies = [
      `I signed for delivery. Check ${who}’s story first.`,
      `I chose delivery. Did you, ${who}?`,
      `Ask ${who} where the lorry went. I signed for delivery.`,
      `I delivered. ${who}, what did you pick?`
    ];
    const words = prior ? `Another order went missing with ${who} on order ${earlier.indexOf(prior)+1}. Coincidence?`
      : alibi ? `I delivered to ${esc(alibi.order.customer)}. Why would I steal this one?`
      : replies[(v.players[i].av + v.nom + Number(i===v.lead)) % replies.length];
    return words;
  }
  function starterStage(v, local, bots) {
    const { lead: L, partner: P, me } = v;
    const seat = me?.seat;
    const lead = esc(nm(v, L)), partner = P == null ? '' : esc(nm(v, P));
    const team = [L, P];
    switch (v.phase) {
      case 'nominate': {
        const pick = local || seat === L;
        return `<div class="say"><span class="eyebrow">${seat === L ? 'You’re team leader' : `Team leader · ${lead}`}</span>
          <h2>${pick ? 'Pick a teammate' : `${lead} is picking a teammate`}</h2>
          ${pick || v.alternative ? `<p>${v.alternative ? `Final pick. Vote between this team and ${pairNames(v,v.alternative)}.` : 'Who do you trust with this order?'}</p>` : ''}</div>
          ${heroItem(v, [L, null], null, pick)}
          ${pick ? '' : waitingHtml(v, L, 'You’ll vote on the pair next.', true)}
          ${pick ? `<div class="pickGrid">${v.choices.map(i => `<button class="pk ${v.projects.length && v.fresh[i] ? 'freshPick':''}" data-nom="${i}">${av(v.players[i].av)}<b>${esc(nm(v,i))}</b><small>${recordFor(v,i)}</small></button>`).join('')}</div>` : ''}
          ${hint(pick && v.projects.length && v.choices.some(i=>v.fresh[i]) ? 'Try someone on their first turn. A new pair gives everyone a new clue.' : !v.projects.length ? 'Both team members choose in secret. A single Spy can steal the shipment.' : 'Look for repeat losses. Even a Spy can choose to deliver.') }`;
      }
      case 'play':
        if (me && team.includes(seat) && me.played == null) return privateMove(me.role === 'eng', local, v.order, heroItem(v, [L, P], null, true));
        return `<div class="say"><h2>Shipment in progress</h2></div><div class="ng-centre">${heroItem(v, [], null, true)}${transitHtml(v, L, P)}
          <p class="wait ng-transit__note" role="status">${me?.played != null ? 'Your choice is locked in.' : `${lead} and ${partner} are choosing in secret.`}${thinkingInline}</p></div>
          <p class="small">Both must choose delivery for the customer to get the chips.</p>`;
      case 'result': {
        const stolen = v.ship.kind === 'leak';
        const pairAv = [v.ship.lead != null ? v.ship.lead : v.lead, v.ship.partner != null ? v.ship.partner : v.partner].map(i => i != null && v.players[i] ? v.players[i].av : null);
        return `${receipt(v)}<div class="ng-centre ng-outcome">${Art.scene(stolen ? 'smuggle' : 'deliver', { sign: 'Delivered', faces: pairAv, cls: 'ng-outcome__scene' })}</div>
          ${stolen && me ? `<details class="secretTip"><summary>Private · Your clue</summary>${deduction(v)}</details>` : ''}
          ${salesChat(v,v.projects.at(-1))}
          <button class="go big" id="cont">${stolen ? 'Question the pair' : 'Next order'}</button>`;
      }
      case 'inquiry': {
        const mine = me?.myInq;
        const btn = (id, name) => `<button class="ng-stampbtn ng-stampbtn--${id === 'none' ? 'back' : 'block'} ${mine === id ? 'on' : ''}" data-iq="${id}">${name}</button>`;
        const speaks = i => (bots && i !== seat) || v.players[i].bot;
        const cards = team.map(i => ({ seat: i, tag: (i === L ? 'Leader' : 'Teammate') + (recordFor(v, i) ? ' · ' + recordFor(v, i) : ''),
          say: speaks(i) ? `“${botLine(v, i, i === L ? P : L)}”` : i === seat ? 'Your turn to explain.' : 'Explaining out loud…', mod: speaks(i) ? '' : 'live' }));
        return caseHtml('Who should sit out?', `<b>HR:</b> “${hrQuestion(v)}”`, evidenceHtml(v, cards))
          + `${bots ? hint(deduction(v)) : clockHtml(v)}
          <p class="small ng-case__rule">${local ? 'Show hands, tap the winner. ' : ''}Most votes wins. A tie suspends nobody.</p>${hint('A suspension lasts two team picks. Roles stay secret either way.')}
          <div class="voteBtns three">${btn('lead', 'Suspend ' + lead)}${btn('partner','Suspend ' + partner)}${btn('none',local ? 'Nobody or a tie' : 'Suspend nobody')}</div>
          ${local ? '' : `<p class="wait">${v.inqd.length}/${v.players.filter(p => p.why !== 'left').length} voted</p>`}`;
      }
      case 'inquired': {
        const i = v.inqShown.who;
        return `<div class="ng-centre ng-centre--verdict"><div class="say"><h2>${i == null ? 'Nobody suspended' : `${esc(nm(v,i))} is suspended`}</h2>
          <p>${i == null ? 'Both players can still handle orders.' : `They can still vote. Back after two team picks, even if rejected.`}</p>
          <p class="small">Roles stay secret. The Spies keep their point.</p></div>${verdictHtml(v, i, [L, P])}${punchline(v)}</div>
          <button class="go big" id="cont">Next order</button>`;
      }
    }
  }

  function tracksHtml(v) {
    if (v.direct) return starterScore(v.launches, v.leaks, v.spyWin, v.loyalWin);
    return `<section class="race classic">${raceTrack(v.launches, 'Launches', 'launch', M.POWERS.launch)}${raceTrack(v.leaks, 'Secrets in China', 'leak', M.POWERS.leak)}</section>
      <div class="meta ng-meta"><span>Deadlock <i class="${v.grid >= 1 ? 'on' : ''}"></i><i class="${v.grid >= 2 ? 'on' : ''}"></i><i class="${v.grid >= 3 ? 'on' : ''}"></i></span><span>${v.deckLeft} files in the pile</span>${v.leaks >= 3 ? '<span class="warn">Fixer danger zone</span>' : ''}</div>`;
  }
  const picksLeft=(v,p)=>Math.max(0,p.returns-v.nom-(v.phase==='inquired'?1:0));
  // the compact strip shows a short label: a long two-word name keeps its first word ("Cleaner Aunty" -> "Cleaner")
  const seatLabel = (name) => { const n = String(name || ''); const w = n.trim().split(/\s+/); return n.length >= 10 && w.length > 1 ? w[0] : n; };
  function tableHtml(v) {
    return `<section class="table${v.players.length > 5 ? ' many n' + v.players.length : ''}">${v.players.map((p, i) => {
      const st = []; // [kind, label]: shown as a ring and a corner badge on the avatar, read out by screen readers
      if (i === v.lead && v.phase !== 'over') st.push(['lead', v.direct ? 'Leader' : 'Lead']);
      if (i === v.partner && v.phase !== 'over') st.push(['team', v.direct ? 'Teammate' : 'Partner']);
      if (p.susp) st.push(['suspended', v.direct ? `Out · ${picksLeft(v,p)} pick${picksLeft(v,p)===1?'':'s'}` : 'Suspended']);
      if (p.out) st.push(['out', p.why === 'left' ? 'Left' : 'Fired']);
      if (v.mail && v.mail.clerks.includes(i) && ['mail', 'give', 'play', 'result', 'hr', 'inquiry', 'inquired'].includes(v.phase)) st.push(['mail', 'Mailroom']);
      if (v.online && !v.online[i] && !p.out) st.push(['off', 'Offline']);
      const main = st.find(x => ['out', 'suspended', 'lead', 'team'].includes(x[0]));
      const extra = st.find(x => x !== main && ['mail', 'off', 'team', 'lead'].includes(x[0]));
      const badge = (x, pos) => `<i class="ng-badge ng-badge--${x[0]}${pos ? ' ng-badge--' + pos : ''}" role="img" aria-label="${esc(x[1])}">${x[0] === 'suspended' && v.direct ? `<span>${picksLeft(v,p)}</span>` : NG_ICON[x[0]]}</i>`;
      const rings = st.filter(x => ['lead', 'team', 'out', 'suspended'].includes(x[0])).map(x => ' ng-ring--' + x[0]).join('');
      const done = (v.phase === 'receipt' && v.night.receipt.done.includes(i)) || (v.phase === 'vote' && v.voted.includes(i)) || (v.phase === 'inquiry' && v.inqd.includes(i)) || (v.phase === 'roles' && v.seen.includes(i));
      return `<button type="button" class="pl ${p.out ? 'gone' : ''} ${i === v.lead && v.phase !== 'over' ? 'isLead' : ''}${rings}" data-p="${i}" title="${esc(p.name)}" aria-label="${esc([p.name, ...st.map(x => x[1])].join(', '))}">${av(p.av)}${done ? '<i class="tick">✓</i>' : ''}${main ? badge(main) : ''}${extra ? badge(extra, 'alt') : ''}<b aria-hidden="true">${esc(seatLabel(p.name))}</b></button>`;
    }).join('')}</section>`;
  }

  function roleCard(v, me) {
    if (v.direct) return starterRole(v, me);
    const R = ROLE[me.role];
    const kn = me.knows.length ? `<div class="knows"><b>${me.role === 'fixer' ? 'Your Spies' : 'Your spy team'}</b>${me.knows.map((k) => `<span>${av(v.players[k.p].av)}${esc(nm(v, k.p))} <em>${k.role === 'fixer' ? 'Fixer' : 'Spy'}</em></span>`).join('')}</div>`
      : me.role === 'eng' ? '<p class="small">You don\'t know who anyone is. Watch the votes and the leaks.</p>'
        : '<p class="small">With this many players you don\'t know who your Spies are. They know you.</p>';
    const ck = me.checks && me.checks.length ? `<div class="knows"><b>Your background checks</b>${me.checks.map((c) => `<span>${av(v.players[c.target].av)}${esc(nm(v, c.target))} <em class="${c.side}">${c.side === 'spy' ? 'Spy' : 'Loyal Employee'}</em></span>`).join('')}</div>` : '';
    return `<div class="roleCard ${me.role === 'eng' ? 'good' : 'bad'}"><div class="rArt">${Art.role(R.art)}</div><div class="meChar">${av(v.players[me.seat].av)}<span>You're playing as <b>${esc((Art.CHARS[v.players[me.seat].av] || {}).name || '')}</b></span></div><small>${esc(nm(v, me.seat))}, you are</small><h2>${esc(R.name)}</h2><p class="team">${esc(R.team)}</p><p>${esc(R.goal)}</p>${kn}${ck}${privateTie(me)}${me.mission ? `<div class="mission"><b>Side mission: ${esc(me.mission.name)}</b><span>${esc(me.mission.text)}</span><em>Just for fun. It doesn't change who wins.</em></div>` : ''}</div>`;
  }

  // The role card is dealt face down; tap to flip it. A re-render keeps it the way the player left it.
  function flipRole(card, key, done) {
    const up = roleFlip === key, t = Date.now() - roleFlipAt;
    // a re-render mid-flip continues the flip (negative delay) instead of restarting it
    return `<div class="fx-flip${up ? ' is-flipped' : ''}${up && t < 800 ? ` fx-flipping" style="--fx-ft:${-t}ms` : ''}"><div class="fx-flip-in">
      <button type="button" class="fx-back" id="flipRole" data-flip="${esc(key)}" aria-label="Tap to see your secret role" ${up ? 'tabindex="-1" aria-hidden="true"' : ''}>
        <span class="fx-seal">QW</span><strong>Your secret role</strong><small>Tap to flip. Keep it to yourself.</small></button>
      <div class="fx-front"${up ? '' : ' aria-hidden="true"'}>${card}</div></div></div>
      <button class="go big" id="seen"${up ? '' : ' hidden'}>${done}</button>`;
  }

  function passHtml(v, seat, why) {
    return `<div class="pass ng-centre"><div class="passAv">${av(v.players[seat].av)}</div><h2>Pass the phone to ${esc(nm(v, seat))}</h2><p>${esc(why)}</p><p class="small">Everyone else, look away.</p><button class="go big" data-hold="${seat}">I'm ${esc(nm(v, seat))}, show me</button></div>`;
  }

  // vote-result chips: 7 or more wrap into a tight grid so they never run off the bottom of a phone
  const many = (r) => Object.keys((r && r.votes) || {}).length >= 7;
  const chipsCls = (r) => `votes ng-chips${many(r) ? ' ng-chips--many' : ''}`;
  // Secret ballots: one stamp per vote, grouped by side, so the order says nothing about who cast it.
  function tallyHtml(r) {
    const side = (n, cls, name) => `<div class="ng-tally__row ng-tally__row--${cls}"><b>${name}</b><span aria-hidden="true">${`<i>${cls === 'yes' ? '✓' : '✕'}</i>`.repeat(n)}</span><em>${n}</em></div>`;
    return `<div class="ng-tally">${side(r.backs, 'yes', 'For')}${side(r.blocks, 'no', r.final ? 'Other pair' : 'Against')}</div>
`;
  }
  function stageHtml(v) {
    const bots = MODE === 'local' && S && S.botMode;
    const local = MODE === 'local' && !bots;
    const me = v.me;
    const mySeat = bots ? 0 : local ? holder : (NET ? NET.seat : null);
    const L = v.lead, P = v.partner;
    const lead = esc(nm(v, L)), part = P != null ? esc(nm(v, P)) : '';
    if (local) {
      const need = needSeat(v);
      if (need != null && holder !== need) {
        const why = { receipt: 'Secret ballot. Decide whether to publish the chat.', mail: 'You\'re on mailroom duty. You get a quick secret look at the files.', roles: 'Time to see your secret role.', give: 'You are the Lead. Look at 4 files and pass 2 to your Partner.', play: 'Pick the file you ship.', power: 'You have a secret power to use.', hr: 'HR wants your statement. Nobody sees it until both of you have answered.' }[v.phase] || '';
        return passHtml(v, need, v.direct && v.phase === 'play' ? 'Choose where to send the chips in private.' : why);
      }
    }
    if (v.direct) {
      const directStage = starterStage(v, local, bots);
      if (directStage != null) return directStage;
    }
    switch (v.phase) {
      case 'roles': {
        if (local) return flipRole(roleCard(v, me), 'L' + holder, 'Hide and pass on');
        const done = v.seen.includes(mySeat);
        if (done) return `<div class="pass ng-centre"><h2>Role hidden</h2>${waitingHtml(v, v.players.findIndex((_, i) => !v.seen.includes(i)), `Waiting for ${v.n-v.seen.length} more to check their role…`)}</div>`;
        return flipRole(roleCard(v, me), 'S' + mySeat, 'Got it');
      }
      case 'nominate': {
        const canPick = local || mySeat === L;
        const sc = v.scandal ? `<div class="scandal"><b>📰 CEO scandal</b><p>${esc(v.scandal.text)}</p>${bots && v.scandal.who !== 0 ? '' : `<p class="do">${esc(v.scandal.prompt)}</p>`}</div>` : '';
        return `${sc}<div class="say"><h2>${lead} is the Lead</h2><p>${canPick ? (local ? `${lead}, pick your Partner for this shipment.` : (bots ? 'Pick a Partner for this shipment.' : 'Pick a Partner for this shipment. Talk it over first!')) : `Waiting for ${lead} to pick a Partner. Make your case!`}</p></div>
          ${heroItem(v, [L, null], null, canPick)}${canPick ? '' : waitingHtml(v, L, `${lead} is choosing a Partner…`, true)}
          ${canPick ? `<div class="pickGrid">${v.choices.map((i) => `<button class="pk" data-nom="${i}">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b>${v.fresh && v.fresh[i] ? '<em class="t new">New</em>' : ''}</button>`).join('')}</div>` : ''}
          ${v.lastTeam.length ? `<p class="small">Can't pick last round's team: ${v.lastTeam.filter((i) => i !== L).map((i) => esc(nm(v, i))).join(', ') || 'nobody'}.</p>` : ''}`;
      }
      case 'vote': {
        const alt = v.alternative;
        const need = Math.floor(v.players.filter(p=>!p.out).length/2)+1;
        const next = v.players.map((_,i)=>(L+i+1)%v.n).find(i=>!v.players[i].out && !(v.players[i].returns>v.nom+1));
        const yes = alt ? 'New pair' : v.direct ? 'Approve pair' : 'Back';
        const no = alt ? 'Previous pair' : v.direct ? 'Reject pair' : 'Block';
        const head = v.direct ? `<div class="say"><div class="eyebrow">Attempt ${v.blocks+1}${alt?' · Final vote':''}</div>
          <h2>${alt?'Which pair handles it?':'Approve this pair?'}</h2>
          ${alt ? `${heroItem(v, [], null, true)}<div class="options"><b>New · ${pairNames(v, [L,P])}<small>${[L,P].map(i=>recordFor(v,i)||"First turn").join("  /  ")}</small></b><b>Previous · ${pairNames(v,alt)}<small>${alt.map(i=>recordFor(v,i)||"First turn").join("  /  ")}</small></b></div><p class="small">Most votes wins. A tie picks the new pair.</p>` :
          `${heroItem(v, [L, P], null, true)}<p class="small">${need} approvals needed. ${esc(nm(v,next))} picks next if rejected.${v.blocks===1 && v.runoff ? ' Then vote between the two pairs.' : ''}</p>`}</div>
          ${alt?'':hint(evidence(v))}` : `<div class="say"><h2>Vote: ${lead} + ${part}?</h2><p>Back the team or block it. ${v.grid === 2 ? '<b>One more block and a random file ships by itself!</b>' : ''}</p></div>${heroItem(v, [L, P], null, true)}`;
        if (local) {
          const al = v.players.map((p, i) => i).filter((i) => !v.players[i].out);
          const all = al.every((i) => tallies[i] != null);
          const count = al.filter(i=>tallies[i]===true).length;
          const entered = al.filter(i=>tallies[i]!=null).length;
          return `${head}<p class="small">${alt ? 'Thumbs up for new, down for previous.' : 'Show thumbs up or down together.'}</p>
            <button class="ghost big" id="allYes">${alt?'All choose new':'All approve'}<small>Tap any exception below</small></button>
            <div class="tally">${al.map((i) => `<div class="trow">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b><button class="yes ng-stampbtn ng-stampbtn--back ${tallies[i] === true ? 'on' : ''}" data-ty="${i}">${alt?"New":"Yes"}</button><button class="no ng-stampbtn ng-stampbtn--block ${tallies[i] === false ? 'on' : ''}" data-tn="${i}">${alt?"Prior":"No"}</button></div>`).join('')}</div>
            <button class="go big" id="reveal" ${all ? '' : 'disabled'}>Confirm · ${count} ${alt?'new':'yes'}, ${entered-count} ${alt?'previous':'no'}${all?'':` · ${al.length-entered} left`}</button>`;
        }
        if (v.players[mySeat] && v.players[mySeat].out) return `${head}<p class="wait">You're out, so you can't vote.</p>`;
        const mv = me && me.myVote;
        return `${head}<div class="voteBtns"><button class="yes huge ng-stampbtn ng-stampbtn--back ${mv === true ? 'on' : ''}" data-v="1">${alt?pairNames(v,[L,P]):yes}</button><button class="no huge ng-stampbtn ng-stampbtn--block ${mv === false ? 'on' : ''}" data-v="0">${alt?pairNames(v,alt):no}</button></div>
          <p class="wait">${v.voted.length}/${v.players.filter((p) => !p.out).length} voted${mv != null ? '. You can still change your vote.' : ''}</p>`;
      }
      case 'voted': {
        const r = v.voteShown;
        if (v.direct) {
          const verdict = r.final ? (r.backs===r.blocks ? 'Tie · New pair wins' : r.swapped ? 'Previous pair wins' : 'New pair wins') : r.ok ? 'Pair approved' : 'Pair rejected';
          return `<div class="say ${r.ok?'goodT':'badT'}"><h2>${verdict}</h2>
            <p>${r.backs}–${r.blocks} · ${r.ok ? `${lead} and ${part} choose in private.` : v.blocks===1 && v.runoff ? 'Next vote decides between two pairs.' : 'Same order, next leader.'}</p></div>
            ${heroItem(v, [L, P], r.ok ? [r.final ? 'Chosen' : 'Approved', 'good'] : ['Rejected', 'bad'], v.secretVotes || many(r))}
            ${v.secretVotes ? tallyHtml(r) : `<div class="${chipsCls(r)}">${Object.entries(r.votes).map(([i,ok])=>`<span class="${ok?'yes':'no'}">${av(v.players[i].av)}${esc(nm(v,i))}<em>${ok?'For':r.final?'Other pair':'Against'}</em></span>`).join('')}</div>`}
            ${punchline(v)}<button class="go big" id="cont">${r.ok?'Handle shipment':'Pick a new pair'}</button>${v.secretVotes?'<p class="small ng-tally__note">Secret vote. Names come out when the game ends.</p>':''}`;
        }
        return `<div class="say ${r.ok ? 'goodT' : 'badT'}"><h2>${r.ok ? 'Approved!' : 'Blocked!'}</h2><p>${r.backs} back, ${r.blocks} block.${r.ok ? (v.direct ? ` ${lead} and ${part} will choose in secret.` : ` ${lead} and ${part} will ship the next chip.`) : v.grid >= 2 ? ' Deadlock is at the limit: the next file ships by itself!' : ' The next player leads.'}</p></div>
          ${heroItem(v, [L, P], r.ok ? ['Approved', 'good'] : ['Blocked', 'bad'], many(r))}
          <div class="${chipsCls(r)}">${Object.keys(r.votes).map((i) => `<span class="${r.votes[i] ? 'yes' : 'no'}">${av(v.players[i].av)}${esc(nm(v, i))}<em>${r.votes[i] ? 'Back' : 'Block'}</em></span>`).join('')}</div>
          <button class="go big" id="cont">${v.direct ? (r.ok ? 'Handle shipment' : 'Choose a new pair') : 'Carry on'}</button>`;
      }
      case 'mail': {
        const cl = v.mail.clerks;
        const names = cl.map((i) => esc(nm(v, i))).join(' and ');
        const amClerk = cl.includes(mySeat) && me && me.mailCount != null;
        const done = v.mail.seen.includes(mySeat);
        if (amClerk && !done) {
          const n = me.mailCount;
          return `<div class="say mailroom"><h2>${NG_MAIL} Mailroom duty</h2><p>You signed for the 4 files going to ${lead}. Only you see this.</p></div>
            <div class="ng-centre ng-deskset"><div class="mailCount"><div class="files four">${[0, 1, 2, 3].map((k) => fileArt(k < n ? 'L' : 'C', { cls: 'mini ng-file--mini' })).join('')}</div><div class="ng-desk" aria-hidden="true">${Art.desk()}</div>
            <b>${n === 0 ? 'No leaky files' : n === 1 ? '1 leaky file' : n + ' leaky files'}</b><span>came in, out of 4. You don't know which ones.</span></div>
            <p class="small">${cl.length > 1 ? 'Another player saw the same files. ' : ''}You can tell the table later, or lie about it.${local ? ' Remember the number before you hide it.' : ''}</p></div>
            <button class="go big" id="mailok">${local ? 'Got it, hide and pass on' : 'Got it'}</button>`;
        }
        return `<div class="say mailroom"><h2>${NG_MAIL} Files are in the mailroom</h2><p>${names} ${cl.length > 1 ? 'are' : 'is'} signing for the 4 files, and will know how many are leaky.</p></div>${heroItem(v, [L, P])}${waitingHtml(v, cl.find(i => !v.mail.seen.includes(i)) ?? cl[0], amClerk ? 'Waiting for the other clerk…' : 'Waiting for the mailroom…')}`;
      }
      case 'give': {
        if (local || mySeat === L) {
          const sel = window.__giveSel || [];
          return `<div class="say"><h2>Your 4 files</h2><p>Tap 2 to pass to ${part}. You keep the other 2. Nobody else sees these.</p></div>
            <div class="files">${me.four.map((c, i) => fileArt(c, { tag: 'button', attrs: ` data-f="${i}" aria-pressed="${sel.includes(i)}" aria-label="${c === 'C' ? 'Clean' : 'Leaky'} file${sel.includes(i) ? `, going to ${part}` : ''}"`, pick: true, picked: sel.includes(i), cls: sel.includes(i) ? 'sel' : '', extra: (sel.includes(i) ? `<em class="ng-file__to">To ${part}</em>` : '') + fileCta(sel.includes(i) ? 'picked' : 'pick') })).join('')}</div>
            <div class="ng-desk ng-desk--under" aria-hidden="true">${Art.desk()}</div>
            <button class="go big" id="give" ${sel.length === 2 ? '' : 'disabled'}>Pass 2 files to ${part}</button>
            ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
        }
        return `<div class="say"><h2>${lead} is splitting 4 files</h2><p>${lead} keeps 2 and passes 2 to ${part}. Watch their faces…</p></div>${heroItem(v, [L, P])}${waitingHtml(v, L, `${lead} is choosing which 2 to pass…`, true)}`;
      }
      case 'play': {
        const mine = me && me.two;
        if (mine && me.played == null) {
          const isLead = mySeat === L;
          return `<div class="say"><h2>Ship one file</h2><p>${isLead ? 'These are the 2 files you kept.' : `${lead} passed you these 2 files.`} The one you don't ship gets shredded.</p></div>
            <div class="files two">${mine.map((c, i) => { const no = me.role === 'eng' && c === 'L' && mine.includes('C'); return fileArt(c, { tag: 'button', attrs: ` data-play="${i}"${no ? ' disabled' : ''} aria-label="${no ? 'Not allowed: leaky file' : c === 'C' ? 'Ship this clean file' : 'Ship this leaky file'}"`, pick: !no, cls: no ? 'locked ng-file--locked' : '', extra: fileCta(no ? 'locked' : 'ship') }); }).join('')}</div>
            <p class="small">${me.role === 'eng' ? 'You\'re a Loyal Employee: ship a clean file if you have one.' : 'You\'re a spy: a leak sends a secret to China, but people will be watching.'}</p>
            ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
        }
        return `<div class="say"><h2>Shipping…</h2><p>${lead} ${v.played.lead ? '✓' : 'is choosing'} · ${part} ${v.played.partner ? '✓' : 'is choosing'}</p></div><div class="ng-centre">${heroItem(v, [], null, true)}${transitHtml(v, L, P)}<p class="wait ng-transit__note" role="status">${!v.played.lead ? lead : part} is picking the file to ship${thinkingInline}</p></div>`;
      }
      case 'result': case 'hr': case 'receipt': case 'inquiry': case 'inquired': {
        const sh = v.ship;
        let html = `<div class="reveal ${sh.kind === 'clean' ? 'goodT' : 'badT'}"><div class="files show">${sh.cards.map((c, k) => fileArt(c, { cls: 'flip', attrs: ` style="animation-delay:${k * 0.35}s"` })).join('')}</div>
          <h2>${sh.deadline ? 'Deadline ship: ' : ''}${sh.kind === 'clean' ? 'Clean launch!' : sh.leaky === 2 ? 'Double leak!' : 'Leak!'}</h2>${v.night ? `<div class="confide gossip"><b>After Hours · Office gossip</b>${esc(v.headline)}</div>` : `<p class="news">${esc(v.headline)}</p>`}
          ${sh.deadline ? '<p class="small">Nobody shipped this one, so nobody is to blame and no power is used.</p>' : sh.kind === 'leak' ? `<p class="small">${esc(nm(v, sh.lead))} and ${esc(nm(v, sh.partner))} shipped it. ${sh.leaky === 2 ? 'Both files were leaky.' : 'One file was leaky. Who did it?'}</p>` : ''}</div>`;
        const lN = esc(nm(v, sh.lead)), pN = esc(nm(v, sh.partner));
        if (v.phase === 'hr') {
          const amLead = mySeat === sh.lead, amPart = mySeat === sh.partner;
          const d = v.stmtDone || {};
          const mine = (amLead || amPart) && me && me.myStmt == null;
          const sealed = (k, seat) => ({ seat, tag: k === 'lead' ? 'Lead' : 'Partner', say: d[k] ? 'Statement sealed' : `Writing${thinking}`, mod: d[k] ? 'sealed' : 'writing' });
          const head = caseHtml('HR has entered the chat', `${lN} and ${pN} each tell HR, in secret, which files changed hands.`,
            evidenceHtml(v, [sealed('lead', sh.lead), sealed('partner', sh.partner)], 'sealed'), mine ? 'hr compact' : 'hr')
            + hint('Both statements are shown at the same time, then they get 30 seconds to explain.');
          if (mine) {
            const q = amLead ? `Which 2 files did you pass to ${pN}?` : `Which 2 files did ${lN} pass you?`;
            return `${head}<div class="say"><h2>Your statement</h2><p>${q} You can tell the truth or lie.</p></div>
              <div class="col stmt">${M.STMTS.map((c) => `<button class="ghost big" data-st="${c}">${esc(M.STMT_TXT[c])}</button>`).join('')}</div>
              ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
          }
          return `${head}<p class="wait ng-sr">${lN} ${d.lead ? 'done' : 'is writing'} · ${pN} ${d.partner ? 'done' : 'is writing'}</p>`;
        }
        const st = v.stmtShown;
        const stCards = sh.lead == null || sh.partner == null ? '' : evidenceHtml(v, [
          { seat: sh.lead, tag: 'Lead', say: st ? `“I passed ${esc(st.lead ? M.STMT_TXT[st.lead] : 'nothing, no comment')}.”` : 'No statement', mod: st ? (st.match ? 'match' : 'clash') : '' },
          { seat: sh.partner, tag: 'Partner', say: st ? `“I got ${esc(st.partner ? M.STMT_TXT[st.partner] : 'nothing, no comment')}.”` : 'No statement', mod: st ? (st.match ? 'match' : 'clash') : '' }], st ? (st.match ? 'match' : 'clash') : '');
        const stHtml = st ? `${stCards}<p class="ng-evidence__verdict">${st.match ? 'The stories match. That proves nothing, of course.' : 'HR has found a small discrepancy. One of you is talking nonsense.'}</p>` : '';
        if (v.phase === 'receipt') return receiptVote(v, me, stHtml);
        if (v.phase === 'result') return `${html}<button class="go big" id="cont">${sh.kind === 'leak' && !sh.deadline ? 'Call HR' : 'Carry on'}</button>`;
        if (v.phase === 'inquiry') {
          const mailNames = v.mail ? v.mail.clerks.map((i) => esc(nm(v, i))).join(' and ') : '';
          const myMail = !local && me && me.mailCount != null ? `<p class="mailNote">${NG_MAIL} You saw <b>${me.mailCount}</b> leaky file${me.mailCount === 1 ? '' : 's'} in the 4 that arrived.</p>` : '';
          const title = st ? (st.match ? 'The stories match' : 'HR found a discrepancy') : 'HR inquiry';
          const sub = st ? (st.match ? 'That proves nothing, of course.' : 'One of them is talking nonsense.') : `${lN} and ${pN} shipped the leak.`;
          const head = `${caseHtml(title, sub, stCards, 'inquiry')}${receiptResult(v)}${st ? clockHtml(v) : ''}${myMail}
            <p class="small ng-case__rule">Suspend one of them, or nobody. Suspended players sit out 2 rounds.${mailNames ? ` <span class="ng-case__note">${NG_MAIL} Ask the mailroom: ${mailNames} counted the leaky files.</span>` : ''}</p>`;
          if (local) return `${head}<p class="small">Show of hands. Tap what most people voted for.</p><div class="voteBtns three"><button class="ng-stampbtn ng-stampbtn--block" data-iq="lead">Suspend ${esc(nm(v, sh.lead))}</button><button class="ng-stampbtn ng-stampbtn--block" data-iq="partner">Suspend ${esc(nm(v, sh.partner))}</button><button class="ghost ng-stampbtn ng-stampbtn--back" data-iq="none">Nobody (or a tie)</button></div>`;
          if (v.players[mySeat] && v.players[mySeat].why === 'left') return `${head}<p class="wait">You left, so you can't vote.</p>`;
          return `${head}${v.players[mySeat] && v.players[mySeat].out ? '<p class="small">You were fired, but ex-staff still get a vote in HR inquiries.</p>' : ''}<div class="voteBtns three"><button class="ng-stampbtn ng-stampbtn--block ${me.myInq === 'lead' ? 'on' : ''}" data-iq="lead">Suspend ${esc(nm(v, sh.lead))}</button><button class="ng-stampbtn ng-stampbtn--block ${me.myInq === 'partner' ? 'on' : ''}" data-iq="partner">Suspend ${esc(nm(v, sh.partner))}</button><button class="ghost ng-stampbtn ng-stampbtn--back ${me.myInq === 'none' ? 'on' : ''}" data-iq="none">Nobody</button></div><p class="wait">${v.inqd.length}/${v.players.filter((p) => p.why !== 'left').length} voted</p>`;
        }
        const q = v.inqShown;
        return `<div class="ng-centre ng-centre--verdict"><div class="say"><h2>${q.who != null ? `${esc(nm(v, q.who))} is suspended` : 'Nobody is suspended'}</h2><p>${q.who != null ? 'They can\'t be Lead or Partner for the next 2 rounds.' : 'The inquiry finds nothing. For now.'}</p></div>${verdictHtml(v, q.who, [sh.lead, sh.partner])}</div><button class="go big" id="cont">Carry on</button>`;
      }
      case 'power': {
        const pw = v.power;
        const by = esc(nm(v, pw.by));
        const mine = local || mySeat === pw.by;
        if (pw.kind === 'peek') {
          if (me && me.power) return `<div class="say"><h2>Peek: next 3 files</h2><p>Only you see these, in the order they'll be drawn. Share or lie, it's up to you.</p></div><div class="files three">${me.power.result.map((c) => fileArt(c)).join('')}</div><button class="go big" id="pdone">Done, hide</button>`;
          return `<div class="say"><h2>${by} peeks at the next 3 files</h2><p>Will they tell the truth?</p></div>${waitingHtml(v, pw.by, `${by} is reading the files…`)}`;
        }
        if (pw.target == null) {
          const others = v.players.map((p, i) => i).filter((i) => i !== pw.by && !v.players[i].out);
          const head = pw.kind === 'check'
            ? `<div class="say"><h2>Background check</h2><p>${by} picks one player and secretly sees which team they're on.</p></div>`
            : `<div class="say badT"><h2>${by} must fire someone</h2><p>Fire the Fixer and the Loyal Employees win. Fired players are out for good.</p></div>`;
          if (!mine) return `${head}${waitingHtml(v, pw.by, `Waiting for ${by} to choose…`)}`;
          return `${head}<div class="ng-lineup ng-lineup--${pw.kind}" role="group" aria-label="${pw.kind === 'fire' ? 'Choose who to fire' : 'Choose who to check'}">${others.map((i, k) => `<button class="pk ${pw.kind === 'fire' ? 'fire ' : ''}ng-lineup__p" data-tg="${i}" style="--k:${k}">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b><small class="ng-lineup__cta">${pw.kind === 'fire' ? 'Fire' : 'Check'}</small></button>`).join('')}</div>`;
        }
        if (me && me.power && me.power.result) {
          const spy = me.power.result === 'spy';
          return `<div class="say ${spy ? 'badT' : 'goodT'}"><div class="chk">${av(v.players[pw.target].av)}</div><h2>${esc(nm(v, pw.target))} is ${spy ? 'a spy' : 'a Loyal Employee'}</h2><p>Only you know this. Tell the truth or lie.</p></div><button class="go big" id="pdone">Done, hide</button>`;
        }
        return `<div class="say"><h2>${by} checked ${esc(nm(v, pw.target))}</h2></div>${waitingHtml(v, pw.by, `Waiting for ${by} to read the result…`)}`;
      }
      case 'fired': {
        const f = v.power && v.power.target != null ? v.power.target : -1;
        return `<div class="ng-centre"><div class="say badT ng-fired"><div class="ng-fired__portrait">${av(v.players[f >= 0 ? f : 0].av)}<b class="ng-stamp">FIRED</b></div><h2>${esc(f >= 0 ? nm(v, f) : 'Someone')} is fired</h2><p>They were not the Fixer. Their role stays secret. They're out of the game.</p>
          <div class="ng-fired__box" aria-hidden="true">${FIRED_BOX}</div></div></div><button class="go big" id="cont">Carry on</button>`;
      }
      case 'over': {
        const win = v.winner;
        return `${v.direct ? `${ending(v)}${awardsHtml(v)}` : `${finaleHtml(v)}<div class="over ng-ending ${win === 'eng' ? 'goodT' : 'badT'}"><p>${esc(v.why)}</p></div>
          ${awardsHtml(v)}${finalChat(v)}`}
          ${v.direct ? salesChat(v,v.projects.at(-1)) : ''}
          ${v.direct?`<div class="row caseButtons">${MODE === 'local' || (NET && NET.host) ? '<button class="go big" id="again">Play again</button>' : '<p class="wait">The host can start a new game.</p>'}<button class="ghost big" id="home">Home</button></div>`:""}
          <div class="reveals">${v.players.map((p, i) => `<span class="${p.role === 'eng' ? 'good' : 'bad'}">${av(p.av)}<b>${esc(p.name)}</b><em>${ROLE[p.role] ? ROLE[p.role].name : ''}</em></span>`).join('')}</div>
          ${v.missions && v.missions.some(Boolean) ? `<section class="review"><h3>Side missions</h3>${v.players.map((p, i) => { const m = v.missions[i]; if (!m) return ''; const d = m.done === true ? '<em class="ok">Done ✓</em>' : m.done === false ? '<em class="no">Missed</em>' : '<em>Table decides</em>'; return `<div class="ms"><b>${esc(p.name)}</b><span>${esc(m.name)}: ${esc(m.text)}</span>${d}</div>`; }).join('')}</section>` : ''}
          ${v.direct ? voteReveal(v) + projectLog(v) : ''}
          ${v.direct?"":`<div class="row">${MODE === 'local' || (NET && NET.host) ? '<button class="go big" id="again">Play again</button>' : '<p class="wait">The host can start a new game.</p>'}<button class="ghost big" id="home">Home</button></div>`}`;
      }
      default: return '';
    }
  }

  function clockHtml(v) {
    const key = `${v.nom}:${v.leaks}:${v.ship.lead}:${v.ship.partner}`;
    if (MODE === 'online') {
      if (hrClock?.key !== key || hrClock.deadline !== v.deadline) {
        hrClock = { key, deadline: v.deadline, end: Date.now() + Math.max(0, v.deadline - v.hostNow) };
      }
    } else if (hrClock?.key !== key) hrClock = { key, end: Date.now() + CLOCK*1000 };
    const controls = MODE !== 'online' || NET.host;
    const left = clockLeft();
    return `<div class="hrClock" id="hrClock"><div class="ring"><b id="clkN">${left}</b><small>sec</small></div>
      <div class="ct"><h3 id="clkH">Hear both sides</h3><p id="clkP">${esc(nm(v,v.ship.lead))} and ${esc(nm(v,v.ship.partner))}, explain yourselves.</p>
      ${controls ? '<div class="clkBtns"><button class="ghost sm" id="clkSkip">Vote now</button><button class="ghost sm" id="clkAgain">Restart</button></div>' : ''}
      </div></div>`;
  }
  function clockLeft() { return hrClock ? Math.max(0, Math.ceil((hrClock.end - Date.now())/1000)) : 0; }
  function setClock(seconds) {
    if (!hrClock || (MODE === 'online' && !NET.host)) return;
    hrClock.end = Date.now() + seconds*1000;
    hrClock.buzzed = false;
    if (MODE === 'online') { NET.deadline = seconds ? hrClock.end : 0; hostSync(); }
    render();
  }
  function tickClock() {
    const el = $('#hrClock');
    if (!el || !hrClock) return;
    const left = clockLeft();
    if (el.dataset.left === String(left)) return;
    el.dataset.left = left;
    $('#clkN').textContent = left;
    el.classList.toggle('low',left>0 && left<=10);
    el.classList.toggle('done',!left);
    document.querySelectorAll('[data-iq]').forEach(b => b.disabled = !!left);
    if (!left) {
      $('#clkH').textContent = 'Vote now';
      $('#clkP').textContent = 'Most votes wins. A tie suspends nobody.';
      const buttons = $('.clkBtns',el); if (buttons) buttons.hidden = true;
      if (!hrClock.buzzed) { hrClock.buzzed = true; buzz(100); fx(F => F.sound('alarm')); }
      if (MODE === 'online' && NET.host) scheduleBots();
    }
  }
  setInterval(tickClock, 250);

  // action phases give the moment the screen: the designer slims the bar, scoreboard and roster under .ng-compact
  const COMPACT = ['nominate', 'vote', 'voted', 'play', 'result', 'mail', 'give', 'power', 'fired', 'inquiry', 'inquired', 'hr', 'receipt'];
  function gameHtml() {
    const v = curView();
    if (!v) return '<main><p class="wait">Connecting…</p></main>';
    const last = v.log.slice(-1)[0] || '';
    const slip = ''; // the order now sits inside the action card as .ng-hero-item
    trackShips(v);
    return `<main class="game ed-${edKey(v)} ph-${esc(v.phase)}${COMPACT.includes(v.phase) ? ' ng-compact' : ''}${v.direct ? ' simple' : ''}${(MODE === 'local' ? S?.botMode : v.players.some(p => p.bot)) ? ' practice' : ''}"><header class="bar"><button class="ghost sm" id="menu" aria-label="Menu">☰ Menu</button><h2>${v.phase === 'over' ? 'Final' : v.direct ? (v.phase === 'roles' ? 'Your role' : `Order ${Math.max(1,v.projects.length + (['result','inquiry','inquired'].includes(v.phase) ? 0 : 1))}`) : `Round ${Math.max(1,v.nom)}`}</h2><button class="ghost sm" id="myrole">${MODE === 'local' && !S.botMode ? 'Peek role' : (v.direct && S?.botMode && v.me && v.phase !== 'over' && (v.phase !== 'roles' || roleFlip) ? (v.me.role === 'eng' ? 'Loyal' : 'Spy') : 'My role')}</button></header>
      ${v.phase === 'over' ? '' : tracksHtml(v)}${v.phase === 'over' || (v.direct && v.phase === 'roles') ? '' : tableHtml(v)}${v.night && v.night.feed.length ? `<button class="archive" id="archive">${bubbleIcon} Dex’s messages <span>${v.night.feed.length} ›</span></button>` : ''}
      ${NET?.host && v.players.some((p,i)=>!p.out && !v.online[i]) ? '<button class="link offline" id="connections">Someone is offline · Manage players</button>' : ''}
      ${v.direct && v.launches===v.loyalWin-1 && v.leaks===v.spyWin-1 && ['nominate','vote','voted','play'].includes(v.phase)?'<div class="matchPoint">'+v.launches+'–'+v.leaks+' · This order decides the game</div>':''}${slip}<section class="stage" id="stage">${newMessage(v)}${withTip(v, stageHtml(v))}</section>${v.direct ? (v.phase === 'over' ? '' : projectLog(v)) : `<p class="logline">${esc(last)}</p>`}</main>`;
  }

  // ---------- "Why it matters" tips during a real game ----------
  function tipText(v) {
    const bots = MODE === 'local' && S && S.botMode;
    const seat = bots ? 0 : MODE === 'local' ? holder : (NET ? NET.seat : null);
    const me = v.me && seat != null && v.me.seat === seat ? v.me : null;
    const spy = !!(me && me.role && me.role !== 'eng');
    const onTeam = seat != null && (seat === v.lead || seat === v.partner);
    const sh = v.ship || {};
    const shipper = seat != null && (seat === sh.lead || seat === sh.partner);
    switch (v.phase) {
      case 'roles': return me ? (spy ? 'Act like a Loyal Employee. Back teams that look safe, and when a leak happens, help the table blame someone else.' : 'You know nobody, so watch closely: who blocks safe teams, and whose stories stop adding up after a leak.') : '';
      case 'nominate': return seat === v.lead ? 'Pick a Partner you trust. If this shipment leaks, the table looks at the two of you first.' : 'Ask the Lead out loud why they picked that Partner. A shaky answer is worth remembering.';
      case 'vote': return 'Back the team if you trust both people. Every block passes the Lead on, and 3 blocks in a row ships a random file, so blocking everything helps the spies too.';
      case 'voted': return 'Look at who blocked and who backed. Spies often back teams with another spy on them.';
      case 'mail': return 'The Mailroom sees how many of the 4 files are leaky, but not which. You can share that number with the table, or lie about it.';
      case 'give': if (seat === v.lead) return spy ? 'Pass 2 leaky files and your Partner is forced to leak. But if they are a Loyal Employee, they will tell HR you did it.' : 'Keep 1 clean and pass 1 clean. Then you can both ship clean, and if it still leaks, you know your Partner chose to.';
        return 'The Lead is splitting the files now. Think about what each of them will tell HR if it leaks.';
      case 'play': if (onTeam && me) return spy ? 'Spies may ship either file. A leak puts suspicion on you and your teammate, so pick your moment.' : 'Loyal Employees must ship a clean file when they have one. If you only have leaky files, say so loudly.';
        return 'If this leaks, at least one of the two chose to ship leaky, or was handed only leaky files.';
      case 'result': return v.ship && v.ship.kind === 'leak' ? 'A leak means at least one of the two shipped a leaky file. Next, HR asks both what changed hands.' : 'A clean launch is good news, but a spy can ship clean to earn trust.';
      case 'hr': return shipper && v.stmtDone && !(seat === sh.lead ? v.stmtDone.lead : v.stmtDone.partner) ? 'Tell HR which 2 files changed hands. Lying is allowed, but if your story clashes with your teammate’s, the table must pick who is lying.' : 'Compare the two stories. If they match, nobody can tell. If they clash, one of them is lying.';
      case 'inquiry': return 'Suspend whoever’s story makes less sense. A suspended player sits out of teams for 2 rounds.';
      case 'inquired': return 'Remember this vote. People who protected a liar may be spies too.';
      case 'power': return 'Powers give one person secret information. They can share it truthfully, or lie.';
      default: return '';
    }
  }
  function withTip(v, html) {
    if (v.direct || !tipsOn() || /^\s*<div class="pass/.test(html)) return html;
    const t = tipText(v);
    return t ? `${html}<div class="coach"><b>Why it matters</b>${esc(t)}</div>` : html;
  }

  // Teach the distinction between a private deduction and a public suspicion.
  let T = null;
  function learnHtml() {
    const name = i => esc(Art.CHARS[i]?.name || `Player ${i}`);
    const other = name(T.k === 7 || T.k === 8 ? 5 : T.p || 1);
    const sample = window.AfterHours.orders[0];
    const next = text => `<button class="big go" id="lnext">${text}</button>`;
    const choice = (id, label) => `<button data-answer="${id}">${label}</button>`;
    const retry = T.warn ? `<p class="brief" role="status">${T.warn}</p>` : '';
    const pick = (i) => `<button class="pk" data-tp="${i}">${av(i)}<b>${name(i)}</b></button>`;
    let body;
    switch (T.k) {
      case 0:
        body = `<div class="say"><div class="rArt">${Art.role('eng')}</div><h2>You’re a Loyal Employee</h2>
          <p>Your company sells AI chips. Deliver <b>${M.LOYAL_WIN[5]} orders</b> before the Spies smuggle <b>${M.SPY_WIN[5]} shipments to China</b>.</p>
          <p>You’re the team leader. Pick someone to handle this order with you.</p><p class="small">The targets change with the number of players. This is a table of 5.</p></div>
          <div class="pickGrid sample">${pick(1)}${pick(2)}</div>`;
        break;
      case 1:
        body = `<div class="say"><h2>Approve this pair?</h2><p>You and <b>${other}</b> need a majority to start.</p></div>
          <div class="voteBtns"><button class="yes" data-demo="yes">Approve pair</button><button class="no" data-demo="no">Reject pair</button></div>
          <p class="brief">Three approvals out of five are enough. If the pair loses, the next player picks. Online, votes stay secret until the game ends.</p>`;
        break;
      case 2:
        body = `<p class="approved">Approved · ${T.yes ? '4 to 1' : '3 to 2'}${T.yes ? '' : ' despite your vote'}</p>
          <p class="say">You and ${other} must both choose delivery for MegaCloud to get the chips. Only Spies can secretly choose <b>Smuggle to China</b>.</p>${privateMove(true,false,sample)}`;
        break;
      case 3:
        body = `<div class="say badT"><span class="eyebrow">Spies +1</span><h2>Smuggled to China!</h2>
          <p>Only you and ${other} handled the order. <b>You chose delivery.</b></p></div>
          <div class="bub">${av(T.p)}<p><b>${other}</b>I chose delivery too. Must have been you!</p></div>
          <p class="say"><b>HR is investigating. Who do you suspend?</b></p>
          <div class="voteBtns three">${choice('partner', 'Suspend ' + other)}${choice('none','Nobody')}</div>${retry}`;
        break;
      case 4:
        body = `<div class="say"><div class="rArt">${Art.role('mole')}</div><h2>You caught a Spy</h2>
          <p>You chose delivery, so ${other} must have stolen the chips.</p>
          <p class="small">In a match, roles stay hidden until the end. A suspension lasts two team picks.</p></div>
          ${afterHours() ? salesChat({ adult: true, players: [{name: 'You'}, {name: Art.CHARS[T.p].name}] },
            { order: sample, lead: 0, partner: 1, kind: 'leak', chat: 0 }) : ''}
          ${next('Try watching from the sidelines')}`;
        break;
      case 5:
        body = `<div class="say badT"><h2>Another shipment stolen</h2><p>You watched ${name(3)} and ${name(4)} handle this order. Who smuggled the chips?</p></div>
          <div class="voteBtns three">${choice('a', name(3))}${choice('b', name(4))}${choice('unsure','I can’t tell yet')}</div>${retry}`;
        break;
      case 6:
        body = `<div class="say"><h2>Right. You need more clues.</h2>
          <p>Look for someone involved in several missing shipments. You can vote <b>Nobody</b> if you’re unsure.</p>
          <p class="small">Play a full match as a Loyal Employee, or try being a Spy and decide when to steal.</p></div>
          ${next('Try one turn as a Spy')}`;
        break;
      case 7:
        body = `<div class="say"><span class="eyebrow">Private · You’re a Spy</span><h2>You got the order.</h2>
          <p>${other} is loyal and will deliver. Steal a point now or earn their trust?</p></div>
          <button class="big deliver" data-bluff="pass">Deliver this one</button>
          <button class="big sabotage" data-bluff="steal">Smuggle to China</button>`;
        break;
      case 8:
        body = `<div class="say"><h2>${T.steal ? 'Spies +1' : 'Loyal Employees +1'}</h2>
          <p>${T.steal ? `${other} knows you stole it. Everyone else only knows it was one of you. What’s your alibi?` : `${other} may pick you again. You gave the other team a point to build that trust.`}</p></div>
          <button class="go big" id="lbots">Practice with bots</button><button class="ghost big" id="lhome">Back to home</button>`;
        break;
    }
    return `<main class="learn simple"><header class="bar"><button class="ghost sm" id="lback">${T.k ? '‹ Back' : '‹ Home'}</button><h2>Practice · ${T.k + 1}/9</h2><button class="ghost sm" id="lexit">Exit</button></header>
      ${starterScore(T.k === 8 && !T.steal ? 1 : 0, T.k === 8 && T.steal ? 3 : T.k >= 5 ? 2 : T.k >= 3 ? 1 : 0, M.SPY_WIN[5], M.LOYAL_WIN[5])}
      ${T.k < 3 ? orderSlip(sample, 1) : ''}
      <section class="stage">${body}</section></main>`;
  }
  function bindLearn(a) {
    const go = k => { T.k = k; T.warn = ''; render(); };
    const home = finish => {
      if (finish) { prefs.salesLearned = true; savePrefs(); }
      T = null; screen = 'home'; render();
    };
    for (const b of a.querySelectorAll('button')) b.onclick = () => {
      if (b.id === 'lexit' || (b.id === 'lback' && !T.k)) return home(false);
      if (b.id === 'lback') return go(T.k - 1);
      if (b.id === 'lbots' || b.id === 'lhome') {
        home(true);
        if (b.id === 'lbots') botSheet();
        return;
      }
      if (b.dataset.bluff) T.steal = b.dataset.bluff === 'steal';
      if (b.dataset.tp) T.p = +b.dataset.tp;
      if (b.dataset.demo) T.yes = b.dataset.demo === 'yes';
      if (b.dataset.answer === 'none' || ['a','b'].includes(b.dataset.answer)) {
        T.warn = T.k === 3 ? 'You chose delivery, so your teammate must have stolen the chips. Try again.' : 'You didn’t see either choice. You know a Spy was involved, but which one?';
        render(); return;
      }
      go(T.k + 1);
    };
  }

  // ---------- binding ----------
  function bindScreen() {
    const a = app();
    const on = (sel, f) => { const el = $(sel, a); if (el) el.onclick = f; };
    if (screen === 'learn') { bindLearn(a); return; }
    if (screen === 'home') {
      on('#online', () => onlineSheet());
      on('#join', () => onlineSheet(''));
      on('#bots', () => botSheet());
      on('#how', () => howSheet());
      on('#roster', () => meetCast());
      on('#meet', () => meetCast());
      on('#recover', recoverRoom);
      on('#resume', () => { const s = store.get(SAVE, null); if (s) { prefs.ed = s.adult ? 'night' : s.starter ? 'starter' : 'classic'; S = s; MODE = 'local'; holder = S.botMode ? 0 : null; tallies = {}; screen = 'game'; render(); } });
      on('#rejoin', () => { const ss = savedGuest(); if (ss) joinRoom(ss.code, ss.name, ss.av, ss.token); });
      return;
    }
    if (screen === 'cast') {
      const done = () => { screen = 'home'; Art.setCast(PUB); render(); };
      on('#back', done); on('#done2', done);
      bindPubBox();
      const pic = $('#picIn', a); let picFor = -1;
      a.querySelectorAll('[data-pic]').forEach((el) => { el.onclick = () => { picFor = +el.dataset.pic; pic.value = ''; pic.click(); }; });
      pic.onchange = async () => {
        const f = pic.files && pic.files[0]; if (!f || picFor < 0) return;
        try { const d = await picToData(f); const c = Art.CHARS[picFor]; Art.setOne(picFor, { name: c.name, line: c.line, img: d }); castChanged(true); }
        catch (e) { const err = $('#err'); if (err) err.textContent = 'That picture could not be opened. Try a JPG or PNG photo.'; }
      };
      a.querySelectorAll('[data-cn]').forEach((el) => { el.onchange = () => { const i = +el.dataset.cn, c = Art.CHARS[i]; Art.setOne(i, { name: el.value, line: c.line, img: c.img }); el.value = Art.CHARS[i].name; castChanged(false); }; });
      a.querySelectorAll('[data-cl]').forEach((el) => { el.onchange = () => { const i = +el.dataset.cl, c = Art.CHARS[i]; Art.setOne(i, { name: c.name, line: el.value, img: c.img }); castChanged(false); }; });
      a.querySelectorAll('[data-nopic]').forEach((el) => { el.onclick = () => { const i = +el.dataset.nopic, c = Art.CHARS[i]; Art.setOne(i, { name: c.name, line: c.line, img: null }); castChanged(true); }; });
      a.querySelectorAll('[data-reset]').forEach((el) => { el.onclick = () => { Art.setOne(+el.dataset.reset, null); castChanged(true); }; });
      on('#resetAll', () => confirmSheet('Go back to the original cast?', 'Every name, line and picture goes back to how the game came. Nobody else sees it until you publish.', 'Use original cast', () => { Art.setCast([]); castChanged(true); }));
      return;
    }
    if (screen === 'setup') {
      on('#back', () => { screen = 'home'; render(); });
      a.querySelectorAll('[data-nm]').forEach((el) => { el.oninput = () => { localSetup[+el.dataset.nm].name = el.value; }; });
      a.querySelectorAll('[data-rm]').forEach((el) => { el.onclick = () => { localSetup.splice(+el.dataset.rm, 1); render(); }; });
      on('#add', () => { localSetup.push({ name: '' }); render(); const ins = a.querySelectorAll('[data-nm]'); const last = $('[data-nm="' + (localSetup.length - 1) + '"]'); if (last) last.focus(); });
      on('#start', () => {
        const names = localSetup.map((p) => p.name.trim());
        const err = $('#err', a);
        if (names.some((x) => !x)) { err.textContent = 'Every player needs a name.'; return; }
        if (new Set(names.map((x) => x.toLowerCase())).size !== names.length) { err.textContent = 'Two players have the same name. Make them different.'; return; }
        prefs.local = localSetup.map((p) => ({ name: p.name.trim() })); savePrefs();
        startLocal(names);
      });
      return;
    }
    if (screen === 'lobby') {
      on('#leave', () => confirmSheet('Leave the room?', NET && NET.host ? 'Everyone in the room will be sent home.' : 'You can rejoin with the same code.', 'Leave', () => { netLeave(true); screen = 'home'; render(); }));
      on('#qr', () => showInvite($('#link').value));
      on('#copy', () => copyText($('#link').value, 'Invite link copied'));
      on('#ostart', () => hostStart());
      on('#addbot', () => hostAddBot());
      a.querySelectorAll('[data-kick]').forEach((b) => { b.onclick = () => hostKickLobby(+b.dataset.kick); });
      return;
    }
    if (screen === 'game') {
      on('#connections', hostPlayersSheet);
      on('#menu', () => menuSheet());
      on('#myrole', () => myRoleSheet());
      a.querySelectorAll('[data-p]').forEach((el) => { el.onclick = () => playerSheet(+el.dataset.p); });
      bindStage(a);
    }
  }

  // A vote lands like a rubber stamp: the button slams, then the vote goes in (at most 300 ms later).
  let slamBusy = 0;
  function slam(b, go) {
    if (Date.now() < slamBusy) return;
    const quick = !!(window.FX && window.FX.reduced());
    slamBusy = Date.now() + (quick ? 0 : 320);
    try { b.classList.add('is-slammed'); } catch (e) { /* ignore */ }
    fx(F => { F.sound('vote'); F.haptic('select'); });
    if (quick) { go(); return; }
    setTimeout(() => { slamBusy = 0; go(); }, 300);
  }
  function bindStage(a) {
    const on = (sel, f) => { const el = $(sel, a); if (el) el.onclick = f; };
    const v = curView();
    a.querySelectorAll('[data-hold]').forEach((b) => { b.onclick = () => { holder = +b.dataset.hold; window.__giveSel = []; render(); }; });
    on('#hide', () => { holder = null; render(); });
    on('#archive', () => archive(v));
    on('#keepsake', () => matchCard(v));
    on('#readGossip', () => readGossip(v));
    a.querySelectorAll('[data-release]').forEach(b => b.onclick = () => doAct('release', b.dataset.release === '1'));
    on('#seen', () => doAct('seen'));
    on('#flipRole', () => {
      const b = $('#flipRole', a), w = b && b.closest('.fx-flip');
      if (!w || w.classList.contains('is-flipped')) return;
      roleFlip = b.dataset.flip; roleFlipAt = Date.now();
      w.style.setProperty('--fx-ft', '0ms'); w.classList.add('is-flipped', 'fx-flipping'); b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1;
      const f = $('.fx-front', w); if (f) f.removeAttribute('aria-hidden');
      const s = $('#seen', a); if (s) s.hidden = false;
      const pill = $('#myrole', a); const cv = curView(); if (pill && cv && cv.direct && S && S.botMode && cv.me) pill.textContent = cv.me.role === 'eng' ? 'Loyal' : 'Spy';
      fx(F => { F.sound('reveal'); F.haptic('success'); });
    });
    a.querySelectorAll('[data-nom]').forEach((b) => { b.onclick = () => doAct('nominate', +b.dataset.nom, v.lead); });
    a.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => slam(b, () => doAct('vote', b.dataset.v === '1')); });
    on('#allYes', () => {
      v.players.forEach((p,i) => { if (!p.out) tallies[i] = true; });
      keepScroll = true; render();
    });
    a.querySelectorAll('[data-ty]').forEach((b) => { b.onclick = () => { fx(F => F.sound('vote')); tallies[+b.dataset.ty] = true; keepScroll = true; render(); }; });
    a.querySelectorAll('[data-tn]').forEach((b) => { b.onclick = () => { fx(F => F.sound('vote')); tallies[+b.dataset.tn] = false; keepScroll = true; render(); }; });
    on('#reveal', () => {
      const t = tallies; tallies = {};
      Object.keys(t).forEach((i) => { if (S.phase === 'vote') M.act(S, +i, 'vote', t[i]); });
      afterLocal();
    });
    on('#cont', () => doAct('cont'));
    on('#clkSkip', () => setClock(0));
    on('#clkAgain', () => setClock(CLOCK));
    if (MODE === 'online' && !NET.host && $('#cont',a)) {
      const gv = curView();
      $('#cont',a).outerHTML = gv && gv.players && gv.players[0] ? waitingHtml(gv, 0, 'Waiting for the host to continue…') : '<p class="wait">Waiting for the host to continue…</p>';
    }
    tickClock();
    on('#mailok', () => { buzz(15); doAct('mailSeen'); });
    a.querySelectorAll('[data-f]').forEach((b) => {
      b.onclick = () => {
        const sel = window.__giveSel || (window.__giveSel = []); const i = +b.dataset.f;
        const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else { if (sel.length >= 2) sel.shift(); sel.push(i); }
        render();
      };
    });
    on('#give', () => { const sel = (window.__giveSel || []).slice(); window.__giveSel = []; doAct('give', sel); });
    a.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { buzz(15); doAct('stmt', b.dataset.st); }; });
    a.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => { buzz(20); doAct('play', +b.dataset.play); }; });
    a.querySelectorAll('[data-iq]').forEach((b) => {
      b.onclick = () => slam(b, () => {
        if (MODE === 'local' && !S.botMode) { const c = b.dataset.iq; S.players.forEach((p, i) => { if (p.why !== 'left' && S.phase === 'inquiry') M.act(S, i, 'inq', c); }); afterLocal(); return; }
        doAct('inq', b.dataset.iq);
      });
    });
    a.querySelectorAll('[data-tg]').forEach((b) => {
      b.onclick = () => {
        const t = +b.dataset.tg;
        if (v.power.kind === 'fire') confirmSheet(`Fire ${nm(v, t)}?`, 'They will be out of the game for good.', 'Fire them', () => doAct('target', t, v.power.by));
        else doAct('target', t, v.power.by);
      };
    });
    on('#pdone', () => doAct('powerDone', null, v.power.by));
    on('#again', () => {
      if (MODE === 'local' && S.botMode) { startBots(S.players[0].name, S.players.length, S.practiceRole, S.players[0].av); }
      else if (MODE === 'local') { const names = S.players.map((p) => p.name); startLocal(names); }
      else if (NET && NET.host) {
        NET.recap = {score: `${v.winner === 'spy' ? 'Spies' : v.winner === 'eng' ? 'Loyal Employees' : 'Game over'} · ${v.launches} delivered, ${v.leaks} ${v.direct ? 'smuggled' : 'leaked'}`,
          line: `${v.why} Spies · ${v.players.filter(p=>M.isSpy(p.role)).map(p=>p.name).join(', ')}`};
        NET.seats = NET.seats.filter((_,i) => S.players[i].why !== 'left');
        for (const s of NET.seats) if (s.cover) s.online = s.bot = s.cover = false;
        S = null; screen = 'lobby'; hostSync(); render();
      }
    });
    on('#home', () => { if (MODE === 'local') store.del(SAVE); netLeave(true); MODE = null; S = null; screen = 'home'; render(); });
  }

  // ---------- acting ----------
  function doAct(name, arg, asSeat) {
    if (MODE === 'local') {
      let seat = asSeat != null ? asSeat : holder != null ? holder : 0;
      if (name === 'seen' || name === 'give' || name === 'play' || name === 'stmt' || name === 'mailSeen') seat = holder;
      if (name === 'cont') seat = 0;
      const err = M.act(S, seat, name, arg);
      if (err) { toast(err); return; }
      afterLocal();
      return;
    }
    if (NET && NET.host) { hostAct(0, name, arg); return; }
    if (NET && NET.c) NET.c.send({ t: 'act', turn: turnKey(V), a: name, arg });
  }
  function afterLocal(fromBot) {
    const v = M.viewFor(S, -1);
    const need = needSeat(v);
    if (need == null || need !== holder) holder = null;
    if (S.phase === 'over') holder = null;
    if (S.botMode) holder = 0;
    if (S.phase !== 'vote') tallies = {};
    store.set(SAVE, S);
    if (!fromBot) closeSheet();
    render();
  }

  function startSetup() {
    const saved = prefs.local && prefs.local.length >= M.MIN ? prefs.local.map((p) => ({ ...p })) : null;
    localSetup = saved || [0, 1, 2, 3, 4].map(() => ({ name: '' }));
    screen = 'setup'; render();
  }
  function startLocal(names) {
    S = deal(names, false); // thumbs go up in front of everyone on a shared phone
    const avs = Art.deal(names.length);
    S.players.forEach((p, i) => { p.av = avs[i]; });
    MODE = 'local'; holder = null; tallies = {}; screen = 'game';
    store.set(SAVE, S);
    render();
  }

  // ---------- practice with bots ----------
  function botSheet(portrait = null) {
    let botName = prefs.botName || '';
    let n = prefs.botN || 5, practiceRole = 'eng';
    const draw = () => openSheet(`<h2>Practise with bots</h2>${modeHtml()}<p class="small">${salesMode() ? 'Choose a role to lead the first round, or pick Random for a normal deal.' : 'You play one seat. Bots play the rest and move on their own.'}</p>
      ${salesMode() ? `<div class="row practiceRoles">${[['eng','Loyal Employee'],['mole','Spy'],['any','Random']].map(([id,name])=>`<button class="${practiceRole === id ? 'go' : 'ghost'}" aria-pressed="${practiceRole === id}" data-practice="${id}">${name}</button>`).join('')}</div>` : ''}
      <div class="me"><button class="avBtn" id="pickFace" aria-label="Pick a character">${portrait == null ? Art.mystery() : av(portrait)}</button>
        <div><input id="bnm" maxlength="14" placeholder="${portrait == null ? 'Your name' : esc(Art.CHARS[portrait].name)}" value="${esc(botName)}" aria-label="Your name">
        <button class="link" id="chooseFace">${portrait == null ? 'Pick a character' : 'Change character'}</button></div></div>
      <p><b>Players at the table</b></p><div class="row nums">${[5, 6, 7, 8, 9, 10].map((k) => `<button class="${k === n ? 'go' : 'ghost'}" data-bn="${k}">${k}</button>`).join('')}</div>
      <p class="err" id="berr"></p>
      <div class="row"><button class="ghost" id="bx">Cancel</button><button class="go" id="bgo">Start</button></div>`, (m, close) => {
      bindModes(m, () => { botName = $('#bnm', m).value; draw(); });
      $('#pickFace', m).onclick = $('#chooseFace', m).onclick = () => {
        botName = $('#bnm', m).value;
        meetCast(portrait, i => { portrait = i; draw(); }, draw);
      };
      m.querySelectorAll('[data-practice]').forEach(b => b.onclick = () => { botName = $('#bnm', m).value; practiceRole = b.dataset.practice; draw(); });
      m.querySelectorAll('[data-bn]').forEach((b) => { b.onclick = () => { botName = $('#bnm', m).value; n = +b.dataset.bn; draw(); }; });
      $('#bx', m).onclick = close;
      $('#bgo', m).onclick = () => {
        botName = $('#bnm', m).value.trim();
        const name = botName || (portrait == null ? '' : Art.CHARS[portrait].name.slice(0, 14));
        if (!name) { $('#berr', m).textContent = 'Type your name first.'; return; }
        prefs.botName = botName; prefs.botN = n; savePrefs(); close(); startBots(name, n, practiceRole, portrait);
      };
    });
    draw();
  }
  function botLabel(id, used) {
    const base = Art.CHARS[id].name.slice(0, 14).trim();
    let label = base;
    for (let k = 2; used.has(label.toLowerCase()); k++) {
      const suffix = ' ' + k;
      label = base.slice(0, 14 - suffix.length).trim() + suffix;
    }
    return label;
  }
  function startBots(name, n, practiceRole, portrait = null) {
    // Keep faces unique and names unambiguous, even with a customised cast.
    const avs = Art.deal(n);
    if (portrait != null) {
      const other = avs.indexOf(portrait);
      if (other > 0) avs[other] = avs[0];
      avs[0] = portrait;
    }
    const used = new Set([name.toLowerCase()]);
    const names = avs.map((id, i) => {
      if (!i) return name;
      const label = botLabel(id, used);
      used.add(label.toLowerCase());
      return label;
    });
    S = deal(names);
    S.botMode = true;
    S.practiceRole = practiceRole;
    if (S.direct && ['eng', 'mole'].includes(practiceRole)) {
      // Choose the practice seat before play. Multiplayer always uses the original deal.
      const possible = M.alive(S).filter(i => S.players[i].role === practiceRole);
      const i = possible[Math.floor(Math.random() * possible.length)];
      [S.players[0].role, S.players[i].role] = [S.players[i].role, S.players[0].role];
      S.lead = 0;
    }
    S.players.forEach((p, i) => { p.av = avs[i]; });
    MODE = 'local'; holder = 0; tallies = {}; screen = 'game';
    store.set(SAVE, S);
    render();
  }
  let botTimer = null;
  // bots run in practice mode, and in an online room where the host added bot seats
  const botsOn = () => !!S && (MODE === 'local' ? !!S.botMode : (MODE === 'online' && !!NET && !!NET.host && S.players.some((p) => p.bot)));
  function scheduleBots() {
    if (botTimer || !botsOn() || screen !== 'game') return;
    botTimer = setTimeout(() => {
      botTimer = null;
      if (!botsOn() || screen !== 'game') return;
      if (MODE === 'local') { if (document.querySelector('#veil')) { scheduleBots(); return; } if (botStep()) { keepScroll = true; afterLocal(true); } return; }
      // online: the host's phone plays the bot seats and sends the result to everyone
      if (S.phase === 'inquiry' && NET.deadline > Date.now()) return;
      if (botStep()) { keepScroll = true; hostSync(); render0(); }
    }, MODE === 'local' ? 900 : 1100);
  }
  // one round of bot moves; returns true if any bot acted
  function botStep() {
    const botSeat = (i) => (S.botMode ? i !== 0 : !!S.players[i].bot);
    const isBot = (i) => botSeat(i) && !S.players[i].out;
    const spy = (i) => S.players[i].role !== 'eng';
    const R = Math.random;
    const pickR = (a) => a[Math.floor(R() * a.length)];
    // what a Loyal Employee bot finds suspicious: public facts only, plus its own checks
    const sus = (by, i) => {
      if (i === by) return -9;
      const st = S.players[i].st;
      if (S.direct && S.projects.some(r => r.kind === 'leak' && [r.lead,r.partner].includes(by) && [r.lead,r.partner].includes(i))) return 12;
      let x = st.leakTeams * 2 + st.susp - st.cleanTeams;
      S.checks.filter((c) => c.by === by && c.target === i).forEach((c) => { x += c.side === 'spy' ? 10 : -10; });
      return x;
    };
    const friends = (i) => M.knows(S, i).map((k) => k.p);
    // Prefer new teammates early. Smaller tables need more aggressive Spies.
    // Per size: new teammate, split up Spies, block Loyal pairs, steal.
    // Loyal bots: back a clean-looking pair, back a pair with a loss on record.
    const [freshRate, split, block, steal, trust, wary] = ({
      5: [.83, .45, .46, .87, .67, .16],
      6: [.54, .70, .49, .88, .75, .20],
      7: [.70, .50, .60, .82, .67, .05],
      8: [.83, .59, .64, .88, .73, .11],
      9: [.56, .32, .74, .86, .83, .24],
      10: [.62, .58, .64, .87, .63, .16],
    })[S.players.length];
    let did = false;
    const A = (seat, name, arg) => { if (!M.act(S, seat, name, arg)) did = true; };
    switch (S.phase) {
      case 'roles': S.players.forEach((p, i) => { if (isBot(i) && !S.seen.includes(i)) A(i, 'seen'); }); break;
      case 'nominate': if (isBot(S.lead)) {
        const L = S.lead, c = M.partnerChoices(S);
        let p;
        if (spy(L)) { const f = c.filter((i) => friends(L).includes(i)); p = f.length && R() < 0.5 ? pickR(f) : pickR(c); }
        else p = c.slice().sort((a, b) => sus(L, a) - sus(L, b) + (R() - 0.5))[0];
        if (S.direct) {
          const fresh = c.filter(i => S.players[i].st.teams === 0);
          const pool = fresh.length && R() < freshRate ? fresh : c;
          if (spy(L)) {
            const allies = friends(L);
            const splitRoll = R() < split;
            const preferred = pool.filter(i => allies.includes(i) !== splitRoll);
            p = pickR(preferred.length ? preferred : pool);
          } else if (pool !== c) p = pickR(pool);
        }
        A(L, 'nominate', p);
      } break;
      case 'vote': S.players.forEach((p, i) => {
        if (!isBot(i) || S.votes[i] != null) return;
        const team = [S.lead, S.partner];
        let yes;
        if (spy(i)) yes = team.some((t) => t === i || friends(i).includes(t)) ? R() < 0.9 : R() < (S.grid >= 2 ? 0.2 : 0.45);
        else { const s = Math.max(sus(i, team[0]), sus(i, team[1])); yes = team.includes(i) ? true : s >= 10 ? false : s >= 2 ? R() < 0.3 : R() < (S.grid >= 2 ? 0.85 : 0.65); }
        if (S.direct && !spy(i) && !team.includes(i)) {
          const risk = Math.max(...team.map(t => sus(i,t)));
          yes = risk < 10 && R() < (risk >= 1 ? wary : trust);
        }
        if (S.direct && spy(i)) {
          const hasSpy = pair => pair.some(t => i === t || friends(i).includes(t));
          yes = hasSpy(team) ? R() < .94 : R() >= block;
          if (S.alternative && hasSpy(team) !== hasSpy(S.alternative)) yes = hasSpy(team);
        } else if (S.alternative) {
          const risk = pair => Math.max(...pair.map(t => sus(i,t)));
          yes = risk(team) <= risk(S.alternative);
        }
        A(i, 'vote', yes);
      }); break;
      case 'mail': S.mail.clerks.forEach((i) => { if (isBot(i) && !S.mail.seen.includes(i)) A(i, 'mailSeen'); }); break;
      case 'give': if (isBot(S.lead)) {
        const f = S.hand.four, L = S.lead, P = S.partner;
        const cl = [0, 1, 2, 3].filter((k) => f[k] === 'C'), lk = [0, 1, 2, 3].filter((k) => f[k] === 'L');
        let idx;
        if (!spy(L)) idx = cl.length >= 2 ? [cl[0], cl.length >= 3 ? cl[1] : (lk[0] != null ? lk[0] : cl[1])] : cl.length === 1 ? [cl[0], lk[0]] : [lk[0], lk[1]];
        else if (friends(L).includes(P)) idx = lk.length >= 2 ? [lk[0], lk[1]] : lk.length ? [lk[0], cl[0]] : [0, 1];
        else idx = lk.length && cl.length ? [lk[0], cl[0]] : [0, 1];
        if (idx[0] == null || idx[1] == null || idx[0] === idx[1]) idx = [0, 1];
        A(L, 'give', idx);
      } break;
      case 'play': if (S.direct) {
        for (const [key, i] of [['lead', S.lead], ['partner', S.partner]]) {
          if (!isBot(i) || S.plays[key] != null) continue;
          const betray = spy(i) && (S.leaks === (S.spyWin || M.WIN) - 1 || S.launches === (S.loyalWin || M.WIN) - 1 || R() < steal);
          A(i, 'play', betray ? 1 : 0);
        }
        break;
      }
      [['lead', S.lead, S.hand.keep], ['partner', S.partner, S.hand.give]].forEach(([w, seat, two]) => {
        if (!isBot(seat) || S.plays[w] != null) return;
        let k;
        if (!spy(seat)) k = two[0] === 'C' ? 0 : two[1] === 'C' ? 1 : 0;
        else { const hasL = two.indexOf('L'); k = hasL >= 0 && R() < (S.leaks >= 3 ? 0.9 : 0.7) ? hasL : (two[0] === 'C' ? 0 : two[1] === 'C' ? 1 : 0); }
        A(seat, 'play', k);
      }); break;
      case 'hr': [['lead', S.ship.lead], ['partner', S.ship.partner]].forEach(([w, seat]) => {
        if (!isBot(seat) || S.stmt[w] != null) return;
        const real = S.hand && (w === 'lead' ? S.hand.give : S.hand.give);
        const truth = real ? (real.filter((c) => c === 'L').length === 0 ? 'CC' : real.filter((c) => c === 'L').length === 1 ? 'CL' : 'LL') : 'CL';
        let say = truth;
        if (spy(seat) && R() < 0.6) say = w === 'lead' ? 'CC' : (truth === 'CC' ? 'CL' : 'LL');
        A(seat, 'stmt', say);
      }); break;
      case 'receipt': S.players.forEach((p, i) => {
        if (!botSeat(i) || p.why === 'left' || S.night.receipt.ballots[i] != null) return;
        const odds = i === S.night.date ? 0.12 : i === S.night.ex ? 0.92 : spy(i) ? 0.3 : 0.77;
        A(i, 'release', R() < odds);
      }); break;
      case 'inquiry': S.players.forEach((p, i) => {
        if (!botSeat(i) || p.why === 'left' || S.inq[i] != null) return;
        const L = S.ship.lead, P = S.ship.partner;
        let c;
        if (S.direct && !spy(i) && [L, P].includes(i)) c = i === L ? 'partner' : 'lead';
        else if (spy(i)) c = friends(i).includes(L) || L === i ? (friends(i).includes(P) || P === i ? 'none' : 'partner') : 'lead';
        else { const a = sus(i, L), b = sus(i, P); c = R() < 0.25 ? 'none' : a > b ? 'lead' : b > a ? 'partner' : pickR(['lead', 'partner', 'none']); if ((c === 'lead' && L === i) || (c === 'partner' && P === i)) c = 'none'; }
        A(i, 'inq', c);
      }); break;
      case 'power': if (isBot(S.power.by)) {
        const pw = S.power, by = pw.by;
        if (pw.kind === 'peek' || pw.target != null) { A(by, 'powerDone'); break; }
        const o = S.players.map((p, i) => i).filter((i) => i !== by && !S.players[i].out);
        let t;
        if (spy(by)) { const e = o.filter(i => !friends(by).includes(i)); t = pickR(e.length ? e : o); }
        else t = o.slice().sort((a, b) => sus(by, b) - sus(by, a) + (R() - 0.5))[0];
        A(by, 'target', t);
      } break;
      default: break;
    }
    return did;
  }

  // ---------- sheets in game ----------
  function menuSheet() {
    const v = curView();
    openSheet(`<h2>Menu</h2><div class="col">
      <button class="ghost" id="mh">How to play</button>
      <button class="ghost" id="ml">What happened so far</button>
      <button class="ghost" id="mt">${tipsOn() ? 'Hide playing tips' : 'Show playing tips'}</button>
      ${window.FX ? `<button class="ghost" id="ms" aria-pressed="${!window.FX.muted}">${window.FX.muted ? 'Sound: off' : 'Sound: on'}</button>` : ''}
      ${NET && NET.host ? '<button class="ghost" id="mp">Players and connections</button>' : ''}
      <button class="bad" id="mq">${MODE === 'local' ? 'Quit this game' : NET && NET.host ? 'End the room' : 'Leave the room'}</button>
      <button class="go" id="mc">Back to the game</button></div>`, (m, close) => {
      $('#mh', m).onclick = () => howSheet();
      $('#mt', m).onclick = () => { prefs.tips = !tipsOn(); savePrefs(); close(); keepScroll = true; render(); };
      const ms = $('#ms', m);
      if (ms) ms.onclick = () => fx(F => { F.muted = !F.muted; ms.textContent = F.muted ? 'Sound: off' : 'Sound: on'; ms.setAttribute('aria-pressed', String(!F.muted)); if (!F.muted) F.sound('approve'); });
      $('#ml', m).onclick = () => openSheet(`<h2>What happened</h2><ol class="log">${v.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`);
      const mp = $('#mp', m); if (mp) mp.onclick = () => hostPlayersSheet();
      $('#mc', m).onclick = close;
      $('#mq', m).onclick = () => confirmSheet(MODE === 'local' ? 'Quit this game?' : 'Leave?', MODE === 'local' ? 'The game on this phone will be deleted.' : NET && NET.host ? 'The game ends for everyone.' : 'You can rejoin with the room code while the game is on.', 'Yes, quit', () => {
        if (MODE === 'local') store.del(SAVE);
        netLeave(MODE !== 'online' || NET?.host === true); MODE = null; S = null; screen = 'home'; render();
      });
    });
  }
  function myRoleSheet() {
    const v = curView();
    if (MODE === 'local') {
      if (holder != null) { openSheet(`${roleCard(v, M.viewFor(S, holder).me)}<button class="go big" id="hd">Hide</button>`, (m, c) => { $('#hd', m).onclick = c; }); return; }
      openSheet(`<h2>Who wants to peek?</h2><p class="small">Only that player should look.</p><div class="pickGrid">${v.players.map((p, i) => `<button class="pk" data-w="${i}">${av(p.av)}<b>${esc(p.name)}</b></button>`).join('')}</div>`, (m) => {
        m.querySelectorAll('[data-w]').forEach((b) => {
          b.onclick = () => {
            const i = +b.dataset.w;
            openSheet(`<div class="pass small"><h2>${esc(nm(v, i))} only</h2><p>Everyone else, look away.</p><button class="go big" id="show">Show my role</button></div>`, (m2) => {
              $('#show', m2).onclick = () => openSheet(`${roleCard(v, M.viewFor(S, i).me)}<button class="go big" id="hd">Hide</button>`, (m3, c3) => { $('#hd', m3).onclick = c3; });
            });
          };
        });
      });
      return;
    }
    if (v && v.me) openSheet(`${roleCard(v, v.me)}<button class="go big" id="hd">Hide</button>`, (m, c) => { $('#hd', m).onclick = c; });
  }
  function playerSheet(i) {
    const v = curView(); const p = v.players[i];
    const ch = v.checksPublic.filter((c) => c.target === i).map((c) => nm(v, c.by));
    const host = NET && NET.host && i !== 0 && p.why !== 'left' && v.phase !== 'over';
    const character = Art.CHARS[p.av];
    openSheet(`<div class="pinfo">${av(p.av)}<h2>${esc(p.name)}</h2>
      ${character ? `<div class="bio">${p.name !== character.name ? `<b>${esc(character.name)}</b>` : ''}${esc(character.line)}</div>` : ''}
      ${v.direct ? playerRecord(v,i) : ''}
      <p>${p.out ? (p.why === 'left' ? 'Left the game.' : 'Fired. Still votes in HR inquiries.') : p.susp ? `Can vote. Misses ${picksLeft(v,p)} more team pick${picksLeft(v,p)===1?'':'s'}.` : i === v.lead ? 'Team leader this round.' : 'In the game.'}</p>
      ${ch.length ? `<p class="small">Background-checked by ${esc(ch.join(', '))}.</p>` : ''}
      ${host ? `<button class="bad" id="kick">Remove ${esc(p.name)} (left the game)</button>` : ''}</div>`, (m) => {
      const k = $('#kick', m); if (k) k.onclick = () => confirmSheet(`Remove ${p.name}?`, v.direct ? 'Their votes will stop counting.' : 'Use this only if they left. Their votes stop counting. If they were the Fixer, the Loyal Employees win.', 'Remove', () => hostAct(0, 'remove', i, true));
    });
  }

  async function showInvite(link) {
    openSheet(`<h2>Scan to join ${esc(NET.code)}</h2><div id="qrBox">Preparing QR…</div>
      <p class="small">Or open Play with friends and enter the code.</p>`);
    const box = $('#qrBox');
    try {
      if (!window.RoomQR) await new Promise((ok,no) => {
        const script = document.createElement('script');
        script.src = 'room-qr.js'; script.onload = ok; script.onerror = no; document.head.appendChild(script);
      });
      const qr = new window.RoomQR(-1,0);
      qr.addData(link); qr.make();
      let path = '';
      qr.modules.forEach((row,y) => row.forEach((bit,x) => { if (bit) path += `M${x} ${y}h1v1h-1z`; }));
      const width = qr.modules.length + 8;
      box.innerHTML = `<svg role="img" aria-label="Room invite" viewBox="-4 -4 ${width} ${width}" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
    } catch { box.textContent = 'QR unavailable. Use the room code or copy the invite link.'; }
  }

  function copyText(t, ok) {
    const done = () => toast(ok);
    try { navigator.clipboard.writeText(t).then(done, () => { prompt0(t); }); } catch (e) { prompt0(t); }
  }
  function prompt0(t) { openSheet(`<h2>Copy this link</h2><input class="copyIn" value="${esc(t)}" readonly onfocus="this.select()">`); }

  // ---------- online rooms ----------
  // One phone hosts and keeps the full game. Other phones send their taps and get back only what they may see.
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const roomId = (code) => 'moleinthefab-room-' + code.toLowerCase();
  const peerNet = {
    load() {
      if (window.Peer) return Promise.resolve();
      const tryLoad = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); });
      return tryLoad('peerjs.min.js').catch(() => tryLoad('https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'));
    },
    wrap(c) { return { send: (m) => { try { c.send(m); } catch (e) { /* closed */ } }, on: (ev, f) => c.on(ev, f), close: () => { try { c.close(); } catch (e) { /* ignore */ } } }; },
    async host(code, onConn) {
      await this.load();
      return new Promise((ok, no) => {
        let open = false;
        const peer = new window.Peer(roomId(code), { debug: 0 });
        peer.on('open', () => { open = true; ok({ close: () => peer.destroy() }); });
        peer.on('connection', (c) => c.on('open', () => onConn(this.wrap(c))));
        peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { /* ignore */ } });
        peer.on('error', (e) => { if (!open) { peer.destroy(); no(e); } });
      });
    },
    async join(code) {
      await this.load();
      return new Promise((ok, no) => {
        let done = false, tried = false;
        const peer = new window.Peer({ debug: 0 });
        const fail = (e) => { if (done) return; done = true; clearTimeout(t); peer.destroy(); no(e); };
        const t = setTimeout(() => fail(new Error(tried ? 'connect' : 'timeout')), 20000);
        peer.on('open', () => {
          tried = true;
          const c = peer.connect(roomId(code), { reliable: true, serialization: 'json' });
          c.on('open', () => { if (done) return; done = true; clearTimeout(t); const w = this.wrap(c), cl = w.close; w.close = () => { cl(); peer.destroy(); }; ok(w); });
          c.on('error', fail);
        });
        peer.on('error', fail);
      });
    },
  };
  // Online relay: phones on 4G often can't link directly, so moves go through a free public
  // MQTT relay (like a normal game server). Two relays at once, so one being down doesn't stop a game.
  // The direct PeerJS link is only the last backup. Anyone who knows the room code could read the moves and names.
  const APP_VER = '3.2.1';
  const RELAY_URL = 'wss://public.cloud.shiftr.io';
  const RELAY_URL2 = 'wss://broker.emqx.io:8084/mqtt';
  const RELAY_STALE = 120000;
  function makeRelayNet(getLib, url) {
    const rid = () => Math.random().toString(36).slice(2, 10);
    const base = (code) => 'hrchat/v1/' + code.toLowerCase();
    const parse = (b) => { try { const t = String(b); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
    function conn(sendRaw, onClose) {
      const hs = { data: [], close: [] }; let out = 0, inN = 0, closed = false;
      const c = {
        last: Date.now(),
        send: (m) => { if (!closed) sendRaw({ t: 'd', n: ++out, d: m }); },
        on: (ev, f) => { (hs[ev] = hs[ev] || []).push(f); },
        got(p) { c.last = Date.now(); if (p.t === 'd') { if (p.n <= inN) return; inN = p.n; hs.data.forEach((f) => f(p.d)); } },
        end(quiet) { if (closed) return; closed = true; if (!quiet) onClose(); hs.close.forEach((f) => f()); },
        close: () => c.end(false),
      };
      return c;
    }
    const netErr0 = () => Object.assign(new Error('network'), { type: 'network' });
    async function client(will) {
      const lib = await getLib();
      return new Promise((ok, no) => {
        const cl = lib.connect(url, { username: 'public', password: 'public', clientId: 'hrchat-' + rid(), keepalive: 20, reconnectPeriod: 2000, connectTimeout: 8000, clean: true, will });
        let first = true;
        const fail = () => { if (first) { first = false; try { cl.end(true); } catch (x) { /* ignore */ } no(netErr0()); } };
        cl.on('connect', () => { if (first) { first = false; ok(cl); } });
        cl.on('error', fail);
        setTimeout(fail, 9000);
      });
    }
    const pub = (cl, topic, obj, retain) => { try { cl.publish(topic, obj == null ? '' : JSON.stringify(obj), { qos: 1, retain: !!retain }); } catch (e) { /* offline for a moment */ } };
    return {
      async host(code, onConn) {
        const b = base(code), me = rid();
        const cl = await client({ topic: b + '/host', payload: '', qos: 1, retain: true });
        const taken = await new Promise((ok) => {
          let done = false;
          const h = (topic, msg) => { if (topic !== b + '/host' || done) return; const p = parse(msg); if (p && p.id !== me && Date.now() - p.ts < RELAY_STALE) { done = true; ok(true); } };
          cl.on('message', h);
          cl.subscribe(b + '/host', { qos: 1 }, () => setTimeout(() => { if (!done) { done = true; ok(false); } }, 1200));
        });
        if (taken) { cl.end(true); throw Object.assign(new Error('taken'), { type: 'unavailable-id' }); }
        const guests = new Map();
        const announce = () => pub(cl, b + '/host', { id: me, ts: Date.now(), v: APP_VER }, true);
        announce();
        cl.subscribe(b + '/up', { qos: 1 });
        cl.on('message', (topic, msg) => {
          if (topic !== b + '/up') return;
          const p = parse(msg); if (!p || typeof p.g !== 'string') return;
          let g = guests.get(p.g);
          if (p.t === 'h') {
            if (!g) {
              g = conn((m) => pub(cl, b + '/to/' + p.g, m), () => pub(cl, b + '/to/' + p.g, { t: 'x' }));
              guests.set(p.g, g);
              g.on('close', () => guests.delete(p.g));
              g.via = 'relay';
              onConn(g);
            }
            pub(cl, b + '/to/' + p.g, { t: 'ok' });
            return;
          }
          if (!g) return;
          if (p.t === 'x') { g.end(true); return; }
          g.got(p);
        });
        const tick = setInterval(() => {
          announce();
          guests.forEach((g, id) => { pub(cl, b + '/to/' + id, { t: 'p' }); if (Date.now() - g.last > 30000) g.end(true); });
        }, 5000);
        return { via: 'relay', close: () => { clearInterval(tick); guests.forEach((g) => g.close()); pub(cl, b + '/host', null, true); setTimeout(() => { try { cl.end(); } catch (e) { /* ignore */ } }, 300); } };
      },
      // Step 1: connect and look for the room. Resolves { seen, v, link(), quit() }.
      async probe(code) {
        const b = base(code), me = rid();
        const cl = await client();
        const quit = () => { try { cl.end(true); } catch (e) { /* ignore */ } };
        let c = null, ready = null, hostV = null;
        const okSeen = new Promise((r) => { ready = r; });
        const seen = await new Promise((ok) => {
          cl.on('message', (topic, msg) => {
            const p = parse(msg);
            if (topic === b + '/host') { if (p && Date.now() - p.ts < RELAY_STALE) { hostV = p.v || 'old'; ok(true); } return; }
            if (topic !== b + '/to/' + me || !p) return;
            if (p.t === 'ok') { ready(); if (c) c.last = Date.now(); return; }
            if (!c) return;
            if (p.t === 'x') { c.end(true); quit(); return; }
            c.got(p);
          });
          cl.subscribe([b + '/host', b + '/to/' + me], { qos: 1 });
          setTimeout(() => ok(false), 6000);
        });
        if (!seen) quit();
        return {
          seen, v: hostV, quit,
          // Step 2: say hello and wait for the host to answer.
          async link() {
            c = conn((m) => pub(cl, b + '/up', Object.assign({ g: me }, m)), () => pub(cl, b + '/up', { g: me, t: 'x' }));
            const hello = () => pub(cl, b + '/up', { g: me, t: 'h' });
            hello();
            const again = setInterval(hello, 2000);
            const linked = await Promise.race([okSeen.then(() => true), new Promise((r) => setTimeout(() => r(false), 10000))]);
            clearInterval(again);
            if (!linked) { quit(); throw Object.assign(new Error('connect'), { type: 'connect' }); }
            const tick = setInterval(() => { pub(cl, b + '/up', { g: me, t: 'p' }); if (Date.now() - c.last > 30000) { c.end(true); quit(); } }, 5000);
            c.on('close', () => { clearInterval(tick); setTimeout(quit, 300); });
            c.via = 'relay';
            return c;
          },
        };
      },
      async join(code) {
        const pr = await this.probe(code);
        if (!pr.seen) throw Object.assign(new Error('none'), { type: 'peer-unavailable' });
        return pr.link();
      },
    };
  }
  let mqttP = null;
  const mqttLib = () => window.mqtt ? Promise.resolve(window.mqtt) : (mqttP = mqttP || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'mqtt.min.js'; s.onload = () => ok(window.mqtt); s.onerror = () => { mqttP = null; no(Object.assign(new Error('load'), { type: 'load' })); };
    document.head.appendChild(s);
  }));
  const relayNet = makeRelayNet(mqttLib, RELAY_URL);
  const relayNet2 = makeRelayNet(mqttLib, RELAY_URL2);
  const errTag = (e) => (e && (e.type || e.message)) || 'unknown';
  // Relay first: it works on any network. The direct link is the backup.
  const bothNet = {
    async host(code, onConn) {
      const tag = (via) => (c) => { c.via = via; onConn(c); };
      let closed = false, late = null;
      const r2p = relayNet2.host(code, tag('relay')); // joins in the background so a slow relay never holds up the room
      const r2q = Promise.race([r2p.then((v) => ({ v }), (e) => ({ e })), new Promise((r) => setTimeout(() => r({ wait: true }), 3000))]);
      // The direct link gets 10 seconds; if it opens later it is closed, so it never holds up the room.
      const dp = peerNet.host(code, tag('direct'));
      const directHost = Promise.race([dp, new Promise((r, no) => setTimeout(() => no(Object.assign(new Error('slow'), { type: 'slow', late: true })), 10000))]);
      dp.then((x) => { directHost.catch((e) => { if (e && e.late) x.close(); }); }, () => {});
      const settle = (p) => p.then((v) => ({ status: 'fulfilled', value: v }), (e) => ({ status: 'rejected', reason: e }));
      const [r1, d, r2] = await Promise.all([settle(relayNet.host(code, tag('relay'))), settle(directHost), r2q]);
      const all = [r1, d];
      if (r2.v) all.push({ status: 'fulfilled', value: r2.v });
      else if (r2.e) all.push({ status: 'rejected', reason: r2.e });
      const taken = all.some((x) => x.status === 'rejected' && x.reason && x.reason.type === 'unavailable-id');
      const shut = () => { closed = true; all.forEach((x) => { if (x.status === 'fulfilled') x.value.close(); }); if (late) late.close(); };
      if (taken) { shut(); r2p.then((x) => x.close(), () => {}); throw Object.assign(new Error('taken'), { type: 'unavailable-id' }); }
      if (r1.status === 'rejected' && d.status === 'rejected' && r2.wait) {
        // Do not discard the only working relay just because it took over three seconds.
        const only = await settle(r2p);
        if (only.status === 'fulfilled') {
          r2.wait = false; r2.v = only.value; all.push(only);
        }
      }
      if (r1.status === 'rejected' && d.status === 'rejected' && !r2.v) {
        r2p.then((x) => x.close(), () => {});
        const e = Object.assign(new Error('network'), { type: 'network' }); e.detail = 'host relay ' + errTag(r1.reason) + '/' + (r2.e ? errTag(r2.e) : 'slow') + ', direct ' + errTag(d.reason); throw e;
      }
      const room = { relays: (r1.status === 'fulfilled' ? 1 : 0) + (r2.v ? 1 : 0), direct: d.status === 'fulfilled', close: shut };
      if (r2.wait) r2p.then((x) => { if (closed) x.close(); else { late = x; room.relays++; if (room.onChange) room.onChange(); } }, () => {});
      return room;
    },
    async join(code) {
      const q = location.search;
      if (/[?&]relay=1/.test(q)) return relayNet.join(code); // test switches
      if (/[?&]relay=2/.test(q)) return relayNet2.join(code);
      if (/[?&]direct=1/.test(q)) return peerNet.join(code);
      // 1. Look for the room on both relays at once and link through the first that has it.
      const probes = [relayNet, relayNet2].map((n) => n.probe(code).catch((e) => ({ seen: false, err: e })));
      const tags = ['-', '-'];
      let rErr = null;
      const winner = await new Promise((done) => {
        let left = probes.length;
        probes.forEach((p, i) => p.then((r) => {
          tags[i] = r.seen ? 'found' : errTag(r.err || { type: 'none' });
          if (r.seen) done({ r, i }); else if (--left === 0) done(null);
        }));
      });
      if (winner) {
        const spare = probes[1-winner.i];
        if (winner.r.v === APP_VER) {
          try {
            const conn = await winner.r.link();
            spare.then(r => r.quit?.());
            return conn;
          } catch (e) { rErr = e; tags[winner.i] = 'found, ' + errTag(e); }
        } else winner.r.quit();
        // A cached announcement may outlive the host's connection. Try the second relay too.
        const other = await spare;
        if (other.seen && other.v === APP_VER) {
          try { return await other.link(); } catch (e) { rErr = e; }
        } else other.quit?.();
        if (!rErr) throw Object.assign(new Error('version'), { type:'version', detail:'host v'+winner.r.v+', you v'+APP_VER });
      }
      // 2. Neither relay worked: try the direct link.
      try {
        const c = await peerNet.join(code);
        c.via = 'direct';
        return c;
      } catch (e) {
        const noneAnywhere = !winner && e && e.type === 'peer-unavailable';
        const out = Object.assign(new Error(errTag(e)), { type: noneAnywhere ? 'peer-unavailable' : (rErr || (winner ? null : tags.every((t) => t === 'none') ? null : { type: 'network' }) || e || {}).type || 'connect' });
        out.detail = 'relay ' + tags.join('/') + ', direct ' + errTag(e);
        throw out;
      }
    },
  };
  // Same-browser test network (tabs talk over a BroadcastChannel). Used when the page has ?net=local.
  const bcNet = {
    mk(ch, me, other) {
      const h = {};
      const c = { send: (d) => ch.postMessage({ to: other, from: me, k: 'msg', d: JSON.parse(JSON.stringify(d)) }), on: (ev, f) => { (h[ev] = h[ev] || []).push(f); }, close: () => { ch.postMessage({ to: other, from: me, k: 'close' }); }, emit: (ev, d) => (h[ev] || []).forEach((f) => f(d)) };
      return c;
    },
    host(code, onConn) {
      const ch = new BroadcastChannel('mole-' + code); const conns = {};
      ch.onmessage = (e) => { const m = e.data; if (m.to !== 'host') return; if (m.k === 'open') { const c = this.mk(ch, 'host', m.from); conns[m.from] = c; ch.postMessage({ to: m.from, from: 'host', k: 'ok' }); onConn(c); } else if (m.k === 'msg' && conns[m.from]) conns[m.from].emit('data', m.d); else if (m.k === 'close' && conns[m.from]) { conns[m.from].emit('close'); delete conns[m.from]; } };
      return Promise.resolve({ close: () => { Object.values(conns).forEach((c) => c.emit('close')); ch.close(); } });
    },
    join(code) {
      return new Promise((ok, no) => {
        const ch = new BroadcastChannel('mole-' + code); const me = 'g' + Math.random().toString(36).slice(2);
        let c = null;
        const t = setTimeout(() => { ch.close(); no({ type: 'peer-unavailable' }); }, 1500);
        ch.onmessage = (e) => { const m = e.data; if (m.to !== me) return; if (m.k === 'ok') { clearTimeout(t); c = this.mk(ch, me, 'host'); const cl = c.close; c.close = () => { cl(); setTimeout(() => ch.close(), 50); }; ok(c); } else if (m.k === 'msg' && c) c.emit('data', m.d); else if (m.k === 'close' && c) c.emit('close'); };
        ch.postMessage({ to: 'host', from: me, k: 'open' });
      });
    },
  };
  const netLib = () => (new URLSearchParams(location.search).get('net') === 'local' ? bcNet : (window.__moleNet || bothNet));
  const netErr = (e) => {
    const t = (e && (e.type || e.message)) || '';
    if (t === 'version') return 'Your phone and the host\'s phone are on different versions of the game. Both of you close the game fully and open it again, then try again.';
    if (t === 'peer-unavailable') return 'No room with that code. Check the code with your friend.';
    if (t === 'unavailable-id') return 'That room code is busy. Try hosting again.';
    if (t === 'load' || t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Could not reach the online service. Check your internet. Online rooms only work on the web version of this game.';
    if (t === 'browser-incompatible') return 'This browser cannot play online. Try Safari or Chrome, or play on one phone.';
    if (t === 'connect') return 'Found the room but could not link the phones. Try both on the same Wi-Fi, or both on mobile data.';
    if (t === 'timeout') return 'The room did not answer. Check the code, and ask the host to keep the game open.';
    return 'Could not connect. Try again, or play on one phone.';
  };
  const netErrFull = (e) => netErr(e) + (e && e.detail ? ` (v${APP_VER} · ${e.detail})` : ` (v${APP_VER})`);
  const token = () => Math.random().toString(36).slice(2, 10);

  function onlineSheet(code, err) {
    const st = { name: prefs.netName || '', av: Math.floor(Math.random() * Art.CHARS.length) };
    const join = typeof code === 'string';
    const draw = (note) => openSheet(`<h2>${join?'Join a game':'Host a game'}</h2>
      <p class="small">${join?'Enter the four letters on the host’s screen.':'Choose an edition for everyone. You can add bots in the room.'}</p>
      ${join?'':modeHtml()}
      <div class="me"><span class="avBtn mys">${Art.mystery()}</span><input id="onm" maxlength="14" placeholder="Your name" value="${esc(st.name)}" aria-label="Your name"></div>
      ${join ? `<div class="joinRow"><input aria-label="Room code" id="code" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" value="${esc(code)}"><button class="go" id="joinB">Join</button></div>` :
        `<button class="go big" id="hostB">Create room<small>Everyone uses their own phone</small></button>
        <button class="ghost big" id="local">Share one phone</button>`}
      <p class="err" id="oerr" aria-live="polite">${esc(note || '')}</p>`, (m, close) => {
      bindModes(m, () => draw());
      const pending=()=>m.querySelectorAll('input,button:not(#sx)').forEach(b=>b.disabled=true);
      if (!join) $('#local',m).onclick = () => { close(); startSetup(); };
      const nameNow = () => ($('#onm', m).value || '').trim().slice(0, 14);
      $('#onm', m).oninput = () => { st.name = $('#onm', m).value; };
      const save = () => { prefs.netName = nameNow(); savePrefs(); };
      if (!join) $('#hostB', m).onclick = () => {
        const name = nameNow(); if (!name) { $('#oerr', m).textContent = 'Type your name first.'; return; }
        pending();
        save(); $('#oerr', m).textContent = 'Opening a room…'; hostRoom(name, st.av, (e) => { if (m.isConnected) draw(netErrFull(e)); });
      };
      if (join) $('#joinB', m).onclick = () => {
        const name = nameNow(); const c = ($('#code', m).value || '').trim().toUpperCase();
        if (!name) { $('#oerr', m).textContent = 'Type your name first.'; return; }
        if (!/^[A-Z]{4}$/.test(c)) { $('#oerr', m).textContent = 'Room codes are 4 letters.'; return; }
        code = c;
        pending();
        save(); $('#oerr', m).textContent = 'Joining…';
        const old = savedGuest();
        joinRoom(c, name, st.av, old && old.code === c && old.name === name ? old.token : token(), (e) => { if (m.isConnected) draw(netErrFull(e)); });
      };
    }, { onClose: () => { if (NET?.host && !NET.room) NET = null; } });
    draw(err);
  }

  const turnKey = v => [NET.host ? NET.match : v.match, v.nom, v.phase].join('/');
  // Same-tab refresh should keep this player's seat even when other tabs share storage.
  function savedGuest() {
    try {
      const seat = JSON.parse(sessionStorage.getItem(SESS));
      if (seat?.token) return seat;
    } catch {}
    return store.get(SESS, null);
  }
  function clearGuest() {
    const g = savedGuest();
    if (g?.token === store.get(SESS,null)?.token) store.del(SESS);
    try { sessionStorage.removeItem(SESS); } catch {}
  }
  const HOST_SAVE = 'hr.host.v1';
  function recovery() {
    try {
      const b = JSON.parse(sessionStorage.getItem(HOST_SAVE));
      if (b?.version === APP_VER && Date.now() - b.time < 6*3600000) return b;
    } catch {}
    return null;
  }
  function snapshotHost() {
    if (!NET?.host || !NET.room) return;
    const {code, match, deadline, recap} = NET;
    const seats = NET.seats.map(({name,av,token,bot,cover}) => ({name,av,token,bot,cover}));
    try {
      sessionStorage.setItem(HOST_SAVE, JSON.stringify({version:APP_VER,time:Date.now(),code,match,deadline,recap,
        seats, ed:edMode(), state:S}));
    } catch { if (!NET.warned) { NET.warned=true; toast('Keep this tab open. Room backup unavailable.'); } }
  }
  async function recoverRoom() {
    const b = recovery();
    if (!b || NET) return;
    const el = $('#recover');
    el.disabled = true; el.textContent = 'Restoring room…';
    await hostRoom('',0, e => { render(); toast(netErr(e)); },0,b);
  }
  // host
  async function hostRoom(name, avi, onErr, tries = 0, backup = null) {
    let code = ''; for (let i = 0; i < 4; i++) code += ABC[Math.floor(Math.random() * ABC.length)];
    NET = { host: true, code, seat: 0, seats: [{ name, av: avi, token: 'host', online: true, c: null }], room: null };
    if (backup) {
      code = NET.code = backup.code;
      NET.seats = backup.seats.map((s,i) => ({...s,c:null,online:!i || !!s.bot}));
      NET.match = backup.match;
      NET.deadline = backup.deadline;
      NET.recap = backup.recap;
      S = backup.state;
      prefs.ed = backup.ed;
    }
    const room = NET;
    try {
      const connection = await netLib().host(code, c => room === NET ? onGuest(c) : c.close());
      if (room !== NET) { connection.close(); return; }
      NET.room = connection;
      NET.room.onChange = () => { if (screen === 'lobby') render0(); };
    } catch (e) {
      if (room !== NET) return;
      NET = null; S = null;
      if (!backup && e && e.type === 'unavailable-id' && tries < 3) return hostRoom(name, avi, onErr, tries + 1);
      onErr(e); return;
    }
    MODE = 'online'; S = backup?.state || null;
    closeSheet(); screen = S ? 'game' : 'lobby'; hostSync(); render();
    if (backup && S) coverScreen();
  }
  function onGuest(c) {
    if (!NET || !NET.host) { c.close(); return; }
    // Array indices change when an earlier guest leaves. Resolve the live connection each time.
    const room = NET;
    const currentSeat = () => room === NET ? room.seats.findIndex(s => s.c === c) : -1;
    let greeted = false;
    c.on('data', (m) => {
      if (NET !== room || !m) return;
      if (m.t === 'hello') {
        if (greeted || !m.token || typeof m.token !== 'string' || m.token === 'host' || m.token.startsWith('bot-')) return;
        greeted = true;
        if (m.version !== APP_VER) { c.send({t:'err',msg:netErr({type:'version'})}); setTimeout(() => c.close(), 300); return; }
        const name = String(m.name || '').trim().slice(0, 14) || 'Player';
        let i = NET.seats.findIndex((s) => s.token === m.token);
        if (i < 0) {
          if (S) { c.send({ t: 'err', msg: 'This game has already started. Ask the host to start a new one.' }); setTimeout(() => c.close(), 300); return; }
          if (NET.seats.length >= M.MAX) { c.send({ t: 'err', msg: 'The room is full (10 players).' }); setTimeout(() => c.close(), 300); return; }
          let nn = name, k = 2; while (NET.seats.some((s) => s.name.toLowerCase() === nn.toLowerCase())) nn = name.slice(0, 12) + ' ' + (k++);
          let a0 = m.av | 0; if (!Art.CHARS[a0] || NET.seats.some((s) => s.av === a0)) { const fr = Art.CHARS.map((_, k) => k).filter((k) => !NET.seats.some((s) => s.av === k)); if (fr.length) a0 = fr[Math.floor(Math.random() * fr.length)]; }
          NET.seats.push({ name: nn, av: a0, token: m.token, online: true, c });
          i = NET.seats.length - 1;
        } else {
          const s = NET.seats[i], old = s.c;
          if (S?.players[i]?.why === 'left') { c.send({t:'kicked'}); setTimeout(() => c.close(), 300); return; }
          s.c = c;
          s.online = true;
          if (s.cover) {
            s.bot = false;
            s.cover = false;
            if (S) S.players[i].bot = false;
          }
          if (old && old !== c) { old.send({ t:'replaced' }); old.close(); }
        }
        castMsgs((x) => c.send(x));
        hostSync(); render0();
        return;
      }
      const seatIdx = currentSeat();
      if (seatIdx <= 0 || S?.players[seatIdx]?.why === 'left') return;
      if (m.t === 'sync') { hostSync(); return; }
      if (m.t === 'act' && S && m.turn === turnKey(S)) { hostAct(seatIdx, m.a, m.arg); return; }
      if (m.t === 'bye' && seatIdx >= 0) { dropSeat(seatIdx, c, true); }
    });
    c.on('close', () => { const i = currentSeat(); if (i > 0) dropSeat(i, c, false); });
  }
  function dropSeat(i, c, left) {
    if (!NET || !NET.host) return;
    const s = NET.seats[i]; if (!s || s.c !== c) return;
    s.online = false; s.c = null;
    if (!S && left) { NET.seats.splice(i, 1); }
    hostSync(); render0();
  }
  function hostKickLobby(i) {
    const s = NET.seats[i]; if (!s) return;
    if (s.c) { s.c.send({ t: 'kicked' }); setTimeout(() => s.c && s.c.close(), 300); }
    NET.seats.splice(i, 1); hostSync(); render();
  }
  function hostAddBot() {
    if (!NET || !NET.host || S || NET.seats.length >= M.MAX) return;
    const face = Art.deal(Art.CHARS.length).find(id => !NET.seats.some(s => s.av === id));
    const name = botLabel(face, new Set(NET.seats.map(s => s.name.toLowerCase())));
    NET.seats.push({ name, av: face, token: 'bot-' + Math.random().toString(36).slice(2, 10), online: true, c: null, bot: true });
    hostSync(); render();
  }
  function hostStart() {
    const n = NET.seats.length; if (n < M.MIN || n > M.MAX || NET.seats.some(s => !s.online)) return;
    NET.match = token();
    S = deal(NET.seats.map((s) => s.name));
    S.players.forEach((p, i) => { p.av = NET.seats[i].av; if (NET.seats[i].bot) p.bot = true; });
    screen = 'game'; hostSync(); render();
  }
  function hostAct(seat, name, arg, quiet) {
    if (!S || (seat !== 0 && ['remove','cont'].includes(name))) return;
    if (name === 'remove' && (arg === 0 || !NET.seats[arg])) return;
    if (name === 'inq' && NET.deadline > Date.now()) return;
    const err = M.act(S, seat, name, arg);
    if (err) { if (seat === 0) toast(err); else { const s = NET.seats[seat]; if (s && s.c) s.c.send({ t: 'err', msg: err, soft: true }); } return; }
    if (name === 'remove') {
      const seat = NET.seats[arg], conn = seat.c;
      seat.online = false; seat.c = null;
      if (conn) { conn.send({t:'kicked'}); setTimeout(()=>conn.close(),300); }
    }
    hostSync(); closeSheetIfStale(); render0(); scheduleBots();
  }
  function hostSync() {
    if (!NET || !NET.host) return;
    if (S?.phase === 'inquiry') {
      if (NET.deadline == null) NET.deadline = Date.now() + CLOCK * 1000;
    } else NET.deadline = null;
    snapshotHost();
    const lobby = { recap: NET.recap, night: afterHours(), starter: starterOn(), players: NET.seats.map((s) => ({ name: s.name, av: s.av, online: !!s.online, bot: !!s.bot })) };
    NET.lobby = lobby;
    NET.seats.forEach((s, i) => {
      if (!s.c) return;
      if (S) s.c.send({ t: 'view', V: withOnline(M.viewFor(S, i)), seat: i, code: NET.code });
      else s.c.send({ t: 'lobby', lobby, seat: i, code: NET.code });
    });
  }
  function render0() { render(); }
  function closeSheetIfStale() { /* sheets stay open; the stage updates behind them */ }

  // guest
  let joining = false;
  async function joinRoom(code, name, avi, tok, onErr) {
    if (NET?.host || joining) return;
    joining = true;
    netLeave(false);
    let c;
    try { c = await netLib().join(code); } catch (e) {
      if (onErr) onErr(e);
      else { render(); toast(netErrFull(e)); }
      return;
    } finally { joining = false; }
    if (screen !== 'home' || NET || (onErr && !$('#joinB'))) { c.close(); return; }
    NET = { host: false, code, seat: null, c, lobby: null };
    MODE = 'online'; V = null;
    const guest = { code, name, av: avi, token: tok };
    try { sessionStorage.setItem(SESS, JSON.stringify(guest)); } catch {}
    store.set(SESS, guest);
    c.on('data', (m) => {
      if (!m || NET?.c !== c) return;
      if (m.t === 'replaced') { NET = null; MODE = null; screen = 'home'; render(); toast('Seat open on another tab.'); return; }
      if (m.t === 'castReset') { Art.setCast([]); castFromHost = true; return; }
      if (m.t === 'castOne') { if (castFromHost) { Art.setOne(m.i | 0, m.c); if (screen === 'lobby' || screen === 'game') render0(); } return; }
      if (m.t === 'lobby') { NET.seat = m.seat; NET.lobby = m.lobby; if (screen !== 'lobby') { closeSheet(); screen = 'lobby'; } render(); }
      else if (m.t === 'view') { const was = V && V.phase; NET.seat = m.seat; V = m.V; if (screen !== 'game') { closeSheet(); screen = 'game'; render(); } else render0(); if (was !== V.phase && V.me && isMyTurn(V)) buzz(40); }
      else if (m.t === 'err') { if (m.soft) toast(m.msg); else { clearGuest(); NET = null; MODE = null; screen = 'home'; render(); openSheet(`<h2>Can't join</h2><p>${esc(m.msg)}</p>`); } }
      else if (m.t === 'kicked') { clearGuest(); NET = null; MODE = null; screen = 'home'; render(); openSheet('<h2>Removed</h2><p>The host removed you from the room.</p>'); }
      else if (m.t === 'bye') { clearGuest(); NET = null; MODE = null; screen = 'home'; render(); openSheet('<h2>Room closed</h2><p>The host ended the room.</p>'); }
    });
    c.on('close', () => {
      if (!NET || NET.c !== c) return;
      NET = null; MODE = null; screen = 'home'; render();
      const retry = () => { if ($('#rj') && !NET && !joining) { closeSheet(); joinRoom(code,name,avi,tok); } };
      setTimeout(retry, 2500);
      openSheet(`<h2>Connection lost</h2><p>You dropped out of room ${esc(code)}. Reconnecting shortly. You can also tap Rejoin.</p><button class="go big" id="rj">Rejoin</button>`, (m, close) => { $('#rj', m).onclick = () => { close(); joinRoom(code, name, avi, tok); }; });
    });
    c.send({ t: 'hello', name, av: avi, token: tok, version: APP_VER });
    setTimeout(() => {
      if (NET?.c === c && NET.seat == null) {
        NET = null; MODE = null; screen = 'home'; c.close(); render(); toast('No reply from the host. Tap Rejoin.');
      }
    }, 12000);
    closeSheet();
  }
  function isMyTurn(v) {
    const s = v.me.seat;
    return (v.phase === 'receipt' && !v.night.receipt.done.includes(s)) || (v.phase === 'nominate' && v.lead === s) || (v.phase === 'vote' && v.me.myVote == null) || (v.phase === 'give' && v.lead === s) || (v.phase === 'play' && (v.me.two || (v.direct && [v.lead,v.partner].includes(s))) && v.me.played == null) || (v.phase === 'inquiry' && v.me.myInq == null && v.players[s].why !== 'left') || (v.phase === 'mail' && v.me.mailCount != null && !v.mail.seen.includes(s)) || (v.phase === 'power' && v.power.by === s);
  }
  function netLeave(clearSess) {
    if (!NET) { if (clearSess) clearGuest(); return; }
    const n = NET; NET = null;
    if (n.host && clearSess) try { sessionStorage.removeItem(HOST_SAVE); } catch {}
    try {
      if (n.host) { n.seats.forEach((s) => { if (s.c) { s.c.send({ t: 'bye' }); setTimeout(() => s.c && s.c.close(), 300); } }); if (n.room) setTimeout(() => n.room.close(), 400); }
      else if (n.c) { n.c.send({ t: 'bye' }); setTimeout(() => n.c.close(), 200); }
    } catch (e) { /* ignore */ }
    if (clearSess && !n.host) clearGuest();
    if (MODE === 'online') { MODE = null; S = null; V = null; }
  }
  function standIn(i) {
    const s = NET?.host && NET.seats[i];
    if (!s || s.online || !S || S.players[i].out || S.phase === 'over') return;
    s.cover = s.bot = s.online = S.players[i].bot = true;
    hostSync(); closeSheet(); render();
  }
  function hostPlayersSheet() {
    const offline = NET.seats.map((s,i) => !s.online && S && !S.players[i].out && S.phase !== 'over'
      ? `<button class="ghost big" data-cover="${i}">Let a bot cover ${esc(s.name)}</button>` : '').join('');
    openSheet(`<h2>Players · ${esc(NET.code)}</h2>${offline}<ol class="seats lob">${NET.seats.map((s, i) => `<li class="${s.online ? '' : 'off'}">${av(s.av)}<span>${esc(s.name)}${i === 0 ? ' <em>host</em>' : ''}${s.online ? '' : ' <em>offline</em>'}${S && S.players[i].out ? ' <em>out</em>' : ''}</span>${i > 0 && S && !S.players[i].out && S.phase !== 'over' ? `<button class="rm" data-rmv="${i}" aria-label="Remove">×</button>` : ''}</li>`).join('')}</ol><p class="small">If someone has left for good, remove them so the game doesn't wait for them. They can rejoin with the code if they just dropped out.</p>`, (m) => {
      m.querySelectorAll('[data-cover]').forEach(b => b.onclick = () => confirmSheet('Use a stand-in?', 'A bot will play this seat until the player rejoins. Completed moves stay locked.', 'Use bot', () => standIn(+b.dataset.cover)));
      m.querySelectorAll('[data-rmv]').forEach((b) => { b.onclick = () => { const i = +b.dataset.rmv; confirmSheet(`Remove ${NET.seats[i].name}?`, S.direct ? 'Their votes will stop counting.' : 'Their votes stop counting. If they were the Fixer, the Loyal Employees win.', 'Remove', () => hostAct(0, 'remove', i)); }; });
    });
  }

  // New-version check: GitHub Pages can serve an old copy for a while, and phones on different
  // versions can't play online together. Offer a one-tap update when no game is running.
  const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  let newVer = null;
  const previewBuild = /preview/.test(APP_VER); // a preview build never offers an update
  function showUpdate() {
    if (previewBuild || !newVer || document.getElementById('upd') || NET || (S && S.phase !== 'over')) return;
    const d = document.createElement('div');
    d.id = 'upd';
    d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;background:#2b2d42;color:#fff;border-radius:22px;padding:8px 8px 8px 16px;font:700 14px system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:92vw';
    d.innerHTML = '<span>New version ' + esc(newVer) + ' is ready</span><button style="border:0;border-radius:16px;padding:6px 14px;background:#ffd166;color:#2b2d42;font:800 14px system-ui,sans-serif">Update</button><button aria-label="Not now" style="border:0;background:none;color:#fff;font:800 18px system-ui,sans-serif;padding:0 6px">×</button>';
    const [up, no] = d.querySelectorAll('button');
    up.onclick = () => { location.replace(location.pathname + '?ver=' + encodeURIComponent(newVer)); };
    no.onclick = () => d.remove();
    document.body.appendChild(d);
  }
  function checkUpdate() {
    if (previewBuild || !/(^|\.)github\.io$/.test(location.hostname)) return Promise.resolve(null);
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && j.v && cmpVer(j.v, APP_VER) > 0) { newVer = j.v; showUpdate(); } return newVer; })
      .catch(() => null);
  }

  // ---------- boot ----------
  function boot() {
    document.body.insertAdjacentHTML('afterbegin', Art.DEFS);
    // a soft click on every button; a vote gets its own sound. The flip and the sound toggle play their own.
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b || b.disabled || b.id === 'flipRole' || b.id === 'ms') return;
      fx(F => { F.sound(b.matches('[data-v],[data-iq],[data-ty],[data-tn]') ? 'vote' : 'tap'); F.haptic('tap'); });
    }, true);
    ownCast();
    loadPub();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadPub(); });
    const q = new URLSearchParams(location.search);
    if (q.get('mode') === 'starter') prefs.ed = 'starter';
    if (q.get('mode') === 'after-hours' || q.get('v') === 'after-hours') prefs.ed = 'night';
    render();
    const j = (q.get('join') || '').toUpperCase();
    if (/^[A-Z]{4}$/.test(j) && !recovery() && savedGuest()?.code !== j) onlineSheet(j);
    else if (q.get('cast') === '1') meetCast();
    else if (q.get('gossip') === '1' && afterHours()) onlineSheet();
    window.addEventListener('pagehide', e => {
      if (!e.persisted && NET?.host) { snapshotHost(); NET.room?.close(); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { snapshotHost(); coverScreen(); }
      else if (NET && !NET.host) NET.c.send({ t:'sync' });
    });
    checkUpdate();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (newVer) showUpdate(); else checkUpdate(); } });
  }
  window.__bots = { step: () => botStep(), get timer() { return botTimer; } };
  window.__mole = { APP_VER, checkUpdate, get S() { return S; }, get V() { return V; }, get NET() { return NET; }, get holder() { return holder; }, render, curView };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

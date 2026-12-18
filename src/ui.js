/* HR Has Entered the Chat: screens, pass-and-play, online rooms. */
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
  const CEO = window.AfterHours.ceo, CO = 'Quarkwell Chips';

  // Mode is fixed when a game is dealt. Old saved games keep their original rules.
  // Starter rules are the default until someone picks another edition.
  const edMode = () => prefs.ed || (prefs.night === true ? 'night' : prefs.night === false ? 'classic' : 'starter');
  const afterHours = () => edMode() === 'night';
  const starterOn = () => edMode() === 'starter';
  const salesMode = () => starterOn() || afterHours();
  const edition = (night, starter) => starter ? 'Starter rules' : night ? 'After Hours · 18+' : 'Classic';
  function deal(names) {
    hrClock = null;
    const recentAffairs = Array.isArray(prefs.recentAffairs) ? prefs.recentAffairs : [];
    const match = M.newGame(names, undefined, { afterHours: afterHours(), starter: starterOn(), recentAffairs });
    if (match.adult) {
      prefs.recentAffairs = recentAffairs.concat(match.affair).slice(-5);
      savePrefs();
    }
    return match;
  }
  const bubbleIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3h18q5 0 5 5v12q0 5-5 5H14l-8 5v-5q-4 0-4-5V8q0-5 5-5" fill="#ff81ab"/><path d="M16 21C4 13 12 6 16 11c4-5 12 2 0 10" fill="#351c40"/></svg>`;
  function modeHtml() {
    const ed = edMode();
    return `<div class="editions" role="group" aria-label="Game edition">
      <button data-edition="starter" aria-pressed="${ed === 'starter'}">Starter<small>Chip sales</small></button>
      <button data-edition="classic" aria-pressed="${ed === 'classic'}">Classic<small>File rules</small></button>
      <button data-edition="night" aria-pressed="${ed === 'night'}">After Hours<small>Chip sales · 18+</small></button>
    </div>`;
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
  function openSheet(html, bind, opt = {}) {
    closeSheet();
    const w = document.createElement('div');
    w.className = 'veil'; w.id = 'veil';
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${opt.noX ? '' : '<button class="x" id="sx" aria-label="Close">×</button>'}${html}</div>`;
    document.body.appendChild(w);
    sheetOpen = true;
    const close = () => { closeSheet(); if (opt.onClose) opt.onClose(); };
    if (!opt.noX) $('#sx', w).onclick = close;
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
    <p>The deck has 11 clean and 9 leaky files. Talk, bluff and accuse out loud: the phones only keep the secrets.</p>`;
  function howSheet(onDone) {
    const night = screen === 'game' ? Boolean(curView()?.night) : afterHours();
    if (screen === 'game' ? curView()?.direct : salesMode()) {
      const adult = screen === 'game' ? curView()?.adult : afterHours();
      openSheet(`<h2>${adult ? 'After Hours · 18+' : 'Starter'} rules</h2>
        <p>${CEO} runs Quarkwell, a company that sells AI chips. <b>Loyal Employees</b> win with 5 delivered orders. <b>Spies</b> win with 5 shipments smuggled to China.</p>
        <ol class="steps">
          <li>The team leader picks a teammate. Everyone votes. A majority approves the pair. Otherwise the next player proposes a pair for the same order.</li>
          <li>Both choose in secret. Loyal Employees always deliver. Spies know one another and can deliver or smuggle.</li>
          <li>Both deliver? The customer gets the chips. Even one Spy choosing to smuggle steals the entire shipment. Every order is worth one point.</li>
          <li>After a theft, HR questions the pair. Vote to suspend one of them for two rounds or choose Nobody. The option with the most votes wins. A tie suspends nobody.</li>
        </ol>
        <p class="small">Suspended players still vote. Roles and individual decisions are revealed at the end.${adult ? ' Dex’s affairs unfold in the staff chat. The gossip never gives away a Spy.' : ''}</p>
        <button class="go big" id="next">Got it</button>`, (m, close) => { $('#next', m).onclick = close; }, { onClose: onDone });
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
  function render() {
    const a = app();
    if (castFromHost && (!NET || NET.host)) ownCast();
    if (screen === 'home') a.innerHTML = homeHtml();
    else if (screen === 'cast') a.innerHTML = castHtml();
    else if (screen === 'setup') a.innerHTML = setupHtml();
    else if (screen === 'lobby') a.innerHTML = lobbyHtml();
    else if (screen === 'game') a.innerHTML = gameHtml();
    else if (screen === 'learn') a.innerHTML = learnHtml();
    bindScreen();
    if (!keepScroll) window.scrollTo && window.scrollTo(0, 0);
    keepScroll = false;
    scheduleBots();
  }
  let keepScroll = false;

  function homeHtml() {
    const saved = store.get(SAVE, null);
    const sess = store.get(SESS, null);
    const night = afterHours();
    const showLesson = salesMode() && !prefs.salesLearned;
    return `<main class="home${night ? ' late' : ''}">
      <header class="gameBrand">
        <div class="gameLogo" aria-hidden="true">${['ceo', 'eng', 'mole', 'fixer'].map((k) => `<span>${Art.role(k)}</span>`).join('')}</div>
        <h1>HR Has Entered<br>the Chat</h1>
      </header>
      ${modeHtml()}
      ${salesMode() ? `<p class="tag"><b>Deliver 5 orders</b> before the Spies smuggle<br>5 shipments of AI chips to China.</p>
      ${night ? `<button class="teaser" id="preview"><span>${Art.role('ceo')}</span><span><b>${CEO} · CEO <small>11:48 PM</small></b>${esc(window.AfterHours.affairs[0].scenes[0][0][1])}<em>Sent to All Staff · Read replies →</em></span></button>` : ''}` : `
      <p class="tag">The original file game with a Fixer, the Mailroom and special powers. Find the Spies before 5 chip secrets get out.</p>`}
      <div class="btns">
        ${saved && saved.phase !== 'over' ? `<button class="go big" id="resume">Resume saved game<small>${saved.night ? 'Previous After Hours · File rules' : saved.starter && !saved.direct ? 'Previous Starter rules' : edition(saved.adult, saved.starter)}</small></button>` : ''}
        ${sess && sess.code && !NET ? `<button class="go big" id="rejoin">Rejoin room ${esc(sess.code)}</button>` : ''}
        ${showLesson ? `<button class="${saved && saved.phase !== 'over' ? 'ghost' : 'go'} big" id="learn">Try a practice round<small>Learn to spot a Spy in 7 short steps</small></button>` : ''}
        <button class="${(saved && saved.phase !== 'over') || showLesson ? 'ghost' : 'go'} big" id="local">Play on one phone<small>Pass the phone around the table</small></button>
        <button class="ghost big" id="online">Play online<small>Everyone on their own phone, with a room code</small></button>
        <button class="ghost big" id="bots">Practice with bots<small>${salesMode() ? 'Choose your role and play a full match' : 'Play a full match on your own'}</small></button>
        <div class="row links">${salesMode() && !showLesson ? '<button class="link" id="learn">Tutorial</button>' : ''}<button class="link" id="how">How to play</button><button class="link meetCast" id="roster"><span>${av(0)}${av(1)}${av(5)}</span>Meet the cast</button></div>
      </div>
      <p class="fine">5–10 players · 20–30 min · Fictional ${night ? 'adults' : 'cast'}</p>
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
    const link = `${location.origin}${location.pathname}?join=${NET.code}&v=gossip`;
    return `<main class="lobby"><header class="bar"><button class="ghost sm" id="leave">Leave</button><h2>Room</h2><span></span></header>
      <p class="modeLabel">${edition(L.night, L.starter)}${L.night ? ' · Adult comedy' : ''}</p>
      <div class="code"><small>Room code</small><b>${esc(NET.code)}</b><button class="ghost sm" id="copy">Copy invite link</button></div>
      ${host && NET.room && NET.room.relays != null ? `<p class="fine netStat">v${APP_VER} · ${NET.room.relays ? 'online relays ready: ' + NET.room.relays + ' of 2' : 'relays not reachable, direct link only'}</p>` : ''}
      <p class="hint">Friends tap Play online, then type this code.${n < M.MIN ? ` Need ${M.MIN - n} more to start${host ? ', or add bots' : ''}.` : ''}</p>
      <ol class="seats lob">${L.players.map((p, i) => `<li class="${p.online ? '' : 'off'}">${Art.mystery()}<span>${esc(p.name)}${i === 0 ? ' <em>host</em>' : ''}${i === NET.seat ? ' <em>you</em>' : ''}${p.bot ? ' <em>bot</em>' : ''}${p.online ? '' : ' <em>offline</em>'}</span>${host && i > 0 ? `<button class="rm" data-kick="${i}" aria-label="Remove">×</button>` : ''}</li>`).join('')}</ol>
      ${host && n < M.MAX ? `<button class="ghost big" id="addbot">+ Add a bot<small>${n < M.MIN ? 'Fill empty seats. Bots play on your phone.' : 'Bots play on your phone.'}</small></button>` : ''}
      ${host ? `<button class="go big" id="ostart" ${n < M.MIN || n > M.MAX ? 'disabled' : ''}>Start with ${n} players</button>` : '<p class="wait">Waiting for the host to start…</p>'}
      <p class="fine">Take turns leading in the order shown above. Everyone gets a random character when the game starts.</p>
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
    if (NET && NET.host) v.online = NET.seats.map((s) => !!s.online);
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
    return `<div class="orderSlip">${chipIcon}<div><small>Sales order #${100+n}</small>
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
    return `<section class="salesChat adult gossip"><header>${bubbleIcon} All Staff <small>${esc(label)}</small></header>
      ${lines.map(([author, text]) => `<div class="gLine${author === CEO ? ' boss' : ''}">
        ${gossipFace(author)}<p><b>${esc(author)}</b> ${esc(text)}</p></div>`).join('')}</section>`;
  }
  const gossipLabel = i => i === 3 ? 'The morning after' : `Office gossip · Part ${i + 1}`;
  function gossipPreview() {
    const sample = window.AfterHours.affairs[0].scenes;
    if (!prefs.recentAffairs?.length) { prefs.recentAffairs = [0]; savePrefs(); }
    openSheet(`<h2>Dex’s group chat</h2>
      ${officeGossip(sample[0].concat(sample[1]), '11:48 PM · 18+')}
      <p class="small">A new scandal unfolds over the first three shipments. The gossip never gives away a Spy.</p>
      <button class="go big" id="tryBots">Practice with bots</button>`, (m, close) => {
      $('#tryBots', m).onclick = () => { close(); botSheet(); };
    });
  }
  function readGossip(v) {
    openSheet(`<h2>Dex’s group chat</h2><p class="small">Office gossip · Just for laughs</p>
      ${v.gossip.map((lines, i) => officeGossip(lines, gossipLabel(i))).join('')}
      <button class="go big" id="backToTable">Back to the game</button>`,
      (m, close) => { $('#backToTable', m).onclick = close; });
  }
  function salesChat(v, record) {
    if (v.adult && v.gossip?.length) {
      const chapter = v.phase === 'over' ? 3 : v.projects.length - 1;
      if (v.gossip[chapter]) return officeGossip(v.gossip[chapter], gossipLabel(chapter));
    }
    if (!record?.order || record.chat == null) return '';
    const pool = v.adult ? window.AfterHours.afterDark : window.AfterHours.banter;
    const lines = pool[record.kind][record.chat];
    if (!lines) return '';
    const { order } = record;
    const fields = { lead: nm(v, record.lead), partner: nm(v, record.partner), client: order.customer, qty: qty(order), price: price(order) };
    const format = t => esc(t.replace(/\{(lead|partner|client|qty|price)\}/g, (_,key) => fields[key]));
    return `<section class="salesChat${v.adult ? ' adult' : ''}"><header>${bubbleIcon} Office chat <small>${v.adult ? 'After Hours · 18+' : 'Quarkwell Chips'}</small></header>
      ${lines.map(([author, line], i) => `<p class="${i%2 ? 'reply' : ''}"><b>${format(author)}</b> ${format(line)}</p>`).join('')}</section>`;
  }
  function starterScore(launches, leaks) {
    const track = (n, name, cls) => `<div class="${cls}"><strong>${name}</strong><b>${n}/5</b>
      <span aria-hidden="true">${Array.from({length: 5}, (_, i) => `<i class="${i < n ? 'filled' : ''}"></i>`).join('')}</span></div>`;
    return `<section class="race">${track(launches, 'Delivered', 'launch')}${track(leaks, 'Smuggled', 'leak')}</section>`;
  }
  function starterRole(v, me) {
    const loyal = me.role === 'eng';
    const allies = me.knows.map(k => `<span>${av(v.players[k.p].av)}${esc(nm(v, k.p))}</span>`).join('');
    return `<div class="roleCard basic ${loyal ? 'good' : 'bad'}">
      <div class="rArt">${av(v.players[me.seat].av)}</div>
      <b>${esc(nm(v, me.seat))}, you’re a</b>
      <h2>${loyal ? 'Loyal Employee' : 'Spy'}</h2>
      <p>${loyal ? 'Get <b>5 orders</b> to their customers. You always deliver, so choose a teammate you trust.' : 'Smuggle <b>5 shipments to China</b> with your fellow Spies. You can also deliver an order to gain trust.'}</p>
      ${allies ? `<div class="knows"><b>Fellow Spies</b>${allies}</div>` : `<p class="small">There are ${v.n - M.ROLE_COUNTS[v.n][0]} hidden Spies. Only they can steal a shipment.</p>`}
    </div>`;
  }
  function privateMove(loyal, local, order) {
    return `<div class="say"><span class="eyebrow">Private · ${loyal ? 'Loyal Employee' : 'Spy'}</span>
      <h2>${loyal ? 'Confirm delivery' : 'Where do the chips go?'}</h2>
      <p>${loyal ? 'If this shipment goes missing, you’ll know your teammate stole it.' : 'One Spy can divert the whole shipment. Delivering instead may win you some trust.'}</p></div>
      <button class="big deliver" data-play="0">Deliver to customer<small>${esc(order.customer)} · ${qty(order)} chips</small></button>
      ${loyal ? '' : '<button class="big sabotage" data-play="1">Smuggle to China<small>Steal this shipment for the Spies</small></button>'}
      ${local ? '<button class="link" id="hide">Hide my screen</button>' : ''}`;
  }
  function hint(text) {
    return prefs.tips === false || !text ? '' : `<p class="brief">${text}</p>`;
  }
  function recordFor(v, seat, before = Infinity) {
    const games = v.projects.filter(r => r.round < before && [r.lead, r.partner].includes(seat));
    if (!v.projects.length) return '';
    if (!games.length) return 'First order';
    const missing = games.filter(r => r.kind === 'leak').length;
    return `${missing} of ${games.length} lost`;
  }
  function projectLog(v) {
    if (!v.projects.length) return '';
    const over = v.phase === 'over';
    const replay = v.adult && v.gossip?.length
      ? `<button class="link readGossip" id="readGossip">${bubbleIcon} Read Dex’s group chat</button>` : '';
    return `${replay}<details class="projects" ${over ? 'open' : ''}><summary>${over && v.leaks ? 'Who stole the chips?' : 'Order history'} · ${v.projects.length}</summary>
      ${v.projects.slice().reverse().map(r => `<div><span>R${r.round}</span><b>${esc(nm(v,r.lead))} + ${esc(nm(v,r.partner))}</b>
      <em class="${r.kind}">${r.kind === 'clean' ? 'Delivered' : 'Stolen'}</em>
      <small>${esc(r.order.customer)} · ${price(r.order)}${over && r.saboteurs.length ? ` · Stolen by ${r.saboteurs.map(i => esc(nm(v,i))).join(' &amp; ')}` : ''}</small></div>`).join('')}</details>`;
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
    return 'At least one of these two is a Spy. You can vote Nobody if you need more evidence.';
  }
  function botDefence(v, i, j) {
    const who = esc(nm(v, j));
    const earlier = v.projects.filter(r => r.round < v.nom);
    const prior = earlier.find(r => r.kind === 'leak' && [r.lead, r.partner].includes(j));
    const alibi = earlier.find(r => r.kind === 'clean' && [r.lead, r.partner].includes(i));
    const words = prior ? `Another shipment went missing with ${who} in round ${prior.round}. Coincidence?`
      : alibi ? `I delivered to ${esc(alibi.order.customer)}. Why would I steal this one?`
      : i === v.lead ? `I trusted ${who}. Big mistake. I chose delivery.` : `I picked delivery. Ask ${who} where the chips went.`;
    return `<div class="bub">${av(v.players[i].av)}<p><b>${esc(nm(v,i))}</b>${words}</p></div>`;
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
          <p>${pick ? 'Who do you trust with this order?' : 'You’ll vote on the pair next.'}</p></div>
          ${pick ? `<div class="pickGrid">${v.choices.map(i => `<button class="pk" data-nom="${i}">${av(v.players[i].av)}<b>${esc(nm(v,i))}</b><small>${recordFor(v,i)}</small></button>`).join('')}</div>` : ''}
          ${hint(me?.role === 'mole' ? 'You can smuggle with any teammate. Picking another Spy may draw attention.' : !v.projects.length ? 'Nobody has a track record yet. The first order gives you a clue.' : 'Look for repeat losses. Even a Spy can choose to deliver.') }`;
      }
      case 'play':
        if (me && team.includes(seat) && me.played == null) return privateMove(me.role === 'eng', local, v.order);
        return `<div class="say"><h2>Shipment in progress</h2>${pair(v)}
          <p>${me?.played != null ? 'Your choice is locked in.' : `${lead} and ${partner} are choosing in secret.`}</p>
          <p class="small">Both must choose delivery for the customer to get the chips.</p></div>`;
      case 'result': {
        const stolen = v.ship.kind === 'leak';
        return `<div class="say ${stolen ? 'badT' : 'goodT'}"><span class="eyebrow">${stolen ? 'Spies +1' : 'Loyal Employees +1'}</span>
          <h2>${stolen ? 'Smuggled to China!' : 'Order delivered!'}</h2>
          <p><b>${lead} + ${partner}</b> · ${esc(v.order.customer)} · ${price(v.order)}</p>
          <p>${stolen ? deduction(v) : 'Both chose delivery. A Spy can do that too.'}</p></div>
          ${salesChat(v,v.projects.at(-1))}
          <button class="go big" id="cont">${stolen ? 'Call HR' : 'Next order'}</button>`;
      }
      case 'inquiry': {
        const mine = me?.myInq;
        const btn = (id, name) => `<button class="${mine === id ? 'on' : ''}" data-iq="${id}">${name}</button>`;
        return `<div class="say"><span class="eyebrow">HR investigation</span><h2>Who stole the chips?</h2></div>
          ${bots ? team.filter(i => i !== seat).map(i => botDefence(v, i, i === L ? P : L)).join('') : clockHtml(v)}
          ${hint(deduction(v))}
          <p class="small">${local ? 'Vote by show of hands. Tap the winner below. ' : ''}Whoever gets the most votes sits out the next two rounds of shipments. A tie suspends nobody.</p>
          <div class="voteBtns three">${btn('lead', 'Suspend ' + lead)}${btn('partner','Suspend ' + partner)}${btn('none',local ? 'Nobody or a tie' : 'Nobody')}</div>
          ${local ? '' : `<p class="wait">${v.inqd.length}/${v.players.filter(p => p.why !== 'left').length} voted</p>`}`;
      }
      case 'inquired': {
        const i = v.inqShown.who;
        return `<div class="say"><h2>${i == null ? 'Nobody suspended' : `${esc(nm(v,i))} is suspended`}</h2>
          <p>${i == null ? 'Both players can still handle orders.' : 'They can vote, but can’t handle shipments for two rounds.'}</p>
          <p class="small">Roles stay secret until the end. The Spies keep their point.</p></div>
          <button class="go big" id="cont">Next order</button>`;
      }
    }
  }

  function tracksHtml(v) {
    if (v.direct) return starterScore(v.launches, v.leaks);
    const slot = (k, n, kind) => {
      const pw = M.POWERS[kind === 'C' ? 'launch' : 'leak'][k];
      const filled = k <= n;
      return `<div class="slot ${filled ? 'on' : ''} ${kind === 'C' ? 'good' : 'bad'}">${filled ? Art.file(kind) : `<span>${k}</span>`}${pw ? `<em title="${esc(POWER_TXT[pw])}">${pw === 'check' ? '🔍' : pw === 'peek' ? '👀' : '✂️'}</em>` : ''}</div>`;
    };
    return `<section class="tracks">
      <div class="track"><div class="tl">${Art.rocket()}<b>Launches</b><small>${v.launches}/5</small></div><div class="slots">${[1, 2, 3, 4, 5].map((k) => slot(k, v.launches, 'C')).join('')}</div></div>
      <div class="track"><div class="tl">${Art.ship()}<b>Secrets in China</b><small>${v.leaks}/5</small></div><div class="slots">${[1, 2, 3, 4, 5].map((k) => slot(k, v.leaks, 'L')).join('')}</div></div>
      <div class="meta"><span>Deadlock <i class="${v.grid >= 1 ? 'on' : ''}"></i><i class="${v.grid >= 2 ? 'on' : ''}"></i><i class="${v.grid >= 3 ? 'on' : ''}"></i></span><span>${v.deckLeft} files in the pile</span>${v.leaks >= 3 ? '<span class="warn">Fixer danger zone</span>' : ''}</div>
    </section>`;
  }
  function tableHtml(v) {
    return `<section class="table${v.players.length > 5 ? ' many n' + v.players.length : ''}">${v.players.map((p, i) => {
      const tags = [];
      if (i === v.lead && v.phase !== 'over') tags.push(`<em class="t lead">${v.direct ? 'Leader' : 'Lead'}</em>`);
      if (i === v.partner && v.phase !== 'over') tags.push(`<em class="t part">${v.direct ? 'Teammate' : 'Partner'}</em>`);
      if (v.mail && v.mail.clerks.includes(i) && ['mail', 'give', 'play', 'result', 'hr', 'inquiry', 'inquired'].includes(v.phase)) tags.push('<em class="t mail">Mailroom</em>');
      if (p.susp) tags.push('<em class="t susp">Suspended</em>');
      if (p.out) tags.push(`<em class="t out">${p.why === 'left' ? 'Left' : 'Fired'}</em>`);
      if (v.online && !v.online[i] && !p.out) tags.push('<em class="t off">Offline</em>');
      const done = (v.phase === 'receipt' && v.night.receipt.done.includes(i)) || (v.phase === 'vote' && v.voted.includes(i)) || (v.phase === 'inquiry' && v.inqd.includes(i)) || (v.phase === 'roles' && v.seen.includes(i));
      return `<button type="button" class="pl ${p.out ? 'gone' : ''} ${i === v.lead && v.phase !== 'over' ? 'isLead' : ''}" data-p="${i}">${av(p.av)}${done ? '<i class="tick">✓</i>' : ''}<b>${esc(p.name)}</b>${tags.join('')}</button>`;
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

  function passHtml(v, seat, why) {
    return `<div class="pass"><div class="passAv">${av(v.players[seat].av)}</div><h2>Pass the phone to ${esc(nm(v, seat))}</h2><p>${esc(why)}</p><p class="small">Everyone else, look away.</p><button class="go big" data-hold="${seat}">I'm ${esc(nm(v, seat))}, show me</button></div>`;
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
        if (local) return `${roleCard(v, me)}<button class="go big" id="seen">Hide and pass on</button>`;
        const done = v.seen.includes(mySeat);
        return `${roleCard(v, me)}${done ? `<p class="wait">Waiting for ${v.n - v.seen.length} more to check their role…</p>` : '<button class="go big" id="seen">Got it</button>'}`;
      }
      case 'nominate': {
        const canPick = local || mySeat === L;
        const sc = v.scandal ? `<div class="scandal"><b>📰 CEO scandal</b><p>${esc(v.scandal.text)}</p>${bots && v.scandal.who !== 0 ? '' : `<p class="do">${esc(v.scandal.prompt)}</p>`}</div>` : '';
        return `${sc}<div class="say"><h2>${lead} is the Lead</h2><p>${canPick ? (local ? `${lead}, pick your Partner for this shipment.` : (bots ? 'Pick a Partner for this shipment.' : 'Pick a Partner for this shipment. Talk it over first!')) : `Waiting for ${lead} to pick a Partner. Make your case!`}</p></div>
          ${canPick ? `<div class="pickGrid">${v.choices.map((i) => `<button class="pk" data-nom="${i}">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b>${v.fresh && v.fresh[i] ? '<em class="t new">New</em>' : ''}</button>`).join('')}</div>` : ''}
          ${v.lastTeam.length ? `<p class="small">Can't pick last round's team: ${v.lastTeam.filter((i) => i !== L).map((i) => esc(nm(v, i))).join(', ') || 'nobody'}.</p>` : ''}`;
      }
      case 'vote': {
        const advice = me?.role === 'mole'
          ? ([L,P].some(i => i === mySeat || me.knows.some(k => k.p === i)) ? 'This pair includes a Spy. Backing them gives you a shot at stealing this order.' : 'They’re both loyal. Block to give a Spy a chance.')
          : v.projects?.length ? 'Back a pair you trust. A repeat suspect is a reason to block.' : 'There’s no evidence yet. Back the first pair to learn from the result.';
        const head = v.direct ? `<div class="say"><h2>Approve this pair?</h2>${pair(v)}
          <p class="small">A majority approves this pair. Otherwise the next player picks a new pair.</p></div>${hint(advice)}` : `<div class="say"><h2>Vote: ${lead} + ${part}?</h2><p>Back the team or block it. ${v.grid === 2 ? '<b>One more block and a random file ships by itself!</b>' : ''}</p></div>`;
        if (local) {
          const al = v.players.map((p, i) => i).filter((i) => !v.players[i].out);
          const all = al.every((i) => tallies[i] != null);
          return `${head}<p class="small">On three, everyone shows thumbs up or down. Then tap each vote in.</p>
            <div class="tally">${al.map((i) => `<div class="trow">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b><button class="yes ${tallies[i] === true ? 'on' : ''}" data-ty="${i}">Back</button><button class="no ${tallies[i] === false ? 'on' : ''}" data-tn="${i}">Block</button></div>`).join('')}</div>
            <button class="go big" id="reveal" ${all ? '' : 'disabled'}>Count the votes</button>`;
        }
        if (v.players[mySeat] && v.players[mySeat].out) return `${head}<p class="wait">You're out, so you can't vote.</p>`;
        const mv = me && me.myVote;
        return `${head}<div class="voteBtns"><button class="yes huge ${mv === true ? 'on' : ''}" data-v="1">👍 Back</button><button class="no huge ${mv === false ? 'on' : ''}" data-v="0">👎 Block</button></div>
          <p class="wait">${v.voted.length}/${v.players.filter((p) => !p.out).length} voted${mv != null ? '. You can still change your vote.' : ''}</p>`;
      }
      case 'voted': {
        const r = v.voteShown;
        return `<div class="say ${r.ok ? 'goodT' : 'badT'}"><h2>${r.ok ? 'Approved!' : 'Blocked!'}</h2><p>${r.backs} back, ${r.blocks} block.${r.ok ? (v.direct ? ` ${lead} and ${part} will choose in secret.` : ` ${lead} and ${part} will ship the next chip.`) : v.grid >= 2 ? ' Deadlock is at the limit: the next file ships by itself!' : ' The next player leads.'}</p></div>
          <div class="votes">${Object.keys(r.votes).map((i) => `<span class="${r.votes[i] ? 'yes' : 'no'}">${av(v.players[i].av)}${esc(nm(v, i))}<em>${r.votes[i] ? 'Back' : 'Block'}</em></span>`).join('')}</div>
          <button class="go big" id="cont">${v.direct ? (r.ok ? 'Handle shipment' : 'Choose a new pair') : 'Carry on'}</button>`;
      }
      case 'mail': {
        const cl = v.mail.clerks;
        const names = cl.map((i) => esc(nm(v, i))).join(' and ');
        const amClerk = cl.includes(mySeat) && me && me.mailCount != null;
        const done = v.mail.seen.includes(mySeat);
        if (amClerk && !done) {
          const n = me.mailCount;
          return `<div class="say mailroom"><h2>📦 Mailroom duty</h2><p>You signed for the 4 files going to ${lead}. Only you see this.</p></div>
            <div class="mailCount"><div class="files four">${[0, 1, 2, 3].map((k) => `<div class="fileB mini">${Art.file(k < n ? 'L' : 'C')}</div>`).join('')}</div>
            <b>${n === 0 ? 'No leaky files' : n === 1 ? '1 leaky file' : n + ' leaky files'}</b><span>came in, out of 4. You don't know which ones.</span></div>
            <p class="small">${cl.length > 1 ? 'Another player saw the same files. ' : ''}You can tell the table later, or lie about it.${local ? ' Remember the number before you hide it.' : ''}</p>
            <button class="go big" id="mailok">${local ? 'Got it, hide and pass on' : 'Got it'}</button>`;
        }
        return `<div class="say mailroom"><h2>📦 Files are in the mailroom</h2><p>${names} ${cl.length > 1 ? 'are' : 'is'} signing for the 4 files, and will know how many are leaky.</p></div><p class="wait">${amClerk ? 'Waiting for the other clerk…' : 'Waiting for the mailroom…'}</p>`;
      }
      case 'give': {
        if (local || mySeat === L) {
          const sel = window.__giveSel || [];
          return `<div class="say"><h2>Your 4 files</h2><p>Tap 2 to pass to ${part}. You keep the other 2. Nobody else sees these.</p></div>
            <div class="files">${me.four.map((c, i) => `<button class="fileB ${sel.includes(i) ? 'sel' : ''}" data-f="${i}">${Art.file(c)}<b>${c === 'C' ? 'Clean' : 'Leaky'}</b>${sel.includes(i) ? `<em>To ${part}</em>` : ''}</button>`).join('')}</div>
            <button class="go big" id="give" ${sel.length === 2 ? '' : 'disabled'}>Pass 2 files to ${part}</button>
            ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
        }
        return `<div class="say"><h2>${lead} is splitting 4 files</h2><p>${lead} keeps 2 and passes 2 to ${part}. Watch their faces…</p></div>`;
      }
      case 'play': {
        const mine = me && me.two;
        if (mine && me.played == null) {
          const isLead = mySeat === L;
          return `<div class="say"><h2>Ship one file</h2><p>${isLead ? 'These are the 2 files you kept.' : `${lead} passed you these 2 files.`} The one you don't ship gets shredded.</p></div>
            <div class="files two">${mine.map((c, i) => { const no = me.role === 'eng' && c === 'L' && mine.includes('C'); return `<button class="fileB ${no ? 'locked' : ''}" data-play="${i}" ${no ? 'disabled' : ''}>${Art.file(c)}<b>${c === 'C' ? 'Ship clean' : no ? 'Not allowed' : 'Ship leaky'}</b></button>`; }).join('')}</div>
            <p class="small">${me.role === 'eng' ? 'You\'re a Loyal Employee: ship a clean file if you have one.' : 'You\'re a spy: a leak sends a secret to China, but people will be watching.'}</p>
            ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
        }
        return `<div class="say"><h2>Shipping…</h2><p>${lead} ${v.played.lead ? '✓' : 'is choosing'} · ${part} ${v.played.partner ? '✓' : 'is choosing'}</p></div>`;
      }
      case 'result': case 'hr': case 'receipt': case 'inquiry': case 'inquired': {
        const sh = v.ship;
        let html = `<div class="reveal ${sh.kind === 'clean' ? 'goodT' : 'badT'}"><div class="files show">${sh.cards.map((c, k) => `<div class="fileB flip" style="animation-delay:${k * 0.35}s">${Art.file(c)}</div>`).join('')}</div>
          <h2>${sh.deadline ? 'Deadline ship: ' : ''}${sh.kind === 'clean' ? 'Clean launch!' : sh.leaky === 2 ? 'Double leak!' : 'Leak!'}</h2>${v.night ? `<div class="confide gossip"><b>After Hours · Office gossip</b>${esc(v.headline)}</div>` : `<p class="news">${esc(v.headline)}</p>`}
          ${sh.deadline ? '<p class="small">Nobody shipped this one, so nobody is to blame and no power is used.</p>' : sh.kind === 'leak' ? `<p class="small">${esc(nm(v, sh.lead))} and ${esc(nm(v, sh.partner))} shipped it. ${sh.leaky === 2 ? 'Both files were leaky.' : 'One file was leaky. Who did it?'}</p>` : ''}</div>`;
        const lN = esc(nm(v, sh.lead)), pN = esc(nm(v, sh.partner));
        if (v.phase === 'hr') {
          const amLead = mySeat === sh.lead, amPart = mySeat === sh.partner;
          const head = `<div class="say hr"><h2>🚨 HR has entered the chat</h2><p>${lN} and ${pN} each tell HR, in secret, which files changed hands. Both statements are shown at the same time, then they get 30 seconds to explain.</p></div>`;
          if ((amLead || amPart) && me && me.myStmt == null) {
            const q = amLead ? `Which 2 files did you pass to ${pN}?` : `Which 2 files did ${lN} pass you?`;
            return `${head}<div class="say"><h2>Your statement</h2><p>${q} You can tell the truth or lie.</p></div>
              <div class="col stmt">${M.STMTS.map((c) => `<button class="ghost big" data-st="${c}">${esc(M.STMT_TXT[c])}</button>`).join('')}</div>
              ${local ? '<button class="link" id="hide">Hide, not ready yet</button>' : ''}`;
          }
          const d = v.stmtDone || {};
          return `${head}<p class="wait">${lN} ${d.lead ? '✓' : 'is writing'} · ${pN} ${d.partner ? '✓' : 'is writing'}</p>`;
        }
        const st = v.stmtShown;
        const stHtml = st ? `<div class="stmts ${st.match ? 'ok' : 'clash'}"><div><b>${lN}</b><span>"I passed ${esc(st.lead ? M.STMT_TXT[st.lead] : 'nothing, no comment')}."</span></div><div><b>${pN}</b><span>"I got ${esc(st.partner ? M.STMT_TXT[st.partner] : 'nothing, no comment')}."</span></div><p>${st.match ? 'The stories match. That proves nothing, of course.' : 'HR has found a small discrepancy. One of you is talking nonsense.'}</p></div>` : '';
        if (v.phase === 'receipt') return receiptVote(v, me, stHtml);
        if (v.phase === 'result') return `${html}<button class="go big" id="cont">${sh.kind === 'leak' && !sh.deadline ? 'Call HR' : 'Carry on'}</button>`;
        if (v.phase === 'inquiry') {
          const mailNames = v.mail ? v.mail.clerks.map((i) => esc(nm(v, i))).join(' and ') : '';
          const myMail = !local && me && me.mailCount != null ? `<p class="mailNote">📦 You saw <b>${me.mailCount}</b> leaky file${me.mailCount === 1 ? '' : 's'} in the 4 that arrived.</p>` : '';
          const head = `${stHtml}${receiptResult(v)}${st ? clockHtml(v) : ''}${myMail}<div class="say"><h2>Inquiry</h2><p>Argue it out, then vote: suspend ${esc(nm(v, sh.lead))} (Lead), ${esc(nm(v, sh.partner))} (Partner), or nobody? Suspended players sit out of teams for 2 rounds.${mailNames ? ` Ask the mailroom: ${mailNames} saw how many leaky files came in.` : ''}</p></div>`;
          if (local) return `${head}<p class="small">Show of hands. Tap what most people voted for.</p><div class="voteBtns three"><button data-iq="lead">Suspend ${esc(nm(v, sh.lead))}</button><button data-iq="partner">Suspend ${esc(nm(v, sh.partner))}</button><button class="ghost" data-iq="none">Nobody (or a tie)</button></div>`;
          if (v.players[mySeat] && v.players[mySeat].why === 'left') return `${head}<p class="wait">You left, so you can't vote.</p>`;
          return `${head}${v.players[mySeat] && v.players[mySeat].out ? '<p class="small">You were fired, but ex-staff still get a vote in HR inquiries.</p>' : ''}<div class="voteBtns three"><button class="${me.myInq === 'lead' ? 'on' : ''}" data-iq="lead">Suspend ${esc(nm(v, sh.lead))}</button><button class="${me.myInq === 'partner' ? 'on' : ''}" data-iq="partner">Suspend ${esc(nm(v, sh.partner))}</button><button class="ghost ${me.myInq === 'none' ? 'on' : ''}" data-iq="none">Nobody</button></div><p class="wait">${v.inqd.length}/${v.players.filter((p) => p.why !== 'left').length} voted</p>`;
        }
        const q = v.inqShown;
        return `<div class="say"><h2>${q.who != null ? `${esc(nm(v, q.who))} is suspended` : 'Nobody is suspended'}</h2><p>${q.who != null ? 'They can\'t be Lead or Partner for the next 2 rounds.' : 'The inquiry finds nothing. For now.'}</p></div><button class="go big" id="cont">Carry on</button>`;
      }
      case 'power': {
        const pw = v.power;
        const by = esc(nm(v, pw.by));
        const mine = local || mySeat === pw.by;
        if (pw.kind === 'peek') {
          if (me && me.power) return `<div class="say"><h2>Peek: next 3 files</h2><p>Only you see these, in the order they'll be drawn. Share or lie, it's up to you.</p></div><div class="files three">${me.power.result.map((c) => `<div class="fileB">${Art.file(c)}<b>${c === 'C' ? 'Clean' : 'Leaky'}</b></div>`).join('')}</div><button class="go big" id="pdone">Done, hide</button>`;
          return `<div class="say"><h2>${by} peeks at the next 3 files</h2><p>Will they tell the truth?</p></div>`;
        }
        if (pw.target == null) {
          const others = v.players.map((p, i) => i).filter((i) => i !== pw.by && !v.players[i].out);
          const head = pw.kind === 'check'
            ? `<div class="say"><h2>Background check</h2><p>${by} picks one player and secretly sees which team they're on.</p></div>`
            : `<div class="say badT"><h2>${by} must fire someone</h2><p>Fire the Fixer and the Loyal Employees win. Fired players are out for good.</p></div>`;
          if (!mine) return `${head}<p class="wait">Waiting for ${by} to choose…</p>`;
          return `${head}<div class="pickGrid">${others.map((i) => `<button class="pk ${pw.kind === 'fire' ? 'fire' : ''}" data-tg="${i}">${av(v.players[i].av)}<b>${esc(nm(v, i))}</b></button>`).join('')}</div>`;
        }
        if (me && me.power && me.power.result) {
          const spy = me.power.result === 'spy';
          return `<div class="say ${spy ? 'badT' : 'goodT'}"><div class="chk">${av(v.players[pw.target].av)}</div><h2>${esc(nm(v, pw.target))} is ${spy ? 'a spy' : 'a Loyal Employee'}</h2><p>Only you know this. Tell the truth or lie.</p></div><button class="go big" id="pdone">Done, hide</button>`;
        }
        return `<div class="say"><h2>${by} checked ${esc(nm(v, pw.target))}</h2><p>Waiting for ${by} to read the result…</p></div>`;
      }
      case 'fired': {
        const f = v.power && v.power.target != null ? v.power.target : -1;
        return `<div class="say badT"><div class="chk">${av(v.players[f >= 0 ? f : 0].av)}</div><h2>${esc(f >= 0 ? nm(v, f) : 'Someone')} is fired</h2><p>They were not the Fixer. Their role stays secret. They're out of the game.</p></div><button class="go big" id="cont">Carry on</button>`;
      }
      case 'over': {
        const win = v.winner;
        return `<div class="over ${win === 'eng' ? 'goodT' : 'badT'}"><div class="rArt">${Art.role(win === 'eng' ? 'eng' : win === 'spy' ? v.direct ? 'mole' : (v.leaks >= 5 ? 'congress' : 'fixer') : 'ceo')}</div><h2>${win === 'eng' ? 'Loyal Employees win!' : win === 'spy' ? ('Spies win!') : 'Game over'}</h2><p>${esc(v.why)}</p></div>
          ${v.direct ? `${salesChat(v, v.projects.at(-1))}${projectLog(v)}` : finalChat(v)}
          <div class="reveals">${v.players.map((p, i) => `<span class="${p.role === 'eng' ? 'good' : 'bad'}">${av(p.av)}<b>${esc(p.name)}</b><em>${ROLE[p.role] ? ROLE[p.role].name : ''}</em></span>`).join('')}</div>
          ${v.awards && v.awards.length ? `<section class="review"><h3>${esc(CO)} performance review</h3>${v.awards.map((w) => `<div class="aw">${w.p >= 0 ? av(v.players[w.p].av) : `<span class="ceoAv">${Art.role('ceo')}</span>`}<div><b>${esc(w.title)}</b><small>${w.p >= 0 ? esc(v.players[w.p].name) : ''}</small><p>${esc(w.line)}</p></div></div>`).join('')}</section>` : ''}
          ${v.missions && v.missions.some(Boolean) ? `<section class="review"><h3>Side missions</h3>${v.players.map((p, i) => { const m = v.missions[i]; if (!m) return ''; const d = m.done === true ? '<em class="ok">Done ✓</em>' : m.done === false ? '<em class="no">Missed</em>' : '<em>Table decides</em>'; return `<div class="ms"><b>${esc(p.name)}</b><span>${esc(m.name)}: ${esc(m.text)}</span>${d}</div>`; }).join('')}</section>` : ''}
          <div class="row">${MODE === 'local' || (NET && NET.host) ? '<button class="go big" id="again">Play again</button>' : '<p class="wait">The host can start a new game.</p>'}<button class="ghost big" id="home">Home</button></div>`;
      }
      default: return '';
    }
  }

  function clockHtml(v) {
    const sh = v.ship;
    if (!hrClock || hrClock.round !== `${v.nom}:${v.leaks}:${sh.lead}:${sh.partner}`) hrClock = { round: `${v.nom}:${v.leaks}:${sh.lead}:${sh.partner}`, end: Date.now() + CLOCK * 1000, buzzed: false, skip: false };
    const left = clockLeft();
    const lN = esc(nm(v, sh.lead)), pN = esc(nm(v, sh.partner));
    return `<div class="hrClock ${left <= 0 ? 'done' : left <= 10 ? 'low' : ''}" id="hrClock"><div class="ring"><b id="clkN">${left > 0 ? left : '0'}</b><small>sec</small></div><div class="ct"><h3 id="clkH">${left > 0 ? 'HR clock is running' : 'Time\'s up!'}</h3><p id="clkP">${left > 0 ? `${lN} and ${pN}, explain yourselves. Everyone else, grill them.` : 'Talk is over. Vote now.'}</p><div class="clkBtns"><button class="link" id="clkAgain">Restart</button><button class="link" id="clkSkip">Skip</button></div></div></div>`;
  }
  function clockLeft() { if (!hrClock || hrClock.skip) return 0; return Math.max(0, Math.ceil((hrClock.end - Date.now()) / 1000)); }
  function tickClock() {
    const el = document.getElementById('hrClock'); if (!el || !hrClock) return;
    const left = clockLeft();
    const n = document.getElementById('clkN'); if (n && n.textContent !== String(left)) n.textContent = String(left);
    el.classList.toggle('low', left > 0 && left <= 10); el.classList.toggle('done', left <= 0);
    if (left <= 0) {
      const h = document.getElementById('clkH'), p = document.getElementById('clkP');
      if (h && h.textContent !== 'Time\'s up!') { h.textContent = 'Time\'s up!'; if (p) p.textContent = 'Talk is over. Vote now.'; }
      if (!hrClock.buzzed) { hrClock.buzzed = true; if (!hrClock.skip) { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* no vibrate */ } } }
    }
  }
  setInterval(tickClock, 250);

  function gameHtml() {
    const v = curView();
    if (!v) return '<main><p class="wait">Connecting…</p></main>';
    const last = v.log.slice(-1)[0] || '';
    const slip = v.direct && ['nominate','vote','voted','play'].includes(v.phase) ? orderSlip(v.order, v.projects.length + 1) : '';
    return `<main class="game${v.direct ? ' simple' : ''}${MODE === 'local' && S?.botMode ? ' practice' : ''}"><header class="bar"><button class="ghost sm" id="menu" aria-label="Menu">☰ Menu</button><h2>Round ${Math.max(1, v.nom)}</h2><button class="ghost sm" id="myrole">${MODE === 'local' && !S.botMode ? 'Peek role' : (v.direct && S?.botMode && v.me && v.phase !== 'over' ? (v.me.role === 'eng' ? 'Loyal' : 'Spy') : 'My role')}</button></header>
      ${tracksHtml(v)}${v.direct && ['roles','over'].includes(v.phase) ? '' : tableHtml(v)}${v.night && v.night.feed.length ? `<button class="archive" id="archive">${bubbleIcon} Dex’s messages <span>${v.night.feed.length} ›</span></button>` : ''}
      ${slip}<section class="stage" id="stage">${newMessage(v)}${withTip(v, stageHtml(v))}</section>${v.direct ? (v.phase === 'over' ? '' : projectLog(v)) : `<p class="logline">${esc(last)}</p>`}</main>`;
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
    if (v.direct || prefs.tips === false || /^\s*<div class="pass/.test(html)) return html;
    const t = tipText(v);
    return t ? `${html}<div class="coach"><b>Why it matters</b>${esc(t)}</div>` : html;
  }

  // Teach the distinction between a private deduction and a public suspicion.
  let T = null;
  function learnHtml() {
    const name = i => esc(Art.CHARS[i]?.name || `Player ${i}`);
    const other = name(T.p || 1);
    const sample = window.AfterHours.orders[0];
    const next = text => `<button class="big go" id="lnext">${text}</button>`;
    const choice = (id, label) => `<button data-answer="${id}">${label}</button>`;
    const retry = T.warn ? `<p class="brief" role="status">${T.warn}</p>` : '';
    const pick = (i) => `<button class="pk" data-tp="${i}">${av(i)}<b>${name(i)}</b></button>`;
    let body;
    switch (T.k) {
      case 0:
        body = `<div class="say"><div class="rArt">${Art.role('eng')}</div><h2>You’re a Loyal Employee</h2>
          <p>Your company sells AI chips. Deliver <b>5 orders</b> before the Spies smuggle <b>5 shipments to China</b>.</p>
          <p>You’re the team leader. Pick someone to handle this order with you.</p></div>
          <div class="pickGrid sample">${pick(1)}${pick(2)}</div>`;
        break;
      case 1:
        body = `<div class="say"><h2>Approve this pair?</h2><p>You and <b>${other}</b> need a majority to start.</p></div>
          <div class="voteBtns"><button class="yes" data-demo="yes">👍 Back</button><button class="no" data-demo="no">👎 Block</button></div>
          <p class="brief">Back means yes. If the vote fails, another player proposes a new pair.</p>`;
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
          <p class="small">In a match, roles stay hidden until the end. A suspension lasts two rounds.</p></div>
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
          <button class="go big" id="lbots">Practice with bots</button><button class="ghost big" id="lhome">Play with friends</button>`;
        break;
    }
    return `<main class="learn simple"><header class="bar"><button class="ghost sm" id="lback">${T.k ? '‹ Back' : '‹ Home'}</button><h2>Practice · ${T.k + 1} of 7</h2><button class="ghost sm" id="lexit">Exit</button></header>
      ${starterScore(0, T.k >= 5 ? 2 : T.k >= 3 ? 1 : 0)}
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
      a.querySelectorAll('[data-edition]').forEach(b => b.onclick = () => {
        prefs.ed = b.dataset.edition; prefs.night = prefs.ed === 'night'; savePrefs(); render();
      });
      on('#preview', gossipPreview);
      on('#local', () => startSetup());
      on('#learn', () => { T = { k: 0 }; screen = 'learn'; render(); });
      on('#online', () => onlineSheet());
      on('#bots', () => botSheet());
      on('#how', () => howSheet());
      on('#roster', () => meetCast());
      on('#resume', () => { const s = store.get(SAVE, null); if (s) { S = s; MODE = 'local'; holder = S.botMode ? 0 : null; tallies = {}; screen = 'game'; render(); } });
      on('#rejoin', () => { const ss = store.get(SESS, null); if (ss) joinRoom(ss.code, ss.name, ss.av, ss.token); });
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
      on('#copy', () => copyText($('#link').value, 'Invite link copied'));
      on('#ostart', () => hostStart());
      on('#addbot', () => hostAddBot());
      a.querySelectorAll('[data-kick]').forEach((b) => { b.onclick = () => hostKickLobby(+b.dataset.kick); });
      return;
    }
    if (screen === 'game') {
      on('#menu', () => menuSheet());
      on('#myrole', () => myRoleSheet());
      a.querySelectorAll('[data-p]').forEach((el) => { el.onclick = () => playerSheet(+el.dataset.p); });
      bindStage(a);
    }
  }

  function bindStage(a) {
    const on = (sel, f) => { const el = $(sel, a); if (el) el.onclick = f; };
    const v = curView();
    a.querySelectorAll('[data-hold]').forEach((b) => { b.onclick = () => { holder = +b.dataset.hold; window.__giveSel = []; render(); }; });
    on('#hide', () => { holder = null; render(); });
    on('#archive', () => archive(v));
    on('#readGossip', () => readGossip(v));
    a.querySelectorAll('[data-release]').forEach(b => b.onclick = () => doAct('release', b.dataset.release === '1'));
    on('#seen', () => doAct('seen'));
    a.querySelectorAll('[data-nom]').forEach((b) => { b.onclick = () => doAct('nominate', +b.dataset.nom, v.lead); });
    a.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { buzz(15); doAct('vote', b.dataset.v === '1'); }; });
    a.querySelectorAll('[data-ty]').forEach((b) => { b.onclick = () => { tallies[+b.dataset.ty] = true; render(); }; });
    a.querySelectorAll('[data-tn]').forEach((b) => { b.onclick = () => { tallies[+b.dataset.tn] = false; render(); }; });
    on('#reveal', () => {
      const t = tallies; tallies = {};
      Object.keys(t).forEach((i) => { if (S.phase === 'vote') M.act(S, +i, 'vote', t[i]); });
      afterLocal();
    });
    on('#cont', () => doAct('cont'));
    on('#clkSkip', () => { if (hrClock) { hrClock.skip = true; hrClock.buzzed = true; } tickClock(); });
    on('#clkAgain', () => { if (hrClock) { hrClock.skip = false; hrClock.buzzed = false; hrClock.end = Date.now() + CLOCK * 1000; } const h = document.getElementById('clkH'), p = document.getElementById('clkP'); if (h) h.textContent = 'HR clock is running'; if (p && curView()) { const v = curView(); p.textContent = `${nm(v, v.ship.lead)} and ${nm(v, v.ship.partner)}, explain yourselves. Everyone else, grill them.`; } tickClock(); });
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
      b.onclick = () => {
        if (MODE === 'local' && !S.botMode) { const c = b.dataset.iq; S.players.forEach((p, i) => { if (p.why !== 'left' && S.phase === 'inquiry') M.act(S, i, 'inq', c); }); afterLocal(); return; }
        doAct('inq', b.dataset.iq);
      };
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
      if (MODE === 'local' && S.botMode) { startBots(S.players[0].name, S.players.length); }
      else if (MODE === 'local') { const names = S.players.map((p) => p.name); startLocal(names); }
      else if (NET && NET.host) { S = null; screen = 'lobby'; hostSync(); render(); }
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
    if (NET && NET.c) NET.c.send({ t: 'act', a: name, arg });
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
    S = deal(names);
    const avs = Art.deal(names.length);
    S.players.forEach((p, i) => { p.av = avs[i]; });
    MODE = 'local'; holder = null; tallies = {}; screen = 'game';
    store.set(SAVE, S);
    render();
  }

  // ---------- practice with bots ----------
  function botSheet(portrait = null) {
    let botName = prefs.botName || '';
    let n = prefs.botN || 6, practiceRole = 'eng';
    const draw = () => openSheet(`<h2>Practice with bots</h2><p class="modeLabel">${edition(afterHours(), starterOn())}</p><p class="small">${salesMode() ? 'Choose a role to lead the first round, or pick Random for a normal deal.' : 'You play one seat. Bots play the rest and move on their own.'}</p>
      ${salesMode() ? `<div class="row practiceRoles">${[['eng','Loyal Employee'],['mole','Spy'],['any','Random']].map(([id,name])=>`<button class="${practiceRole === id ? 'go' : 'ghost'}" aria-pressed="${practiceRole === id}" data-practice="${id}">${name}</button>`).join('')}</div>` : ''}
      <div class="me"><button class="avBtn" id="pickFace" aria-label="Pick a character">${portrait == null ? Art.mystery() : av(portrait)}</button>
        <div><input id="bnm" maxlength="14" placeholder="${portrait == null ? 'Your name' : esc(Art.CHARS[portrait].name)}" value="${esc(botName)}" aria-label="Your name">
        <button class="link" id="chooseFace">${portrait == null ? 'Pick a character' : 'Change character'}</button></div></div>
      <p><b>Players at the table</b></p><div class="row nums">${[5, 6, 7, 8, 9, 10].map((k) => `<button class="${k === n ? 'go' : 'ghost'}" data-bn="${k}">${k}</button>`).join('')}</div>
      <p class="err" id="berr"></p>
      <div class="row"><button class="ghost" id="bx">Cancel</button><button class="go" id="bgo">Start</button></div>`, (m, close) => {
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
      const base = Art.CHARS[id].name.slice(0, 14).trim();
      let label = base;
      for (let k = 2; used.has(label.toLowerCase()); k++) {
        const suffix = ' ' + k;
        label = base.slice(0, 14 - suffix.length).trim() + suffix;
      }
      used.add(label.toLowerCase());
      return label;
    });
    S = deal(names);
    S.botMode = true;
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
    let did = false;
    const A = (seat, name, arg) => { if (!M.act(S, seat, name, arg)) did = true; };
    switch (S.phase) {
      case 'roles': S.players.forEach((p, i) => { if (isBot(i) && !S.seen.includes(i)) A(i, 'seen'); }); break;
      case 'nominate': if (isBot(S.lead)) {
        const L = S.lead, c = M.partnerChoices(S);
        let p;
        if (spy(L)) { const f = c.filter((i) => friends(L).includes(i)); p = f.length && R() < 0.5 ? pickR(f) : pickR(c); }
        else p = c.slice().sort((a, b) => sus(L, a) - sus(L, b) + (R() - 0.5))[0];
        A(L, 'nominate', p);
      } break;
      case 'vote': S.players.forEach((p, i) => {
        if (!isBot(i) || S.votes[i] != null) return;
        const team = [S.lead, S.partner];
        let yes;
        if (spy(i)) yes = team.some((t) => t === i || friends(i).includes(t)) ? R() < 0.9 : R() < (S.grid >= 2 ? 0.2 : 0.45);
        else { const s = Math.max(sus(i, team[0]), sus(i, team[1])); yes = team.includes(i) ? true : s >= 10 ? false : s >= 2 ? R() < 0.3 : R() < (S.grid >= 2 ? 0.85 : 0.65); }
        A(i, 'vote', yes);
      }); break;
      case 'mail': S.mail.clerks.forEach((i) => { if (isBot(i) && !S.mail.seen.includes(i)) A(i, 'mailSeen'); }); break;
      case 'give': if (isBot(S.lead)) {
        const f = S.hand.four, L = S.lead, P = S.partner;
        const cl = [0, 1, 2, 3].filter((k) => f[k] === 'C'), lk = [0, 1, 2, 3].filter((k) => f[k] === 'L');
        let idx;
        if (!spy(L)) idx = cl.length >= 2 ? [cl[0], cl.length >= 3 ? cl[1] : (lk[0] != null ? lk[0] : cl[1])] : cl.length === 1 ? [cl[0], lk[0]] : [lk[0], lk[1]];
        else if (friends(L).includes(P) || spy(P)) idx = lk.length >= 2 ? [lk[0], lk[1]] : lk.length ? [lk[0], cl[0]] : [0, 1];
        else idx = lk.length && cl.length ? [lk[0], cl[0]] : [0, 1];
        if (idx[0] == null || idx[1] == null || idx[0] === idx[1]) idx = [0, 1];
        A(L, 'give', idx);
      } break;
      case 'play': if (S.direct) {
        for (const [key, i] of [['lead', S.lead], ['partner', S.partner]]) {
          if (!isBot(i) || S.plays[key] != null) continue;
          const betray = spy(i) && (S.leaks === 4 || S.launches === 4 || R() < 0.76);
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
        if (spy(by)) { const e = o.filter((i) => !spy(i)); t = pickR(e.length ? e : o); }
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
      <button class="ghost" id="mt">${prefs.tips === false ? 'Turn on “Why it matters” tips' : 'Turn off “Why it matters” tips'}</button>
      ${NET && NET.host ? '<button class="ghost" id="mp">Players and connections</button>' : ''}
      <button class="bad" id="mq">${MODE === 'local' ? 'Quit this game' : NET && NET.host ? 'End the room' : 'Leave the room'}</button>
      <button class="go" id="mc">Back to the game</button></div>`, (m, close) => {
      $('#mh', m).onclick = () => howSheet();
      $('#mt', m).onclick = () => { prefs.tips = prefs.tips === false; savePrefs(); close(); keepScroll = true; render(); };
      $('#ml', m).onclick = () => openSheet(`<h2>What happened</h2><ol class="log">${v.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`);
      const mp = $('#mp', m); if (mp) mp.onclick = () => hostPlayersSheet();
      $('#mc', m).onclick = close;
      $('#mq', m).onclick = () => confirmSheet(MODE === 'local' ? 'Quit this game?' : 'Leave?', MODE === 'local' ? 'The game on this phone will be deleted.' : NET && NET.host ? 'The game ends for everyone.' : 'You can rejoin with the room code while the game is on.', 'Yes, quit', () => {
        if (MODE === 'local') store.del(SAVE);
        netLeave(true); MODE = null; S = null; screen = 'home'; render();
      });
    });
  }
  function myRoleSheet() {
    const v = curView();
    if (MODE === 'local') {
      if (holder != null) { openSheet(roleCard(v, M.viewFor(S, holder).me)); return; }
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
      <p>${p.out ? (p.why === 'left' ? 'Left the game.' : 'Fired. Still votes in HR inquiries.') : p.susp ? 'Suspended. Can still vote.' : i === v.lead ? 'Team leader this round.' : 'In the game.'}</p>
      ${ch.length ? `<p class="small">Background-checked by ${esc(ch.join(', '))}.</p>` : ''}
      ${host ? `<button class="bad" id="kick">Remove ${esc(p.name)} (left the game)</button>` : ''}</div>`, (m) => {
      const k = $('#kick', m); if (k) k.onclick = () => confirmSheet(`Remove ${p.name}?`, v.direct ? 'Their votes will stop counting.' : 'Use this only if they left. Their votes stop counting. If they were the Fixer, the Loyal Employees win.', 'Remove', () => hostAct(0, 'remove', i, true));
    });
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
  const APP_VER = '2.2.0';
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
        probes.forEach((p, i) => { if (i !== winner.i) p.then((r) => r.quit && r.quit()); });
        if (winner.r.v !== APP_VER) { winner.r.quit(); throw Object.assign(new Error('version'), { type: 'version', detail: 'host v' + winner.r.v + ', you v' + APP_VER }); }
        try { return await winner.r.link(); } catch (e) { rErr = e; tags[winner.i] = 'found, ' + errTag(e); }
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
    const st = { name: prefs.netName || '', av: prefs.netAv != null ? prefs.netAv : Math.floor(Math.random() * Art.CHARS.length) };
    const draw = (note) => openSheet(`<h2>Play online</h2><p class="small">Each person uses their own phone. One person hosts and shares the room code.</p>
      <div class="me"><span class="avBtn mys">${Art.mystery()}</span><input id="onm" maxlength="14" placeholder="Your name" value="${esc(st.name)}" aria-label="Your name"></div>
      <button class="go big" id="hostB">Host a room<small>${edition(afterHours(), starterOn())}</small></button>
      <div class="or">or join a friend's room</div>
      <div class="joinRow"><input id="code" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" value="${esc(code || '')}" aria-label="Room code"><button class="go" id="joinB">Join</button></div>
      <p class="err" id="oerr" aria-live="polite">${esc(note || '')}</p>`, (m, close) => {
      const nameNow = () => ($('#onm', m).value || '').trim().slice(0, 14);
      $('#onm', m).oninput = () => { st.name = $('#onm', m).value; };
      const save = () => { prefs.netName = nameNow(); prefs.netAv = st.av; savePrefs(); };
      $('#hostB', m).onclick = () => {
        const name = nameNow(); if (!name) { $('#oerr', m).textContent = 'Type your name first.'; return; }
        save(); $('#oerr', m).textContent = 'Opening a room…'; hostRoom(name, st.av, (e) => draw(netErrFull(e)));
      };
      $('#joinB', m).onclick = () => {
        const name = nameNow(); const c = ($('#code', m).value || '').trim().toUpperCase();
        if (!name) { $('#oerr', m).textContent = 'Type your name first.'; return; }
        if (!/^[A-Z]{4}$/.test(c)) { $('#oerr', m).textContent = 'Room codes are 4 letters.'; return; }
        save(); $('#oerr', m).textContent = 'Joining…';
        const old = store.get(SESS, null);
        joinRoom(c, name, st.av, old && old.code === c ? old.token : token(), (e) => draw(netErrFull(e)));
      };
    });
    draw(err);
  }

  // host
  async function hostRoom(name, avi, onErr, tries = 0) {
    let code = ''; for (let i = 0; i < 4; i++) code += ABC[Math.floor(Math.random() * ABC.length)];
    NET = { host: true, code, seat: 0, seats: [{ name, av: avi, token: 'host', online: true, c: null }], room: null };
    try {
      NET.room = await netLib().host(code, onGuest);
      NET.room.onChange = () => { if (screen === 'lobby') render0(); };
    } catch (e) {
      NET = null;
      if (e && e.type === 'unavailable-id' && tries < 3) return hostRoom(name, avi, onErr, tries + 1);
      onErr(e); return;
    }
    MODE = 'online'; S = null; closeSheet(); screen = 'lobby'; hostSync(); render();
  }
  function onGuest(c) {
    if (!NET || !NET.host) { c.close(); return; }
    let seatIdx = -1;
    c.on('data', (m) => {
      if (!NET || !m) return;
      if (m.t === 'hello') {
        const name = String(m.name || '').trim().slice(0, 14) || 'Player';
        let i = NET.seats.findIndex((s) => s.token === m.token);
        if (i < 0) {
          if (S) { c.send({ t: 'err', msg: 'This game has already started. Ask the host to start a new one.' }); setTimeout(() => c.close(), 300); return; }
          if (NET.seats.length >= M.MAX) { c.send({ t: 'err', msg: 'The room is full (10 players).' }); setTimeout(() => c.close(), 300); return; }
          let nn = name, k = 2; while (NET.seats.some((s) => s.name.toLowerCase() === nn.toLowerCase())) nn = name.slice(0, 12) + ' ' + (k++);
          let a0 = m.av | 0; if (NET.seats.some((s) => s.av === a0)) { const fr = Art.CHARS.map((_, k) => k).filter((k) => !NET.seats.some((s) => s.av === k)); if (fr.length) a0 = fr[Math.floor(Math.random() * fr.length)]; }
          NET.seats.push({ name: nn, av: a0, token: m.token, online: true, c });
          i = NET.seats.length - 1;
        } else { const s = NET.seats[i]; if (s.c && s.c !== c) try { s.c.close(); } catch (e) { /* ignore */ } s.c = c; s.online = true; }
        seatIdx = i;
        castMsgs((x) => c.send(x));
        hostSync(); render0();
        return;
      }
      if (m.t === 'act' && seatIdx >= 0 && S) { hostAct(seatIdx, m.a, m.arg); return; }
      if (m.t === 'bye' && seatIdx >= 0) { dropSeat(seatIdx, c, true); }
    });
    c.on('close', () => { if (seatIdx >= 0) dropSeat(seatIdx, c, false); });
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
  const BOT_NAMES = ['Byte', 'Widget', 'Pixel', 'Sprocket', 'Gizmo', 'Bolt', 'Chip', 'Ratchet', 'Cog', 'Servo'];
  function hostAddBot() {
    if (!NET || !NET.host || S || NET.seats.length >= M.MAX) return;
    const nm = BOT_NAMES.map((b) => 'Bot ' + b).find((b) => !NET.seats.some((s) => s.name.toLowerCase() === b.toLowerCase())) || 'Bot ' + NET.seats.length;
    const fr = Art.CHARS.map((_, k) => k).filter((k) => !NET.seats.some((s) => s.av === k));
    NET.seats.push({ name: nm, av: fr.length ? fr[Math.floor(Math.random() * fr.length)] : 0, token: 'bot-' + Math.random().toString(36).slice(2, 10), online: true, c: null, bot: true });
    hostSync(); render();
  }
  function hostStart() {
    const n = NET.seats.length; if (n < M.MIN || n > M.MAX) return;
    S = deal(NET.seats.map((s) => s.name));
    const avs = Art.deal(n);
    S.players.forEach((p, i) => { p.av = avs[i]; NET.seats[i].av = avs[i]; if (NET.seats[i].bot) p.bot = true; });
    screen = 'game'; hostSync(); render();
  }
  function hostAct(seat, name, arg, quiet) {
    if (!S) return;
    if (name === 'remove' && seat !== 0) return;
    const err = M.act(S, seat, name, arg);
    if (err) { if (seat === 0) toast(err); else { const s = NET.seats[seat]; if (s && s.c) s.c.send({ t: 'err', msg: err, soft: true }); } return; }
    hostSync(); closeSheetIfStale(); render0(); scheduleBots();
  }
  function hostSync() {
    if (!NET || !NET.host) return;
    const lobby = { night: afterHours(), starter: starterOn(), players: NET.seats.map((s) => ({ name: s.name, av: s.av, online: !!s.online, bot: !!s.bot })) };
    NET.lobby = lobby;
    NET.seats.forEach((s, i) => {
      if (!s.c) return;
      if (S) s.c.send({ t: 'view', V: withOnline(M.viewFor(S, i)), seat: i, code: NET.code });
      else s.c.send({ t: 'lobby', lobby, seat: i, code: NET.code });
    });
  }
  function render0() { // re-render without wiping an open sheet the user is reading
    if (screen === 'game' && sheetOpen) { const st = $('#stage'); if (st) { const a = app(); a.innerHTML = gameHtml(); bindScreen(); return; } }
    render();
  }
  function closeSheetIfStale() { /* sheets stay open; the stage updates behind them */ }

  // guest
  async function joinRoom(code, name, avi, tok, onErr) {
    netLeave(false);
    let c;
    try { c = await netLib().join(code); } catch (e) { if (onErr) onErr(e); else { store.del(SESS); toast(netErrFull(e)); render(); } return; }
    NET = { host: false, code, seat: null, c, lobby: null };
    MODE = 'online'; V = null;
    store.set(SESS, { code, name, av: avi, token: tok });
    c.on('data', (m) => {
      if (!m || !NET) return;
      if (m.t === 'castReset') { Art.setCast([]); castFromHost = true; return; }
      if (m.t === 'castOne') { if (castFromHost) { Art.setOne(m.i | 0, m.c); if (screen === 'lobby' || screen === 'game') render0(); } return; }
      if (m.t === 'lobby') { NET.seat = m.seat; NET.lobby = m.lobby; if (screen !== 'lobby') { closeSheet(); screen = 'lobby'; } render(); }
      else if (m.t === 'view') { const was = V && V.phase; NET.seat = m.seat; V = m.V; if (screen !== 'game') { closeSheet(); screen = 'game'; render(); } else render0(); if (was !== V.phase && V.me && isMyTurn(V)) buzz(40); }
      else if (m.t === 'err') { if (m.soft) toast(m.msg); else { store.del(SESS); NET = null; MODE = null; screen = 'home'; render(); openSheet(`<h2>Can't join</h2><p>${esc(m.msg)}</p>`); } }
      else if (m.t === 'kicked') { store.del(SESS); NET = null; MODE = null; screen = 'home'; render(); openSheet('<h2>Removed</h2><p>The host removed you from the room.</p>'); }
      else if (m.t === 'bye') { store.del(SESS); NET = null; MODE = null; screen = 'home'; render(); openSheet('<h2>Room closed</h2><p>The host ended the room.</p>'); }
    });
    c.on('close', () => {
      if (!NET || NET.c !== c) return;
      NET = null; MODE = null; screen = 'home'; render();
      openSheet(`<h2>Connection lost</h2><p>You dropped out of room ${esc(code)}. Tap Rejoin to get back in where you left off.</p><button class="go big" id="rj">Rejoin</button>`, (m, close) => { $('#rj', m).onclick = () => { close(); joinRoom(code, name, avi, tok); }; });
    });
    c.send({ t: 'hello', name, av: avi, token: tok });
    closeSheet();
  }
  function isMyTurn(v) {
    const s = v.me.seat;
    return (v.phase === 'receipt' && !v.night.receipt.done.includes(s)) || (v.phase === 'nominate' && v.lead === s) || (v.phase === 'vote' && v.me.myVote == null) || (v.phase === 'give' && v.lead === s) || (v.phase === 'play' && (v.me.two || (v.direct && [v.lead,v.partner].includes(s))) && v.me.played == null) || (v.phase === 'inquiry' && v.me.myInq == null && v.players[s].why !== 'left') || (v.phase === 'mail' && v.me.mailCount != null && !v.mail.seen.includes(s)) || (v.phase === 'power' && v.power.by === s);
  }
  function netLeave(clearSess) {
    if (!NET) { if (clearSess) store.del(SESS); return; }
    const n = NET; NET = null;
    try {
      if (n.host) { n.seats.forEach((s) => { if (s.c) { s.c.send({ t: 'bye' }); setTimeout(() => s.c && s.c.close(), 300); } }); if (n.room) setTimeout(() => n.room.close(), 400); }
      else if (n.c) { n.c.send({ t: 'bye' }); setTimeout(() => n.c.close(), 200); }
    } catch (e) { /* ignore */ }
    if (clearSess) store.del(SESS);
    if (MODE === 'online') { MODE = null; S = null; V = null; }
  }
  function hostPlayersSheet() {
    openSheet(`<h2>Players</h2><ol class="seats lob">${NET.seats.map((s, i) => `<li class="${s.online ? '' : 'off'}">${av(s.av)}<span>${esc(s.name)}${i === 0 ? ' <em>host</em>' : ''}${s.online ? '' : ' <em>offline</em>'}${S && S.players[i].out ? ' <em>out</em>' : ''}</span>${i > 0 && S && !S.players[i].out && S.phase !== 'over' ? `<button class="rm" data-rmv="${i}" aria-label="Remove">×</button>` : ''}</li>`).join('')}</ol><p class="small">If someone has left for good, remove them so the game doesn't wait for them. They can rejoin with the code if they just dropped out.</p>`, (m) => {
      m.querySelectorAll('[data-rmv]').forEach((b) => { b.onclick = () => { const i = +b.dataset.rmv; confirmSheet(`Remove ${NET.seats[i].name}?`, S.direct ? 'Their votes will stop counting.' : 'Their votes stop counting. If they were the Fixer, the Loyal Employees win.', 'Remove', () => hostAct(0, 'remove', i)); }; });
    });
  }

  // New-version check: GitHub Pages can serve an old copy for a while, and phones on different
  // versions can't play online together. Offer a one-tap update when no game is running.
  const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  let newVer = null;
  function showUpdate() {
    if (!newVer || document.getElementById('upd') || NET || (S && S.phase !== 'over')) return;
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
    if (!/(^|\.)github\.io$/.test(location.hostname)) return Promise.resolve(null);
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && j.v && cmpVer(j.v, APP_VER) > 0) { newVer = j.v; showUpdate(); } return newVer; })
      .catch(() => null);
  }

  // ---------- boot ----------
  function boot() {
    document.body.insertAdjacentHTML('afterbegin', Art.DEFS);
    ownCast();
    loadPub();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadPub(); });
    const q = new URLSearchParams(location.search);
    if (q.get('mode') === 'starter') prefs.ed = 'starter';
    if (q.get('mode') === 'after-hours' || q.get('v') === 'after-hours') prefs.ed = 'night';
    render();
    const j = (q.get('join') || '').toUpperCase();
    if (/^[A-Z]{4}$/.test(j)) onlineSheet(j);
    else if (q.get('cast') === '1') meetCast();
    else if (q.get('gossip') === '1' && afterHours()) gossipPreview();
    window.addEventListener('beforeunload', () => { if (NET && NET.host) netLeave(false); });
    checkUpdate();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (newVer) showUpdate(); else checkUpdate(); } });
  }
  window.__bots = { step: () => botStep(), get timer() { return botTimer; } };
  window.__mole = { APP_VER, checkUpdate, get S() { return S; }, get V() { return V; }, get NET() { return NET; }, get holder() { return holder; }, render, curView };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

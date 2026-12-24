const assert = require('node:assert/strict');
const M = require('../src/engine');
const stories = require('../src/afterhours');
const names = ['Ada','Ben','Cai','Dan','Eve','Fae'];
const pub = s => M.viewFor(s, -1);
const act = (s,i,a,b) => assert.equal(M.act(s,i,a,b),null,a);
const all = (s,a,b) => M.alive(s).forEach(i => act(s,i,a,b));

assert.ok(new Set(stories.orders.map(o => o.customer)).size >= 9);
for (const adult of [false, true]) {
  const old = {spyWin:5, loyalWin:5, secretVotes:false}; // the full nine orders, with open votes
  const s = M.newGame(names,45,adult ? {afterHours:true,...old} : {starter:true,...old});
  const starter = M.newGame(names,45,{starter:true,...old});
  assert.deepEqual(s.players,starter.players);
  assert.deepEqual(s.orders,starter.orders);
  assert.equal(pub(s).adult,adult);
  assert.equal(pub(s).night,null);
  assert.equal(pub(s).direct,true);
  assert.ok(s.players.every((p,i) => p.role !== 'fixer' && !p.mission && !M.viewFor(s,i).me.tie));
  assert.equal(s.deck.length,0);
  all(s,'seen');
  const propose = ok => {
    const spy = M.partnerChoices(s).find(i => s.players[i].role === 'mole');
    act(s,s.lead,'nominate',spy);
    all(s,'vote',ok);
    act(s,0,'cont');
  };
  const pending = pub(s).order;
  propose(false);
  assert.equal(s.phase,'nominate');
  assert.deepEqual(pub(s).order,pending);
  assert.equal(pub(s).projects.length,0);
  const orders = new Set(), chats = new Set();
  // Go the full distance, alternating thefts and deliveries.
  for (let i=0; i<9; i++) {
    const order = pub(s).order;
    orders.add(order.customer);
    assert.equal(orders.size,i+1);
    propose(true);
    assert.equal(s.phase,'play');
    assert.deepEqual(pub(s).order,order);
    assert.equal(pub(s).mail,null);
    const theft = i%2 === 0;
    if (s.players[s.lead].role === 'eng') assert.ok(M.act(s,s.lead,'play',1));
    act(s,s.lead,'play',0);
    act(s,s.partner,'play',Number(theft));
    const v=pub(s), r=v.projects.at(-1);
    if (adult) {
      const unlocked=[1,1,2,2,2,2,3,3,4][i];
      assert.deepEqual(v.gossip, stories.affairs[s.affair].scenes.slice(0,unlocked));
    } else assert.equal(v.gossip, undefined);
    if (r.witness!=null) {
      assert.equal(theft,true);
      assert.ok(![r.lead,r.partner].includes(r.witness));
      assert.equal(v.ballots.at(-1).votes[r.witness],true);
    }
    if (!i) assert.ok(r.witness!=null);
    assert.deepEqual(v.order,order);
    assert.deepEqual(r.order,order);
    assert.equal(r.kind,theft ? 'leak' : 'clean');
    const pool = adult ? stories.afterDark : stories.banter;
    assert.ok(pool[r.kind][r.chat].length >= 2);
    chats.add(r.kind + '-' + r.chat);
    assert.equal(chats.size,i+1);
    assert.deepEqual(pub(JSON.parse(JSON.stringify(s))),v);
    if (i===8) break;
    assert.ok(v.projects.every(p => p.saboteurs === undefined));
    assert.equal(v.phase,'result');
    act(s,0,'cont');
    if (theft) {
      assert.equal(s.phase,'inquiry');
      assert.deepEqual(pub(s).order,order);
      all(s,'inq','none');
      act(s,0,'cont');
    }
    assert.equal(s.phase,'nominate');
  }
  assert.equal(s.winner,'spy');
  assert.equal(s.leaks,5);
  assert.equal(s.launches,4);
  for (const r of pub(s).projects) assert.deepEqual(r.saboteurs,r.kind==='clean'?[]:[r.partner]);
}
console.log('Chip sales, order history and After Hours checks passed');

// Every new After Hours match has a short public comedy thread. No player is cast as the lover.
let recentAffairs = [];
assert.ok(stories.affairs.length >= 9);
assert.ok(stories.affairs.some(s=>!s.scenes[0].some(([a])=>a==='Chio Bu')));
for (let seed=1; seed<=36; seed++) {
  const s=M.newGame(names,seed,{afterHours:true,recentAffairs,loyalWin:5});
  const starter=M.newGame(names,seed,{starter:true,loyalWin:5});
  const script=stories.affairs[s.affair];
  assert.ok(['Dinobu','Cleaner Aunty','Kak HR'].includes(script.lover));
  assert.ok(script.scenes[0].length >= 2);
  assert.ok(script.scenes[1].some(([author])=>author===script.lover));
  assert.ok(script.scenes[3].some(([author])=>author==='Mrs Marlow'));
  assert.ok(!recentAffairs.includes(s.affair));
  assert.ok(recentAffairs.slice(-2).every(id=>stories.affairs[id].lover!==script.lover));
  recentAffairs=recentAffairs.concat(s.affair).slice(-5);
  assert.equal(pub(starter).gossip,undefined);
  assert.equal(pub(M.newGame(names,seed)).gossip,undefined);
  assert.deepEqual(s.players,starter.players);
  assert.deepEqual(s.orders,starter.orders);
  assert.equal(s.ticks,starter.ticks);
  assert.equal(pub(s).affair,undefined);
  assert.deepEqual(pub(s).gossip,[]);
  all(s,'seen');
  const propose=ok=>{
    act(s,s.lead,'nominate',M.partnerChoices(s)[0]);
    all(s,'vote',ok);
    act(s,0,'cont');
  };
  for (let i=1;i<=5;i++) {
    const before=pub(s).gossip;
    propose(false);
    assert.deepEqual(pub(s).gossip,before);
    propose(true);
    act(s,s.lead,'play',0);
    assert.deepEqual(pub(s).gossip,before);
    act(s,s.partner,'play',0);
    const expected=script.scenes.slice(0,[0,1,1,2,3,4][i]);
    for(const seat of [-1,...M.alive(s)]) assert.deepEqual(M.viewFor(s,seat).gossip,expected);
    const copy=JSON.parse(JSON.stringify(s));
    assert.deepEqual(pub(copy).gossip,expected);
    delete copy.affair; // Previous chip sales saves retain their one-off chats.
    assert.equal(pub(copy).gossip,undefined);
    assert.equal(s.launches,i);
    if (i<5) act(s,0,'cont');
  }
  assert.equal(s.winner,'eng');
}
console.log('Affair rotation, timing, public views and saved-game checks passed');

// Saved games from the previous After Hours edition can still finish a receipt vote.
const s = M.newGame(names,45);
s.night={date:0,ex:1,story:0,feed:[],receipt:null};
const {date,ex}=s.night;
names.forEach((_,i)=>act(s,i,'seen'));
assert.equal(pub(s).night.feed.length,1);
assert.equal(pub(s).night.date,undefined);
assert.equal(pub(s).night.ex,undefined);
assert.equal(M.viewFor(s,date).me.tie,'date');
assert.equal(M.viewFor(s,ex).me.tie,'ex');
act(s,s.lead,'nominate',M.partnerChoices(s)[0]);
names.forEach((_,i)=>act(s,i,'vote',true));
act(s,0,'cont');
s.mail.clerks.forEach(i=>act(s,i,'mailSeen'));
s.hand.four=['C','L','L','L'];
act(s,s.lead,'give',[0,1]);
act(s,s.lead,'play',0);
act(s,s.partner,'play',0);
act(s,0,'cont');
act(s,s.lead,'stmt','CC');
act(s,s.partner,'stmt','CL');
assert.equal(s.phase,'receipt');
assert.ok(pub(s).ship.cards);
assert.equal(M.viewFor(s,ex).me.copy,'CL');
assert.equal(M.viewFor(s,date).me.copy,undefined);
assert.equal(pub(s).night.receipt.files,undefined);
assert.ok(M.act(s,0,'release','false'));
const others = M.alive(s).filter(i=>i!==date);
for (const yes of [4,5]) {
  const game=JSON.parse(JSON.stringify(s));
  act(game,date,'release',false);
  assert.ok(M.act(game,date,'release',true));
  others.forEach((i,k)=>act(game,i,'release',k<yes));
  const v=pub(game).night;
  assert.equal(game.phase,'inquiry');
  assert.equal(v.receipt.open,yes===5); // 4 vs (1+3) is a tie
  assert.equal(v.receipt.files,yes===5?'CL':undefined);
  assert.equal(v.date,yes===5?date:undefined);
  assert.equal(v.receipt.ballots,undefined);
  assert.equal(v.ex,undefined);
}
const left = others.find(i=>s.players[i].role!=='fixer');
M.alive(s).filter(i=>i!==left).forEach(i=>act(s,i,'release',true));
act(s,0,'remove',left);
assert.equal(s.phase,'inquiry');
console.log('Legacy After Hours save checks passed');

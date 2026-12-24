// Secret votes, resting after an order, and the Spies' target by table size.
const assert = require('node:assert/strict');
const M = require('../src/engine');
const names = n => Array.from({length:n},(_,i)=>'P'+i);
const ok = (s,i,a,v) => assert.equal(M.act(s,i,a,v),null,a);
const all = (s,a,v) => M.alive(s).forEach(i=>ok(s,i,a,typeof v==='function'?v(i):v));
for (const n of [5,6,7,8,9,10]) for (let seed=1; seed<=40; seed++) {
  const s = M.newGame(names(n),seed,{starter:true});
  all(s,'seen');
  let step=0;
  while (s.phase!=='over') {
    assert.ok(++step<500);
    for (const seat of [-1,...M.alive(s)]) {
      const v=M.viewFor(s,seat);
      assert.equal(v.spyWin,M.SPY_WIN[n]);
      assert.ok(v.ballots.every(b=>!Object.keys(b.votes).length && b.backs+b.blocks===n),'ballot names leaked');
      assert.ok(!v.voteShown || !Object.keys(v.voteShown.votes).length);
      assert.ok(!v.inqShown || !Object.keys(v.inqShown.votes).length);
      assert.ok(!v.log.some(l=>/Back:|Block:/.test(l)),'log names leaked');
    }
    if (s.phase==='nominate') {
      const c=M.partnerChoices(s), last=s.projects.at(-1);
      assert.ok(c.length);
      if (last && c.some(i=>[last.lead,last.partner].includes(i))) {
        // only a depleted table may skip the rest: everyone else is suspended or would repeat the runoff pair
        const free=M.alive(s).filter(i=>i!==s.lead && ![last.lead,last.partner].includes(i) && !(s.susp[i]!=null && s.nom<s.susp[i]) && !(s.alternative?.includes(s.lead) && s.alternative.includes(i)));
        assert.equal(free.length,0);
      }
      ok(s,s.lead,'nominate',c[(seed+step)%c.length]);
      if (s.alternative) assert.notDeepEqual([s.lead,s.partner].sort(),s.alternative.slice().sort());
    } else if (s.phase==='vote') all(s,'vote',i=>(i*7+seed+step)%3>0);
    else if (s.phase==='play') for (const i of [s.lead,s.partner]) ok(s,i,'play',Number(s.players[i].role==='mole' && (seed+step)%2));
    else if (s.phase==='inquiry') all(s,'inq',seed%2?'partner':'lead');
    else ok(s,0,'cont');
  }
  assert.equal(s.winner,s.leaks===M.SPY_WIN[n]?'spy':'eng');
  assert.equal(s.winner==='eng',s.launches===5);
  const v=M.viewFor(s,-1);
  assert.ok(v.ballots.every(b=>Object.keys(b.votes).length===n),'names come out at the end');
}
{ // a match saved before 3.1 finishes under its old rules
  const s=M.newGame(names(6),3,{starter:true});
  delete s.spyWin; delete s.rest; delete s.secretVotes;
  all(s,'seen'); ok(s,s.lead,'nominate',M.partnerChoices(s)[0]); all(s,'vote',true);
  assert.equal(Object.keys(M.viewFor(s,-1).voteShown.votes).length,6);
  assert.equal(M.viewFor(s,-1).spyWin,5);
}
console.log('Secret votes, rests and Spy targets passed');

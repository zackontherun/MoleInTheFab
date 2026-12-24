// Deterministic Starter invariants. Run with node test/starter.js.
const assert = require('node:assert/strict');
const M = require('../src/engine');
const game = () => M.newGame(['A','B','C','D','E','F'], 89, { starter: true });
const act = (s, seat, a, arg) => assert.equal(M.act(s,seat,a,arg), null, a);
const everyone = (s, a, arg) => M.alive(s).forEach(i => act(s,i,a,arg));
const begin = (s, lead, partner) => {
  s.lead = lead;
  everyone(s, 'seen');
  act(s,lead,'nominate',partner);
  everyone(s, 'vote', true);
  act(s,0,'cont');
  assert.equal(s.phase,'play');
};
const who = (s, role) => M.alive(s).filter(i => s.players[i].role === role);
for (const role1 of ['eng','mole']) for (const role2 of ['eng','mole']) {
  for (const a of [0,1]) for (const b of [0,1]) {
    if ((role1 === 'eng' && a) || (role2 === 'eng' && b)) continue;
    const s = game();
    const l = who(s,role1)[0], p = who(s,role2).find(i => i !== l);
    begin(s,l,p);
    assert.equal(s.hand,null);
    assert.equal(who(s,'fixer').length,0);
    const observer = M.alive(s).find(i => i !== l && i !== p);
    assert.ok(M.act(s,observer,'play',0));
    if (role1 === 'eng') assert.ok(M.act(s,l,'play',1));
    assert.ok(M.act(s,l,'play',-1));
    act(s,l,'play',a);
    assert.ok(M.act(s,l,'play',a));
    assert.equal(M.viewFor(s,p).me.played,undefined);
    assert.equal(M.viewFor(s,observer).me.played,undefined);
    act(s,p,'play',b);
    const leak = a || b;
    assert.equal(s.leaks,leak);
    assert.equal(s.launches,1-leak);
    assert.equal(s.phase,'result');
    for (const i of [-1,l,p,observer]) {
      const v = M.viewFor(s,i);
      assert.deepEqual(v.ship,{lead:l,partner:p,kind:leak?'leak':'clean'});
      assert.equal(v.projects[0].saboteurs,undefined);
      assert.ok(v.players.every(x => x.role === null));
    }
    act(s,0,'cont');
    if (leak) {
      assert.equal(s.phase,'inquiry');
      everyone(s,'inq','partner');
      act(s,0,'cont');
      for (let round=2;round<=3;round++) {
        assert.equal(s.nom,round);
        assert.notEqual(s.lead,p);
        assert.ok(!M.partnerChoices(s).includes(p));
        act(s,s.lead,'nominate',M.partnerChoices(s)[0]);
        everyone(s,'vote',false);
        act(s,0,'cont');
      }
      assert.ok(!M.viewFor(s,-1).players[p].susp);
    }
    assert.equal(s.phase,'nominate');
    assert.equal(s.grid,0);
  }
}
{
  const s = game();
  delete s.runoff; // Legacy saves keep unlimited rejection rounds.
  everyone(s,'seen');
  for (let n=0;n<10;n++) {
    act(s,s.lead,'nominate',M.partnerChoices(s)[0]);
    everyone(s,'vote',false);
    act(s,0,'cont');
    assert.equal(s.launches+s.leaks,0);
    assert.equal(s.grid,0);
  }
}
for (const choice of [0,1]) {
  const s=game();
  const [a,b]=who(s,'mole');
  begin(s,a,b);
  if (choice) s.leaks=4; else s.launches=M.LOYAL_WIN[6]-1;
  act(s,a,'play',choice); act(s,b,'play',choice);
  const v=M.viewFor(s,-1);
  assert.equal(v.winner,choice?'spy':'eng');
  assert.deepEqual(v.projects[0].saboteurs,choice?[a,b]:[]);
}
console.log('Starter checks passed');

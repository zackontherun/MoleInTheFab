// node build.js && node test/party.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../src/engine');
const names = ['A','B','C','D','E','F'];
const act = (s,i,a,v) => assert.equal(M.act(s,i,a,v),null,a);
const view = s => M.viewFor(s,-1);
const setup = () => {
  const s = M.newGame(names,912,{afterHours:true});
  M.alive(s).forEach(i => act(s,i,'seen'));
  for (let attempt=0;attempt<2;attempt++) {
    act(s,s.lead,'nominate',M.partnerChoices(s)[0]);
    M.alive(s).forEach(i => act(s,i,'vote',false));
    act(s,0,'cont');
  }
  return s;
};
for (const yes of [0,3,4]) {
  const s = setup();
  const previous = [s.ballots[1].lead,s.ballots[1].partner];
  assert.deepEqual(view(s).alternative,previous);
  const leader=s.lead;
  act(s,leader,'nominate',M.partnerChoices(s)[0]);
  const next = [s.lead,s.partner];
  assert.notDeepEqual(next.slice().sort(),previous.slice().sort());
  for (let i=0;i<6;i++) {
    assert.equal(view(s).ballots.length,2);
    assert.equal(view(s).voteShown,null);
    act(s,i,'vote',i<yes);
  }
  assert.equal(s.voteShown.ok,true);
  assert.equal(s.voteShown.backs,Math.max(yes,6-yes));
  assert.deepEqual([s.lead,s.partner],yes<3?previous:next);
  assert.equal(view(s).ballots[2].final,true);
  act(s,0,'cont');
  assert.equal(s.phase,'play');
  act(s,s.lead,'play',0);
  assert.equal(view(s).players[s.lead].role,null);
  assert.equal(view(s).projects.length,0);
  act(s,s.partner,'play',0);
  assert.equal(view(s).projects[0].saboteurs,undefined);
  act(s,0,'cont');
  assert.equal(s.phase,'nominate');
  assert.equal(s.lead,(leader+1)%6);
  assert.equal(s.blocks,0);
  assert.equal(view(s).alternative,undefined);
  assert.equal(s.launches,1);
}
{
  const s=setup();
  const toRemove=s.alternative.find(i=>i!==s.lead);
  act(s,0,'remove',toRemove);
  assert.equal(s.alternative,undefined);
  assert.ok(!M.partnerChoices(s).includes(toRemove));
}
const read=f=>fs.readFileSync(path.join(__dirname,'..',f));
const html=read('index.html').toString();
assert.ok(html.includes(read('src/staff.webp').toString('base64')));
assert.ok(html.includes('<title>Internal Affairs</title>') && !html.includes('/*STAFF*/'));
assert.ok(!html.includes(read('src/office-logo.webp').toString('base64')));
assert.equal((html.match(/data:font\/woff;base64,/g)||[]).length,4);
assert.ok(html.includes('Hensen Juang') && html.includes('Mrs Juang'));
assert.equal(JSON.parse(read('cast.json')).cast.length,12);
assert.ok(html.includes("const APP_VER = '"+JSON.parse(read('version.json')).v+"'"));
console.log('Runoffs, vote privacy, departures, artwork and version passed.');


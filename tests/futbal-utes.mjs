import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
import {feedFromPack} from '../futbal/otazky/kos-format.mjs';
import {ownTeam,pickPlan,roster} from '../futbal/hraci-v3.mjs';
import {prepareFeed,createMatch,dispatch,saveMatch,restoreMatch,formationFor} from '../futbal/jadro/jadro-zapasu.mjs';
import {coach} from '../futbal/trener.mjs';
import {lateralShot} from '../futbal/pohyb.mjs';

for(const d of [1,-1])for(const x of [4,14.5,17.9])for(const z of [-10.9,0,10.9]){
  const from=[d*x,z];
  for(const target of [-2.1,-1.04,1.04,2.1]){
    assert.equal(lateralShot(from,d,target,d*x),z);
    for(const plane of [19,19.1,20.38])
      assert.ok(Math.abs(lateralShot(from,d,target,d*plane)-target)<1e-8);
  }
}

for(const lang of ['sk','en','de','ru','ja','hi','zh-Hans']){
  assert.ok(Object.values(coach(lang)).every(x=>x.trim().length));
}
const loader=createGarageLoader(path=>readFile(new URL('../hra/garaz-kos/'+path,import.meta.url)));
const bank=await loader.prepare({jazyk:'sk',jazykRozhrania:'sk',zvolenyJazyk:true,rocnik:7});
const rosterList=roster([]);
const home=ownTeam(rosterList,'2-1-1',pickPlan(rosterList,'2-1-1'),'blue');
const away={kit:'white',on:home.on.map((p,i)=>({...p,id:'away-'+i})),bench:[]};
const counts={own:0,attack:0,penalty:0,substitution:0,legacy:0};
for(let i=1;i<=200;i++){
  const seed=Math.imul(i,2654435761)>>>0;
  const feed=feedFromPack(chooseQuestionPack(bank,seed),prepareFeed);
  let s=createMatch({roundId:'test',seed,grade:7,locale:'sk',stadiumLevel:1+(i-1)%5,home,away},feed);
  function run(from,type,props={}){
    const cmd={roundId:from.roundId,revision:from.revision,promptId:from.pending?.id,type,...props};
    const update=dispatch(from,cmd,feed);
    assert.equal(update.reason,null);
    assert.equal(dispatch(update.state,cmd,feed).reason,'stale-command');
    if(type!=='advance'){
      assert.equal(update.state.elapsedMs,from.elapsedMs);
      assert.deepEqual(update.state.fatigue,from.fatigue);
    }
    return update.state;
  }
  function finish(q,correct){
    const index=(q.pending.question.correctIndex+(correct?0:1))%4;
    return run(run(q,'answer',{index}),'continue');
  }
  while(s.phase!=='finished'){
    s=run(s,'advance',{ms:120000});
    if(s.phase==='finished')break;
    const p=s.pending;
    assert.equal(dispatch(s,{roundId:s.roundId,revision:s.revision,type:'advance',ms:1000},feed).reason,'clock-paused-or-invalid');
    const old=restoreMatch(saveMatch(s),feed);
    assert.deepEqual(old,s);
    if(p.kind==='penalty'){
      counts.penalty++;
      const yes=finish(s,true),no=finish(s,false);
      assert.deepEqual(yes.score,{home:s.score.home+1,away:s.score.away});
      assert.deepEqual(no.score,s.score);
      assert.equal(no.events.at(-1).type,'save');
      s=i%2?yes:no;continue;
    }
    const ids=p.options.map(o=>o.id),own=s.ball.x<0;
    if(p.kind==='freeKick'){
      counts[own?'own':'attack']++;
      assert.deepEqual(ids,own?['short','long']:['shot','cross']);
      if(own&&counts.legacy===0){
        // A pre-upgrade own-half restart may already have promised a shot or cross.
        const legacy=structuredClone(s);
        legacy.pending.options=[{id:'shot'},{id:'cross'}];
        for(const option of ['shot','cross']){
          const q=run(restoreMatch(saveMatch(legacy),feed),'choose',{option});
          assert.deepEqual(q.pending.question,p.question);
          const done=finish(restoreMatch(saveMatch(q),feed),true);
          assert.equal(done.events[0].method,option==='shot'?'freeKick':option);
          counts.legacy++;
        }
      }
    }else{counts.substitution++;assert.equal(p.kind,'substitution');}
    let next;
    for(const option of ids){
      const q=run(s,'choose',{option});
      assert.deepEqual(q.pending.question,p.question);
      const yes=finish(q,true),no=finish(q,false);
      assert.equal(no.score.away,s.score.away);
      if(p.kind==='freeKick'){
        for(const outcome of [yes,no]){
          const event=outcome.events[0];
          assert.equal(event.method,option==='shot'?'freeKick':option);
          if(own){
            assert.equal(event.type,'pass');
            const dx=event.to[0]-event.from[0];
            assert.ok(option==='short'?dx>=3&&dx<=4.5:dx>=8&&dx<=12);
            assert.deepEqual(outcome.score,s.score);
          }
        }
        if(own)assert.equal(yes.events[0].completed,true);
      }else{
        assert.equal(formationFor(yes.teams.home.on),p.options.find(o=>o.id===option).shape);
        assert.equal(yes.teams.home.on.length,5);
        assert.deepEqual(no.teams,s.teams);
      }
      if(!next)next=i%3?yes:no;
    }
    s=next;
  }
  assert.equal(s.elapsedMs,120000);assert.equal(s.half,2);
}
assert.ok(Object.values(counts).every(v=>v>0));
// Track match-level tactical stats cleanly (without counting alternate probe branches in prompt totals)
const tactics={passes:0,completed:0,defenderOpenPlayShots:0,defenderOppHalfHolds:0,prompts:0,minPrompts:Infinity};
for(let i=1;i<=200;i++){
  const seed=Math.imul(i,2654435761)>>>0;
  const feed=feedFromPack(chooseQuestionPack(bank,seed),prepareFeed);
  let s=createMatch({roundId:'tactic',seed,grade:7,locale:'sk',stadiumLevel:1+(i-1)%5,home,away},feed);
  let mp=0;
  while(s.phase!=='finished'){
    const cmd=s.phase==='play'?{type:'advance',ms:1000}
      :s.phase==='choice'?{type:'choose',option:s.pending.options[0].id}
      :s.phase==='question'?{type:'answer',index:s.pending.question.correctIndex}
      :{type:'continue'};
    const u=dispatch(s,{roundId:s.roundId,revision:s.revision,promptId:s.pending?.id,...cmd},feed);
    assert.equal(u.reason,null);
    for(const e of u.events){
      if(e.type==='pass'){tactics.passes++;if(e.completed)tactics.completed++;}
      if(e.type==='shot'&&e.method==='openPlay'&&e.side==='home'&&u.state.teams.home.on.find(p=>p.id===e.shooter)?.role==='defense')tactics.defenderOpenPlayShots++;
      if(e.type==='prompt'){tactics.prompts++;mp++;}
    }
    if(cmd.type==='advance'&&u.state.phase==='play'&&u.state.ball.side==='home'&&u.state.ball.holder&&u.state.ball.x>0){
      if(u.state.teams.home.on.find(p=>p.id===u.state.ball.holder)?.role==='defense')tactics.defenderOppHalfHolds++;
    }
    s=u.state;
  }
  tactics.minPrompts=Math.min(tactics.minPrompts,mp);
}
const passPct=tactics.completed/tactics.passes, avgPrompts=tactics.prompts/200;
assert.equal(tactics.defenderOpenPlayShots,0,`defender shots: ${tactics.defenderOpenPlayShots}`);
assert.equal(tactics.defenderOppHalfHolds,0,`defender opp half holds: ${tactics.defenderOppHalfHolds}`);
assert.ok(passPct>=0.72,`pass completion ${passPct}`);
assert.ok(avgPrompts>=6.5,`avg prompts ${avgPrompts}`);
assert.ok(tactics.minPrompts>=2,`min prompts ${tactics.minPrompts}`);
console.log('PASS 200 matches, all restart branches, original questions, substitutes and legacy choices',counts,{passPct:(passPct*100).toFixed(1)+'%',avgPrompts:avgPrompts.toFixed(2),minPrompts:tactics.minPrompts,defenderOpenPlayShots:tactics.defenderOpenPlayShots,defenderOppHalfHolds:tactics.defenderOppHalfHolds});

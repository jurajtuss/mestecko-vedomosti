"use strict";
const RaceK3=(()=>{
  // Values are integral tenths of a model second, not physics/meters or time spent reading.
  const parts=[
    {name:"Od štartu po spodnom páse",kind:"Rovnejší úsek",t:114,boost:13},
    {name:"Pravá vnútorná esovitá zákruta",kind:"Tesnejšia zákruta",t:120,boost:2},
    {name:"Okolo pravého konca",kind:"Široká zákruta",t:127,boost:8},
    {name:"Horným širokým oblúkom doľava",kind:"Široká zákruta",t:116,boost:2},
    {name:"Rovnejší horný pás",kind:"Rovnejší úsek",t:108,boost:23},
    {name:"Ľavá strana vonkajšieho oblúka",kind:"Široká zákruta",t:135,boost:8},
    {name:"Krajný ľavý ohyb",kind:"Tesnejšia zákruta",t:119,boost:3},
    {name:"Tesnejší vnútorný oblúk",kind:"Tesnejšia zákruta",t:132,boost:2},
    {name:"Dolný ľavý ohyb",kind:"Široká zákruta",t:126,boost:4},
    {name:"Rovnejší dojazd do cieľa",kind:"Rovnejší úsek",t:103,boost:27},
  ];
  const delta=44;
  const savings=[0,4,8,12,52,107];
  const stageOffset=(i,stage)=>Math.floor((i+1)*savings[stage]/10)-Math.floor(i*savings[stage]/10);
  const time=(i,correct,stage,use)=>parts[i].t+(correct?-delta:delta)-stageOffset(i,stage)-(use?parts[i].boost:0);
  function optimal(vector) {
    const memo=new Map();
    function f(i,old){
      if(i===parts.length)return {gain:0,turns:[]};
      const key=i+':'+Number(old);
      if(memo.has(key))return memo.get(key);
      const full=old||vector[i];
      const saved=f(i+1,full), used=full?f(i+1,false):null;
      const result=used&&used.gain+parts[i].boost>=saved.gain?
        {gain:used.gain+parts[i].boost,turns:[true,...used.turns]}:
        {gain:saved.gain,turns:[false,...saved.turns]};
      memo.set(key,result);
      return result;
    }
    return f(0,false);
  }
  const vector=text=>[...text].map(x=>x==="1");
  function sum(answers,stage,decisions){
    let charge=false,total=0;
    for(let i=0;i<parts.length;i++){
      charge=charge||answers[i];
      const spend=charge&&decisions[i];if(spend)charge=false;
      total+=time(i,answers[i],stage,spend);
    }
    return total;
  }
  const profiles=[
    {id:"a",name:"Ružový súper",correct:7,key:"1101011101",color:"#a84466"},
    {id:"b",name:"Modrý súper",correct:6,key:"1101011010",color:"#315d97"},
    {id:"c",name:"Oranžový súper",correct:5,key:"1010101010",color:"#a45113"}
  ].map(p=>{
    const yes=vector(p.key);return {...p,yes,nitro:optimal(yes).turns};
  });
  const rivals=profiles.map(p=>sum(p.yes,0,p.nitro));
  function rank(times,idx){return 1+times.filter(t=>t<times[idx]).length;}
  return {parts,delta,savings,time,optimal,vector,sum,profiles,rivals,rank};
})();
if(typeof module==="object")module.exports=RaceK3;

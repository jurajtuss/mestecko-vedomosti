"use strict";

// Profiles share one history. Opening a catalogue, building a pack or shuffling
// options never consumes anything. Only a visible question has a display token.
globalThis.MestoHistoria ??= (() => {
  const valid = x => Number.isSafeInteger(x) && x >= 0;
  const object = x => x && typeof x === "object" && !Array.isArray(x);
  function history(p) {
    const h = p?.historiaOtazok;
    if (valid(h?.n) && object(h.ids) && object(h.text) && Array.isArray(h.tail) &&
        h.tail.every(e=>object(e)&&typeof e.id==="string")) return h;
    const init = {n:0, ids:{}, text:{}, tail:[]};
    // Only answered IDs are known for old saves. Never import an old deck as seen.
    for (const rec of [p?.matematika,...Object.values(p?.ucivo || {})]) {
      if (!Array.isArray(rec?.nedavne)) continue;
      for (const id of rec.nedavne.slice(-20)) if (typeof id==="string") {
        init.ids["/"+id]=[1,++init.n];
      }
    }
    return init;
  }
  function family(q) {
    if (q.family) return q.family;
    if (q.tema) return q.tema;
    const id=q.idOtazky || q.id;
    // Sport snapshots carry the stable source ID, but not the city atlas.
    const wave=/\/atlas-v1\/g[3-9]\/b-([a-z]+)[3-9]-([a-z]+)-\d\d$/.exec(id);
    if(wave)return 'b-'+wave[1]+'-'+wave[2];
    const extra=/^(prirodoveda|logika-nove)\/atlas-v1\/g[1-4]\/a2-([a-z-]+)-\d/.exec(id);
    if(extra)return extra[1]==='prirodoveda'?'science-'+extra[2]:extra[2];
    if (typeof MestoUcivo !== "undefined" && /^logika[-/]/.test(id)) {
      const f=MestoUcivo.logicFamily(id);
      return f==="pattern"?"series":f==="sets"?"conditions":f;
    }
    return "";
  }
  // Case can be the object of a spelling exercise. Keep it, as well as exponents.
  function wording(q) {
    let v=(q.texty?.sk || q.prompt || q.q?.prompt || "").normalize("NFC").trim().replace(/\s+/gu," ");
    if (!v) return "";
    if (/^mat-/.test(q.idOtazky || q.id)) {
      v=v.replace(/[−–]/g,"-").replace(/[·⋅]/g,"×").replace(/:/g,"÷").replace(/(\d),(\d)/g,"$1.$2");
      const pair=/^(\d+(?:\.\d+)?)\s*([+×])\s*(\d+(?:\.\d+)?)\s*=\s*\?$/.exec(v);
      if (pair) v=[pair[1],pair[3]].sort().join(pair[2])+"=?";
    }
    // A compact secondary key for equivalent prompts with different source IDs.
    let a=2166136261,b=5381;
    for (const c of v) {a=Math.imul(a^c.codePointAt(0),16777619);b=Math.imul(b,33)^c.codePointAt(0);}
    return (a>>>0).toString(36)+"."+(b>>>0).toString(36);
  }
  const key = q => q.idOtazky || q.sourceId || q.id;
  function usage(q,h){
    const a=h?.ids?.["/"+key(q)], b=h?.text?.[wording(q)];
    const last=Math.max(a?.[1]||0,b?.[1]||0);
    return {count:Math.max(a?.[0]||0,b?.[0]||0),age:last?h.n+1-last:Infinity};
  }
  function recorded(h,id,token){
    return h?.tokens?.["/"+id]===token || h?.tail?.some(x=>x.token===token && x.id===id);
  }
  function record(p,q,token,mode) {
    const id=key(q), h=history(p);
    if (!id || !token || recorded(h,id,token)) return false;
    const word=wording(q), n=h.n+1;
    const ids={...h.ids}, text={...h.text};
    const bump=(index,k)=>{const count=index[k]?.[0];index[k]=[valid(count)?count+1:1,n];};
    bump(ids,"/"+id);
    if (word) bump(text,word);
    const tail=h.tail.slice(-39);
    const subject=q.subject||q.skolskyPredmet||null;
    tail.push({id,token,mode,subject,family:family(q),word,reason:q.navrat || "",...(q.vynimka?{exception:q.vynimka}:{})});
    // Retain the last receipt even if the player leaves a question open
    // and spends more than forty turns in another activity.
    const tokens={...h.tokens,["/"+id]:token};
    const math={...h.math};
    if(q.skolskyPredmet==="matematika" && ["otazka","bonus","skuska"].includes(mode))
      math[mode]={token,id};
    let mini=h.mini;
    if(subject && q.round){
      const remaining=mini?.key===q.round.key?mini.remaining:[];
      const pool=remaining?.includes(subject)?remaining:q.round.subjects;
      mini={key:q.round.key,remaining:pool.filter(id=>id!==subject)};
    }
    // An abandoned construction prompt is not a completed turn. The regular
    // transaction commits its own subject only once the answer is accepted.
    if(subject&&p.mix&&!["regular","bonus","exam","trening"].includes(mode))p.mix.last=subject;
    p.historiaOtazok={n,ids,text,tail,tokens,math,...(mini?{mini}:{})};
    return true;
  }
  // Shuffle ties among the least-used cards. A change of building, level, mode,
  // or language cannot discard a seen ID. A genuinely new card always leads.
  function order(items,h,random=Math.random,bonus=false) {
    if (!items.length) return [];
    const recent=h?.tail || [];
    const gap=Math.min(20,Math.max(2,Math.floor(items.length/2)),items.length-1);
    const rows=items.map(q=>{
      const f=family(q), {age,count}=usage(q,h);
      const previous=f?recent.findLastIndex(e=>e.family===f):-1;
      const spacing=previous===-1?3:Math.min(3,recent.length-previous);
      return {q,f,count,idCount:h?.ids?.["/"+key(q)]?.[0]||0,age,spacing,rand:random(),rank:age<=gap?2:count?1:0};
    });
    const load=new Map();
    for(const row of rows) if(row.f){
      const k=row.count+"/"+row.f;
      load.set(k,(load.get(k)||0)+1);
    }
    // Untagged legacy science cards participate from the first draw too.
    const mixed=rows.some(r=>!r.f);
    const size=r=>mixed&&/^(?:science-|b-)/.test(r.f)?0:load.get(r.count+"/"+r.f)||0;
    // At equal exposure an unused mirror ID (e.g. 3+2 after 2+3) is
    // less valuable than a change of topic. Preserve bonus and mixed decks.
    const varyMath = !bonus && items.every(q=>key(q)?.startsWith('mat-'));
    rows.sort((a,b)=>a.rank-b.rank || (a.rank===2?b.age-a.age:0) ||
      a.count-b.count || (varyMath ? b.spacing-a.spacing : 0) || a.idCount-b.idCount || (bonus?(a.q.narocnost||1)-(b.q.narocnost||1):0) ||
      b.spacing-a.spacing || size(b)-size(a) || a.rand-b.rand);
    return rows.map(row=>row.q);
  }
  // Keep the existing subject mix and the complete reserve. Small subjects
  // (notably short racing prompts) must not force a repeat at a mode boundary.
  function sportPool(rows,h,needed,minSubjects) {
    if(!h?.n)return rows;
    const safe=rows.filter(q=>usage(q,h).age>2);
    return safe.length>=needed && new Set(safe.map(q=>q.subject)).size>=minSubjects ? safe : rows;
  }
  // Deal from the least-used subjects' cards first. Require the minimum mix
  // only when the remaining places would otherwise make the pack invalid.
  function deal(groups,h,target,mix,shuffle,last=h?.tail?.at(-1)?.subject) {
    const picked=[],subjects=new Set(),weights=new Map();
    const priority=q=>{
      if(!weights.has(q)){
        const u=usage(q,h);
        weights.set(q,u.age<=2?Number.MAX_SAFE_INTEGER:u.count);
      }
      return weights.get(q);
    };
    while(picked.length<target){
      const available=groups.filter(g=>g.length);
      if(!available.length)return null;
      const need=()=>target-picked.length<=mix-subjects.size;
      const valid=g=>!need()||!subjects.has(g.at(-1).subject);
      const best=Math.min(...available.filter(valid).map(g=>priority(g.at(-1))));
      if(best===Infinity)return null;
      const tier=shuffle(available.filter(g=>priority(g.at(-1))===best));
      const previous=picked.at(-1)?.subject??last;
      const first=tier.findIndex(g=>g.at(-1).subject!==previous);
      if(first===-1){
        const alternatives=available.filter(g=>valid(g)&&g.at(-1).subject!==previous);
        if(alternatives.length)tier.unshift(alternatives.sort((a,b)=>priority(a.at(-1))-priority(b.at(-1)))[0]);
      }
      if(first>0)[tier[0],tier[first]]=[tier[first],tier[0]];
      for(const group of tier){
        if(!valid(group))continue;
        const q=group.pop();
        picked.push(q);subjects.add(q.subject);
        if(picked.length===target)break;
      }
    }
    return picked;
  }
  // Defer all persistent UI updates to the city's existing revision-checked writer.
  let writer=null;
  async function observe(q,token,mode,item=null,node=null) {
    if(typeof document!=="undefined"&&document.hidden){
      await new Promise(resolve=>{
        const show=()=>{if(!document.hidden){document.removeEventListener("visibilitychange",show);resolve();}};
        document.addEventListener("visibilitychange",show);
      });
      if(!node?.isConnected || !node.getClientRects().length || node.closest("dialog:not([open])"))return false;
    }
    return writer?.(q,token,mode,item);
  }
  return Object.freeze({history,record,recorded,usage,sportPool,deal,order,wording,family,observe,bind(fn){writer=fn;}});
})();

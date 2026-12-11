"use strict";

const FactoryWorkshop = (() => {
  const R=FactoryRules;
  const icons={source:"📦",sourceB:"📦",exit:"▤",power:"⚡",belt:"➜",wire:"ϟ",mix:"◉",pour:"▼",cool:"❄",wrap:"▧",cut:"✂",sew:"✣",fill:"◒",check:"✓",finish:"✤",bow:"⋈",frame:"△",paint:"◐",wheel:"◎",pump:"↥",joinBike:"⚙",rollers:"◉",body:"▣",chip:"▦",joinBot:"⚙",charge:"ϟ",track:"⚑"};
  const goods={F1:"🍫",F2:"🧸",F3:"🚲",F4:"🤖"};
  function inputName(id,k){
    if(k!=="source" && k!=="sourceB")return k;
    return ({F3:{source:"rawFrame",sourceB:"rawWheel"},F4:{source:"rawBody",sourceB:"rawChip"}})[id]?.[k] || k;
  }
  const inputIcons={rawFrame:"△",rawWheel:"◎",rawBody:"▣",rawChip:"▦"};
  const arrows=["→","↓","←","↑"];
  const plans={
    F1:[["mix","pour","cool","wrap"]], F2:[["cut","sew","fill","check","finish","bow"]],
    F3:[["frame","paint"],["wheel","pump"],["joinBike","rollers"]],
    F4:[["body"],["chip"],["joinBot","charge","track"]]
  };
  let read=()=>null,write,current=null,crate=null,crateInset=36;
  const locale=()=>kodRozhrania(read()?.nastavenia || {});
  const t=k=>FactoryText.get(locale(),k);
  const number=n=>n.toLocaleString(locale(),{maximumFractionDigits:2});
  const confKey=s=>{const c=MestoPredmety.settings(s);return [c.jazyk,kodRozhrania(c),c.rocnik].join("/");};
  const get=s=>R.state(read().priebeh,s.id);
  function node(tag,cls,content){
    const e=document.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e;
  }
  function button(key,callback,cls,caption){
    const b=node("button",cls,caption??t(key));
    b.type="button";b.dataset.action=key;b.onclick=callback;return b;
  }
  function activeIds(){
    const p=read()?.priebeh;
    return p?R.ids.filter(id=>p.tovarne3d?.[id]?.active):[];
  }
  function mapTitle(id){
    const p=read()?.priebeh;
    if(!p)return t(id);
    const level=R.level(p,id);
    return [t(id),"L"+level,p.tovarne3d?.[id]?.active?
      goods[id]+" "+t("stock")+" "+number(R.coins(p,id,Date.now()))+"/"+number(24*R.rate(id,level)/4):t("open")].join(" · ");
  }
  function placeCrate(g){
    if(!crate || crate.hidden || !g || !g.s)return;
    const anchor=window.MESTO_DATA.objects.F1.anchor;
    const x=(anchor[0]-g.x)*g.s+g.cw/2,y=(anchor[1]-g.y)*g.s+g.ch/2;
    crate.style.left=Math.max(crateInset,Math.min(g.cw-crateInset,x))+"px";
    crate.style.top=Math.max(64,Math.min(g.ch-84,y-30*g.s))+"px";
  }
  function refreshMap(){
    const s=read();
    if(!s || !crate)return;
    const now=Date.now(),p=s.priebeh;
    const total=activeIds().reduce((a,id)=>a+R.coins(p,id,now),0);
    crate.hidden=!total || document.body.dataset.pohlad!=="hra";
    if(total){
      crate.textContent="📦 +"+number(total)+" 🪙";crate.title=crate.ariaLabel=t("send")+" · "+t("coins")+" +"+number(total);
      if(!crate.hidden)crateInset=crate.offsetWidth/2+3;
      placeCrate(window.aktivnyOstrov?.geometry());
    }
    if(current){
      if(!R.available(p,current.id) || current.cfg!==confKey(s)){current.dialog.close();return;}
      if(current.rev!==get(current).rev && !current.playing)render(current);
      else{
        stats(current);
        if(!current.playing)drawScene(current,get(current));
      }
    }
  }
  function bind(r,w){
    read=r;write=w;crate=document.getElementById("tovarne-naklad");
    crate.onclick=async()=>{if(crate.disabled)return;crate.disabled=true;
      try{await write(s=>R.collect(s.priebeh,Date.now()));}finally{crate.disabled=false;refreshMap();}
    };
    setInterval(refreshMap,15000);
  }
  async function change(s,action){
    const rev=s.rev;
    const ok=await write(latest=>{
      const p=latest.priebeh,f=R.state(p,s.id);
      if(!R.available(p,s.id)||confKey(latest)!==s.cfg||f.rev!==rev||!action(f,p,latest))return null;
      f.rev++;(p.tovarne3d ||= {})[s.id]=f;return p;
    });
    if(current===s)render(s);
    return ok;
  }
  function stats(s){
    const p=read().priebeh,f=get(s),l=R.level(p,s.id),rate=R.rate(s.id,l)/4;
    s.host.dataset.level=l;
    s.stats.textContent="L"+l+"  ·  "+t("stock")+" "+number(R.coins(p,s.id,Date.now()))+"/"+number(rate*24)+"  ·  "+t("rate")+" "+number(f.active?rate:0);
  }
  function status(s,text){s.status.textContent=text;}
  function drawScene(s,f,force=false){
    if(!s.scene || s.usePlan)return;
    const night=MestoCas.here().night,l=Number(s.host.dataset.level);
    const stock=R.stockAt(f,s.id,l,Date.now());
    const pile=Math.ceil(stock/(24*3600000*R.rate(s.id,l))*5);
    const signature=[f.rev,s.selected,s.error?.pos,l,Math.round(night*25),pile].join("/");
    if(force || s.sceneKey!==signature){
      s.scene.show(f,s.selected,s.error,night);
      s.sceneKey=signature;
    }
  }
  function render(s){
    const f=get(s);s.rev=f.rev;stats(s);
    s.tools.replaceChildren();
    s.unlock.hidden=f.groups>=R.recipes[s.id].length-1;
    s.unlock.disabled=s.playing;
    if(!s.unlock.hidden)s.unlock.textContent="🔒 "+t("unlock")+" · "+R.recipes[s.id][f.groups+1].map(t).join(" + ");
    for(const k of R.allowed(s.id,f.groups)){
      const b=button(k,()=>{
        s.tool=k==="wire" && s.tool===k?null:k;s.moving=false;s.selected=null;
        status(s,t(s.tool===null?"selectTile":k==="wire"?"wireHelp":"chooseCell"));render(s);
      },"fw-part",icons[k]+" "+t(k));
      b.setAttribute("aria-pressed",String(s.tool===k));s.tools.append(b);
    }
    s.actions.replaceChildren();
    if(f.cells[s.selected]){
      for(const k of ["rotate","move","remove"]){
        s.actions.append(button(k,()=>{if(k==="move"){s.moving=true;status(s,t("chooseMove"));}
          else apply(s,{type:k,at:s.selected});},"",({rotate:"↻ ",move:"✥ ",remove:"× "})[k]+t(k)));
      }
    }
    if(s.id==="F3" && f.cells[s.selected]?.kind==="wheel"){
      for(const count of [1,2]){
        const b=button("wheelBatch",()=>apply(s,{type:"wheelBatch",at:count}),"","◎ ×"+count);
        b.ariaLabel=t("wheel")+" ×"+count;
        b.setAttribute("aria-pressed",String((f.wheelBatch??2)===count));s.actions.append(b);
      }
    }
    if(s.id==="F1" && f.groups===2){
      const label=node("label","fw-colors",t("color"));
      R.colors.forEach((c,i)=>{
        const b=button("color",()=>apply(s,{type:"color",at:i}),"",i===f.color?"✓":"");
        b.style.backgroundColor=c;b.ariaLabel=t("color")+" "+(i+1);b.setAttribute("aria-pressed",String(i===f.color));label.append(b);
      });s.actions.append(label);
    }
    s.hint.hidden=f.failures<2;s.run.disabled=s.playing;
    s.area.inert=s.playing;s.tools.inert=s.playing;s.actions.inert=s.playing;
    s.layout.textContent=t(s.usePlan&&s.scene?"view3d":"plan");
    s.layout.hidden=!s.scene;s.host.hidden=s.usePlan;s.board.hidden=!s.usePlan;
    s.area.setAttribute("aria-busy",String(!s.scene && !s.usePlan));
    s.board.replaceChildren();
    for(let i=0;i<R.count;i++){
      const c=f.cells[i],k=R.endpoints[s.id][i] || c?.kind;
      const label=inputName(s.id,k);
      const b=button("tile",()=>tap(s,i),"fw-tile","");
      const sign=c?.kind==="belt"?arrows[c.dir]:inputIcons[label] || icons[k] || "·";
      b.append(node("span","fw-glyph",sign));
      if(c && c.kind!=="belt")b.append(node("small","fw-dir",arrows[c.dir]));
      if(f.wires.includes(i))b.append(node("small","fw-wire","ϟ"));
      b.dataset.pos=i;b.title=b.ariaLabel=(i%8+1)+","+(Math.floor(i/8)+1)+(k?" · "+t(label):"")+(c?" "+arrows[c.dir]:"")+(f.wires.includes(i)?" · "+t("wire"):"");
      b.dataset.selected=String(i===s.selected);b.dataset.error=String(i===s.error?.pos);s.board.append(b);
    }
    drawScene(s,f,true);if(!s.usePlan)s.scene?.resize();
  }
  async function apply(s,op){
    if(s.busy||s.playing)return;s.busy=true;
    const ok=await change(s,f=>{
      if(op.type==="color"){f.color=op.at;return true;}
      if(op.type==="wheelBatch"){f.wheelBatch=op.at;return true;}
      return R.edit(f,s.id,op);
    }).finally(()=>s.busy=false);
    if(current!==s)return;
    if(ok){
      s.selected=op.type==="remove"?null:op.type==="move"?op.to:["color","wheelBatch"].includes(op.type)?s.selected:op.at;
      s.moving=false;s.error=null;status(s,t("saved"));render(s);
    }else status(s,t("moveBlocked"));
  }
  function tap(s,i){
    if(s.playing || s.busy || s.question.open)return;
    if(s.moving){apply(s,{type:"move",at:s.selected,to:i});return;}
    if(s.tool==="wire"){apply(s,{type:"wire",at:i});return;}
    const f=get(s);
    if(f.cells[i]){
      s.selected=i;s.tool=null;status(s,t(f.cells[i].kind)+" "+arrows[f.cells[i].dir]);render(s);return;
    }
    if(R.endpoints[s.id][i]){status(s,t(inputName(s.id,R.endpoints[s.id][i])));return;}
    if(s.tool)apply(s,{type:"place",at:i,kind:s.tool});
    else{status(s,t("controls"));s.selected=null;render(s);}
  }
  function recordAnswer(p,item,credit){
    const sub=item.subject, math=sub==="matematika", rec=math?stavMatematiky(p):MestoPredmety.stateFor(p,sub);
    HouseRules.record(p,sub,credit,MestoCas.day(new Date(),p.rodic?.miesto || null));
    const city=MestoStavba.city(p);
    if(credit===1){
      p.hviezdy=(p.hviezdy || 0)+1;city.tasks.factory++;
      if(++city.tasks.streak===10){city.tasks.runs++;city.tasks.streak=0;}
    }else city.tasks.streak=0;
    p.vystavba=city;
    const band=math?rec.uroven:MestoUcivo.band(sub,rec.uroven);
    const streak=credit===1?Math.min(5,(rec.seriePodlaPasma[band]||0)+1):0;
    rec.seriePodlaPasma={...rec.seriePodlaPasma,[band]:streak};
    if(streak===5&&!rec.odznaky.includes(band)){
      rec.odznaky=[...rec.odznaky,band];
      const slot=math?sub:MestoUcivo.slot(sub),key=(slot==="fyzika"?"priroda":slot)+"/"+band;
      if(!city.tasks.badges.includes(key))city.tasks.badges.push(key);
    }
    if(math)p.matematika=rec;else (p.ucivo ||= {})[sub]=rec;
  }
  async function ask(s){
    if(s.busy||s.playing||s.question.open)return;
    s.busy=true;
    try{
      const data=await import("../js/garaz-kos.mjs?v=sk-korektura2-20261211");
      const bank=await data.prepareUpgradeCatalogue(MestoPredmety.settings(read()));
      if(current!==s)return;
      const f=get(s),history=read().priebeh.tovarneOtazky || {};
      const item=MestoGarazUpravy.pickQuestion(read(),bank,history.lastSubject,history.recent);
      if(!item){status(s,t("questionUnavailable"));return;}
      const group=f.groups;
      const content=node("div","fw-question-body"),footer=node("div","fw-question-footer");
      s.question.replaceChildren(content,footer);content.append(node("h3","",t("unlock")+" · "+R.recipes[s.id][group+1].map(t).join(" + ")),node("p","fw-prompt",item.q.prompt));
      const selected=new Set(),answers=node("div","fw-answers"),feedback=node("div","fw-feedback"),submit=button("submit",grade,"fw-primary");
      submit.disabled=true;
      const q=item.q;
      const tally=node("p","fw-count",t("answer")+" · 0 / "+q.required);
      if(q.required>1)content.append(tally);
      for(const value of (q.kind==="chyba"?q.tokens:q.options)){
        const b=button("option",()=>{
          const v=q.kind==="chyba"?MestoTypyOtazok.strip(value):value;
          if(selected.has(v))selected.delete(v);
          else{if(q.required===1 || q.kind==="chyba")selected.clear();if(selected.size<q.required)selected.add(v);}
          for(const btn of answers.children)btn.setAttribute("aria-pressed",String(selected.has(btn.dataset.value)));
          submit.disabled=!selected.size;tally.textContent=t("answer")+" · "+selected.size+" / "+q.required;
        },"",value);b.dataset.value=q.kind==="chyba"?MestoTypyOtazok.strip(value):value;answers.append(b);
      }
      const close=button("close",()=>s.question.close());
      content.append(answers,feedback);footer.append(submit,close);s.question.showModal();content.scrollTop=0;
      async function grade(){
        if(submit.disabled)return;submit.disabled=true;answers.inert=true;
        const credit=MestoOdpovede.grade(q,q.kind==="chyba"?[...selected][0]:[...selected]);
        if(credit==null){submit.disabled=false;answers.inert=false;return;}
        const ok=await change(s,(f,p)=>{
          if(f.groups!==group || f.lastToken===item.token)return false;
          f.lastToken=item.token;
          const previous=p.tovarneOtazky?.recent || {};
          p.tovarneOtazky={lastSubject:item.subject,recent:{...previous,
            [item.subject]:[item.id,...(previous[item.subject] || []).filter(id=>id!==item.id)].slice(0,8)}};
          recordAnswer(p,item,credit);if(credit===1)f.groups++;return true;
        });
        if(current!==s)return;
        submit.hidden=true;feedback.replaceChildren(node("strong","",t(!ok?"stale":credit===1?"correct":credit?"partial":"wrongAnswer")));
        if(ok)feedback.append(node("p","",q.answers.join(" · ")),node("p","",q.why));
        close.textContent=t(ok&&credit!==1?"tryAgain":"next");
        close.onclick=()=>{s.question.close();if(ok&&credit!==1)ask(s);};close.focus({preventScroll:true});feedback.scrollIntoView({block:"nearest"});
      }
    }catch{if(current===s)status(s,t("questionUnavailable"));}
    finally{s.busy=false;}
  }
  function hint(s){
    const f=get(s), e=R.simulate(s.id,f).error;
    if(!e){status(s,t("ready"));return;}
    if(e.needed && R.recipes[s.id].flat().includes(e.needed) && !R.allowed(s.id,f.groups).includes(e.needed)){
      render(s);s.unlock.focus({preventScroll:true});status(s,t("hintUnlock")+" · "+t(e.needed));return;
    }
    const k=({noPower:"hintPower",soft:"hintOrder",wrong:"hintOrder",returnBear:"hintBear",missingWheel:"hintBike"})[e.key] || "hintRoute";
    s.error={...e,pos:e.gap??e.pos};status(s,t(k)+(e.needed?" · "+t(e.needed):""));render(s);
  }
  async function run(s){
    if(s.busy||s.playing)return;
    const f=get(s),rev=f.rev,result=R.simulate(s.id,f);
    s.playing=true;s.error=null;render(s);status(s,t("working"));
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames=result.trace,start=performance.now();
    let elapsed=0,returningBear=false;
    const sequence=frames.map((event,i)=>{
      const previous=frames[Math.max(0,i-1)],kind=f.cells[event.pos]?.kind;
      const jump=i===0 || Math.abs(previous.pos%8-event.pos%8)+Math.abs(Math.floor(previous.pos/8)-Math.floor(event.pos/8))>1;
      const travel=jump?0:reduced?30:245;
      const action=kind===event.product || (kind==="check" && event.product==="underfilled")?kind:null;
      const hold=({check:850,rollers:1100,charge:950,track:1250})[action] || (R.endpoints[s.id][event.pos]==="exit"?360:0);
      const pause=reduced?Math.min(hold,300):hold;
      if(action==="check")returningBear=event.product==="underfilled";
      else if(action==="fill")returningBear=false;
      const bearNote=returningBear?"bearReturn":action==="check"?"bearPass":"";
      const stop={previous:jump?event:previous,event,action,bearNote,travel,pause,start:elapsed};
      elapsed+=travel+pause;return stop;
    });
    let cursor=0,displayed=-1;
    await new Promise(done=>{
      function frame(now){
        if(current!==s){done();return;}
        const time=now-start;
        while(cursor+1<sequence.length && time>=sequence[cursor+1].start)cursor++;
        const {event,previous,travel,pause,start:at,action,bearNote}=sequence[cursor];
        const move=travel?Math.min(1,(time-at)/travel):1;
        const dwell=pause && move===1?Math.min(1,(time-at-travel)/pause):0;
        if(displayed!==cursor){
          s.board.querySelector(".fw-travel")?.classList.remove("fw-travel");
          s.board.children[event.pos]?.classList.add("fw-travel");displayed=cursor;
        }
        if(event.piece){
          const inTransit=move<1 && cursor>0 && sequence[cursor-1].event.piece===event.piece;
          const note=inTransit?sequence[cursor-1].bearNote:bearNote;
          const text=t("bearCount")+" "+event.piece+"/3"+(note?" · "+t(note):"");
          if(s.status.textContent!==text)status(s,text);
        }
        if(!s.usePlan)s.scene?.animate(previous,event,move,R.colors[f.color],move===1?action:null,dwell,reduced);
        if(time>=elapsed)done();else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    if(current!==s)return;
    let verdict;
    const ok=await change(s,f=>{
      if(f.rev!==rev)return false;
      verdict=R.test(f,s.id,Date.now());return true;
    });
    if(current!==s)return;
    s.playing=false;s.error=ok?verdict.error:null;render(s);
    status(s,!ok?t("stale"):verdict.ok?t("success"):t(verdict.error.key)+(verdict.error.needed?" · "+t(verdict.error.needed):""));
  }
  function open(id){
    const state=read();if(!state || !R.available(state.priebeh,id) || current)return;
    const d=node("dialog","fw-dialog"),s={id,cfg:confKey(state),dialog:d,selected:null,tool:"belt",usePlan:false,rev:0};
    current=s;d.lang=locale();d.setAttribute("aria-labelledby","fw-title");
    const bar=node("header","fw-bar"),heading=node("div"),title=node("h2","",t(id));
    title.id="fw-title";heading.append(title,s.stats=node("span","fw-stats"));
    bar.append(heading,button("close",()=>d.close(),"fw-close","×"));bar.lastChild.ariaLabel=t("close");
    const recipe=node("div","fw-recipe");
    recipe.ariaLabel=t("recipe");plans[id].forEach((line,i)=>{
      const row=node("span");if(i)row.append(" / ");
      line.forEach((k,j)=>{if(j)row.append(" → ");const item=node("span","",icons[k]+" "+t(k));row.append(item);});recipe.append(row);
    });
    recipe.append(" → "+goods[id]);
    s.area=node("div","fw-area");s.host=node("div","fw-host");s.board=node("div","fw-board");
    s.host.dataset.loading=t("loading");s.area.append(s.host,s.board);s.host.setAttribute("aria-label",t("view3d"));
    s.layout=button("plan",()=>{s.usePlan=!s.usePlan;render(s);},"fw-view");
    const side=node("div","fw-side");
    s.tools=node("div","fw-tools");s.actions=node("div","fw-actions");
    s.actions.setAttribute("role","group");s.actions.ariaLabel=t("actions");
    s.status=node("p","fw-status",t("controls"));s.status.setAttribute("role","status");
    s.run=button("run",()=>run(s),"fw-primary","▶ "+t("run"));s.hint=button("hint",()=>hint(s));
    const commands=node("div","fw-commands");commands.append(s.run,s.hint,s.layout);
    s.unlock=button("unlock",()=>ask(s),"fw-unlock");
    const shelf=node("div","fw-shelf");shelf.append(s.actions,s.tools);
    side.append(s.status,s.unlock,shelf,commands);
    s.question=node("dialog","fw-question");s.question.ariaLabel=t("unlock");
    const body=node("div","fw-body");body.append(s.area,side);d.append(bar,recipe,body,s.question);
    document.body.append(d);d.showModal();render(s);
    d.addEventListener("close",e=>{if(e.target!==d)return;current=null;s.scene?.dispose();d.remove();refreshMap();});
    import("./scena.mjs?v=tovarne-2").then(module=>{
      if(current!==s)return;s.host.hidden=false;
      s.scene=module.createScene(s.host,id,i=>tap(s,i),()=>Boolean(s.moving||s.tool));s.usePlan=false;render(s);
    }).catch(()=>{if(current===s){s.usePlan=true;render(s);}});
  }
  return {open,bind,refreshMap,mapTitle,activeIds,placeCrate};
})();

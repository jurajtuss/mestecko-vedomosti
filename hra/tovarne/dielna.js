"use strict";

const FactoryWorkshop = (() => {
  const R=FactoryRules;
  const goods={F1:"🍫",F2:"🧸",F3:"🚲",F4:"🤖"};
  function inputName(id,k){
    if(k!=="source" && k!=="sourceB")return k;
    return ({F3:{source:"rawFrame",sourceB:"rawWheel"},F4:{source:"rawBody",sourceB:"rawChip"}})[id]?.[k] || k;
  }
  const inputPictures={rawFrame:"frame",rawWheel:"wheel",rawBody:"body",rawChip:"chip"};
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
  function picture(key){const icon=node("span","fw-picture fw-pic-"+key);icon.ariaHidden="true";return icon;}
  function caption(b,key,text){b.replaceChildren(picture(key),node("span","fw-caption",text));}
  function illustrated(key,callback,cls,text,art=key){
    const b=button(key,callback,cls);caption(b,art,text??t(key));return b;
  }
  function firstTile(s,f){
    return !s.playing && !s.error && s.tool===plans[s.id][0][0] && !Object.keys(f.cells).length?(s.id==="F1"||s.id==="F2"?17:9):null;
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
  function activeSeason(state){
    const sky=typeof MestoCas!=="undefined"?MestoCas.here():{season:"leto"};
    return (typeof MestoCas!=="undefined"&&MestoCas.theme?MestoCas.theme(state?.priebeh?.ozdoby,sky.season):null)||"leto";
  }
  function stats(s){
    const st=read(),p=st.priebeh,f=get(s),l=R.level(p,s.id),rate=R.rate(s.id,l)/4;
    s.host.dataset.level=l;
    s.host.dataset.season=activeSeason(st);
    s.stats.textContent="L"+l+"  ·  "+t("stock")+" "+number(R.coins(p,s.id,Date.now()))+"/"+number(rate*24)+"  ·  "+t("rate")+" "+number(f.active?rate:0);
  }
  function status(s,text){s.status.textContent=text;}
  function drawScene(s,f,force=false){
    if(!s.scene || s.usePlan)return;
    const night=MestoCas.here().night,l=Number(s.host.dataset.level),season=activeSeason(read());
    const stock=R.stockAt(f,s.id,l,Date.now());
    const pile=Math.ceil(stock/(24*3600000*R.rate(s.id,l))*5);
    const signature=[f.rev,s.selected,s.error?.pos,l,season,Math.round(night*25),pile].join("/");
    if(force || s.sceneKey!==signature){
      s.scene.show(f,s.selected??firstTile(s,f),s.error,night,season);
      s.sceneKey=signature;
    }
  }
  function render(s){
    const f=get(s);s.rev=f.rev;stats(s);
    s.tools.replaceChildren();
    s.unlock.hidden=f.groups>=R.recipes[s.id].length-1;
    s.unlock.disabled=s.playing;
    if(!s.unlock.hidden)caption(s.unlock,"unlock",t("unlock")+" · "+R.recipes[s.id][f.groups+1].map(t).join(" + "));
    const allowed=R.allowed(s.id,f.groups);
    const locations=new Map(Object.entries(f.cells).map(([at,c])=>[c.kind,Number(at)]));
    s.tools.dataset.count=allowed.length;
    for(const k of allowed){
      const built=k!=="belt" && locations.has(k);
      const b=illustrated(k,()=>{
        if(built){
          s.tool=null;s.moving=false;s.beltTail=null;
          tap(s,locations.get(k));return;
        }
        s.tool=k==="wire" && s.tool===k?null:k;s.moving=false;s.selected=null;s.beltTail=null;
        const bearBelt=s.id==="F2" && k==="belt" && locations.has("check") && locations.has("fill");
        status(s,t(s.tool===null?"selectTile":k==="wire"?"wireHelp":bearBelt?"hintBear":k==="belt"?"guideBelt":"chooseCell"));render(s);
      },"fw-part");
      b.dataset.built=String(built);
      b.setAttribute("aria-pressed",String(built?locations.get(k)===s.selected:s.tool===k));s.tools.append(b);
    }
    s.actions.replaceChildren();
    if(f.cells[s.selected]){
      for(const k of ["rotate","move","remove"]){
        s.actions.append(illustrated(k,()=>{s.beltTail=null;if(k==="move"){s.moving=true;status(s,t("chooseMove"));}
          else apply(s,{type:k,at:s.selected});},""));
      }
    }
    if(s.id==="F3" && f.cells[s.selected]?.kind==="wheel"){
      for(const count of [1,2]){
        const b=illustrated("wheelBatch",()=>apply(s,{type:"wheelBatch",at:count}),"","×"+count,"wheel");
        b.ariaLabel=t("wheel")+" ×"+count;
        b.setAttribute("aria-pressed",String((f.wheelBatch??2)===count));s.actions.append(b);
      }
    }
    if(s.id==="F1" && f.groups===2){
      const label=node("div","fw-colors");
      label.setAttribute("role","group");label.ariaLabel=t("color");
      label.append(node("span","fw-colors-name",t("color")));
      R.colors.forEach((c,i)=>{
        const b=button("color",()=>apply(s,{type:"color",at:i}),"",i===f.color?"✓":"");
        b.style.backgroundColor=c;b.ariaLabel=t("color")+" "+(i+1);b.setAttribute("aria-pressed",String(i===f.color));label.append(b);
      });s.actions.append(label);
    }
    s.hint.hidden=f.failures<2;s.run.disabled=s.hint.disabled=s.playing;
    s.dialog.dataset.playing=String(s.playing);
    if(!s.playing)for(const item of s.dialog.querySelectorAll(".fw-current"))item.classList.remove("fw-current");
    if(s.selected!=null)s.actions.parentNode.scrollTop=0;
    s.area.inert=s.playing;s.tools.inert=s.playing;s.actions.inert=s.playing;
    const view=s.usePlan&&s.scene?"view3d":"plan";caption(s.layout,view,t(view));
    s.area.dataset.paint=String(s.tool==="belt" && !s.moving);
    s.layout.hidden=!s.scene;s.host.hidden=s.usePlan;s.board.hidden=!s.usePlan;
    s.area.setAttribute("aria-busy",String(!s.scene && !s.usePlan));
    s.board.replaceChildren();
    for(let i=0;i<R.count;i++){
      const c=f.cells[i],k=R.endpoints[s.id][i] || c?.kind;
      const label=inputName(s.id,k);
      const b=button("tile",()=>tap(s,i),"fw-tile","");
      const sign=c?.kind==="belt"?arrows[c.dir]:"·";
      if(c && c.kind!=="belt")b.append(picture(c.kind));
      else if(k && k!=="belt")b.append(picture(inputPictures[label] || (k==="exit"?s.id:k)));
      else b.append(node("span",c?.kind==="belt" && s.id==="F2"?"fw-glyph fw-bear-belt":"fw-glyph",sign));
      if(c?.kind==="belt"){
        const entry=c.entry??R.beltEntry(f,s.id,i);
        if(entry!=null && entry%2!==c.dir%2){
          const elbow=node("span","fw-elbow");elbow.style.setProperty("--in",((entry+2)%4)*90+"deg");elbow.style.setProperty("--out",c.dir*90+"deg");b.prepend(elbow);
        }
      }
      if(c && c.kind!=="belt")b.append(node("small","fw-dir",arrows[c.dir]));
      if(s.id==="F2" && c?.kind==="check"){
        const out=(c.dir+1)%4;
        const port=node("small","fw-return",arrows[out]);port.dataset.dir=out;b.append(port);
      }
      if(f.wires.includes(i))b.append(node("small","fw-wire","ϟ"));
      b.dataset.pos=i;b.title=b.ariaLabel=(i%8+1)+","+(Math.floor(i/8)+1)+(k?" · "+t(label):"")+(c?" "+arrows[c.dir]:"")+(f.wires.includes(i)?" · "+t("wire"):"");
      if(s.id==="F2" && c?.kind==="check")b.title=b.ariaLabel=b.title+" · "+t("returnBear")+" "+arrows[(c.dir+1)%4];
      b.dataset.selected=String(i===(s.selected??firstTile(s,f)));b.dataset.error=String(i===s.error?.pos);s.board.append(b);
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
      if(op.type==="beltPath"){
        const tip=op.path.at(-1),end=get(s).cells[tip];
        s.beltTail=end?.kind==="belt"?tip:null;s.selected=end?tip:null;
      }else{
        s.beltTail=null;
        s.selected=op.type==="remove"?null:op.type==="move"?op.to:["color","wheelBatch"].includes(op.type)?s.selected:op.at;
      }
      const ready=s.id==="F2" && R.simulate(s.id,get(s)).ok;
      s.moving=false;s.error=null;status(s,t(ready?"ready":op.type==="beltPath"?"beltNext":"saved"));render(s);
    }else status(s,t(op.type==="beltPath"?"beltBlocked":"moveBlocked"));
  }
  function tap(s,i){
    if(s.playing || s.busy || s.question.open || s.guide.open)return;
    if(s.moving){apply(s,{type:"move",at:s.selected,to:i});return;}
    if(s.tool==="wire"){apply(s,{type:"wire",at:i});return;}
    const f=get(s);
    if(s.tool==="belt"){
      const incoming=s.beltTail==null?-1:R.direction(s.beltTail,i);
      // A tap on the input finishes an incoming belt. Other taps on the
      // inspector can start its side branch without cancelling the tool.
      if(s.id==="F2" && f.cells[i]?.kind==="check" && incoming!==f.cells[i].dir){
        s.selected=s.beltTail=i;status(s,t("hintBear"));render(s);return;
      }
      if(incoming>=0){
        apply(s,{type:"beltPath",path:[s.beltTail,i]});return;
      }
      if(!f.cells[i] && !R.endpoints[s.id][i]){apply(s,{type:"beltPath",path:[i]});return;}
      if(f.cells[i]?.kind==="belt" && s.beltTail!==i){
        s.selected=s.beltTail=i;status(s,t("beltNext"));render(s);return;
      }
      s.beltTail=null;
    }
    if(f.cells[i]){
      s.selected=i;s.tool=null;status(s,t(f.cells[i].kind)+" "+arrows[f.cells[i].dir]);render(s);return;
    }
    if(R.endpoints[s.id][i]){status(s,t(inputName(s.id,R.endpoints[s.id][i])));return;}
    if(s.tool)apply(s,{type:"place",at:i,kind:s.tool});
    else{status(s,t("controls"));s.selected=null;render(s);}
  }
  function setupBeltGesture(s){
    let stroke=null,suppressClick=false,previewKey="";
    const pos=(x,y)=>{
      if(!s.usePlan)return s.scene?.floorAt(x,y)??null;
      const tile=document.elementFromPoint(x,y)?.closest(".fw-tile");
      return tile && s.board.contains(tile)?Number(tile.dataset.pos):null;
    };
    function preview(path){
      const key=path.join("/");if(key===previewKey)return;previewKey=key;
      for(const tile of s.board.children)tile.classList.toggle("fw-route",path.includes(Number(tile.dataset.pos)));
      if(!s.usePlan)s.scene?.preview(path);
    }
    function append(at){
      const path=stroke.path,last=path.at(-1);
      if(at==null||last===at)return;
      if(path.length>1&&at===path.at(-2)){path.pop();return;}
      if(R.direction(last,at)<0){
        // A diagonal crosses a grid vertex. Fill the intervening edge in the direction of travel.
        if(Math.abs(last%8-at%8)!==1 || Math.abs((last>>3)-(at>>3))!==1){stroke.invalid=true;return;}
        const corner=(last>>3)*8+at%8,other=(at>>3)*8+last%8;
        const blocked=n=>get(s).cells[n]||R.endpoints[s.id][n]||path.includes(n);
        path.push(blocked(corner)&&!blocked(other)?other:corner);
      }
      path.push(at);
    }
    function sample(e){
      const dx=e.clientX-stroke.x,dy=e.clientY-stroke.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));
      for(let j=1;j<=steps;j++)append(pos(stroke.x+dx*j/steps,stroke.y+dy*j/steps));
      stroke.x=e.clientX;stroke.y=e.clientY;
    }
    s.area.addEventListener("pointerdown",e=>{
      if(!e.isPrimary || e.button!==0)return;
      suppressClick=false;
      if(s.tool!=="belt"||s.moving||s.busy||s.playing)return;
      const at=pos(e.clientX,e.clientY);if(at==null)return;
      stroke={id:e.pointerId,x:e.clientX,y:e.clientY,path:[at],drag:false,invalid:false};
    });
    // Claim touch painting from the beginning so the browser does not treat the stroke as a fling.
    s.area.addEventListener("touchstart",e=>{if(stroke&&e.cancelable)e.preventDefault();},{passive:false});
    s.area.addEventListener("pointermove",e=>{
      if(!stroke||stroke.id!==e.pointerId)return;
      sample(e);
      if(!stroke.drag && stroke.path.length>1){
        stroke.drag=true;s.area.setPointerCapture(e.pointerId);
      }
      if(stroke.drag){e.preventDefault();preview(stroke.path);}
    });
    function end(e,cancel){
      if(!stroke||stroke.id!==e.pointerId)return;
      if(!cancel)sample(e);
      const {path,invalid,drag}=stroke;stroke=null;
      if(!drag&&path.length===1){
        if(!cancel && e.pointerType==="touch"){
          suppressClick=true;
          const at=s.usePlan?path[0]:s.scene?.tileAt(e.clientX,e.clientY);
          if(at!=null)tap(s,at);
        }
        return;
      }
      suppressClick=true;preview([]);
      if(cancel)return;
      if(invalid){status(s,t("beltBlocked"));return;}
      if(s.beltTail!=null && s.beltTail!==path[0] && !path.includes(s.beltTail) && R.direction(s.beltTail,path[0])>=0)path.unshift(s.beltTail);
      apply(s,{type:"beltPath",path});
    }
    s.area.addEventListener("pointerup",e=>end(e,false));
    s.area.addEventListener("pointercancel",e=>end(e,true));
    s.area.addEventListener("touchend",e=>{if(suppressClick&&e.cancelable)e.preventDefault();},{passive:false});
    s.area.addEventListener("click",e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();}},true);
  }
  function guideWords(s){
    const first=s.id==="F1"?"guideFirst":"guideFirstOther";
    return (Object.keys(get(s).cells).length?"":t(first)+" ")+t("guideMachines");
  }
  function guide(s){
    const d=node("dialog","fw-guide fw-question");d.ariaLabel=t("howTo");
    const content=node("div","fw-question-body");
    const title=node("h3","",t(s.id));content.append(title);
    const goal=node("div","fw-guide-goal"),words=node("div");
    words.append(node("strong","",t("goal"+s.id)));
    if(s.id==="F2")words.append(node("div","fw-belt-tip",t("guideBear")));
    goal.append(picture(s.id),words);content.append(goal);
    const list=node("ol","fw-steps"),first=plans[s.id][0][0];
    for(const [art,text] of [[first,guideWords(s)],["belt",t("guideBelt")],["run",t("guideRun")]]){
      const li=node("li"),label=node("span","",text);if(art===first)s.guideStep=label;
      const visual=picture(art);
      if(art==="belt"){
        visual.className="fw-bend-demo";
        for(const arrow of ["→","↴","↓"])visual.append(node("i","",arrow));
        label.append(node("strong","fw-belt-tip",t("guideBeltDirection")));
      }
      li.append(visual,label);list.append(li);
    }
    content.append(list);
    async function dismiss(){
      if(start.disabled)return;
      start.disabled=true;
      try{if(!get(s).guideSeen)await change(s,f=>{f.guideSeen=true;return true;});}
      finally{start.disabled=false;if(d.open)d.close();}
    }
    const footer=node("div","fw-question-footer"),start=illustrated("startBuilding",dismiss,"fw-primary");
    s.guideButton=start;
    // Leaving the introductory guide must not mark it as read.
    function leave(){
      if(start.disabled)return;
      d.close();s.dialog.close();
    }
    const home=button("home",leave,"",hernyText(read().nastavenia,"Späť do mesta","Back to town"));
    footer.append(home,start);d.append(content,footer);
    d.addEventListener("cancel",e=>{
      e.preventDefault();
      if(get(s).guideSeen)dismiss();
      else leave();
    });
    return d;
  }
  function recordAnswer(p,item,credit,source='factory'){
    const sub=item.subject, math=sub==="matematika", rec=math?stavMatematiky(p):MestoPredmety.stateFor(p,sub);
    HouseRules.record(p,sub,credit===1,MestoCas.day(new Date(),p.rodic?.miesto || null),credit===0.5);
    if(credit===0.5)return;
    const city=MestoStavba.city(p);
    if(credit===1){
      p.hviezdy=(p.hviezdy || 0)+1;if(source==='factory')city.tasks.factory++;
      MestoStavba.subjectTask(p,sub,city);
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
      const data=await import("../js/garaz-kos.mjs?v=vlna1-go-20261221");
      const bank=await data.prepareUpgradeCatalogue(MestoPredmety.settings(read()));
      if(current!==s)return;
      const f=get(s),mode="tovaren/"+s.id;
      const item=MestoGarazUpravy.resumeOrPick(read(),bank,mode);
      if(!item){status(s,t("questionUnavailable"));return;}
      const group=f.groups;
      const content=node("div","fw-question-body"),footer=node("div","fw-question-footer");
      const promptEl=node("p","fw-prompt",item.q.prompt);
      const promptNode=typeof MestoHlas!=="undefined"?MestoHlas.attach(promptEl,item.q.prompt,item.q.sourceLang||item.lang,item.lang,item.subject,item.q.options):promptEl;
      const diag=typeof MestoDiagramy!=="undefined"?MestoDiagramy.create(item.id,item.q.prompt,item.subject):null;
      s.question.replaceChildren(content,footer);
      content.append(node("h3","",t("unlock")+" · "+R.recipes[s.id][group+1].map(t).join(" + ")),promptNode);
      if(diag)content.append(diag);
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
      const close=button("close",()=>{if(typeof MestoHlas!=="undefined")MestoHlas.stop();s.question.close();});
      content.append(answers,feedback);footer.append(submit,close);s.question.showModal();content.scrollTop=0;
      answers.inert=true;
      if(!await MestoHistoria.observe(item,item.token,mode,item,answers)){
        s.question.close();status(s,t("questionUnavailable"));return;
      }
      answers.inert=false;
      async function grade(){
        if(submit.disabled)return;submit.disabled=true;answers.inert=true;
        if(typeof MestoHlas!=="undefined")MestoHlas.stop();
        const credit=MestoOdpovede.grade(q,q.kind==="chyba"?[...selected][0]:[...selected]);
        if(credit==null){submit.disabled=false;answers.inert=false;return;}
        const ok=await change(s,(f,p,latest)=>{
          if(!MestoGarazUpravy.stillAllowed(latest,item))return false;
          if(f.groups!==group || f.lastToken===item.token || p.otvoreneMini?.[mode]?.token!==item.token)return false;
          delete p.otvoreneMini[mode];
          f.lastToken=item.token;
          const previous=p.tovarneOtazky?.recent || {};
          p.tovarneOtazky={lastSubject:item.subject,recent:{...previous,
            [item.subject]:[item.id,...(previous[item.subject] || []).filter(id=>id!==item.id)].slice(0,8)}};
          recordAnswer(p,item,credit);if(credit===1)f.groups++;return true;
        });
        if(current!==s)return;
        submit.hidden=true;feedback.replaceChildren(node("strong","",t(!ok?"stale":credit===1?"correct":credit?"partial":"wrongAnswer")));
        if(ok){
          MestoOdpovede.sound(credit);
          const answer=node("p","",MestoOdpovede.solution(q,item.lang));
          answer.style.whiteSpace="pre-line";
          const whyEl=node("p","",q.why);
          const whyNode=q.why && typeof MestoHlas!=="undefined"?MestoHlas.attachExplanation(whyEl,q.why,item.q.sourceLang||item.lang,item.lang):whyEl;
          feedback.append(answer,whyNode);
        }
        if(ok&&credit===0.5)MestoOdpovede.practice(feedback,q,item.lang,bank.grade);
        close.textContent=t(ok&&credit!==1?"tryAgain":"next");
        close.onclick=()=>{if(typeof MestoHlas!=="undefined")MestoHlas.stop();s.question.close();if(ok&&credit!==1)ask(s);};close.focus({preventScroll:true});feedback.scrollIntoView({block:"nearest"});
      }
    }catch{if(current===s)status(s,t("questionUnavailable"));}
    finally{s.busy=false;}
  }
  function showBearRepair(s,e){
    s.error=e;s.tool=null;s.beltTail=null;s.moving=false;s.selected=e.pos;
    status(s,t("turnBear")+" "+arrows[e.dir]);render(s);
  }
  function hint(s){
    const f=get(s), e=R.simulate(s.id,f).error;
    if(!e){status(s,t("ready"));return;}
    if(e.key==="turnBear"){showBearRepair(s,e);return;}
    if(e.needed && R.recipes[s.id].flat().includes(e.needed) && !R.allowed(s.id,f.groups).includes(e.needed)){
      render(s);s.unlock.focus({preventScroll:true});status(s,t("hintUnlock")+" · "+t(e.needed));return;
    }
    const k=({noPower:"hintPower",soft:"hintOrder",wrong:"hintOrder",returnBear:"hintBear",missingWheel:"hintBike"})[e.key] || "hintRoute";
    s.error={...e,pos:e.gap??e.pos};status(s,t(k)+(e.needed && e.key!=="returnBear"?" · "+t(e.needed):""));render(s);
  }
  async function run(s){
    if(s.busy||s.playing)return;
    const f=get(s),rev=f.rev,result=R.simulate(s.id,f);
    const sfx=id=>{try{document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:id}));}catch{}};
    sfx("machine");
    s.playing=true;s.error=null;render(s);status(s,t("working"));
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames=result.trace,start=performance.now();
    let elapsed=0,returningBear=false;
    const sequence=frames.map((event,i)=>{
      const previous=frames[Math.max(0,i-1)],kind=f.cells[event.pos]?.kind;
      const jump=i===0 || Math.abs(previous.pos%8-event.pos%8)+Math.abs(Math.floor(previous.pos/8)-Math.floor(event.pos/8))>1;
      const travel=jump?0:reduced?30:290;
      const action=kind===event.product || (kind==="check" && event.product==="underfilled")?kind:null;
      const hold=({check:850,rollers:1100,charge:950,track:1250,mix:400,pour:400,cool:380,wrap:430})[action] ||
        (R.endpoints[s.id][event.pos]==="exit"?450:kind && kind!=="belt"?150:0);
      const pause=reduced?Math.min(hold,300):hold;
      if(action==="check")returningBear=event.product==="underfilled";
      else if(action==="fill")returningBear=false;
      const bearNote=returningBear?"bearReturn":action==="check"?"bearPass":"";
      const stop={previous:jump?event:previous,event,action,bearNote,travel,pause,start:elapsed};
      elapsed+=travel+pause;return stop;
    });
    let cursor=0,displayed=-1,lastMachineSfx=performance.now();
    await new Promise(done=>{
      function frame(now){
        if(current!==s){done();return;}
        const time=Math.max(0,now-start);
        while(cursor+1<sequence.length && time>=sequence[cursor+1].start)cursor++;
        const {event,previous,travel,pause,start:at,action,bearNote}=sequence[cursor];
        const move=travel?Math.min(1,(time-at)/travel):1;
        const dwell=pause && move===1?Math.min(1,(time-at-travel)/pause):0;
        if(displayed!==cursor){
          s.board.querySelector(".fw-travel")?.classList.remove("fw-travel");
          s.board.children[event.pos]?.classList.add("fw-travel");displayed=cursor;
          const kind=f.cells[event.pos]?.kind;
          if(kind!=="belt"){
            if(now-lastMachineSfx>=220){lastMachineSfx=now;sfx("machine");}
            for(const item of s.dialog.querySelectorAll(".fw-current"))item.classList.remove("fw-current");
            s.dialog.querySelector('.fw-recipe-part[data-part="'+kind+'"]')?.classList.add("fw-current");
          }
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
    if(ok&&verdict?.ok)sfx("dispatch");
    s.playing=false;s.error=ok?verdict.error:null;
    if(s.error?.key==="turnBear"){showBearRepair(s,s.error);return;}
    render(s);
    if(s.error?.key==="returnBear"){status(s,t("returnBear"));return;}
    status(s,!ok?t("stale"):verdict.ok?t("success"):t(verdict.error.key)+(verdict.error.needed?" · "+t(verdict.error.needed):""));
  }
  function open(id){
    const state=read();if(!state || !R.available(state.priebeh,id) || current)return;
    const d=node("dialog","fw-dialog"),s={id,cfg:confKey(state),dialog:d,selected:null,tool:plans[id][0][0],beltTail:null,usePlan:false,rev:0};
    if(Object.values(get(s).cells).some(c=>c.kind===s.tool))s.tool=null;
    current=s;d.dataset.factory=id;d.lang=locale();d.setAttribute("aria-labelledby","fw-title");
    const bar=node("header","fw-bar"),heading=node("div"),title=node("h2","",t(id));
    title.id="fw-title";heading.append(title,s.stats=node("span","fw-stats"));
    bar.append(picture(id));
    const help=illustrated("howTo",()=>{
      s.guideStep.textContent=guideWords(s);
      caption(s.guideButton,"howTo",t("helpClose"));
      s.guide.showModal();
      s.guide.querySelector(".fw-question-body").scrollTop=0;
    },"fw-help");
    bar.append(heading,help,button("close",()=>d.close(),"fw-close","×"));bar.lastChild.ariaLabel=t("close");
    const recipe=node("div","fw-recipe");
    recipe.append(node("strong","fw-goal",t("goal"+id)));recipe.ariaLabel=t("recipe");plans[id].forEach((line,i)=>{
      const row=node("span");if(i)row.append(" / ");
      line.forEach((k,j)=>{if(j)row.append(" → ");const item=node("span","fw-recipe-part");
        item.dataset.part=k;item.title=t(k);
        item.append(picture(k),node("span","fw-recipe-name",t(k)));row.append(item);});recipe.append(row);
    });
    recipe.append(" → ",picture(id));
    s.area=node("div","fw-area");s.host=node("div","fw-host");s.board=node("div","fw-board");
    s.host.dataset.loading=t("loading");s.area.append(s.host,s.board);s.host.setAttribute("aria-label",t("view3d"));
    s.layout=button("plan",()=>{s.usePlan=!s.usePlan;render(s);},"fw-view");
    const side=node("div","fw-side");
    s.tools=node("div","fw-tools");s.actions=node("div","fw-actions");
    s.actions.setAttribute("role","group");s.actions.ariaLabel=t("actions");
    s.status=node("p","fw-status",t(firstTile(s,get(s))!=null?(id==="F1"?"guideFirst":"guideFirstOther"):"controls"));s.status.setAttribute("role","status");
    s.run=illustrated("run",()=>run(s),"fw-primary");s.hint=illustrated("hint",()=>hint(s));
    const commands=node("div","fw-commands");commands.append(s.run,s.hint,s.layout);
    s.unlock=button("unlock",()=>ask(s),"fw-unlock");
    const shelf=node("div","fw-shelf");shelf.append(s.actions,s.tools);
    side.append(s.status,s.unlock,shelf,commands);
    s.question=node("dialog","fw-question");s.question.ariaLabel=t("unlock");
    s.question.addEventListener("close",()=>{if(typeof MestoHlas!=="undefined")MestoHlas.stop();});
    const body=node("div","fw-body");body.append(s.area,side);s.guide=guide(s);
    s.guide.querySelector(".fw-guide-goal").after(recipe.cloneNode(true));
    d.append(bar,recipe,body,s.question,s.guide);setupBeltGesture(s);
    document.body.append(d);d.showModal();render(s);if(!get(s).guideSeen)s.guide.showModal();
    d.addEventListener("close",e=>{if(e.target!==d)return;current=null;s.scene?.dispose();d.remove();refreshMap();});
    import("./scena.mjs?v=etapa1-tovarne-3d-1").then(module=>{
      if(current!==s)return;s.host.hidden=false;
      s.scene=module.createScene(s.host,id,i=>tap(s,i),()=>s.moving);s.usePlan=false;render(s);
    }).catch(()=>{if(current===s){s.usePlan=true;render(s);}});
  }
  return {open,bind,recordAnswer,refreshMap,mapTitle,activeIds,placeCrate,picture};
})();

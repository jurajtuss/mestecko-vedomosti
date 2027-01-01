"use strict";

function pripravitStavebnyPanel({read,write,questionChange,panel,appearance}) {
  const dialog=document.getElementById("stavba-panel"), body=document.getElementById("stavba-obsah");
  const help=document.getElementById("stavba-pomoc"), info=document.getElementById("stavba-info");
  let tab="pokrok", progressTab="badges", openBadgeId=null, shortcutsExpanded=false, selection=null, saving=false, timer, lastSchoolKey="";
  let knownUnlocked=null, knownChapters=null, badgeQueue=[], toast=null;
  function node(tag,text,cls) {
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;
  }
  function action(title,fn,disabled=false){
    const button=node("button",title,"stavba-akcia");button.type="button";button.disabled=!!disabled;
    button.onclick=fn;return button;
  }
  function row(title,detail,...buttons){
    return rowIn(body,title,detail,buttons);
  }
  function rowIn(host,title,detail,buttons,art){
    const li=node("section",undefined,art?"market-city-item":"stavba-riadok"), text=node("div");text.append(node("h3",title));
    if(art){li.dataset.townCatalogueItem=art.id;li.tabIndex=-1;li.append(art.preview(art.id));}
    if(detail)text.append(node("p",detail));li.append(text);
    if(buttons.length){const div=node("div",undefined,"stavba-moznosti");div.append(...buttons);li.append(div);}
    host.append(li);
    if(art)for(const button of buttons){
      button.dataset.key="catalogue-"+button.dataset.cataloguePurchase;
    }
    return li;
  }
  function tr(sk,en){return hernyText(read().nastavenia,sk,en);}
  function name(pair){return tr(...pair);}
  function money(n){return pocetMinci(n,kodRozhrania(read().nastavenia));}
  const tvojaOdpovedText={
    sk:["Tvoja odpoveď","Tvoje odpovede"],
    en:["Your answer","Your answers"],
    de:["Deine Antwort","Deine Antworten"],
    ru:["Твой ответ","Твои ответы"],
    "zh-Hans":["你的回答","你的回答"],
    ja:["あなたの答え","あなたの答え"],
    hi:["तुम्हारा उत्तर","तुम्हारे उत्तर"],
  };
  const pomocnyKrokText={
    sk:"💡 Ľahšia obmena na precvičenie",
    en:"💡 Easier warm-up question",
    de:"💡 Leichtere Übungsvariante",
    ru:"💡 Более лёгкий вариант для тренировки",
    "zh-Hans":"💡 更轻松的练习题",
    ja:"💡 やさしい練習問題",
    hi:"💡 अभ्यास के लिए आसान सवाल",
  };
  const opakChybaTip={
    sk:[
      "Pozrime si postup krok za krokom. Najprv si skúsiš ľahšiu obmenu a k tejto úlohe sa vrátime neskôr.",
      "Pozrime si postup krok za krokom. Najprv si skúsiš ľahšiu obmenu a k tejto úlohe sa vrátime zajtra.",
    ],
    en:[
      "Let’s go through it step by step. First you’ll try an easier variation, and we’ll return to this question later.",
      "Let’s go through it step by step. First you’ll try an easier variation, and we’ll return to this question tomorrow.",
    ],
    de:[
      "Schauen wir uns den Lösungsweg Schritt für Schritt an. Zuerst probierst du eine leichtere Variante, und wir kehren später zu dieser Aufgabe zurück.",
      "Schauen wir uns den Lösungsweg Schritt für Schritt an. Zuerst probierst du eine leichtere Variante, und wir kehren morgen zu dieser Aufgabe zurück.",
    ],
    ru:[
      "Разберём решение шаг за шагом. Сначала попробуешь более лёгкий вариант, а к этому заданию вернёмся позже.",
      "Разберём решение шаг за шагом. Сначала попробуешь более лёгкий вариант, а к этому заданию вернёмся завтра.",
    ],
    "zh-Hans":[
      "我们一步一步来看解法。先试一道更轻松的练习题，稍后再回到这道题。",
      "我们一步一步来看解法。先试一道更轻松的练习题，明天再回到这道题。",
    ],
    ja:[
      "ステップごとにやり方を見てみよう。まずやさしい問題にチャレンジして、この問題はあとでもう一度解こう。",
      "ステップごとにやり方を見てみよう。まずやさしい問題にチャレンジして、この問題は明日もう一度解こう。",
    ],
    hi:[
      "आइए कदम दर कदम हल देखें। पहले एक आसान सवाल आज़माएँगे और इस सवाल पर बाद में लौटेंगे।",
      "आइए कदम दर कदम हल देखें। पहले एक आसान सवाल आज़माएँगे और इस सवाल पर कल लौटेंगे।",
    ],
  };
  async function commit(change,durable=false){
    if(saving)return;saving=true;
    try{return await write(change,durable);}finally{saving=false;render();}
  }
  function purchase(type,id,method,price,expected){
    return ()=>commit(st=>MestoStavba.buy(st.priebeh,{type,id,method,price,expected}));
  }
  function purchaseButton(label,type,id,method,price,expected,disabled){
    const buy=purchase(type,id,method,price,expected);
    const button=action(label,async()=>{
      const result=await buy();
      if(id==="GAR"&&type==="upgrade"&&["ulozene","docasne"].includes(result?.vysledok))
        MestoGarazL1.showConstruction();
    },disabled);
    button.dataset.cataloguePurchase=id+":"+method;
    return button;
  }
  let trackMessage="",trackCooldown=false;
  function refreshTrackPrice(){
    const button=document.getElementById("draha-kupit");
    if(!button)return;
    const state=read(),offer=MestoDraha.quote(state);
    if(!offer?.ready||String(offer.level)!==button.dataset.level){button.disabled=true;return;}
    button.textContent=MestoDraha.text(kodRozhrania(state.nastavenia)).price(offer);
    button.disabled=trackCooldown||!offer.affordable;
  }
  function trackProgress(host,state,city,rules,offer,code){
    const words=MestoDraha.text(code),box=node("div",undefined,"draha-postup");
    if(trackMessage){
      const status=node("strong",trackMessage);
      status.setAttribute("role","status");box.append(status);
    }
    if(offer){
      box.append(node("strong","L"+(offer.level+1)+" · "+words.steps+" "+offer.done+"/"+offer.steps));
      if(!offer.ready){
        const daily=state.priebeh.denneOdmeny;
        const limit=daily?.datum>=miestnyDatum()&&daily.kroky>=rules.stropKrokov;
        box.append(node("span",limit?words.limit:words.answers+" "+(city.partial.draha||0)+"/"+rules.prahKroku));
      }else{
        const button=action(words.price(offer),async()=>{
          if(saving||trackCooldown)return;
          button.disabled=true;
          const result=await commit(st=>MestoDraha.buy(st,offer),true);
          if(panel.mode!=="school"||selection?.vetva!=="draha")return;
          trackMessage=result?.vysledok==="ulozene"?words.success(offer.level+1):words.error;
          trackCooldown=true;
          setTimeout(()=>{trackCooldown=false;refreshTrackPrice();},1000);
          render();
        },!offer.affordable||trackCooldown);
        button.id="draha-kupit";button.dataset.level=offer.level;box.append(button);
      }
    }
    host.append(box);
  }
  function schoolName(id){
    if(id==="matematika")return tr("Matematika","Mathematics");
    if(id==="slovencina"){
      const code=kodRozhrania(read().nastavenia);
      if(code!=="sk")return MestoJazyky[code].meno;
    }
    return name(MestoPredmety.names[id]);
  }
  async function submitOnce(token,submit){
    let entered=false;
    try{
      const locks=globalThis.navigator?.locks;
      if(locks?.request)return await locks.request(KLUC_ULOZENIA_HRY+"/answer/"+token,
        {ifAvailable:true},lock=>{
          entered=true;
          return lock ? submit() : null;
        });
    }catch(error){
      if(entered)throw error;
    }
    // Restricted storage and temporary demo profiles still use the standard saver.
    return submit();
  }
  async function saveQuestion(change) {
    if(saving)return;
    saving=true;
    try{return await questionChange(change);}
    finally{saving=false;render();}
  }
  function learn(state,city,body,route,view){
      const conf=MestoPredmety.settings(state), lang=conf.jazyk, code=kodRozhrania(conf);
      const {id,rec,pending,feedback:raw,offer}=view;
      const branch=route.vetva,choice=selection;
      const rules=pravidlaOdmenMatematiky(rec);
      const track=branch==="draha"&&MestoDraha.quote(state);
      if(track||branch==="draha"&&trackMessage)trackProgress(body,state,city,rules,track,code);
      const current=change=>saveQuestion(st=>
        selection===choice && MestoStavba.sameRoute(MestoMix.route(st,branch),route) && change(st));
      const ask=(feedback=null)=>current(st=>MestoMix.open(st,branch,feedback));
      const questionId=raw?.questionId;
      const f=MestoPrekladUloh.feedback(raw,questionId,code,conf.rocnik);
      const limitInfo=oznamLimitu(state.priebeh,rules,code,f||{});
      const showKind=pending?.kind || f?.kind;
      if(showKind==="regular" && limitInfo.banner && !(f?.limitKrokovNovy || f?.limitMinciNovy)){
        const limitBanner=node("p",limitInfo.banner,"denny-limit-pas");
        limitBanner.setAttribute("role","status");
        body.append(limitBanner);
      }
      const task=node("div",undefined,"ucebna-uloha");
      task.dataset.attempt=[id,pending?.id,f?.id,offer?.id].join("/");
      task.dataset.subject=id;
      body.append(task);
      let hint="dalsia";
      if(pending){
        const q=MestoMix.question(state,pending);
        if(!q){
          const unavailable={sk:"Túto otázku sa nepodarilo načítať.",en:"This question could not be loaded.",
            de:"Diese Frage konnte nicht geladen werden.",ru:"Не удалось загрузить вопрос.",
            "zh-Hans":"未能加载这道题。",ja:"この問題を読み込めませんでした。",hi:"यह प्रश्न लोड नहीं हो सका।"};
          task.append(node("p",unavailable[code]??unavailable.sk));
          const retry=document.createElement("button");
          const retryLabel={sk:"Nová otázka",en:"New question",de:"Neue Frage",ru:"Новый вопрос",
            "zh-Hans":"换一道题",ja:"新しい問題",hi:"नया सवाल"};
          retry.type="button";retry.textContent=retryLabel[code]??retryLabel.sk;retry.onclick=()=>ask();
          task.append(retry);return "dalsia";
        }
        const answer=async value=>{
          if(typeof MestoHlas!=="undefined")MestoHlas.stop();
          trackMessage="";
          const wasRepair=Boolean(pending.zadanie?.navrat);
          const submit=()=>current(st=>MestoMix.submit(st,branch,pending.id,value));
          // Only one tab can queue this token for the shared save lock.
          // Under that lock, submit still rechecks the saved token and route.
          const snap=await submitOnce(pending.id,submit);
          const f=snap?.stav.priebeh.mix?.feedback;
          if(f?.id===pending.id && ["ulozene","docasne"].includes(snap.vysledok)){
            document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:zvukOdpovede(f)}));
            if(typeof MestoOdmena!=="undefined"){
              MestoOdmena.recordAndPlay({
                token:f.id,
                correct:Boolean(f.spravna),
                partial:Boolean(f.ciastocna),
                repaired:Boolean(f.spravna && wasRepair),
                step:Boolean(f.krok),
                badge:Boolean(f.odznak),
                itemOrPet:Boolean(f.vec || f.zvieratko),
                bonusWin:Boolean(f.kind==="bonus" && f.zmenaMinci>0),
                examResult:f.koniecSkusky || null,
                lang:code,
                soundEnabled:Boolean(window.MestoZvukStav?.()),
              });
            }
            MestoPocet.otazka(id, Boolean(f.spravna));
          }
        };
        if(pending.zadanie?.pomocnyKrok){
          task.append(node("p",pomocnyKrokText[code]||pomocnyKrokText.en,"pomocny-krok-stitek"));
        }
        if(pending.kind==="exam")task.append(node("strong",tr("Krátka skúška","Quick test")+" · "+(q.task.skuska.odpovede.length+1)+"/10"));
        const promptText=MestoPrekladUloh.display(q.task.idOtazky,q.prompt,code,conf.rocnik);
        const prompt=node("h3",promptText);
        prompt.id="otazka-text";
        prompt.lang=q.sourceLang || (MestoPrekladUloh.common(q.task.idOtazky)?code:lang);
        const optTexts=Array.isArray(q.options)?q.options.map(v=>MestoPrekladUloh.display(q.task.idOtazky,v,code,conf.rocnik)):[];
        task.append(typeof MestoHlas!=="undefined"?MestoHlas.attach(prompt,promptText,prompt.lang,code,id,optTexts):prompt);
        const diag=typeof MestoDiagramy!=="undefined"?MestoDiagramy.create(q.task?.idOtazky,promptText,id):null;
        if(diag)task.append(diag);
        hint=q.kind==="chyba"?"ukazChybu":q.kind==="poskladaj"?"poskladajVetu":q.kind==="slabiky"?"rozdelSlovo":q.required===2?"dveOdpovede":"vyberOdpoved";
        const choices=node("div");
        task.append(choices);
        MestoOdpovede.render(choices,q,lang,pending.id,answer,code,conf.rocnik);
        MestoHistoria.observe({...q.task,subject:id,prompt:prompt.textContent},pending.id,pending.kind,null,choices);
      } else if(f) {
        const msg=node("div");msg.id="vysledok";msg.setAttribute("role","status");
        msg.className=f.spravna?"stav-dobre":f.ciastocna?"stav-ciastocna":"stav-chyba";
        if(f.ciastocna)msg.append(node("strong",tr("Jedna správna odpoveď z dvoch · polovica odmeny","One of two correct · half reward")));
        const answerTitle=node("h3",f.spravna?tr("Správne!","Correct!"):f.typ==="chyba"?tr("Slovo s chybou","Word with the mistake"):(f.required===2?tr("Správne odpovede","Correct answers"):tr("Správna odpoveď","Correct answer")));
        const valueLang=MestoUcivo.isExactLocalizedId(questionId)?f.lang:(["slovencina","anglictina"].includes(id)?(raw.lang || lang):code);
        if(!f.spravna){
          const lines=f.typ==="chyba"?MestoOdpovede.solution({kind:f.typ,answers:[f.answer]},f.lang||code).split("\n"):null;
          if(lines)answerTitle.textContent=lines[0].split(" · ")[0];
          const value=node("span",f.answer);
          value.lang=valueLang;
          answerTitle.append(" · ",value);
          if(lines?.[1])answerTitle.append(node("br"),node("span",lines[1]));
        }
        msg.append(answerTitle);
        if(!f.spravna && f.odpoved){
          const myLabels=tvojaOdpovedText[code] || tvojaOdpovedText.en;
          const myWrap=node("p",undefined,"vysledok-moja");
          const myVal=node("span",f.odpoved);
          myVal.lang=valueLang;
          myWrap.append(myLabels[f.required===2?1:0]+" · ",myVal);
          msg.append(myWrap);
        }
        if(!f.spravna) {
          if(f.why)hint="oprava";
          const explanation=node("p",f.why);
          explanation.lang=f.lang || code;
          const expNode=f.why && typeof MestoHlas!=="undefined"?MestoHlas.attachExplanation(explanation,f.why,explanation.lang,code):explanation;
          const repeated=f.kind==="regular" && !f.ciastocna && Number.isInteger(f.chybyOtazky) && f.chybyOtazky>=2;
          if(repeated){
            const box=node("div",undefined,"opakovana-pomocka");
            const tips=opakChybaTip[code]||opakChybaTip.en;
            box.append(expNode,node("p",tips[f.chybyOtazky>=3?1:0],"opakovana-pomocka-tip"));
            msg.append(box);
          }else{
            msg.append(expNode);
          }
          if(f.ciastocna && f.lang===code) MestoOdpovede.practice(msg,f.practice,code,conf.rocnik);
          if(f.kind==="regular" && !f.ciastocna && !repeated) msg.append(node("p",tr("Táto otázka sa ti o chvíľu vráti.",textyEn.zopakovanie)));
        }
        if(f.stavba)msg.append(node("p",spravaStavby(f.stavba,conf),"vysledok-stavby"));
        const parcela=spravaParcely(f,conf);
        if(parcela)msg.append(node("p",parcela));
        if(f.motivacia)msg.append(node("p","★ "+tr("Stupeň","Practice level")+" "+rec.uroven+" · +10 🪙"));
        if(f.odznak)msg.append(node("p",tr("Majster témy!","Topic master!")));
        const bezMotivacie=f.zmenaMinci-(f.motivacia||0);
        if(f.kind==="regular" && bezMotivacie)msg.append(node("p",(bezMotivacie>0?"+":"")+money(bezMotivacie)));
        if(f.limitKrokovNovy || f.limitMinciNovy){
          const alertEl=node("p",limitInfo.reached,"vysledok-limit");
          alertEl.setAttribute("role","alert");
          msg.append(alertEl);
        }else if(f.kind==="regular" && f.spravna && (f.limitKrokov || f.limitMinci) && limitInfo.brief){
          msg.append(node("p",limitInfo.brief,"vysledok-limit-strucny"));
        }
        if(f.vec || f.zvieratko){
          const hInfo=HouseRules.rewardInfo?.(f.vec || f.zvieratko, Boolean(f.zvieratko), HouseRules.home(state.priebeh).level);
          const openRoomLabels={
            sk:"Otvoriť izbu", en:"Open room", de:"Raum öffnen",
            ru:"Открыть комнату", "zh-Hans":"打开房间", ja:"部屋を開く", hi:"कमरा खोलो"
          };
          const gotLabels={
            sk:"★ Výborne! Do izby pribudlo:", en:"★ Well done! Added to your room:",
            de:"★ Super! Neu in deinem Zimmer:", ru:"★ Отлично! В комнате появилось:",
            "zh-Hans":"★ 太棒了！房间新增了：", ja:"★ やったね！お部屋にふえたよ：", hi:"★ शाबाश! कमरे में जुड़ा:"
          };
          if(hInfo){
            const itemName=hernyText(conf,hInfo.sk,hInfo.en);
            const roomName=hernyText(conf,hInfo.roomSk,hInfo.roomEn);
            msg.append(node("p",(gotLabels[code]||gotLabels.en)+" "+itemName+" ("+roomName+")","vysledok-odmena-meno"));
            const openBtn=action((openRoomLabels[code]||openRoomLabels.en)+": "+roomName,()=>{
              clearTimeout(timer);
              panel.hide();
              document.dispatchEvent(new CustomEvent("mesto:otvor-izbu",{
                detail:{roomId:hInfo.roomId,itemId:f.vec||null,petId:f.zvieratko||null}
              }));
            });
            openBtn.classList.add("otvorit-izbu-btn");
            openBtn.dataset.otvoritIzbu=hInfo.roomId;
            msg.append(openBtn);
          }else{
            msg.append(node("p",tr("★ Výborne! Niečo nové pribudlo v tvojom dome.","★ Well done! Something new has appeared in your house.")));
          }
        }
        if(f.kind==="bonus" && f.zmenaMinci===10)msg.append(node("p",tr("★ Výborne! Získavaš 10 mincí.","★ Well done! You earn 10 coins.")));
        if(f.koniecSkusky)msg.append(node("p",tr("Výsledok skúšky","Test result")+" "+f.koniecSkusky.spravne+"/10 · "+tr("Stupeň","Practice level")+" "+f.koniecSkusky.uroven));
        task.append(msg);
        const liveRoute=MestoMix.route(state,branch);
        const canContinue=Boolean(liveRoute && (liveRoute.ciel || MestoMix.active(state) || (branch==="draha" && MestoDraha.quote(state)) || (branch==="auto" && garageExpansion())));
        const autoAdvance=f.spravna && f.kind!=="bonus" && !f.koniecSkusky && !f.limitKrokovNovy && !f.limitMinciNovy && canContinue && !f.stavba?.prestavba?.hotovo && !f.parcelaHotovo;
        const odmenaInfo=typeof MestoOdmena!=="undefined"?MestoOdmena.peek({
          token:f.id,
          correct:Boolean(f.spravna),
          partial:Boolean(f.ciastocna),
          step:Boolean(f.krok),
          badge:Boolean(f.odznak),
          itemOrPet:Boolean(f.vec || f.zvieratko),
          bonusWin:Boolean(f.kind==="bonus" && f.zmenaMinci>0),
          examResult:f.koniecSkusky || null,
          lang:code,
        }):null;
        const advanceNow=()=>{clearTimeout(timer);if(panel.mode==="school" && selection===choice){if(canContinue)ask(f.id);else panel.back();}};
        if(odmenaInfo && typeof MestoOdmena!=="undefined"){
          MestoOdmena.mount(task,msg,odmenaInfo,{
            ozdoby:state.priebeh?.ozdoby,
            lang:code,
            animate:odmenaInfo.fresh,
            onTapSkip:autoAdvance?advanceNow:null,
          });
          MestoOdmena.consumeFresh(f.id);
        }
        if(autoAdvance) {
          hint="pokracovanie";
          const waitMs=odmenaInfo?MestoOdmena.delayMs(odmenaInfo):(f.krok?2600:f.odznak?1400:850);
          timer=setTimeout(advanceNow,waitMs);
        } else {
          const btn=canContinue
            ? action(tr("Ďalšia otázka","Next question"),()=>ask(f.id))
            : action(tr("Späť do mesta","Back to town"),()=>panel.back());
          btn.classList.add("hlavne");
          task.append(btn);
        }
      } else if(offer) {
        hint="ponukaUrovne";
        task.append(node("h3",schoolName(id)+" · "+tr("Vyskúšať stupeň","Try level")+" "+offer.ciel+"?"));
        for(const [yes,title] of [[true,tr("Vyskúšať","Try it")],[false,tr("Ešte zostať","Stay here")]]) {
          const btn=action(title,()=>current(st=>MestoMix.decide(st,branch,offer.id,yes)));
          if(yes)btn.classList.add("hlavne");
          task.append(btn);
        }
      } else if(!saving){
        const btn=action(tr("Ďalšia otázka","Next question"),()=>ask());
        btn.classList.add("hlavne");
        task.append(btn);
      }
      const step=document.getElementById("krok-postup");
      const first=MestoStavba.staviaDom(state.priebeh);
      const expansion=branch==="auto"&&garageExpansion();
      step.parentElement.hidden=!!track || (!first && !route.ciel && !expansion);
      const stepCur=first?state.priebeh.prvyDom:city.partial[branch]||0;
      step.textContent=stepCur+"/"+rules.prahKroku;
      step.style.setProperty("--p",String(Math.max(0,Math.min(100,Math.round((stepCur/Math.max(1,rules.prahKroku))*100))))+"%");
      step.parentElement.classList.toggle("limit-plny",!first && limitInfo.stepLimit);
      step.parentElement.dataset.limit=!first && limitInfo.stepLimit?"1":"";
      const bonusEl=document.getElementById("bonus-postup");
      const bonusCur=MestoMix.counter(state);
      bonusEl.textContent=bonusCur+"/10";
      bonusEl.style.setProperty("--p",String(Math.max(0,Math.min(100,Math.round((bonusCur/10)*100))))+"%");
      if(expansion)body.append(node("p","L"+(expansion.level+1)+" · "+expansion.done+"/"+expansion.steps));
      return hint;
  }
  function claimBadges(keys){
    return commit(st=>MestoOdznaky.claim(st,keys)).then(snap=>{
      if(snap && ["ulozene","docasne"].includes(snap.vysledok)){
        document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"vyhra"}));
      }
    });
  }
  // Only announcements are queued. Coins are still awarded by the saved claim.
  const question=document.getElementById("otazkovy-dialog");
  const island=document.getElementById("ostrov"), welcome=document.getElementById("uvitanie-dom");
  const dock=document.querySelector(".dok-pas");
  const toastSize=new ResizeObserver(layoutToast);
  const toastDialogs=new MutationObserver(layoutToast);
  function makeToast(entry,code){
    const t=MestoOdznakyText.get(code);
    const [title]=MestoOdznakyText.badge(code,entry.id);
    const button=node("button",undefined,"odznak-toast");
    button.type="button";
    button.lang=code;
    button.setAttribute("aria-live","polite");
    button.setAttribute("aria-atomic","true");
    button.onfocus=button.onblur=()=>queueMicrotask(layoutToast);
    button.onclick=()=>{
      if(toast?.button!==button)return;
      badgeQueue.shift();
      progressTab="badges";
      openBadgeId=entry.id;
      show("pokrok");
      body.querySelector(".odznak-karta.rozbaleny")?.scrollIntoView({block:"center"});
    };
    const copy=node("span",undefined,"odznak-toast-text");
    copy.append(node("small",t.newBadge+" · "+t.tiers[entry.tier]),node("strong",title));
    button.append(MestoOdznaky.medalElement(entry.id,entry.tier,36),copy,node("em","+"+pocetMinci(entry.reward,code)));
    return button;
  }
  function makeChapterToast(entry,code){
    const conf=read().nastavenia;
    const t=odomknutieText[code]||odomknutieText.sk;
    const title=nazovStavby(entry.id,conf);
    const button=node("button",undefined,"odznak-toast kapitola-toast");
    button.type="button";
    button.lang=code;
    button.dataset.kapitolaOdomknuta=entry.id;
    button.setAttribute("aria-live","polite");
    button.setAttribute("aria-atomic","true");
    button.onfocus=button.onblur=()=>queueMicrotask(layoutToast);
    button.onclick=()=>{
      if(toast?.button!==button)return;
      badgeQueue.shift();
      layoutToast();
      if(panel.mode==="school"){panel.back();}
      else if(dialog.open)dialog.close();
      window.aktivnyOstrov?.focusSite(entry.id);
    };
    const imgWrap=node("span",undefined,"kapitola-toast-obr");
    imgWrap.setAttribute("aria-hidden","true");
    imgWrap.append(goalPreview(entry.id));
    const copy=node("span",undefined,"odznak-toast-text");
    copy.append(node("small","🎉 "+t.unlocked),node("strong",title));
    button.append(imgWrap,copy,node("em",t.showMap));
    return button;
  }
  // The island's grid cell already excludes the header and bottom controls.
  // Keep the interactive toast in the active modal's focus and hit-test layer.
  function placeToast(button){
    if(document.hidden || document.body.dataset.pohlad!=="hra" ||
       document.querySelector("dialog[open]:not(#otazkovy-dialog),#mapa-vyber:focus-within,.mapa canvas:focus-visible"))return false;
    const host=question.open?question:document.body;
    if(button.parentNode!==host)host.append(button);
    const map=island.getBoundingClientRect(), card=(question.open?question:welcome).getBoundingClientRect();
    const beside=card.width && card.left-map.left>=210;
    // At 10/10 on a landscape phone the player stands below the fountain on
    // the left. Use the clear space below the welcome card on the right.
    const below=beside && !question.open && card.right>map.right-16;
    const left=below?card.left:map.left+8;
    const right=below?card.right-4:(beside?card.left:map.right)-8;
    const bottom=Math.min(map.bottom,card.width&&!beside?card.top:Infinity);
    const top=Math.max(map.top+8,dock.getBoundingClientRect().bottom+4);
    button.style.maxWidth=Math.min(360,right-left)+"px";
    button.hidden=false;
    const {width,height}=button.getBoundingClientRect();
    // On short landscape phones the dock flanks the map instead of sitting above it.
    let y=top+height<=bottom-4?top:map.top+8;
    if(below)y=card.bottom+Math.max(3,(bottom-card.bottom-height)/2);
    else if(beside&&!question.open)y=bottom-height-8;
    button.style.left=left+(right-left-width)/2+"px";
    button.style.top=y+"px";
    const box=button.getBoundingClientRect();
    if(box.top<map.top || box.bottom>bottom-2 || width>right-left)return false;
    return !Array.from(dock.querySelectorAll("button")).some(control=>{
      const b=control.getBoundingClientRect();
      return b.width && b.bottom>box.top && b.top<box.bottom && b.left<box.right && b.right>box.left;
    });
  }
  function layoutToast(){
    const entry=badgeQueue[0];
    if(toast && toast.entry!==entry){
      clearTimeout(toast.timer);
      toast.button.remove();
      toast=null;
    }
    if(!entry){
      toastSize.disconnect();
      toastDialogs.disconnect();
      return;
    }
    const code=kodRozhrania(read().nastavenia);
    const make=e=>e.kind==="chapter"?makeChapterToast(e,code):makeToast(e,code);
    if(!toast){
      toast={entry,button:make(entry),remaining:entry.kind==="chapter"?5600:4400};
      for(const el of [island,dock,question,welcome])toastSize.observe(el);
      toastDialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open","data-pohlad"]});
    }else if(toast.button.lang!==code){
      toast.button.remove();
      toast.button=make(entry);
    }
    const visible=placeToast(toast.button);
    toast.button.hidden=!visible;
    if(!visible || document.activeElement===toast.button){
      if(toast.timer){
        clearTimeout(toast.timer);
        toast.remaining-=performance.now()-toast.start;
        toast.timer=null;
      }
    }else if(!toast.timer){
      if(toast.start===undefined)document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"vyhra"}));
      toast.start=performance.now();
      toast.timer=setTimeout(()=>{badgeQueue.shift();layoutToast();},toast.remaining);
    }
  }
  document.addEventListener("visibilitychange",layoutToast);
  for(const event of ["focusin","focusout"])island.addEventListener(event,()=>queueMicrotask(layoutToast));
  function syncProgressNotifications(state){
    const summary=MestoOdznaky.evaluate(state);
    const openBtn=document.getElementById("otvor-pokrok");
    if(openBtn){
      let dot=openBtn.querySelector(".pokrok-bodka");
      const count=summary.unclaimed.length;
      if(count>0){
        if(!dot){dot=node("span",undefined,"pokrok-bodka");openBtn.append(dot);}
        dot.textContent=String(count);
        dot.hidden=false;
      }else if(dot){
        dot.hidden=true;
      }
    }
    const unlockedNow=new Set();
    for(const item of summary.items){
      for(let i=0;i<item.reached;i++){
        const tier=item.single?3:i+1;
        unlockedNow.add(item.id+":"+tier);
      }
    }
    const city=MestoStavba.city(state.priebeh);
    const chaptersNow=new Set(Object.keys(MestoStavba.KAPITOLY).filter(id=>MestoStavba.odomknutaStavba(city,id)));
    if(knownChapters===null)knownChapters=chaptersNow;
    if(knownUnlocked===null){
      knownUnlocked=unlockedNow;
      return summary;
    }
    badgeQueue=badgeQueue.filter(entry=>entry.kind==="chapter" || summary.unclaimed.some(u=>u.key===entry.key));
    if(state.nastavenia?.zvolenyJazyk && state.nastavenia?.vek!==null){
      for(const u of summary.unclaimed){
        if(!knownUnlocked.has(u.key))badgeQueue.push(u);
      }
      if(state.priebeh.prvyDom==null){
        for(const id of chaptersNow){
          if(!knownChapters.has(id) && !badgeQueue.some(e=>e.key==="chapter:"+id)){
            badgeQueue.push({kind:"chapter",key:"chapter:"+id,id});
          }
        }
      }
    }
    if(badgeQueue.length || toast)queueMicrotask(layoutToast);
    knownUnlocked=unlockedNow;
    knownChapters=chaptersNow;
    return summary;
  }
  function progressBar(ratio,cls=""){
    const track=node("div",undefined,"pokrok-pas"+(cls?" "+cls:""));
    const fill=node("span");
    fill.style.width=Math.round(Math.max(0,Math.min(1,ratio))*100)+"%";
    track.append(fill);
    return track;
  }
  const practiceLabels={
    sk:["Tréning bez odmeny","Späť k predmetom","Pre tento predmet teraz nie je dostupná otázka."],
    en:["Practise without a reward","Back to subjects","No question is available for this subject right now."],
    de:["Ohne Belohnung üben","Zurück zu den Fächern","Für dieses Fach ist gerade keine Frage verfügbar."],
    ru:["Тренировка без награды","К предметам","Сейчас нет доступных вопросов по этому предмету."],
    "zh-Hans":["练习（无奖励）","返回科目","此科目暂时没有可用的问题。"],
    ja:["報酬なしで練習","教科にもどる","この教科には今出せる問題がありません。"],
    hi:["बिना इनाम के अभ्यास","विषयों पर वापस जाएँ","इस विषय के लिए अभी कोई प्रश्न उपलब्ध नहीं है।"]
  };
  let checkTraining=null;
  function train(id){
    const conf=MestoPredmety.settings(read()),code=kodRozhrania(conf);
    const [title,back,empty]=practiceLabels[code];
    const box=node("dialog",undefined,"predmet-trening"),host=node("section",undefined,"ucebna-uloha");
    const end=action(back,()=>box.close());
    box.lang=code;box.dataset.subject=id;
    box.setAttribute("aria-label",title+" · "+schoolName(id));
    box.append(node("strong",title+" · "+schoolName(id)),host,end);
    let activeTask=null;
    function valid(state){
      const now=MestoPredmety.settings(state);
      if(box.open && dialog.open && kodRozhrania(now)===code && now.rocnik===conf.rocnik &&
          (!activeTask || MestoMix.allowed(state,{subject:id,zadanie:activeTask,kind:"regular"})))return true;
      box.close();
      return false;
    }
    checkTraining=valid;
    box.onclose=()=>{if(typeof MestoHlas!=="undefined")MestoHlas.stop();if(checkTraining===valid)checkTraining=null;box.remove();};
    document.body.append(box);box.showModal();
    async function next(){
      const state=read();
      if(!valid(state))return;
      if(typeof MestoBanky!=="undefined"&&MestoBanky.ensureFor){
        await MestoBanky.ensureFor(state).catch(()=>{});
        if(!valid(read()))return;
      }
      const item=MestoMix.training(read(),id);
      activeTask=item?.q.task;
      if(!item){host.replaceChildren(node("p",empty));return;}
      const {q,id:token}=item,key=q.task.idOtazky;
      const display=text=>MestoPrekladUloh.display(key,text,code,conf.rocnik);
      const answers=node("div"),promptText=display(q.prompt),prompt=node("h3",promptText);
      const optTexts=Array.isArray(q.options)?q.options.map(display):[];
      const promptNode=typeof MestoHlas!=="undefined"?MestoHlas.attach(prompt,promptText,q.sourceLang||code,code,id,optTexts):prompt;
      const diag=typeof MestoDiagramy!=="undefined"?MestoDiagramy.create(key,promptText,id):null;
      let graded=false;
      host.replaceChildren(...(diag?[promptNode,diag,answers]:[promptNode,answers]));box.scrollTop=0;
      answers.inert=true;
      MestoOdpovede.render(answers,q,conf.jazyk,"practice/"+token,value=>{
        if(graded||!answers.isConnected||answers.inert||!valid(read()))return;
        const credit=MestoOdpovede.grade(q,value);
        if(credit==null)return;
        if(typeof MestoHlas!=="undefined")MestoHlas.stop();
        graded=true;
        MestoOdpovede.sound(credit);
        const odmenaInfo=typeof MestoOdmena!=="undefined"?MestoOdmena.recordAndPlay({
          token:"practice/"+token,
          correct:credit===1,
          partial:credit===0.5,
          lang:code,
          soundEnabled:Boolean(window.MestoZvukStav?.()),
        }):null;
        const prefix=credit===1?"✓ ":q.kind==="chyba"?"":(credit===0.5?"½ ":"")+
          (q.required===2?tr("Správne odpovede","Correct answers"):tr("Správna odpoveď","Correct answer"))+" · ";
        const result=node("p",prefix+MestoOdpovede.solution({...q,answers:q.answers.map(display)},code));
        result.style.whiteSpace="pre-line";result.setAttribute("role","status");
        const chosenText=credit<1?[].concat(value).map(display).filter(Boolean).join(" · "):"";
        const myLabels=tvojaOdpovedText[code] || tvojaOdpovedText.en;
        const myNode=chosenText?node("p",myLabels[q.required===2?1:0]+" · "+chosenText,"vysledok-moja"):null;
        const whyText=display(q.why);
        const whyEl=node("p",whyText);
        const whyNode=whyText && typeof MestoHlas!=="undefined"?MestoHlas.attachExplanation(whyEl,whyText,q.sourceLang||code,code):whyEl;
        const more=action(tr("Ďalšia otázka","Next question"),next);
        answers.replaceChildren(...(myNode?[result,myNode,whyNode,more]:[result,whyNode,more]));
        if(odmenaInfo && typeof MestoOdmena!=="undefined"){
          MestoOdmena.mount(answers,result,odmenaInfo,{
            ozdoby:read()?.priebeh?.ozdoby,
            lang:code,
            animate:odmenaInfo.fresh,
            compact:true,
          });
          MestoOdmena.consumeFresh("practice/"+token);
        }
        more.focus({preventScroll:true});
      },code,conf.rocnik);
      if(await MestoHistoria.observe({...q.task,subject:id,prompt:prompt.textContent},token,"trening",null,answers))answers.inert=false;
      else if(answers.isConnected)host.replaceChildren(node("p",empty));
    }
    next();
  }
  function progressView(state,city){
    const conf=MestoPredmety.settings(state), code=kodRozhrania(conf);
    const t=MestoOdznakyText.get(code), summary=MestoOdznaky.evaluate(state);

    // 1. Hero header: rank emblem, title, grade, stars, badge count and next-rank bar.
    const hero=node("section",undefined,"pokrok-hlava");
    const heroTop=node("div",undefined,"pokrok-hlava-horna");
    const rankIcon=MestoOdznaky.medalElement(
      ["prvy_dom","hviezdy","domy","majster","velkomesto"][summary.rank] || "hviezdy",
      summary.rank===0?1:summary.rank<3?2:3,
      58
    );
    const heroText=node("div",undefined,"pokrok-hlava-text");
    const heroMeta=node("p",undefined,"pokrok-hlava-meta");
    const mot=typeof MestoMotivacia!=="undefined"?MestoMotivacia:null;
    const mt=mot?mot.textFor(code):null;
    const sr=mot?mot.streak(state.priebeh):null;
    heroMeta.append(
      node("span",t.grade+" "+conf.rocnik),
      node("span","★ "+(state.priebeh.hviezdy || 0)),
      node("span",summary.earnedCount+"/"+summary.totalTiers+" "+t.medals)
    );
    if(sr){
      const streakBadge=node("span","🔥 "+sr.current+" "+mot.dayWord(code,sr.current)+(sr.best>sr.current?" · "+mt.best+" "+sr.best:""),"pokrok-seria"+(sr.doneToday?" splnena":""));
      streakBadge.title=mt.streak+(sr.doneToday?" · "+mt.doneToday:"")+(sr.nextGoal?" · "+mt.nextGoal+": "+sr.nextGoal:"");
      heroMeta.append(streakBadge);
    }
    heroText.append(
      node("small",t.rankLabel,"pokrok-stitek"),
      node("h3",t.ranks[summary.rank]),
      heroMeta
    );
    heroTop.append(rankIcon,heroText);
    hero.append(heroTop);
    const rankLine=node("div",undefined,"pokrok-hodnost-pas");
    rankLine.append(
      node("span",summary.nextRankAt==null?t.maxRank:t.nextRank+": "+summary.earnedCount+"/"+summary.nextRankAt),
      progressBar(summary.rankProgress,"zlaty")
    );
    hero.append(rankLine);

    if(summary.totalUnclaimedCoins>0){
      const banner=node("div",undefined,"pokrok-vyzdvihnut-vsetko");
      banner.append(
        node("span",t.readyToClaim+" ("+summary.unclaimed.length+") · +"+money(summary.totalUnclaimedCoins)),
        action(t.claimAll+" · +"+money(summary.totalUnclaimedCoins),()=>claimBadges(null),saving)
      );
      hero.append(banner);
    }else if(summary.closest){
      const cItem=summary.closest.item;
      const [cTitle]=MestoOdznakyText.badge(code,cItem.id);
      const near=node("div",undefined,"pokrok-najblizsie");
      near.append(MestoOdznaky.medalElement(cItem.id,cItem.tier,36));
      const nearBody=node("div");
      nearBody.append(
        node("small",t.closest),
        node("strong",cTitle+" · "+cItem.value+"/"+cItem.nextGoal),
        progressBar(cItem.ratio)
      );
      near.append(nearBody);
      hero.append(near);
    }
    body.append(hero);

    const pokrokUxText={
      sk:{continueKicker:"Rozrobená činnosť",nextKicker:"Ďalší krok",continueBtn:"Pokračovať",rewardPerRight:"+{n} za odpoveď",moreShortcuts:"Ďalšie skratky a aktivity ({n})",storyKind:"Príbeh obyvateľa",festivalKind:"Slávnosť na pláži"},
      en:{continueKicker:"Up next",nextKicker:"Next step",continueBtn:"Continue",rewardPerRight:"+{n} per answer",moreShortcuts:"More shortcuts & activities ({n})",storyKind:"Town story",festivalKind:"Beach festival"},
      de:{continueKicker:"Weiter geht’s",nextKicker:"Nächster Schritt",continueBtn:"Weiter",rewardPerRight:"+{n} pro Antwort",moreShortcuts:"Weitere Aktivitäten ({n})",storyKind:"Bewohner-Geschichte",festivalKind:"Strandfest"},
      ru:{continueKicker:"Продолжить дело",nextKicker:"Следующий шаг",continueBtn:"Продолжить",rewardPerRight:"+{n} за ответ",moreShortcuts:"Другие разделы ({n})",storyKind:"История жителя",festivalKind:"Праздник на пляже"},
      "zh-Hans":{continueKicker:"继续进行",nextKicker:"下一步",continueBtn:"继续",rewardPerRight:"每题 +{n}",moreShortcuts:"更多快捷入口（{n}）",storyKind:"居民故事",festivalKind:"海滩节庆"},
      ja:{continueKicker:"つづきから",nextKicker:"つぎのステップ",continueBtn:"つづける",rewardPerRight:"1問 +{n}",moreShortcuts:"ほかのアクティビティ（{n}）",storyKind:"住民のおはなし",festivalKind:"ビーチのまつり"},
      hi:{continueKicker:"आगे बढ़ो",nextKicker:"अगला कदम",continueBtn:"जारी रखो",rewardPerRight:"हर उत्तर +{n}",moreShortcuts:"और शॉर्टकट व गतिविधियाँ ({n})",storyKind:"निवासी की कहानी",festivalKind:"तट का उत्सव"},
    };
    const ux=pokrokUxText[code]||pokrokUxText.en;
    const progressMedallion=(key)=>{
      const ic=FactoryWorkshop.picture(key);
      ic.classList.add("pokrok-kronika-ikona");
      ic.setAttribute("aria-hidden","true");
      return ic;
    };
    const roleEmoji={pekar:"🥖",kapitan:"⚓",babka:"🌿",dievca:"🎵"};
    const pickPrimaryContinue=()=>{
      const p=state.priebeh;
      const dr=pravidlaOdmenMatematiky();
      const dd=p.denneOdmeny;
      const today=miestnyDatum();
      const atCoinCap=Boolean(dd && dd.datum>=today && dd.mince>=dr.stropMinci);
      const atStepCap=Boolean(dd && dd.datum>=today && dd.kroky>=dr.stropKrokov);
      if(p.prvyDom==null && typeof MestoUlohyObyvatelov!=="undefined"){
        const avail=MestoUlohyObyvatelov.availableRoles?.(state)||[];
        const startedRole=avail.find(r=>!MestoUlohyObyvatelov.hasCompletedToday(p,r,today) && MestoUlohyObyvatelov.stepOf(p,r,today)>0);
        if(startedRole){
          const done=MestoUlohyObyvatelov.stepOf(p,startedRole,today);
          const ic=node("span",roleEmoji[startedRole]||"⭐","pokrok-pokracovat-ikona");
          ic.setAttribute("aria-hidden","true");
          return {
            kind:"story",
            kicker:ux.storyKind,
            title:MestoUlohyObyvatelov.titleFor(startedRole,code),
            detail:done+"/"+(MestoUlohyObyvatelov.STEPS_PER_STORY||3),
            rewardText:atCoinCap?"":"+"+money(MestoUlohyObyvatelov.FULL_REWARD),
            iconEl:ic,
            onOpen:()=>{if(dialog.open)dialog.close();MestoUlohyObyvatelov.open(startedRole);},
          };
        }
      }
      const goals=MestoStavba.ciele(state);
      if(goals.length>0){
        const started=[...goals].filter(g=>g.postup>0).sort((a,b)=>(b.postup/Math.max(1,b.prah))-(a.postup/Math.max(1,a.prah)));
        const g=started[0]||goals[0];
        const gKey=g.kluc || g.id;
        const gTitle=g.podvozok?hernyText(conf,...CASTI_AUTA[0]):nazovStavby(g.id,conf);
        let gDetail=g.postup+"/"+g.prah;
        if(g.prestavba){
          gDetail=g.prestavba.facility
            ?"L"+g.prestavba.from+" → L"+g.prestavba.to+" · "+g.faza+"/"+g.celkom+" · "+g.postup+"/"+g.prah
            :"L"+g.prestavba.from+" → L"+g.prestavba.to+" · "+g.postup+"/"+g.prah;
        }else if(g.parcela){
          gDetail=g.faza+"/"+g.celkom+" · "+g.postup+"/"+g.prah;
        }
        const ic=node("span",undefined,"pokrok-pokracovat-ikona pokrok-pokracovat-platno");
        ic.append(goalPreview(g.id));
        ic.setAttribute("aria-hidden","true");
        return {
          kind:"goal",
          kicker:g.postup>0?ux.continueKicker:ux.nextKicker,
          title:gTitle,
          detail:gDetail,
          rewardText:(atCoinCap||atStepCap)?"":ux.rewardPerRight.replace("{n}",money(dr.odmena)),
          iconEl:ic,
          onOpen:()=>{if(dialog.open)dialog.close();openGoal(gKey);},
        };
      }
      if(p.prvyDom==null && typeof MestoUlohyObyvatelov!=="undefined"){
        const avail=MestoUlohyObyvatelov.availableRoles?.(state)||[];
        const nextRole=avail.find(r=>!MestoUlohyObyvatelov.hasCompletedToday(p,r,today));
        if(nextRole){
          const ic=node("span",roleEmoji[nextRole]||"⭐","pokrok-pokracovat-ikona");
          ic.setAttribute("aria-hidden","true");
          return {
            kind:"story",
            kicker:ux.storyKind,
            title:MestoUlohyObyvatelov.titleFor(nextRole,code),
            detail:"0/"+(MestoUlohyObyvatelov.STEPS_PER_STORY||3),
            rewardText:atCoinCap?"":"+"+money(MestoUlohyObyvatelov.FULL_REWARD),
            iconEl:ic,
            onOpen:()=>{if(dialog.open)dialog.close();MestoUlohyObyvatelov.open(nextRole);},
          };
        }
      }
      if(p.prvyDom==null && typeof MestoSlavnosti!=="undefined"){
        const fest=MestoSlavnosti.currentFestival?.();
        if(fest && !MestoSlavnosti.isDone?.(p,fest)){
          const festInfo=typeof MestoSviatky!=="undefined"?MestoSviatky.describe(fest.id,code):null;
          const ic=node("span",festInfo?.icon||"🏖️","pokrok-pokracovat-ikona");
          ic.setAttribute("aria-hidden","true");
          return {
            kind:"festival",
            kicker:ux.festivalKind,
            title:festInfo?.name||MestoSlavnosti.mapTitle(code),
            detail:(MestoSlavnosti.stepOf?.(p,fest)||0)+"/"+(MestoSlavnosti.STEPS_PER_FESTIVAL||3),
            rewardText:atCoinCap?"":"+"+money(MestoSlavnosti.FULL_REWARD||15),
            iconEl:ic,
            onOpen:()=>{if(dialog.open)dialog.close();MestoSlavnosti.open();},
          };
        }
      }
      if(typeof MestoAtelier!=="undefined" && MestoAtelier.hasEarlyAccess(state)){
        const aState=typeof AtelierRules!=="undefined"?AtelierRules.readState(p):null;
        const needsArt=!aState || aState.tier<3 || !AtelierRules.hasSavedCrest(p);
        if(needsArt){
          return {
            kind:"atelier",
            kicker:ux.nextKicker,
            title:MestoAtelier.textFor(code).title,
            detail:MestoAtelier.progressBannerText(state,code),
            rewardText:"",
            iconEl:progressMedallion("atelier"),
            onOpen:()=>{if(dialog.open)dialog.close();MestoAtelier.open();},
          };
        }
      }
      if(typeof MestoHudobnaSkola!=="undefined" && MestoHudobnaSkola.hasEarlyAccess(state) && (Number(p.hudba?.level)||1)<5){
        const ht=MestoHudobnaSkola.textFor(code);
        return {
          kind:"hudba",
          kicker:ux.nextKicker,
          title:MestoHudobnaSkola.hasBellTower(state)?ht.titleTower:ht.titleEarly,
          detail:MestoHudobnaSkola.progressBannerText(state,code),
          rewardText:"",
          iconEl:progressMedallion("hudba"),
          onOpen:()=>{if(dialog.open)dialog.close();MestoHudobnaSkola.open();},
        };
      }
      if(typeof MestoKronika!=="undefined" && MestoKronika.isUnlocked(state)){
        const kt=MestoKronika.textFor(code);
        return {
          kind:"kronika",
          kicker:ux.nextKicker,
          title:kt.title,
          detail:MestoKronika.progressBannerText(state,code),
          rewardText:"",
          iconEl:progressMedallion("kronika"),
          onOpen:()=>{if(dialog.open)dialog.close();MestoKronika.open();},
        };
      }
      return null;
    };

    const primary=pickPrimaryContinue();
    if(primary){
      const contCard=node("section",undefined,"pokrok-pokracovat-karta");
      contCard.dataset.pokrokPokracovat="1";
      contCard.dataset.pokrokTyp=primary.kind;
      const contInfo=node("div",undefined,"pokrok-pokracovat-text");
      const contMeta=node("div",undefined,"pokrok-pokracovat-meta");
      contMeta.append(node("small",primary.kicker,"pokrok-stitek"),node("strong",primary.title));
      const detailLine=node("p",undefined,"pokrok-pokracovat-pod");
      detailLine.append(node("span",primary.detail));
      if(primary.rewardText){
        detailLine.append(node("span",primary.rewardText,"pokrok-pokracovat-odmena"));
      }
      contMeta.append(detailLine);
      contInfo.append(primary.iconEl,contMeta);
      const contBtn=action(ux.continueBtn,primary.onOpen);
      contBtn.classList.add("hlavne","pokrok-pokracovat-btn");
      contBtn.dataset.pokrokPokracovatBtn="1";
      contCard.append(contInfo,contBtn);
      body.append(contCard);
    }

    const shortcutsGrid=node("div",undefined,"pokrok-skratky-mriezka");
    shortcutsGrid.dataset.pokrokSkratky="1";

    if(typeof MestoKronika!=="undefined"&&MestoKronika.isUnlocked(state)){
      const kt=MestoKronika.textFor(code);
      const kronikaCard=node("section",undefined,"pokrok-kronika-karta");
      kronikaCard.dataset.pokrokKronika="1";
      const kInfo=node("div",undefined,"pokrok-kronika-text");
      const kIcon=progressMedallion("kronika");
      const kBody=node("div");
      kBody.append(node("strong",kt.title),node("small",MestoKronika.progressBannerText(state,code)));
      kInfo.append(kIcon,kBody);
      const kBtn=action(kt.openBtn,()=>{
        if(dialog.open)dialog.close();
        MestoKronika.open();
      });
      kBtn.classList.add("pokrok-kronika-btn");
      kronikaCard.append(kInfo,kBtn);
      shortcutsGrid.append(kronikaCard);
    }

    if(typeof MestoHudobnaSkola!=="undefined"&&MestoHudobnaSkola.hasEarlyAccess(state)){
      const ht=MestoHudobnaSkola.textFor(code);
      const hudbaCard=node("section",undefined,"pokrok-kronika-karta");
      hudbaCard.dataset.pokrokHudba="1";
      const hInfo=node("div",undefined,"pokrok-kronika-text");
      const hIcon=progressMedallion("hudba");
      const hBody=node("div");
      const hTitle=MestoHudobnaSkola.hasBellTower(state)?ht.titleTower:ht.titleEarly;
      hBody.append(node("strong",hTitle),node("small",MestoHudobnaSkola.progressBannerText(state,code)));
      hInfo.append(hIcon,hBody);
      const hBtn=action(ht.openBtn,()=>{
        if(dialog.open)dialog.close();
        MestoHudobnaSkola.open();
      });
      hBtn.classList.add("pokrok-hudba-btn");
      hudbaCard.append(hInfo,hBtn);
      shortcutsGrid.append(hudbaCard);
    }

    if(typeof MestoSviatky!=="undefined"&&typeof MestoKronika!=="undefined"){
      const st=MestoSviatky.uiText(code);
      const todayIso=MestoSviatky.todayDate();
      const todayList=MestoSviatky.holidaysOn(todayIso);
      const activeFest=typeof MestoSviatky.activeFestival==="function"?MestoSviatky.activeFestival(todayIso):null;
      const isBeachD1=!todayList.length&&Boolean(activeFest&&activeFest.dayOffset===1);
      const nextItem=todayList.length?todayList[0]:(isBeachD1?activeFest:MestoSviatky.upcoming(todayIso,1)[0]);
      const info=nextItem?MestoSviatky.describe(nextItem.id,code):null;
      if(info){
        const svCard=node("section",undefined,"pokrok-kronika-karta");
        svCard.dataset.pokrokSviatky="1";
        const sInfo=node("div",undefined,"pokrok-kronika-text");
        const sIcon=progressMedallion("sviatky");
        const sBody=node("div");
        const sub=todayList.length
          ?st.progressToday.replace("{flag}",info.flag).replace("{name}",info.name)
          :(isBeachD1&&st.progressActive
            ?st.progressActive.replace("{flag}",info.flag).replace("{name}",info.name)
            :st.progressUpcoming.replace("{flag}",info.flag).replace("{name}",info.name).replace("{date}",MestoSviatky.formatDate(nextItem.date,code)));
        sBody.append(node("strong",st.title),node("small",sub));
        sInfo.append(sIcon,sBody);
        const sBtn=action(st.openBtn,()=>{
          if(dialog.open)dialog.close();
          MestoKronika.open("holidays");
        });
        sBtn.classList.add("pokrok-sviatky-btn");
        svCard.append(sInfo,sBtn);
        shortcutsGrid.append(svCard);
      }
    }

    if(state?.priebeh?.prvyDom==null&&typeof MestoVyskusajRodica!=="undefined"){
      const rt=MestoVyskusajRodica.textFor(code);
      const ready=MestoVyskusajRodica.canStart(state);
      const rCard=node("section",undefined,"pokrok-kronika-karta");
      rCard.dataset.pokrokRodicKviz="1";
      const rInfo=node("div",undefined,"pokrok-kronika-text");
      const rIcon=progressMedallion("ucitel");
      const rBody=node("div");
      rBody.append(node("strong",rt.cardTitle),node("small",MestoVyskusajRodica.bannerText(state,code)));
      rInfo.append(rIcon,rBody);
      const rBtn=action(ready?rt.openBtn:rt.needMoreBtn.replace("{have}",String(MestoVyskusajRodica.poolFromState(state).length)),()=>{
        if(!ready)return;
        if(dialog.open)dialog.close();
        MestoVyskusajRodica.open();
      });
      rBtn.classList.add("pokrok-rodic-btn");
      rBtn.disabled=!ready;
      rBtn.dataset.openRodicKviz="1";
      rCard.append(rInfo,rBtn);
      shortcutsGrid.append(rCard);
    }

    if(typeof MestoAtelier!=="undefined"&&MestoAtelier.hasEarlyAccess(state)){
      const at=MestoAtelier.textFor(code);
      const aCard=node("section",undefined,"pokrok-kronika-karta pokrok-atelier-riadok");
      aCard.dataset.pokrokAtelier="1";
      const aInfo=node("div",undefined,"pokrok-kronika-text");
      const hasCrest=typeof AtelierRules!=="undefined"&&AtelierRules.hasSavedCrest(state.priebeh);
      let aIcon;
      if(hasCrest){
        aIcon=node("span",undefined,"pokrok-atelier-erb");
        aIcon.innerHTML=AtelierRules.crestSvg(AtelierRules.readState(state.priebeh).crest,28);
      }else{
        aIcon=progressMedallion("atelier");
      }
      aIcon.setAttribute("aria-hidden","true");
      const aBody=node("div");
      aBody.append(node("strong",at.title),node("small",MestoAtelier.progressBannerText(state,code)));
      aInfo.append(aIcon,aBody);
      const aBtn=action(at.openBtn,()=>{
        if(dialog.open)dialog.close();
        MestoAtelier.open();
      });
      aBtn.classList.add("pokrok-atelier-btn");
      aCard.append(aInfo,aBtn);
      shortcutsGrid.append(aCard);
    }

    if(typeof MestoLaboratorium!=="undefined"&&MestoLaboratorium.isUnlocked(state)){
      const lt=MestoLaboratorium.textFor(code);
      const lCard=node("section",undefined,"pokrok-kronika-karta pokrok-lab-karta");
      lCard.dataset.pokrokLab="1";
      const lInfo=node("div",undefined,"pokrok-kronika-text");
      const lIcon=progressMedallion("veda");
      const lBody=node("div");
      lBody.append(node("strong",lt.title),node("small",MestoLaboratorium.progressBannerText(state,code)));
      lInfo.append(lIcon,lBody);
      const lBtn=action(lt.openBtn,()=>{
        if(dialog.open)dialog.close();
        MestoLaboratorium.open();
      });
      lBtn.classList.add("pokrok-lab-btn");
      lCard.append(lInfo,lBtn);
      shortcutsGrid.append(lCard);
    }

    if(shortcutsGrid.childNodes.length){
      if(primary){
        const det=node("details",undefined,"pokrok-skratky-rozbal");
        det.dataset.pokrokRozbal="1";
        det.open=shortcutsExpanded;
        const sum=node("summary",ux.moreShortcuts.replace("{n}",String(shortcutsGrid.childNodes.length)),"pokrok-skratky-sum");
        det.addEventListener("toggle",()=>{if(det.isConnected && dialog.open)shortcutsExpanded=det.open;});
        det.append(sum,shortcutsGrid);
        body.append(det);
      }else{
        body.append(shortcutsGrid);
      }
    }

    if(typeof MestoProfily!=="undefined"&&MestoProfily.list){
      const idx=MestoProfily.list();
      if(idx&&idx.profily.length>1&&mot&&mt){
        const board=node("section",undefined,"rodina-nastenka");
        board.dataset.rodinaNastenka="1";
        board.append(node("h3","👨‍👩‍👧 "+mt.familyTitle));
        const sorted=[...idx.profily].sort((a,b)=>(b.domy-a.domy)||(b.mince-a.mince));
        for(const p of sorted){
          const rowEl=node("div",undefined,"rodina-riadok"+(p.id===idx.aktivnyId?" aktivny":""));
          rowEl.append(
            node("span",p.avatar+" "+p.meno+" · "+t.grade+" "+p.rocnik),
            node("strong",mt.houses+" "+p.domy+" · "+money(p.mince))
          );
          board.append(rowEl);
        }
        body.append(board);
      }
    }

    // 2. Sub-tabs inside My Progress: Badges | Subjects | Permits & vouchers.
    const subNav=node("div",undefined,"pokrok-taby");
    subNav.setAttribute("role","tablist");
    for(const [key,label,badgeCount,icon] of [
      ["badges",t.tabs.badges,summary.unclaimed.length,"🏅"],
      ["subjects",t.tabs.subjects,0,"📚"],
      ["goals",t.tabs.goals,0,"🎯"]
    ]){
      const btn=action("",()=>{progressTab=key;render();});
      const ico=node("span",icon,"pokrok-tab-ikona");ico.setAttribute("aria-hidden","true");
      btn.append(ico,node("span",label));
      btn.setAttribute("role","tab");
      btn.setAttribute("aria-selected",String(progressTab===key));
      btn.setAttribute("aria-pressed",String(progressTab===key));
      if(badgeCount>0){
        const pill=node("span",String(badgeCount),"pokrok-tab-pocet");
        btn.append(pill);
      }
      subNav.append(btn);
    }
    body.append(subNav);

    // 3a. Badges showcase across all 4 categories.
    if(progressTab==="badges"){
      for(const cat of summary.categories){
        const list=summary.items.filter(i=>i.cat===cat);
        const catEarned=list.reduce((sum,i)=>sum+i.reached,0);
        const catTotal=list.reduce((sum,i)=>sum+i.goals.length,0);
        const sec=node("section",undefined,"odznaky-kategoria");
        const head=node("div",undefined,"odznaky-kat-hlava");
        head.append(node("h3",t.categories[cat]),node("span",catEarned+"/"+catTotal));
        sec.append(head);
        const grid=node("div",undefined,"odznaky-mriezka");
        for(const item of list){
          const [bTitle,bDesc]=MestoOdznakyText.badge(code,item.id);
          const card=node("article",undefined,"odznak-karta"+(item.tier?" odomknuty tier-"+item.tier:" zamknuty")+(item.unclaimedCoins?" na-vyzdvihnutie":"")+(openBadgeId===item.id?" rozbaleny":""));
          const toggle=document.createElement("button");
          toggle.type="button";
          toggle.className="odznak-hlava";
          toggle.setAttribute("aria-expanded",String(openBadgeId===item.id));
          toggle.onclick=()=>{openBadgeId=openBadgeId===item.id?null:item.id;render();};
          toggle.append(MestoOdznaky.medalElement(item.id,item.tier,56));
          const stars=node("div",undefined,"odznak-hviezdy");
          stars.setAttribute("aria-hidden","true");
          const starTotal=item.single?1:3;
          for(let s=1;s<=starTotal;s++){
            const on=item.single?item.reached>=1:item.reached>=s;
            stars.append(node("span","★",on?"svieti":""));
          }
          toggle.append(stars,node("strong",bTitle));
          const tierLine=item.tier?t.tiers[item.tier]+(item.maxReached?" ✓":""):item.value+"/"+item.nextGoal;
          toggle.append(node("small",tierLine));
          toggle.append(progressBar(item.ratio,item.tier===3?"zlaty":""));
          card.append(toggle);

          if(item.unclaimedCoins>0){
            const claimBtn=action(t.claim+" +"+money(item.unclaimedCoins),()=>claimBadges(item.unclaimed.map(u=>u.key)),saving);
            claimBtn.className="stavba-akcia odznak-vyzdvihnut";
            card.append(claimBtn);
          }

          if(openBadgeId===item.id){
            const detail=node("div",undefined,"odznak-detail");
            detail.append(node("p",bDesc));
            const tiersRow=node("div",undefined,"odznak-stupne");
            for(let idx=0;idx<item.goals.length;idx++){
              const tierNum=item.single?3:idx+1;
              const done=item.value>=item.goals[idx];
              const chip=node("span",t.tiers[tierNum]+" · "+Math.min(item.value,item.goals[idx])+"/"+item.goals[idx]+" · +"+item.rewards[idx]+(done?" ✓":""),"odznak-stupen"+(done?" splneny":""));
              tiersRow.append(chip);
            }
            detail.append(tiersRow);
            card.append(detail);
          }
          grid.append(card);
        }
        sec.append(grid);
        body.append(sec);
      }
      if(mot&&mt){
        const builtCount=mot.builtCountFor(state.priebeh);
        const owned=mot.ownedTrophies(state.priebeh);
        const coins=state.priebeh.mince||0;
        const left=Math.max(0,mot.REQUIRED_BUILDINGS-builtCount);
        const tSec=node("section",undefined,"trofeje-sekcia");
        tSec.dataset.trofeje="1";
        tSec.append(node("h3","👑 "+mt.trophiesTitle));
        if(left>0){
          tSec.append(node("p",mt.trophiesLocked.replace("{n}",String(left)),"trofeje-poznamka"));
        }
        const tGrid=node("div",undefined,"trofeje-mriezka");
        for(const trf of mot.TROFEJE){
          const has=owned.includes(trf.id);
          const card=node("article",undefined,"trofej-karta"+(has?" ziskana":""));
          const ico=node("span",trf.icon,"trofej-ikona");ico.setAttribute("aria-hidden","true");
          card.append(ico,node("strong",trf.names[code]||trf.names.en));
          if(has){
            card.append(node("small",mt.trophyOwned));
          }else if(left>0){
            card.append(node("small",money(trf.cost)));
          }else if(coins<trf.cost){
            card.append(node("small",mt.trophyNeedCoins.replace("{n}",money(trf.cost-coins))));
          }else{
            const buyBtn=action(mt.trophyBuy.replace("{n}",money(trf.cost)),async()=>{
              const snap=await commit(st=>mot.buyTrophy(st,trf.id),true);
              if(snap&&["ulozene","docasne"].includes(snap.vysledok)){
                document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"vyhra"}));
              }
            },saving);
            buyBtn.dataset.trofejKupit=trf.id;
            card.append(buyBtn);
          }
          tGrid.append(card);
        }
        tSec.append(tGrid);
        body.append(tSec);
      }
      return;
    }

    // 3b. Visual subject cards.
    if(progressTab==="subjects"){
      const grid=node("div",undefined,"predmety-mriezka");
      for(const id of ["matematika",...MestoPredmety.offered(conf.jazyk,conf.rocnik)]){
        const rec=id==="matematika"?stavMatematiky(state.priebeh):MestoPredmety.stateFor(state.priebeh,id);
        const title=schoolName(id);
        const badges=rec.odznaky || [];
        const card=node("article",undefined,"predmet-karta");
        const icon=node("span",MestoOdznaky.subjectIcon(id),"predmet-ikona predmet-"+id);
        icon.setAttribute("aria-hidden","true");
        const infoBox=node("div",undefined,"predmet-info");
        infoBox.append(node("h3",title));
        const meta=node("p",t.level+" "+rec.uroven+"/9"+(badges.length?" · ★ "+t.topicMaster+" × "+badges.length:""));
        infoBox.append(meta,progressBar(Math.min(1,rec.uroven/9),badges.length?"zlaty":""));
        const start=action(practiceLabels[code][0],()=>train(id));
        start.dataset.trening=id;
        start.setAttribute("aria-label",practiceLabels[code][0]+" · "+title);
        infoBox.append(start);
        card.append(icon,infoBox);
        grid.append(card);
      }
      body.append(grid);
      return;
    }

    // 3c. Permits & district vouchers goals with progress bars and clear reward tags.
    const tasks=city.tasks;
    const goalList=node("div",undefined,"ulohy-mriezka");
    const goalDefs=[
      [tr("Majster témy · rôzne odznaky","Topic master · distinct badges"),tasks.badges.length,[5,10],[t.permitReward,t.voucherReward]],
      [tr("Správne pri továrňach","Correct factory answers"),tasks.factory,[150,300],[t.permitReward,t.voucherReward]],
      [schoolName("matematika"),tasks.math,[300],[t.voucherReward]],
      [name(MestoPredmety.names.chemia),tasks.chemistry,[150],[t.voucherReward]],
      [tr("Správne zopakované otázky","Correctly repeated questions"),tasks.repeats,[25],[t.permitReward]],
      [tr("Opravené chyby","Corrected mistakes"),tasks.fixes,[60],[t.voucherReward]],
      [tr("Série desiatich správnych odpovedí","Runs of ten correct answers"),tasks.runs,[3],[t.permitReward]]
    ];
    for(const [label,total,goals,rewards] of goalDefs){
      const idx=goals.findIndex(n=>n>total);
      const activeIdx=idx>=0?idx:goals.length-1;
      const goal=goals[activeIdx], done=total>=goal;
      const card=node("article",undefined,"uloha-karta"+(done?" splnena":""));
      const top=node("div",undefined,"uloha-horna");
      top.append(node("h3",label),node("strong",Math.min(total,goal)+"/"+goal+(done?" ✓":"")));
      card.append(top,node("small",rewards[activeIdx],"uloha-odmena"),progressBar(Math.min(1,total/goal),done?"zlaty":""));
      goalList.append(card);
    }
    body.append(goalList);
  }
  function plots(state,s,host=body,preview) {
    const put=(id,title,detail,...buttons)=>rowIn(host,title,detail,buttons,preview&&{id,preview});
    const coins=state.priebeh.mince || 0,price=MestoStavba.landPrice(s);
    const pt=prestavbaText[kodRozhrania(state.nastavenia)]||prestavbaText.en;
    host.append(node("p",tr("Stavebné povolenia","Building permits")+" · "+MestoStavba.permits(s)+"   ·   "+tr("Príplatok za krok","Extra per step")+" +"+MestoStavba.landBonus(s)));
    for(const land of PARCELY){
      const own=s.land.find(l=>l.id===land.id),title=name(land.meno);
      if(own){
        const status=lokalizovat(kodRozhrania(state.nastavenia),popisPriebehuParcely(land,s.land,state.nastavenia.jazyk));
        const doneSteps=own.progress || 0;
        if(doneSteps<KROKY_PARCELY){
          const activeInBranch=s.land.find(l=>PARCELY.find(v=>v.id===l.id)?.vetva===land.vetva && (l.progress || 0)<KROKY_PARCELY);
          const detail=doneSteps+"/"+KROKY_PARCELY+" · "+status;
          if(activeInBranch?.id===land.id){
            const buildBtn=action(pt.plotGo,()=>{
              const shopDlg=document.getElementById("mesto-dialog");
              if(shopDlg?.open)shopDlg.close();
              if(dialog.open)dialog.close();
              window.aktivnyOstrov?.focusSite?.(land.id);
              openQuestions(land.vetva);
            });
            buildBtn.dataset.cataloguePurchase=land.id+":build";
            put(land.id,title,detail,buildBtn);continue;
          }
          put(land.id,title,detail);continue;
        }
        put(land.id,title,status);continue;
      }
      const ready=MestoStavba.unlocked(s,land);
      const count=s.steps[land.vetva];
      const detail=temaVetvy(land.vetva,state.nastavenia)+" · "+Math.min(count,land.prah)+"/"+land.prah;
      put(land.id,title,detail,purchaseButton(money(price),"land",land.id,"coins",price,undefined,!ready || coins<price),
        purchaseButton(tr("Povolenie","Permit"),"land",land.id,"permit",0,undefined,!ready || !MestoStavba.permits(s)));
    }
  }
  const prestavbaText={
    sk:{active:"Vylepšovanie domov",go:"Vylepšovať domy",houses:"Domy",facActive:"Vylepšovanie",facGo:"Vylepšovať",facReady:"Budova",plotGo:"Stavať pozemok"},
    en:{active:"Upgrading houses",go:"Upgrade houses",houses:"Houses",facActive:"Upgrading",facGo:"Upgrade",facReady:"Building",plotGo:"Build plot"},
    de:{active:"Häuser ausbauen",go:"Häuser ausbauen",houses:"Häuser",facActive:"Ausbau läuft",facGo:"Ausbauen",facReady:"Gebäude",plotGo:"Grundstück bauen"},
    ru:{active:"Улучшение домов",go:"Улучшать дома",houses:"Дома",facActive:"Улучшение",facGo:"Улучшать",facReady:"Здание",plotGo:"Строить участок"},
    "zh-Hans":{active:"升级房屋",go:"升级房屋",houses:"房屋",facActive:"升级中",facGo:"继续升级",facReady:"建筑",plotGo:"建造地块"},
    ja:{active:"家を改良中",go:"家を改良する",houses:"家",facActive:"改良中",facGo:"改良する",facReady:"建物",plotGo:"土地をつくる"},
    hi:{active:"घरों का सुधार",go:"घर सुधारो",houses:"घर",facActive:"सुधार जारी",facGo:"सुधारो",facReady:"इमारत",plotGo:"ज़मीन बनाओ"},
  };
  function upgrades(state,s,host=body,preview){
    const put=(id,title,detail,...buttons)=>rowIn(host,title,detail,buttons,preview&&{id,preview});
    const coins=state.priebeh.mince || 0;
    const pt=prestavbaText[kodRozhrania(state.nastavenia)]||prestavbaText.en;
    host.append(node("p",tr("Poukazy na štvrť","District vouchers")+" · "+MestoStavba.vouchers(s)));
    for(const [id,n] of Object.entries({...OBVODY,...NAZVY_PREVADZOK})){
      const next=MestoStavba.upgrade(s,id), district=Object.hasOwn(OBVODY,id);
      if(!next){put(id,name(n),"L5");continue;}
      if(district && next.inProgress){
        const detail=pt.active+" · "+next.done+"/"+next.total;
        const goBtn=action(pt.go,async()=>{
          await commit(st=>MestoStavba.selectWork(st.priebeh,id));
          const shopDlg=document.getElementById("mesto-dialog");
          if(shopDlg?.open)shopDlg.close();
          if(dialog.open)dialog.close();
          if(next.nextHouse)window.aktivnyOstrov?.focusSite?.(next.nextHouse);
          openQuestions("domy");
        });
        goBtn.dataset.cataloguePurchase=id+":continue";
        put(id,name(n)+" · L"+next.level+" → L"+next.target,detail,goBtn);
        continue;
      }
      if(!district && next.inProgress){
        const detail=pt.facActive+" · "+next.done+"/"+next.total;
        const goBtn=action(pt.facGo,async()=>{
          await commit(st=>MestoStavba.selectWork(st.priebeh,id));
          const shopDlg=document.getElementById("mesto-dialog");
          if(shopDlg?.open)shopDlg.close();
          if(dialog.open)dialog.close();
          window.aktivnyOstrov?.focusSite?.(id);
          openQuestions(PREVADZKY[id]);
        });
        goBtn.dataset.cataloguePurchase=id+":continue";
        put(id,name(n)+" · L"+next.level+" → L"+next.target,detail,goBtn);
        continue;
      }
      const requirement=district?
        ((next.level===1 && s.steps.domy<next.steps)?
          temaHry("matematika",state.nastavenia)+" "+Math.min(s.steps.domy,next.steps)+"/"+next.steps:
          pt.houses+" L"+next.level+" ✓")+" · "+tr("Továrne","Factories")+" "+Math.min(MestoStavba.factoryCount(s),next.factories)+"/"+next.factories:
        next.progressive?
          ((next.level===1 && !next.ready)?
            temaVetvy(PREVADZKY[id],state.nastavenia)+" "+Math.min(s.steps[PREVADZKY[id]],next.steps)+"/"+next.steps:
            pt.facReady+" L"+next.level+" ✓"):
          temaVetvy(PREVADZKY[id],state.nastavenia)+" "+Math.min(s.steps[PREVADZKY[id]],next.steps)+"/"+next.steps;
      const buttons=[purchaseButton(money(next.cost),"upgrade",id,"coins",next.cost,next.level,!next.ready || coins<next.cost)];
      if(district)buttons.push(purchaseButton(tr("Poukaz","Voucher"),"upgrade",id,"voucher",0,next.level,!next.ready || !MestoStavba.vouchers(s)));
      const item=put(id,name(n)+" · L"+next.level+" → L"+(next.level+1),requirement,...buttons);
      if(id==="GAR"){item.dataset.upgradeId=id;item.tabIndex=-1;}
    }
  }
  const odomknutieText={
    sk:{next:"Ďalej",houses:"domy",startGar:"začni Garáž",unlocked:"Nová stavba odomknutá!",showMap:"Ukáž na mape →"},
    en:{next:"Next",houses:"houses",startGar:"start Garage",unlocked:"New building unlocked!",showMap:"Show on map →"},
    de:{next:"Weiter",houses:"Häuser",startGar:"Garage starten",unlocked:"Neues Gebäude freigeschaltet!",showMap:"Auf Karte zeigen →"},
    ru:{next:"Далее",houses:"дома",startGar:"начни Гараж",unlocked:"Открыто новое здание!",showMap:"На карте →"},
    "zh-Hans":{next:"下一个",houses:"房屋",startGar:"开始车库",unlocked:"新建筑已解锁！",showMap:"在地图查看 →"},
    ja:{next:"次",houses:"家",startGar:"ガレージ開始",unlocked:"新しい建物が解放されました！",showMap:"地図で見る →"},
    hi:{next:"अगला",houses:"घर",startGar:"गैराज शुरू करें",unlocked:"नई इमारत खुल गई!",showMap:"नक्शे पर देखें →"},
  };
  const pataText={
    sk:{build:"Stavať",hide:"Zbaliť lištu",show:"Rozbaliť lištu"},
    en:{build:"Build",hide:"Hide bar",show:"Show bar"},
    de:{build:"Bauen",hide:"Leiste ausblenden",show:"Leiste einblenden"},
    ru:{build:"Строить",hide:"Свернуть панель",show:"Развернуть панель"},
    "zh-Hans":{build:"建造",hide:"收起栏",show:"展开栏"},
    ja:{build:"建てる",hide:"バーを閉じる",show:"バーを開く"},
    hi:{build:"बनाएँ",hide:"पट्टी छिपाएँ",show:"पट्टी दिखाएँ"},
  };
  function lockHint(info,conf){
    const t=odomknutieText[kodRozhrania(conf)]||odomknutieText.sk;
    const parts=[];
    if(info.hotovoDomy<info.celkomDomy)parts.push(t.houses+" "+info.hotovoDomy+"/"+info.celkomDomy);
    if(info.gar && !info.maGar)parts.push(t.startGar);
    return parts.join(" · ");
  }
  function structures(state,s){
    const city=MestoStavba.view(state.priebeh);
    row(tr("Domy","Houses"),(1+Math.min(29,s.steps.domy))+"/30 · "+tr("Parky","Parks")+" "+Object.keys(city.parky).length+"/3");
    for(const [id,labels] of Object.entries(NAZVY_PREVADZOK)){
      if(!MestoStavba.odomknutaStavba(s,id)){
        const req=MestoStavba.KAPITOLY[id];
        const info={id,domy:req.domy,celkomDomy:req.domy+1,
          hotovoDomy:1+Math.min(29,s.steps.domy),gar:req.gar,maGar:MestoStavba.built(s,"GAR")};
        row(name(labels),"🔒 "+lockHint(info,state.nastavenia));
        continue;
      }
      const n=MestoStavba.progress(s,id), isBuilt=MestoStavba.built(s,id);
      const list=id==="GAR"?CASTI_AUTA:id==="TR"?CASTI_DRAHY:id==="STD"?CASTI_STADIONA:null;
      const status=list?list[n-1]:stavTovarne(id,n);
      const detail=n+"/"+(list?list.length:3)+(status?" · "+name(status):"")+(isBuilt?" · L"+(s.levels[id] || 1):"");
      if (FactoryRules.ids.includes(id) && n===3) {
        row(name(labels),FactoryWorkshop.mapTitle(id),action(FactoryText.get(kodRozhrania(state.nastavenia),"open"),()=>{
          dialog.close(); FactoryWorkshop.open(id);
        }));
      } else row(name(labels),detail);
    }
  }
  function openGoal(key){
    const state=read();
    const goal=MestoStavba.ciele(state).find(g=>(g.kluc || g.id)===key);
    if(saving || !goal)return;
    if(state.priebeh.prvyDom==null && goal.id!=="k-parkom" && !(goal.vetva==="auto"&&goal.stoji))
      window.aktivnyOstrov.focusSite(goal.id);
    openQuestions(goal.vetva);
  }
  function openTrack(){
    const state=read();
    if(panel.mode||!MestoDraha.quote(state))return;
    openQuestions("draha",true);
  }
  async function openQuestions(branch="domy",fromRace=false){
    if(saving)return;
    if(dialog.open)dialog.close();
    const route=MestoMix.route(read(),branch);
    if(!route)return;
    selection=route;trackMessage="";lastSchoolKey="";
    const garage=branch==="auto"&&MestoGarazL1.showConstruction();
    // Do not expose old choices while the Web Lock validates the next attempt.
    document.getElementById("skolska-uloha").replaceChildren();
    panel.show("school",async ()=>{
      if(typeof MestoHlas!=="undefined")MestoHlas.stop();
      clearTimeout(timer);selection=null;lastSchoolKey="";
      if(fromRace){
        if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
          document.dispatchEvent(new Event("mesto:skontroluj-profil"));
          return;
        }
        const ok=typeof MestoMinihraOffline==="undefined" || await MestoMinihraOffline.ensure("../preteky/index.html?v=audit-v52-balik2-20270101-1",MestoMinihraOffline.PRETEKY_ASSETS,kodRozhrania(read().nastavenia));
        if(ok){
          if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
            document.dispatchEvent(new Event("mesto:skontroluj-profil"));
            return;
          }
          location.replace("../preteky/index.html?v=audit-v52-balik2-20270101-1");
        }
      }
    },garage?K7Text.t("garage",{},kodRozhrania(read().nastavenia)):null);
    if(fromRace)document.getElementById("otazka-spat").textContent=MestoDraha.text(kodRozhrania(read().nastavenia)).back;
    if(typeof MestoBanky!=="undefined"&&MestoBanky.ensureFor){
      await MestoBanky.ensureFor(read()).catch(()=>{});
      if(selection!==route)return;
    }
    saveQuestion(st=>selection===route && MestoStavba.sameRoute(MestoMix.route(st,branch),route)
      && MestoMix.open(st,branch));
  }
  document.addEventListener("mesto:vyber-stavbu",event=>openGoal(event.detail));
  // The ten Roadster parts and the building share the language branch.
  // Read every tier from the same rules as the town catalogue.
  function garageExpansion(){
    const state=read();
    if(!state||state.priebeh.prvyDom!=null||state.nastavenia.vek==null)return null;
    const town=MestoStavba.city(state.priebeh),up=MestoStavba.upgrade(town,"GAR");
    if(!up||!MestoStavba.built(town,"GAR")||town.steps.auto<CASTI_AUTA.length)return null;
    return {...up,done:Math.min(town.steps.auto,up.steps)};
  }
  async function expandGarage(quote){
    if(saving||panel.mode)return false;
    const path=garageExpansion();
    if(!path||path.level!==quote.level||path.cost!==quote.cost||path.ready!==quote.ready)return false;
    if(!path.ready){
      openQuestions("auto");
      return true;
    }
    const result=await purchase("upgrade","GAR","coins",path.cost,path.level)();
    return ["ulozene","docasne"].includes(result?.vysledok)&&result.stav.priebeh.vystavba.levels.GAR===path.level+1;
  }
  function goalPreview(id) {
    if(id==="k-parkom"){
      const puzzle=node("span","→","ciel-puzzle");
      puzzle.setAttribute("aria-hidden","true");return puzzle;
    }
    const preview=document.createElement("canvas");
    preview.width=144;preview.height=96;preview.setAttribute("aria-hidden","true");
    MestoOstrov.sitePicture(id).then(icon=>{
      if(!icon)return;
      const g=preview.getContext("2d");
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
      g.clearRect(0,0,144,96);
      g.drawImage(icon,0,0,144,96);
    }).catch(()=>{preview.hidden=true;});
    return preview;
  }
  const etapaStavbyText={
    sk:["Príprava","Základy","Múry a strecha"],
    en:["Prep","Foundations","Walls & roof"],
    de:["Vorbereitung","Fundament","Mauern & Dach"],
    ru:["Подготовка","Фундамент","Стены и крыша"],
    "zh-Hans":["准备中","地基","墙体与屋顶"],
    ja:["じゅんび","きそ","かべと屋根"],
    hi:["तैयारी","नींव","दीवारें और छत"],
  };
  const prvyTipText={
    sk:"👆 Ťukni na prvú stavbu nižšie alebo priamo na ostrov!",
    en:"👆 Tap your next building below or directly on the island!",
    de:"👆 Tippe unten auf dein nächstes Gebäude oder direkt auf die Insel!",
    ru:"👆 Нажми на следующую постройку ниже или прямо на остров!",
    "zh-Hans":"👆 点击下方建筑或直接点击岛屿开始建造！",
    ja:"👆 下の建物か島を直接タップしよう！",
    hi:"👆 नीचे इमारत पर या सीधे द्वीप पर टैप करो!",
  };
  const miniExtraLabels={
    hudba:{sk:"Hudba",en:"Music",de:"Musik",ru:"Музыка","zh-Hans":"音乐",ja:"音楽",hi:"संगीत"},
    atelier:{sk:"Ateliér",en:"Art",de:"Atelier",ru:"Ателье","zh-Hans":"画室",ja:"アトリエ",hi:"कला"},
    kronika:{sk:"Kronika",en:"Book",de:"Chronik",ru:"Хроника","zh-Hans":"编年史",ja:"年代記",hi:"नगर कथा"},
    veda:{sk:"Veda",en:"Lab",de:"Labor",ru:"Наука","zh-Hans":"科学",ja:"科学",hi:"विज्ञान"},
  };
  const MINI_GAME_GROUPS=Object.freeze({
    play:Object.freeze(["GAR","TR","STD","F1","F2","F3","F4","pristav"]),
    create:Object.freeze(["hudba","atelier"]),
    discover:Object.freeze(["kronika","veda"]),
  });
  const miniGroupLabels=Object.freeze({
    all:Object.freeze({sk:"Všetko",en:"All",de:"Alle",ru:"Все","zh-Hans":"全部",ja:"すべて",hi:"सभी"}),
    play:Object.freeze({sk:"Hrať",en:"Play",de:"Spielen",ru:"Играть","zh-Hans":"游玩",ja:"あそぶ",hi:"खेलो"}),
    create:Object.freeze({sk:"Tvoriť",en:"Create",de:"Gestalten",ru:"Творить","zh-Hans":"创作",ja:"つくる",hi:"बनाओ"}),
    discover:Object.freeze({sk:"Objaviť",en:"Explore",de:"Entdecken",ru:"Узнать","zh-Hans":"探索",ja:"しらべる",hi:"खोजो"}),
  });
  const miniGroupOf=(id)=>{
    if(MINI_GAME_GROUPS.create.includes(id))return "create";
    if(MINI_GAME_GROUPS.discover.includes(id))return "discover";
    return "play";
  };
  if(typeof globalThis!=="undefined"){
    globalThis.MestoMinihrySkupiny=Object.freeze({
      groups:MINI_GAME_GROUPS,
      labels:miniGroupLabels,
      groupOf:miniGroupOf,
    });
  }
  let stripTab="stavby";
  let stripCollapsed=false;
  let miniGroup="all";
  function goalStrip(strip,state) {
    const conf=state.nastavenia,code=kodRozhrania(conf), goals=MestoStavba.ciele(state);
    const words=pokracovanieStavby[code];
    const city=MestoStavba.city(state.priebeh),games=[];
    if(state.priebeh.prvyDom==null){
      if(MestoStavba.built(city,"GAR"))games.push("GAR");
      if(K8Pohar.canEnter(state))games.push("TR");
      if(MestoStavba.progress(city,"STD")===5)games.push("STD");
      games.push(...FactoryRules.ids.filter(id=>FactoryRules.available(state.priebeh,id)));
      if(PortGame.available())games.push("pristav");
      if(typeof MestoHudobnaSkola!=="undefined" && MestoHudobnaSkola.hasBellTower(state))games.push("hudba");
      if(typeof MestoAtelier!=="undefined" && MestoAtelier.hasEarlyAccess(state) && (MestoAtelier.hasArtHouse(state) || (typeof MestoKronika!=="undefined" && MestoKronika.isUnlocked(state))))games.push("atelier");
      if(typeof MestoKronika!=="undefined" && MestoKronika.isUnlocked(state))games.push("kronika");
      if(typeof MestoLaboratorium!=="undefined" && MestoLaboratorium.isUnlocked(state))games.push("veda");
    }
    const nextLock=state.priebeh.prvyDom==null?MestoStavba.dalsieOdomknutie(city):null;
    const builtTotal=(MestoStavba.view(state.priebeh)?.postaveneObjekty || []).length;
    const showFirstTip=state.priebeh.prvyDom==null && builtTotal<=1 && !state.priebeh.mix?.order && goals.length>0;
    const dayRules=pravidlaOdmenMatematiky();
    const dayData=state.priebeh.denneOdmeny;
    const stepLimitReached=Boolean(dayData && dayData.datum>=miestnyDatum() && dayData.kroky>=dayRules.stropKrokov);
    const key=JSON.stringify([code,goals,games,nextLock,showFirstTip,stepLimitReached]);
    if(strip.dataset.key===key)return;
    strip.dataset.key=key;
    strip.lang=code;strip.replaceChildren();
    const stavanie=goals.length>0, maHry=games.length>0;
    if(!stavanie && !maHry){
      delete strip.dataset.tab;
      delete strip.dataset.zbalene;
      return;
    }
    if(stavanie && !maHry)stripTab="stavby";
    else if(!stavanie && maHry)stripTab="minihry";
    else if(stripTab!=="stavby" && stripTab!=="minihry")stripTab="stavby";
    const pt=pataText[code]||pataText.sk;
    const miniLabel=FactoryText.get(code,"minigames");
    const title=stavanie?vyberStavby[code][0]:miniLabel;
    strip.setAttribute("aria-label",title);

    let buildPanel=null, miniPanel=null, groupBar=null;
    const tabButtons=[];
    const header=node("div",undefined,"pata-hlava");
    const collapseBtn=action("",()=>{
      stripCollapsed=!stripCollapsed;
      syncStrip();
    });
    collapseBtn.className="pata-zbal";
    collapseBtn.dataset.pataZbal="";

    const syncStrip=()=>{
      strip.dataset.tab=stripTab;
      strip.dataset.zbalene=stripCollapsed?"1":"0";
      for(const btn of tabButtons){
        const active=btn.dataset.pataTab===stripTab;
        btn.setAttribute("aria-selected",String(active));
      }
      collapseBtn.textContent=stripCollapsed?"▴":"▾";
      collapseBtn.setAttribute("aria-expanded",String(!stripCollapsed));
      collapseBtn.setAttribute("aria-label",stripCollapsed?pt.show:pt.hide);
      if(buildPanel)buildPanel.hidden=stripCollapsed || stripTab!=="stavby";
      if(miniPanel)miniPanel.hidden=stripCollapsed || stripTab!=="minihry";
      if(groupBar)groupBar.hidden=stripCollapsed || stripTab!=="minihry";
    };

    if(stavanie && maHry){
      const tabList=node("div",undefined,"pata-karty");
      tabList.setAttribute("role","tablist");
      const makeTab=(id,icon,label,count)=>{
        const btn=action("",()=>{
          stripTab=id;
          stripCollapsed=false;
          syncStrip();
        });
        btn.className="pata-tab";
        btn.setAttribute("role","tab");
        btn.dataset.pataTab=id;
        const ic=FactoryWorkshop.picture(icon);
        ic.classList.add("pata-ikona");
        ic.setAttribute("aria-hidden","true");
        btn.append(ic,node("span",label,"pata-txt"),node("span",String(count),"pata-pocet"));
        tabButtons.push(btn);
        return btn;
      };
      tabList.append(
        makeTab("stavby","startBuilding",pt.build,goals.length),
        makeTab("minihry","minigames",miniLabel,games.length),
      );
      header.append(tabList);
    }else{
      const heading=node("span",undefined,"pata-nadpis");
      const ic=FactoryWorkshop.picture(stavanie?"startBuilding":"minigames");
      ic.classList.add("pata-ikona");
      ic.setAttribute("aria-hidden","true");
      const label=stavanie?vyberStavby[code][0]:miniLabel;
      heading.append(ic,node("span",label,"pata-txt"),node("span",String(stavanie?goals.length:games.length),"pata-pocet"));
      header.append(heading);
    }
    header.append(collapseBtn);
    strip.append(header);

    if(stavanie){
      buildPanel=node("div",undefined,"pata-panel-stavby");
      buildPanel.dataset.pataPanel="stavby";
      if(showFirstTip){
        buildPanel.append(node("p",prvyTipText[code]||prvyTipText.en,"prvy-tip"));
      }
      const choices=node("div",undefined,"ciel-volby");
      let firstBtn=true;
      for(const goal of goals){
        const title=goal.podvozok?hernyText(conf,...CASTI_AUTA[0]):nazovStavby(goal.id,conf);
        const gKey=goal.kluc || goal.id;
        const button=action("",()=>openGoal(gKey));
        if(showFirstTip && firstBtn){button.classList.add("prvy-ciel");firstBtn=false;}
        button.dataset.ciel=gKey;button.dataset.predmet=goal.predmet;button.dataset.vetva=goal.vetva||"domy";
        const label=node("span",title,"ciel-meno");
        button.append(goalPreview(goal.id),label);
        const progress=goal.postup+"/"+goal.prah;
        let detail=progress;
        if(goal.prestavba){
          detail=goal.prestavba.facility
            ?"L"+goal.prestavba.from+" → L"+goal.prestavba.to+" · "+goal.faza+"/"+goal.celkom+" · "+progress
            :"L"+goal.prestavba.from+" → L"+goal.prestavba.to+" · "+progress;
        }else if(goal.parcela){
          detail=goal.faza+"/"+goal.celkom+" · "+progress;
        }else if(goal.celkom>1){
          const components={GAR:CASTI_AUTA,TR:CASTI_DRAHY,STD:CASTI_STADIONA};
          const part=components[goal.id]?.[goal.faza];
          const next=part?hernyText(conf,...part):words[5+goal.faza];
          detail=next+" · "+progress;
        }else if(goal.id!=="06" && goal.prah===10 && goal.postup>=3){
          const stageIdx=goal.postup>=7?2:1;
          const stageNames=etapaStavbyText[code]||etapaStavbyText.en;
          detail=stageNames[stageIdx]+" · "+progress;
          button.dataset.etapaStavby=String(stageIdx);
        }
        button.setAttribute("aria-label",title+" · "+detail);
        const count=node("small",detail,"ciel-postup");
        button.append(count);
        choices.append(button);
      }
      if(choices.childElementCount)buildPanel.append(choices);
      if(stepLimitReached){
        const limStrip=node("p",oznamLimitu(state.priebeh,dayRules,code).strip,"ciel-limit");
        limStrip.setAttribute("role","status");
        buildPanel.append(limStrip);
      }
      if(nextLock){
        const t=odomknutieText[code]||odomknutieText.sk;
        const left=Math.max(0,nextLock.celkomDomy-nextLock.hotovoDomy);
        const remText={
          sk:left===1?"ešte 1 dom":left<=4?`ešte ${left} domy`:`ešte ${left} domov`,
          en:left===1?"1 house left":`${left} houses left`,
          de:left===1?"noch 1 Haus":`noch ${left} Häuser`,
          ru:left===1?"остался 1 дом":`осталось домов: ${left}`,
          "zh-Hans":`还差 ${left} 座房屋`,
          ja:`あと家 ${left} つ`,
          hi:`${left} घर बाकी`,
        };
        const parts=[];
        if(left>0)parts.push((remText[code]||remText.en)+" ("+nextLock.hotovoDomy+"/"+nextLock.celkomDomy+")");
        if(nextLock.gar && !nextLock.maGar)parts.push(t.startGar);
        buildPanel.append(node("p","🔒 "+t.next+": "+nazovStavby(nextLock.id,conf)+(parts.length?" · "+parts.join(" · "):""),"ciel-dalsia"));
      }else if(goals.length){
        const t=odomknutieText[code]||odomknutieText.sk;
        let tip=null;
        if(typeof HouseRules!=="undefined" && HouseRules.eligible(state.priebeh)){
          const lv=HouseRules.home(state.priebeh).level;
          tip=nazovStavby("06",conf)+" · L"+lv+" → L"+(lv+1);
        }else{
          const readyUp=Object.keys({...OBVODY,...NAZVY_PREVADZOK}).find(id=>MestoStavba.upgrade(city,id)?.ready);
          if(readyUp){
            const up=MestoStavba.upgrade(city,readyUp);
            const upName=OBVODY[readyUp]?name(OBVODY[readyUp]):name(NAZVY_PREVADZOK[readyUp]);
            tip=upName+" · L"+up.level+" → L"+(up.level+1);
          }else{
            const openPlot=PARCELY.find(land=>MestoStavba.unlocked(city,land) && !city.land.some(l=>l.id===land.id));
            if(openPlot)tip=name(openPlot.meno);
            else{
              const closest=[...goals].sort((a,b)=>(a.prah-a.postup)-(b.prah-b.postup))[0];
              if(closest){
                const rem=Math.max(1,closest.prah-closest.postup);
                const gName=closest.podvozok?hernyText(conf,...CASTI_AUTA[0]):nazovStavby(closest.id,conf);
                const lvTag=closest.prestavba?" · L"+closest.prestavba.from+" → L"+closest.prestavba.to:closest.parcela?" · "+closest.faza+"/"+closest.celkom:"";
                tip=gName+lvTag+" · "+closest.postup+"/"+closest.prah+(rem===1?" ✓":"");
              }
            }
          }
        }
        if(tip)buildPanel.append(node("p","🎯 "+t.next+": "+tip,"ciel-dalsia"));
      }
      strip.append(buildPanel);
    }
    if(maHry){
      miniPanel=node("section",undefined,"mini-section");
      miniPanel.dataset.pataPanel="minihry";
      const list=node("div",undefined,"mini-tiles");
      const groupCounts={play:0,create:0,discover:0};
      for(const id of games){
        groupCounts[miniGroupOf(id)]++;
      }
      const presentGroups=["play","create","discover"].filter(g=>groupCounts[g]>0);
      if(miniGroup!=="all" && !presentGroups.includes(miniGroup))miniGroup="all";
      const tileEls=[];
      const groupBtns=[];
      const applyMiniGroup=()=>{
        list.dataset.activeGroup=miniGroup;
        for(const b of groupBtns){
          b.setAttribute("aria-pressed",String(b.dataset.miniSkupina===miniGroup));
        }
        for(const tEl of tileEls){
          tEl.hidden=miniGroup!=="all" && tEl.dataset.miniGroup!==miniGroup;
        }
      };
      if(presentGroups.length>=2){
        groupBar=node("div",undefined,"mini-skupiny");
        groupBar.setAttribute("role","group");
        groupBar.dataset.miniSkupiny="1";
        for(const g of ["all",...presentGroups]){
          const lbl=(miniGroupLabels[g]&&(miniGroupLabels[g][code]||miniGroupLabels[g].en))||g;
          const cnt=g==="all"?games.length:groupCounts[g];
          const b=action("",()=>{
            miniGroup=g;
            applyMiniGroup();
          });
          b.className="mini-skupina-btn";
          b.dataset.miniSkupina=g;
          b.setAttribute("aria-label",lbl+" ("+cnt+")");
          b.title=lbl+" ("+cnt+")";
          if(g!=="all"){
            const dot=node("span",undefined,"mini-skupina-bodka mini-bodka-"+g);
            dot.setAttribute("aria-hidden","true");
            b.append(dot);
          }
          b.append(node("span",lbl,"mini-skupina-txt"));
          groupBtns.push(b);
          groupBar.append(b);
        }
        header.insertBefore(groupBar,collapseBtn);
      }
      for(const id of games){
        const extra=Boolean(miniExtraLabels[id]);
        const factory=!extra && FactoryRules.ids.includes(id);
        const name=id==="hudba"?(MestoHudobnaSkola.mapTitle?.(code)||MestoHudobnaSkola.textFor(code).titleTower||MestoHudobnaSkola.textFor(code).titleEarly||(miniExtraLabels.hudba[code]||miniExtraLabels.hudba.en))
          :id==="atelier"?MestoAtelier.textFor(code).title
          :id==="kronika"?MestoKronika.textFor(code).title
          :id==="veda"?MestoLaboratorium.textFor(code).title
          :id==="pristav"?PortText.get(code,"port")
          :factory?FactoryText.get(code,id)
          :nazovStavby(id,conf);
        const tile=action("",()=>{
          if(id==="hudba")MestoHudobnaSkola.open();
          else if(id==="atelier")MestoAtelier.open();
          else if(id==="kronika")MestoKronika.open();
          else if(id==="veda")MestoLaboratorium.open();
          else if(id==="pristav")PortGame.open();
          else if(factory)FactoryWorkshop.open(id);
          else if(id==="GAR")window.aktivnyOstrov?.selectObject(id);
          else document.dispatchEvent(new CustomEvent("mesto:mini",{detail:id}));
        });
        const labelText=extra
          ?(miniExtraLabels[id][code]||miniExtraLabels[id].en)
          :FactoryText.get(code,"tile"+(id==="pristav"?"Pristav":id));
        const tileLabel=node("span",labelText,"mini-label");
        tileLabel.setAttribute("aria-hidden","true");
        tile.className="mini-tile";tile.dataset.game=id;tile.dataset.miniGroup=miniGroupOf(id);
        tile.setAttribute("aria-label",name);tile.title=name;
        tile.append(FactoryWorkshop.picture(id),tileLabel);
        tileEls.push(tile);
        list.append(tile);
      }
      applyMiniGroup();
      miniPanel.append(list);
      strip.append(miniPanel);
    }
    syncStrip();
  }
  const hints={
    vyberOdpoved:["Vyber jednu z ponúknutých odpovedí. Hra ju hneď vyhodnotí.","Choose one of the answers. The game checks it straight away."],
    ukazChybu:["Ťukni na slovo, v ktorom je chyba. Hra ho hneď vyhodnotí.","Tap the word with the mistake. The game checks it straight away."],
    poskladajVetu:["Ťukaj na slová v správnom poradí a potvrď vetu. Tlačidlom „Vymazať“ začneš odznova.","Tap the words in the correct order, then confirm. Press Clear to start again."],
    rozdelSlovo:["Ťukni medzi písmená, kde sa slovo delí, a potvrď. Ak sa nedelí, len potvrď.","Tap between the letters where the word splits, then confirm. If it does not split, just confirm."],
    dveOdpovede:["Označ dve možnosti a potvrď výber. Za jednu správnu získaš polovicu odmeny.","Select two choices and confirm. One correct choice earns half the reward."],
    oprava:["Pozri si správnu odpoveď a vysvetlenie. Potom stlač Ďalšia otázka.","Read the correct answer and its explanation. Then select Next question."],
    pokracovanie:["O chvíľu hra pokračuje sama.","The game will continue on its own in a moment."],
    dalsia:["Keď chceš pokračovať, stlač Ďalšia otázka.","Select Next question when you’re ready to continue."],
    ponukaUrovne:["Stlač Vyskúšať, ak chceš skúsiť ponúknutý stupeň. Ak chceš pokračovať na svojom stupni, stlač Ešte zostať.","Select Try it to try the level on offer. To keep practising at your current level, select Stay here."],
    stavby:["Pozri si postup stavby a získané diely.","Check your building progress and the parts you have earned."],
    uzemia:["Podmienky pri každej parcele ukazujú, kedy ju môžeš získať za mince alebo povolenie.","Each plot lists its requirements and price in coins or a permit."],
    urovne:["Pri budove uvidíš potrebné kroky a cenu jej ďalšej úrovne.","Each building shows the steps and price needed for its next level."]};
  function setHelpOpen(open){
    help.hidden=!open;
    info.setAttribute("aria-expanded",String(open));
  }
  info.onclick=()=>{
    setHelpOpen(help.hidden);
  };
  function openDialog(){
    if(dialog.open)return;
    setHelpOpen(false);
    dialog.showModal();
  }
  function render(){
    clearTimeout(timer);
    const state=read();if(!state)return;
    checkTraining?.(state);
    goalStrip(document.getElementById("island-subjects"),state);
    syncProgressNotifications(state);
    const conf=state.nastavenia, words=slovaNavigacie[kodRozhrania(conf)];
    const city=MestoStavba.city(state.priebeh);
    if(panel.mode==="school" && selection){
      const liveRoute=MestoMix.route(state,selection.vetva);
      const mix=state.priebeh.mix;
      const fbMatch=MestoStavba.sameBranch(mix?.feedback?.route,selection)?mix.feedback:null;
      const route=liveRoute || (fbMatch?fbMatch.route:null);
      const feedback=MestoStavba.sameBranch(mix?.feedback?.route,route)?mix.feedback:null;
      const a=MestoMix.active(state);
      const blocked=!feedback && (a?.subject==="fyzika" || a?.subject==="chemia") && !MestoMix.allowed(state,a);
      if(!MestoStavba.sameBranch(route,selection) || feedback?.nastahovanie || blocked){
        panel.hide();selection=null;lastSchoolKey="";
      }else{
        const host=document.getElementById("skolska-uloha");
        const pending=!feedback && MestoStavba.sameRoute(a?.route,route)?a:null;
        const offer=!feedback && !pending?MestoMix.offer(state):null;
        const id=pending?.subject || feedback?.subject || offer?.subject || "matematika";
        const rec=MestoMix.record(state.priebeh,id);
        const goal=feedback?.stavba?.id || feedback?.parcela || route.ciel;
        const activeGoal=MestoStavba.ciele(state).find(g=>g.vetva===route.vetva) || null;
        const track=route.vetva==="draha"&&MestoDraha.quote(state);
        const expansion=route.vetva==="auto"&&garageExpansion();
        const dayRules=pravidlaOdmenMatematiky(rec);
        const dayData=state.priebeh.denneOdmeny;
        const dayNow=dayData && dayData.datum>=miestnyDatum()?dayData:{mince:0,kroky:0};
        const schoolKey=JSON.stringify([
          kodRozhrania(conf),conf.rocnik,route.vetva,route.ciel||"",
          activeGoal?.prestavba?[activeGoal.prestavba.district||activeGoal.prestavba.facility,activeGoal.prestavba.to,activeGoal.faza]:activeGoal?.parcela?[activeGoal.id,activeGoal.faza]:null,
          id,pending?.id||null,feedback?.id||null,offer?.id||null,
          track?[track.level,track.done,track.ready,track.affordable]:null,
          expansion?[expansion.level,expansion.done]:null,
          trackMessage,Boolean(saving),state.priebeh.prvyDom??null,
          city.partial[route.vetva]||0,MestoMix.counter(state),
          dayNow.kroky>=dayRules.stropKrokov,dayNow.mince>=dayRules.stropMinci
        ]);
        if(schoolKey===lastSchoolKey && host.childElementCount>0){
          if(route.vetva==="draha")refreshTrackPrice();
        }else{
          lastSchoolKey=schoolKey;
          host.replaceChildren();
          host.parentElement.classList.toggle("ma-vysledok",!!feedback);
          const hint=learn(state,city,host,route,{id,rec,pending,feedback,offer});
          const kind=pending?.kind || feedback?.kind;
          const coins=kind==="regular"?"\n"+textOdmeny(state.priebeh,pravidlaOdmenMatematiky(rec),kodRozhrania(conf)):"";
          const upgradeTag=feedback?.stavba?.prestavba
            ?" · L"+feedback.stavba.prestavba.from+" → L"+feedback.stavba.prestavba.to
            :activeGoal?.prestavba && activeGoal.id===goal
              ?" · L"+activeGoal.prestavba.from+" → L"+activeGoal.prestavba.to
              :activeGoal?.parcela && activeGoal.id===goal
                ?" · "+activeGoal.faza+"/"+activeGoal.celkom:"";
          const title=kind==="bonus"?"★ "+uvodDomu[kodRozhrania(conf)].bonus:
            MestoStavba.staviaDom(state.priebeh)?uvodDomu[kodRozhrania(conf)].building:
            goal?nazovStavby(goal,conf)+upgradeTag:nazovTreningu(id,conf,route.vetva);
          panel.describe(title,schoolName(id)+" · "+popisStupna(state,pending?.zadanie.uroven||feedback?.level||rec.uroven)+" · "+
            (kind==="exam"||kind==="bonus"?napovedaOtazky(state,kind):name(hints[hint || "dalsia"]))+coins);
        }
      }
    }else lastSchoolKey="";
    if(!dialog.open)return;
    dialog.lang=kodRozhrania(state.nastavenia);
    body.lang=dialog.lang;
    if(!state.nastavenia.zvolenyJazyk || state.nastavenia.vek===null){dialog.close();return;}
    const progress=tab==="pokrok";
    dialog.classList.toggle("pokrok-rezim",progress);
    document.getElementById("stavba-nazov").textContent=progress?words.progress:tr("Moje mesto","My town");
    document.getElementById("stavba-mince").hidden=false;
    document.getElementById("stavba-mince").textContent=money(state.priebeh.mince || 0);
    const nav=dialog.querySelector("nav");
    nav.replaceChildren();nav.hidden=progress;
    const sections={vzhlad:words.look,stavby:tr("Stavby","Buildings"),uzemia:tr("Pozemky","Land"),urovne:words.upgrades};
    if(!progress)for(const [key,label] of Object.entries(sections)){
      const btn=action(label,()=>{tab=key;setHelpOpen(false);render();nav.querySelector('[aria-pressed="true"]').focus();});
      btn.setAttribute("aria-pressed",String(key===tab));nav.append(btn);
    }
    body.replaceChildren();
    const mixHelp={
      sk:"Pri stavbe sa predmety striedajú. Po 10 správnych odpovediach spolu dostaneš bonusovú otázku. Jeden predmet si môžeš precvičiť bez odmeny.",
      en:"Subjects alternate as you build. Every 10 correct answers in total unlock a bonus question. You can practise one subject without rewards.",
      de:"Beim Bauen wechseln sich die Fächer ab. Nach jeweils 10 richtigen Antworten insgesamt gibt es eine Bonusfrage. Einzelne Fächer kannst du ohne Belohnung üben.",
      ru:"При строительстве предметы чередуются. За каждые 10 правильных ответов в сумме ты получишь бонусный вопрос. Можно тренироваться по одному предмету без награды.",
      "zh-Hans":"建造时会轮换科目。每累计答对10题就有一道奖励题。你也可以单独练习一个科目，不计奖励。",
      ja:"建てるときは教科がかわるよ。全部で10問正解するたびにボーナス問題が出るよ。教科を選んで報酬なしで練習もできるよ。",
      hi:"निर्माण करते समय विषय बदलते हैं। कुल मिलाकर हर 10 सही जवाबों पर एक बोनस सवाल मिलेगा। बिना इनाम के एक विषय का अभ्यास भी कर सकते हो।"
    };
    const subjects=mixHelp[kodRozhrania(conf)]+"\n"+MestoMix.subjects(MestoPredmety.settings(state)).map(schoolName).join(" · ");
    if(progress){
      progressView(state,city);help.textContent=napovedaMesta[kodRozhrania(conf)].pokrok+"\n"+subjects;
    }else if(tab==="vzhlad"){
      appearance(body,state.priebeh);help.textContent=words.town+" "+napovedaMesta[kodRozhrania(conf)].mesto;
    }else{
      ({stavby:structures,uzemia:plots,urovne:upgrades})[tab](state,city);
      help.textContent=name(hints[tab])+"\n"+subjects+((MestoPredmety.settings(state).rocnik<5)?" "+tr("Chémia sa začína v 5. ročníku.","Chemistry starts in grade 5."):"");
    }
  }
  function wallet(){
    refreshTrackPrice();
    if(!dialog.open)return;
    const state=read();
    document.getElementById("stavba-mince").textContent=money(state.priebeh.mince || 0);
  }
  function show(which){
    if(which==="pokrok" && !dialog.open)shortcutsExpanded=false;
    tab=which;openDialog();render();
  }
  document.getElementById("otvor-pokrok").onclick=()=>show("pokrok");
  return {render,wallet,openTrack,openHome:()=>openQuestions("domy"),garageExpansion,expandGarage,catalogue(host,section,preview){
    const state=read(),city=MestoStavba.city(state.priebeh);
    (section==="plots"?plots:upgrades)(state,city,host,preview);
  }};
}

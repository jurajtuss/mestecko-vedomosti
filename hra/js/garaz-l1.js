"use strict";

const MestoGarazL1 = (() => {
  const strings={
    sk:["Garáž","Dielňa","Zvonka","Stavať ďalší diel","Pôvodné minihry","Zavrieť","Diely auta","Auto je hotové","Ďalší diel","Pribudlo","Načítavam 3D dielňu…","3D tu nie je dostupné. V stavbe môžeš pokračovať.","Pohľad zľava","Pohľad sprava",["Podvozok","Kolesá","Karoséria","Motor","Okná","Svetlá","Lak","Spojler","Výfuk","Závodné číslo"]],
    en:["Garage","Workshop","Outside","Build the next part","Original minigames","Close","Car parts","Car complete","Next part","Added","Loading the 3D workshop…","3D is not available here. You can keep building.","View from left","View from right",["Chassis","Wheels","Body","Engine","Windows","Lights","Paint","Spoiler","Exhaust","Racing number"]],
    de:["Garage","Werkstatt","Außen","Nächstes Teil bauen","Bisherige Minispiele","Schließen","Autoteile","Auto fertig","Nächstes Teil","Neu","3D-Werkstatt wird geladen…","3D ist nicht verfügbar. Du kannst weiterbauen.","Ansicht von links","Ansicht von rechts",["Fahrgestell","Räder","Karosserie","Motor","Scheiben","Lichter","Lack","Spoiler","Auspuff","Startnummer"]],
    ru:["Гараж","Мастерская","Снаружи","Собрать следующую деталь","Прежние мини-игры","Закрыть","Детали машины","Машина готова","Следующая деталь","Добавлено","Загружается 3D-мастерская…","3D недоступно. Можно продолжать сборку.","Вид слева","Вид справа",["Шасси","Колёса","Кузов","Двигатель","Стёкла","Фары","Краска","Спойлер","Выхлоп","Гоночный номер"]],
    "zh-Hans":["车库","车间","外景","制作下一个零件","原有小游戏","关闭","汽车零件","汽车组装完成","下一个零件","已装上","正在加载 3D 车间…","无法显示 3D，但仍可继续组装。","从左侧看","从右侧看",["底盘","车轮","车身","发动机","车窗","车灯","车漆","扰流板","排气管","赛车号码"]],
    ja:["ガレージ","作業場","外観","次の部品を作る","これまでのミニゲーム","閉じる","車の部品","車が完成！","次の部品","追加した部品","3D作業場を読み込み中…","3Dを表示できません。組み立ては続けられます。","左から見る","右から見る",["シャーシ","車輪","車体","エンジン","窓","ライト","塗装","スポイラー","排気管","ゼッケン"]],
    hi:["गैराज","कार्यशाला","बाहर","अगला पुर्जा बनाओ","पुराने मिनीगेम","बंद करें","गाड़ी के पुर्जे","गाड़ी तैयार है","अगला पुर्जा","जुड़ा","3D कार्यशाला लोड हो रही है…","यहाँ 3D नहीं दिख सकता। तुम गाड़ी बनाना जारी रख सकते हो।","बाईं ओर से देखें","दाईं ओर से देखें",["चेसिस","पहिए","बॉडी","इंजन","खिड़कियाँ","लाइटें","रंग","स्पॉइलर","एग्ज़ॉस्ट","रेस नंबर"]],
  };
  const stages={
    sk:["Úpravy","Správne po sebe","Začať úpravy","Ďalšia otázka","Správne!","Séria začína odznova.","Nová úprava","Všetky úpravy hotové","Správna odpoveď","3 správne po sebe pridajú jednu úpravu.","Odpoveď sa nepodarilo uložiť. Skús znova.",["Športové disky","Dvojité nasávanie","Predná lišta a prahy","Dobové zadné krídlo","Pretekárske pruhy"]],
    en:["Upgrades","Correct in a row","Start upgrading","Next question","Correct!","Try a new streak.","New upgrade","All upgrades complete","Correct answer","Get 3 right in a row for an upgrade.","Could not save your answer. Try again.",["Sport wheels","Twin air intakes","Front lip and side skirts","Vintage rear wing","Racing stripes"]],
    de:["Umbauten","Richtig in Folge","Umbauen","Nächste Frage","Richtig!","Die Serie beginnt neu.","Neuer Umbau","Alle Umbauten fertig","Richtige Antwort","3 richtige Antworten in Folge ergeben einen Umbau.","Speichern fehlgeschlagen. Versuche es erneut.",["Sportfelgen","Doppellufteinlass","Frontlippe und Seitenschweller","Klassischer Heckflügel","Rennstreifen"]],
    ru:["Улучшения","Верно подряд","Улучшать машину","Следующий вопрос","Верно!","Серия начинается заново.","Новое улучшение","Все улучшения готовы","Правильный ответ","3 верных ответа подряд дают улучшение.","Не удалось сохранить ответ. Попробуй ещё раз.",["Спортивные диски","Двойной воздухозаборник","Передняя накладка и пороги","Классическое антикрыло","Гоночные полосы"]],
    "zh-Hans":["改装","连续答对","开始改装","下一题","答对了！","重新开始连答。","新改装","全部改装完成","正确答案","连续答对 3 题即可完成一项改装。","无法保存答案，请重试。",["运动轮毂","双进气口","前唇和侧裙","复古尾翼","赛车条纹"]],
    ja:["改造","連続正解","改造を始める","次の問題","正解！","連続正解をもう一度始めよう。","新しい改造","すべての改造が完了","正しい答え","3問連続で正解すると1つ改造できるよ。","答えを保存できませんでした。もう一度お試しください。",["スポーツホイール","デュアル吸気口","フロントリップとサイドスカート","クラシックなリアウイング","レーシングストライプ"]],
    hi:["सुधार","लगातार सही","सुधार शुरू करो","अगला सवाल","सही!","सिलसिला फिर से शुरू होगा।","नया सुधार","सभी सुधार पूरे","सही जवाब","लगातार 3 सही जवाबों से एक सुधार मिलता है।","जवाब सहेजा नहीं जा सका। फिर कोशिश करो।",["स्पोर्ट्स पहिए","दो हवा के रास्ते","आगे और बगल की पट्टियाँ","पिछला विंग","रेसिंग धारियाँ"]],
  };
  let write=null,busy=false,blockedTo=0,painted="",gateTimer=0;
  let selected=null;
  let paintWrite=null,paintBusy=false,paintChoice=null,paintResult=null;
  let ui, frame=null, state=null, out=false, lastCount=null, fallback=null, timer=0, lastKey="", launched=false;
  const shop=()=>state.garageShop;
  const owned=id=>shop().owned.find(x=>x.id===id);
  const modelState=()=>state.garageCars?.[selected];
  const paintSpec=()=>MestoGarazLak.cars[selected];
  const paintIds=()=>Object.keys(paintSpec()?.palette??{});
  const paintWords=()=>MestoGarazLakText[ui.dialog.lang]||MestoGarazLakText.sk;
  const paintWordsForCar=()=>{
    if(selected==="roadster")return paintWords()[12];
    const lang=ui.dialog.lang;
    const painted=MestoGarazAutaText[lang]??MestoGarazAutaText.sk;
    return selected==="k04"?painted[5]:selected==="k05"?painted[6]:(MestoGarazDalsieFarby[lang]??MestoGarazDalsieFarby.sk)[selected];
  };
  const paintAllowed=()=>modelState()?.paint.available&&!out&&launched&&!fallback&&
    frame?.contentWindow?.garazL1View?.paintReady?.(selected,modelState().progress.stupen)===true;

  function select(id){
    if(id===selected||!owned(id))return;
    selected=id;paintChoice=null;paintResult=null;painted="";
    update(true);
  }
  function ensureSelection(){
    if(selected&&owned(selected))return;
    const id=owned("roadster")?"roadster":shop().owned[0]?.id??null;
    if(id!==selected){selected=id;paintChoice=null;paintResult=null;painted="";}
  }
  function slots(level,n){
    const max=Math.min(level,3);
    const all=shop().owned.map(x=>x.id);
    // Construction visuals before completion are not a purchase, and a sold 10/10 never returns implicitly.
    if(!shop().complete&&n>0&&!all.includes("roadster"))all.unshift("roadster");
    if(all.includes("roadster")&&max>1){all.splice(all.indexOf("roadster"),1);all.unshift("roadster");}
    if(selected&&all.indexOf(selected)>=max){
      all.splice(all.indexOf(selected),1);all.splice(max-1,0,selected);
    }
    return all.slice(0,max).map((id,slot)=>{
      const progress=state.garageCars?.[id]?.progress;
      const paint=state.garageCars?.[id]?.paint;
      return {id,slot,built:id==="roadster"?n:10,stage:progress?.stupen??0,
        paint:(paintChoice?.car===id?paintChoice.id:paint?.id)??MestoGarazLak.cars[id].defaultId};
    });
  }

  const levelOf=s=>s?.mesto?.urovneObjektov?.GAR;
  const target=()=>state?.staveniska?.find(g=>g.id==="GAR"&&g.predmet==="slovencina");
  const words=()=>strings[state?.jazykRozhrania || state?.jazyk] || strings.sk;
  const parts=()=>Math.min(CASTI_AUTA.length,Math.max(0,state?.mesto?.rozvoj?.stages?.GAR || 0));
  function mount(){
    if(ui)return;
    const dialog=document.createElement("dialog");dialog.id="garaz-l1";
    dialog.setAttribute("aria-labelledby","garaz-l1-title");
    dialog.innerHTML='<header><h2 id="garaz-l1-title"></h2><button type="button" class="g-close"></button></header>'+
      '<div class="g-body"><div class="g-view"><div role="status" class="g-status"></div></div><div class="g-side">'+
      '<section class="g-l2-path" aria-labelledby="g-l2-title" hidden><b id="g-l2-title"></b>'+
        '<p class="g-l2-steps" id="g-l2-steps"></p><p class="g-l2-copy" id="g-l2-copy"></p>'+
        '<p class="g-l2-cost" hidden></p>'+
        '<button type="button" class="g-l2-continue" aria-describedby="g-l2-steps g-l2-copy"></button></section>'+
      '<div class="g-my-cars" hidden><label></label><select class="g-car-select" data-g-select></select><p class="g-car-info" role="status" hidden></p></div><div class="g-pohlad"><button type="button" class="g-inside"></button><button type="button" class="g-outside"></button></div>'+
      '<div class="g-work"><b class="g-counter"></b><progress max="10"></progress><p class="g-next"></p><p role="status" class="g-new" hidden></p>'+
       '<button type="button" class="g-build"></button></div>'+
      '<section class="g-upgrades" hidden>'+
      '<b class="g-level"></b><div class="g-series"></div><p class="g-guide"></p><div class="g-task"></div>'+
      '<p class="g-message" role="status" hidden></p><button type="button" class="g-question"></button></section>'+
      '<fieldset class="g-lak" hidden><legend></legend><p class="g-lak-current"></p>'+
        '<div class="g-lak-colors"></div><p class="g-lak-wallet"></p><p class="g-lak-info" role="status"></p>'+
        '<div class="g-lak-actions" hidden><button type="button" class="g-lak-confirm"></button><button type="button" class="g-lak-cancel"></button></div></fieldset>'+
      '<button type="button" class="g-classic"></button></div></div>';
    document.body.append(dialog);
    const q=s=>dialog.querySelector(s);
    ui={dialog,title:q("h2"),close:q(".g-close"),host:q(".g-view"),status:q(".g-status"),inside:q(".g-inside"),outside:q(".g-outside"),counter:q(".g-counter"),bar:q("progress"),next:q(".g-next"),added:q(".g-new"),build:q(".g-build"),classic:q(".g-classic"),upgrades:q(".g-upgrades"),upgradeLevel:q(".g-level"),series:q(".g-series"),guide:q(".g-guide"),task:q(".g-task"),message:q(".g-message"),question:q(".g-question")};
    ui.l2={panel:q(".g-l2-path"),name:q("#g-l2-title"),steps:q(".g-l2-steps"),copy:q(".g-l2-copy"),
      cost:q(".g-l2-cost"),go:q(".g-l2-continue")};
    ui.l2.go.onclick=()=>{
      const path=state?.garageL2Path;
      if(!path||(!path.ready&&!path.practice)||!dialog.open)return;
      dialog.close();
      document.dispatchEvent(new Event("mesto:garaz-l2-pokracovat"));
    };
    {
      ui.lak=q(".g-lak");
      ui.lakTitle=ui.lak.querySelector("legend");
      ui.lakCurrent=q(".g-lak-current");ui.lakWallet=q(".g-lak-wallet");ui.lakInfo=q(".g-lak-info");
      ui.lakActions=q(".g-lak-actions");ui.lakConfirm=q(".g-lak-confirm");ui.lakCancel=q(".g-lak-cancel");
      const colors=q(".g-lak-colors");
      ui.lakButtons=Array.from({length:3},()=>{
        const ob=document.createElement("button"),sw=document.createElement("span"),nm=document.createElement("span");
        ob.type="button";ob.className="g-lak-color";
        ob.append(sw,nm);colors.append(ob);
        ob.onclick=()=>{
          if(paintBusy||!paintAllowed())return;
          const id=ob.dataset.paintId,{id:current,rev}=modelState().paint;
          paintChoice=id===current?null:{id,rev,car:selected,lot:owned(selected).lot};paintResult=null;
          update(true);
        };
        return [ob,nm];
      });
      ui.lakConfirm.onclick=buyPaint;
      ui.lakCancel.onclick=()=>{if(!paintBusy){paintChoice=null;paintResult=null;update(true);}};
    }
    ui.inventory={root:q(".g-my-cars"),who:q(".g-my-cars label"),select:q(".g-car-select"),notice:q(".g-car-info"),key:""};
    ui.inventory.select.id="g-active-car";
    ui.inventory.who.htmlFor=ui.inventory.select.id;
    ui.inventory.select.onchange=()=>{if(!ui.inventory.select.disabled)select(ui.inventory.select.value);};
    if(typeof K5Garage!=="undefined")ui.k5=K5Garage.button(ui.inventory.root,()=>selected?owned(selected):null);
    ui.inside.onclick=()=>{out=false;update(true)};
    ui.outside.onclick=()=>{out=true;paintChoice=null;paintResult=null;update(true)};
    ui.close.onclick=()=>dialog.close();
    ui.classic.onclick=()=>{dialog.close();document.dispatchEvent(new CustomEvent("mesto:mini",{detail:"GAR"}));};
    ui.question.onclick=()=>{
      if(performance.now()<blockedTo||!owned(selected))return;
      const model=selected,lot=owned(model).lot;
      commit(s=>MestoGarazUpravy.open(s,model,lot),false,model);
    };
    ui.build.onclick=()=>{
      const goal=target();
      if(!goal || parts()===CASTI_AUTA.length || document.getElementById("otazkovy-dialog").open)return;
      // Regular K29 Native Language construction path; the existing panel owns every attempt and award.
      document.dispatchEvent(new CustomEvent("mesto:vyber-stavbu",{detail:goal.kluc||goal.id}));
    };
    dialog.addEventListener("close",()=>{
      if(dialog.open)return;
      clearTimeout(timer);clearTimeout(gateTimer);painted="";
      if(frame){frame.remove();frame=null;}
      launched=false;lastCount=null;lastKey="";paintChoice=null;paintResult=null;selected=null;
    });
  }
  async function commit(change,isAnswer=false,model=selected){
    if(busy||!write||!ui?.dialog.open)return;
    busy=true;ui.question.disabled=true;ui.task.inert=true;
    if(isAnswer)blockedTo=performance.now()+450;
    let ok=false;
    try{ok=await write(change,model);}catch(e){console.error(e);}
    finally{
      busy=false;
      if(ui?.dialog.open){
        update(true);
        if(!ok){ui.message.hidden=false;ui.message.textContent=(stages[ui.dialog.lang]||stages.sk)[10];}
        clearTimeout(gateTimer);
        const unlock=()=>{if(ui?.dialog.open){ui.question.disabled=busy;ui.task.inert=busy;}};
        const wait=Math.max(0,blockedTo-performance.now());
        if(wait)gateTimer=setTimeout(unlock,Math.ceil(wait));
        else unlock();
      }
    }
  }
  function showUpgrades(u){
    ui.upgrades.hidden=!u?.available;
    if(!u?.available)return;
    const t=stages[ui.dialog.lang]||stages.sk;
    ui.upgradeLevel.textContent=t[0]+" · S"+u.stupen+" / S"+u.max;
    ui.series.textContent=t[1]+" "+u.seria+"/3  "+"●".repeat(u.seria)+"○".repeat(3-u.seria);
    ui.series.hidden=u.stupen===u.max;
    ui.guide.textContent=u.stupen===u.max?t[7]:t[9];
    const q=u.pending, fb=u.feedback;
    const model=selected,lot=owned(model)?.lot;
    const taskKey=q?model+"/"+lot+"/"+q.token:"";
    if(taskKey!==painted){
      painted=taskKey;ui.task.replaceChildren();
      if(q){
        const subject=document.createElement("b");subject.className="g-subject";
        subject.textContent=temaHry(q.subject,u.conf);
        const title=document.createElement("h3");
        title.textContent=MestoPrekladUloh.display(q.id,q.q.prompt,q.lang,u.conf.rocnik);
        title.lang=q.q.sourceLang||q.lang;
        const answers=document.createElement("div");
        ui.task.append(subject,title,answers);
        MestoOdpovede.render(answers,q.q,u.conf.jazyk,q.token,
          value=>commit(s=>MestoGarazUpravy.submit(s,q.token,value,model,lot),true,model),q.lang,u.conf.rocnik);
      }
    }
    ui.task.hidden=!q;
    ui.task.inert=busy;
    ui.message.hidden=!fb;
    if(fb){
      const sol=MestoPrekladUloh.display(fb.id,fb.solution,fb.lang,u.conf.rocnik);
      ui.message.textContent=fb.added?"✓ "+t[6]+": "+(model==="roadster"?t[11][u.stupen-1]:"S"+u.stupen):
        fb.correct?"✓ "+t[4]:t[5]+" "+t[8]+": "+sol;
    }
    ui.question.hidden=!!q||u.stupen===u.max;
    ui.question.disabled=busy||performance.now()<blockedTo;
    ui.question.textContent=fb||u.seria||u.stupen?t[3]:t[2];
  }
  function showPaint(){
    const available=paintAllowed(),c=modelState()?.paint;
    ui.lak.hidden=!available;
    if(!available)return;
    const t=paintWords(),names=paintWordsForCar(),ids=paintIds(),amount=state.mince??0,formatter=new Intl.NumberFormat(ui.dialog.lang);
    if(paintChoice&&paintChoice.rev!==c.rev&&!paintBusy){
      paintResult=paintChoice.id===c.id?"garazLakBezZmeny":"garazLakMedzicasom";
      paintChoice=null;
    }
    const chosen=paintChoice?.id??c.id, cost=MestoGarazLak.cost(chosen,selected);
    ui.lakTitle.textContent=t[0];
    ui.lakCurrent.textContent=t[1]+": "+names[ids.indexOf(c.id)];
    ui.lakWallet.textContent=t[11]+": "+formatter.format(amount)+" "+t[5];
    ui.lakButtons.forEach(([ob,nm],i)=>{
      nm.textContent=names[i];ob.dataset.paintId=ids[i];ob.firstElementChild.style.backgroundColor=paintSpec().palette[ids[i]];
      ob.setAttribute("aria-pressed",String(ids[i]===chosen));
      ob.disabled=paintBusy;
    });
    ui.lakActions.hidden=!paintChoice;
    ui.lakConfirm.textContent=cost===0?t[13]:t[3]+" "+formatter.format(cost)+" "+t[5];
    ui.lakConfirm.disabled=paintBusy||!state.lakUkladanie||amount<cost;
    ui.lakCancel.textContent=t[4];ui.lakCancel.disabled=paintBusy;
    const messages={garazLakPotvrdeny:t[6],garazLakMaloMinci:t[7],garazLakMedzicasom:t[8],
      garazLakBezZmeny:t[10],neulozene:t[9],garazLakNeplatny:t[9]};
    const failure=paintResult&&paintResult!=="garazLakPotvrdeny";
    ui.lakInfo.textContent=failure?messages[paintResult]:paintChoice ?
      (!state.lakUkladanie?t[9]:amount<cost?t[7]:t[2]+": "+names[ids.indexOf(chosen)]) :
      (messages[paintResult]||"");
  }
  async function buyPaint(){
    if(paintBusy||!paintWrite||!paintChoice||!paintAllowed()||!state.lakUkladanie||
       (state.mince??0)<MestoGarazLak.cost(paintChoice.id,paintChoice.car))return;
    const selected=paintChoice;
    paintBusy=true;paintResult=null;showPaint();
    let result="neulozene";
    try{result=await paintWrite(selected.id,selected.rev,selected.car,selected.lot);}catch(e){console.error(e);}
    finally{
      paintBusy=false;paintChoice=null;
      paintResult=["garazLakPotvrdeny","garazLakBezZmeny","garazLakMaloMinci","garazLakMedzicasom"].includes(result)?result:"neulozene";
      if(ui?.dialog.open)update(true);
    }
  }
  function showL2Path(){
    const path=state.garageL2Path;
    ui.l2.panel.hidden=!path||out;
    if(!path)return;
    const t=MestoGarazL2Text[ui.dialog.lang]??MestoGarazL2Text.sk;
    ui.l2.name.textContent=t[0];
    ui.l2.steps.textContent=t[1]+" · "+path.steps+"/"+path.target;
    ui.l2.copy.textContent=path.ready?t[4]:t[3];
    ui.l2.cost.hidden=!path.ready;
    ui.l2.cost.textContent=t[6]+": "+pocetMinci(path.cost,ui.dialog.lang);
    ui.l2.go.disabled=!path.ready&&!path.practice;
    ui.l2.go.textContent=path.ready?t[5]:t[2];
  }
  function showInventory(carStatus){
    const inventory=shop(),{root,select,who,notice}=ui.inventory, lang=ui.dialog.lang;
    const w=MestoGarazObchodText.row(lang),listKey=lang+":"+inventory.owned.map(x=>x.id).join();
    root.hidden=!inventory.complete;
    select.hidden=!inventory.owned.length;
    select.disabled=busy||paintBusy;
    who.textContent=inventory.owned.length?w[2]+" · "+inventory.owned.length+"/"+inventory.capacity:w[4];
    select.setAttribute("aria-label",w[3]);
    notice.textContent=carStatus==="loading"?w[26]:carStatus==="error"?w[27]:inventory.owned.length>Math.min(levelOf(state),3)?w[30]:"";
    notice.hidden=!notice.textContent;
    if(listKey!==ui.inventory.key){
      ui.inventory.key=listKey;
      select.replaceChildren(...inventory.owned.map(o=>new Option(MestoGarazObchodText.name(lang,o.id),o.id)));
    }
    if(selected)select.value=selected;
    ui.k5?.set(selected?owned(selected):null);
  }
  function update(force=false){
    if(!ui?.dialog.open)return;
    const text=words(),level=" L"+levelOf(state),n=parts(),goal=target(),night=(MestoCas.here().night ?? 0)>.55;
    ensureSelection();
    const u=modelState()?.progress;
    const c=modelState()?.paint;
    const plan=slots(levelOf(state),n);
    const carStatus=selected&&!fallback?frame?.contentWindow?.garazL1View?.carState?.(selected,u?.stupen??0):null;
    const key=[state.jazykRozhrania,level,n,!!goal,out,night,fallback,selected,shop().rev,carStatus,state.garageL2Path?.steps,u?.stupen,u?.seria,u?.pending?.token,u?.feedback?.correct,u?.feedback?.id,c?.rev,JSON.stringify(plan),state.mince,state.lakUkladanie].join("/");
    if(!force&&key===lastKey)return;
    lastKey=key;
    ui.dialog.lang=state.jazykRozhrania||state.jazyk||"sk";
    ui.title.textContent=text[0]+level;ui.close.textContent=text[5]+" ×";ui.inside.textContent=text[1];ui.outside.textContent=text[2];
    ui.inside.setAttribute("aria-pressed",String(!out));ui.outside.setAttribute("aria-pressed",String(out));
    showInventory(carStatus);
    ui.counter.textContent=text[6]+" · "+n+"/10";ui.bar.value=n;ui.bar.setAttribute("aria-label",text[6]);
    ui.next.textContent=n===10?text[7]:text[8]+": "+text[14][n];
    if(lastCount!==null&&n>lastCount){ui.added.textContent=text[9]+": "+text[14][n-1];ui.added.hidden=false}
    lastCount=n;
    ui.counter.closest(".g-work").hidden=shop().complete&&selected!=="roadster";
    ui.build.hidden=!goal||n===10;
    ui.build.textContent=text[3];ui.classic.textContent=text[4];
    showL2Path();
    showUpgrades(u);
    showPaint();
    ui.status.textContent=text[fallback?11:10];
    ui.status.hidden=launched&&!fallback;
    if(frame){
      frame.title=text[0]+level+" · 3D";
      frame.contentWindow?.garazL1View?.set({plan,out,night,turnLeft:text[12],turnRight:text[13],canvasLabel:text[0]+level+" · 3D"});
    }
  }
  function accepts(snapshot) {
    return snapshot?.obrazovka==="hra"&&snapshot.prvyDom==null&&
      snapshot.mesto?.postaveneObjekty?.includes("GAR")&&[1,2,3,4,5].includes(levelOf(snapshot));
  }
  function mountFrame(level) {
    clearTimeout(timer);
    if(frame)frame.remove();
    fallback=false;launched=false;lastKey="";
    paintChoice=null;paintResult=null;
    const fresh=document.createElement("iframe");
    fresh.dataset.garazLevel=String(level);
    fresh.src="garaz-l1/pohlad.html?v=garaz-l1-l5-v1&uroven="+level;
    frame=fresh;
    ui.host.prepend(fresh);
    timer=setTimeout(()=>{if(frame===fresh&&!launched){fallback=true;update(true);}},10000);
  }
  function open(snapshot){
    if(!accepts(snapshot))return false;
    state=snapshot;
    mount();
    if(ui.dialog.open)return true;
    out=false;lastCount=null;selected=null;ui.added.hidden=true;
    mountFrame(levelOf(snapshot));
    ui.dialog.showModal();update(true);
    ui.close.focus();
    return true;
  }
  document.addEventListener("mestecko:stav",event=>{
    state=event.detail;
    if(ui?.dialog.open){
      if(!accepts(state)){ui.dialog.close();return;}
      if(frame?.dataset.garazLevel!==String(levelOf(state)))mountFrame(levelOf(state));
    }
    update();
  });
  document.addEventListener("mesto:cas",()=>update());
  window.addEventListener("garazL1:renderer-ready",event=>{
    if(!frame||event.detail!==frame.contentWindow||!frame.contentWindow?.garazL1View)return;
    launched=true;fallback=false;clearTimeout(timer);update(true);
  });
  window.addEventListener("garazL1:renderer-error",event=>{
    if(!frame||event.detail!==frame.contentWindow)return;
    fallback=true;clearTimeout(timer);update(true);
  });
  window.addEventListener("garazL1:car-changed",event=>{
    if(frame&&event.detail===frame.contentWindow)update(true);
  });
  return {open,accepts,bind(value){write=value;},bindPaint(value){paintWrite=value;},
    refreshPaintWallet(mince,lakUkladanie){
      if(!state||!ui?.dialog.open)return;
      state={...state,mince,lakUkladanie};update();
    }};

})();

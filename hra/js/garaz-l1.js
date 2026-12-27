"use strict";

const MestoGarazL1 = (() => {
  const strings={
    sk:["Garáž","Dielňa","Zvonka","Stavať ďalší diel","Zavrieť","Diely auta","Auto je hotové","Ďalší diel","Pribudlo","Načítavam 3D dielňu…","3D zobrazenie tu nie je dostupné. V stavbe môžeš pokračovať.","Pohľad zľava","Pohľad sprava",["Podvozok","Kolesá","Karoséria","Motor","Okná","Svetlá","Lak","Spojler","Výfuk","Štartové číslo"]],
    en:["Garage","Workshop","Outside","Build the next part","Close","Car parts","Car complete","Next part","Added","Loading the 3D workshop…","3D is not available here. You can keep building.","View from left","View from right",["Chassis","Wheels","Body","Engine","Windows","Lights","Paint","Spoiler","Exhaust","Racing number"]],
    de:["Garage","Werkstatt","Außen","Nächstes Teil bauen","Schließen","Autoteile","Auto fertig","Nächstes Teil","Neu","3D-Werkstatt wird geladen…","3D ist nicht verfügbar. Du kannst weiterbauen.","Ansicht von links","Ansicht von rechts",["Fahrgestell","Räder","Karosserie","Motor","Scheiben","Lichter","Lack","Spoiler","Auspuff","Startnummer"]],
    ru:["Гараж","Мастерская","Снаружи","Собрать следующую деталь","Закрыть","Детали машины","Машина готова","Следующая деталь","Добавлено","Загружается 3D-мастерская…","3D недоступно. Можно продолжать сборку.","Вид слева","Вид справа",["Шасси","Колёса","Кузов","Двигатель","Стёкла","Фары","Краска","Спойлер","Выхлоп","Гоночный номер"]],
    "zh-Hans":["车库","车间","外景","制作下一个零件","关闭","汽车零件","汽车组装完成","下一个零件","已装上","正在加载 3D 车间…","无法显示 3D，但仍可继续组装。","从左侧看","从右侧看",["底盘","车轮","车身","发动机","车窗","车灯","车漆","扰流板","排气管","赛车号码"]],
    ja:["ガレージ","作業場","外観","次の部品を作る","閉じる","車の部品","車が完成！","次の部品","追加した部品","3D作業場を読み込み中…","3Dを表示できません。組み立ては続けられます。","左から見る","右から見る",["シャーシ","車輪","車体","エンジン","窓","ライト","塗装","スポイラー","排気管","ゼッケン"]],
    hi:["गैराज","कार्यशाला","बाहर","अगला पुर्जा बनाओ","बंद करें","गाड़ी के पुर्जे","गाड़ी तैयार है","अगला पुर्जा","जुड़ा","3D कार्यशाला लोड हो रही है…","यहाँ 3D नहीं दिख सकता। तुम गाड़ी बनाना जारी रख सकते हो।","बाईं ओर से देखें","दाईं ओर से देखें",["चेसिस","पहिए","बॉडी","इंजन","खिड़कियाँ","लाइटें","रंग","स्पॉइलर","एग्ज़ॉस्ट","रेस नंबर"]],
  };
  const stages={
    sk:["Úpravy","Správne po sebe","Začať úpravy","Ďalšia otázka","Správne!","Séria sa začína odznova.","Nová úprava","Všetky úpravy hotové","Správna odpoveď","Za tri správne odpovede po sebe získaš jednu úpravu auta.","Odpoveď sa nepodarilo uložiť. Skús znova.",["Športové disky","Dvojité nasávanie","Predná lišta a prahy","Dobové zadné krídlo","Pretekárske pruhy"]],
    en:["Upgrades","Correct in a row","Start upgrading","Next question","Correct!","Try a new streak.","New upgrade","All upgrades complete","Correct answer","Get 3 right in a row for an upgrade.","Could not save your answer. Try again.",["Sport wheels","Twin air intakes","Front lip and side skirts","Vintage rear wing","Racing stripes"]],
    de:["Umbauten","Richtig in Folge","Umbauen","Nächste Frage","Richtig!","Die Serie beginnt neu.","Neuer Umbau","Alle Umbauten fertig","Richtige Antwort","3 richtige Antworten in Folge ergeben einen Umbau.","Speichern fehlgeschlagen. Versuche es erneut.",["Sportfelgen","Doppellufteinlass","Frontlippe und Seitenschweller","Klassischer Heckflügel","Rennstreifen"]],
    ru:["Улучшения","Верно подряд","Улучшать машину","Следующий вопрос","Верно!","Серия начинается заново.","Новое улучшение","Все улучшения готовы","Правильный ответ","3 верных ответа подряд дают улучшение.","Не удалось сохранить ответ. Попробуй ещё раз.",["Спортивные диски","Двойной воздухозаборник","Передняя накладка и пороги","Классическое антикрыло","Гоночные полосы"]],
    "zh-Hans":["改装","连续答对","开始改装","下一题","答对了！","重新开始连答。","新改装","全部改装完成","正确答案","连续答对 3 题即可完成一项改装。","无法保存答案，请重试。",["运动轮毂","双进气口","前唇和侧裙","复古尾翼","赛车条纹"]],
    ja:["改造","連続正解","改造を始める","次の問題","正解！","連続正解をもう一度始めよう。","新しい改造","すべての改造が完了","正しい答え","3問連続で正解すると1つ改造できるよ。","答えを保存できませんでした。もう一度お試しください。",["スポーツホイール","デュアル吸気口","フロントリップとサイドスカート","クラシックなリアウイング","レーシングストライプ"]],
    hi:["सुधार","लगातार सही","सुधार शुरू करो","अगला सवाल","सही!","सिलसिला फिर से शुरू होगा।","नया सुधार","सभी सुधार पूरे","सही जवाब","लगातार 3 सही जवाबों से एक सुधार मिलता है।","जवाब सहेजा नहीं जा सका। फिर कोशिश करो।",["स्पोर्ट्स पहिए","दो हवा के रास्ते","आगे और बगल की पट्टियाँ","पिछला विंग","रेसिंग धारियाँ"]],
  };
  // Compact Garage controls. Other game labels and transaction modules remain native.
  const tools=Object.freeze({
    sk:["Autá","Preteky","Úpravy","Lak","Stavba","Pohľad"],
    en:["Cars","Race","Tune","Paint","Build","View"],
    de:["Autos","Rennen","Umbau","Lack","Bauen","Ansicht"],
    ru:["Авто","Гонка","Тюнинг","Лак","Сборка","Вид"],
    "zh-Hans":["车辆","比赛","改装","车漆","建造","视角"],
    ja:["車","レース","改造","塗装","建設","視点"],
    hi:["कारें","दौड़","सुधार","रंग","निर्माण","दृश्य"],
  });
  const pairHint={
    sk:"Vyber obe správne odpovede.",en:"Choose both correct answers.",de:"Wähle beide richtigen Antworten aus.",
    ru:"Выбери оба правильных ответа.", "zh-Hans":"请选择两个正确答案。", ja:"正しい答えを2つ選んでね。",hi:"दोनों सही उत्तर चुनो।"
  };
  const twoBays={
    sk:"Vyber postupne dve rôzne autá. Obe zostanú v garáži.",
    en:"Choose two different cars in turn. Both will stay in the garage.",
    de:"Wähle nacheinander zwei verschiedene Autos. Beide bleiben in der Garage.",
    ru:"Выбери по очереди две разные машины. Обе останутся в гараже.",
    "zh-Hans":"依次选择两辆不同的车。它们都会留在车库里。",
    ja:"違う車を2台、順番に選んでね。どちらもガレージに残るよ。",
    hi:"एक-एक करके दो अलग-अलग गाड़ियाँ चुनो। दोनों गैराज में रहेंगी।"
  };
  const panels=["cars","upgrades","paint","build","view"];
  const glyphs={
    cars:'<path d="M3 16v-3l2-2 2-4h10l2 4 2 2v3M5 16v2m14-2v2M3 16h18M5 11h14M7 13h.1m9.9 0h.1"/>',
    race:'<path d="M5 21V4m0 1c6-4 9 3 14-1v10c-5 4-8-3-14 1M9 4v5m5-4v5m-5-1v5m5-4v5m-9-5c6-4 9 3 14-1"/>',
    upgrades:'<path d="M14 6a5 5 0 0 0-6 6l-5 5a2 2 0 0 0 3 3l5-5a5 5 0 0 0 6-6l-3 3-2-2 2-4Z"/><path d="M20 3v4m-2-2h4"/>',
    paint:'<path d="M12 3S6 10 6 14a6 6 0 1 0 12 0c0-4-6-11-6-11ZM9 15a3 3 0 0 0 3 3"/>',
    build:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
    view:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const icon=id=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+glyphs[id]+'</svg>';
  function toolIcon(el,id,caption,name=caption){
    el.replaceChildren();
    el.insertAdjacentHTML("beforeend",icon(id));
    if(caption){const word=document.createElement("span");word.textContent=caption;el.append(word);}
    el.setAttribute("aria-label",name);
  }
  let panel=null,expandGarage=null,expanding=false,expansionError=false;
  let expandUnlock=0;
  let write=null,busy=false,blockedTo=0,painted="",gateTimer=0;
  // This is a local view preference. Only the Race button updates the starting grid.
  const selectionKey=KLUC_ULOZENIA_HRY+"-garaz-vyber";
  let selected=null,recent=[],memoryOnly=false;
  let captureCurrent=null,questionGeneration=0,questionFlight=null,questionNotice=null;
  const resetQuestionLoad=()=>{questionGeneration++;questionFlight=null;questionNotice=null;};
  const questionMessages={
    sk:['Otázky sa nenačítali. Skús znova.','Novú otázku sa nepodarilo otvoriť. Skús znova.'],
    en:['Questions did not load. Try again.','Could not open a new question. Try again.'],
    de:['Die Fragen konnten nicht geladen werden. Versuche es erneut.','Die neue Frage konnte nicht geöffnet werden. Versuche es erneut.'],
    ru:['Не удалось загрузить вопросы. Попробуй ещё раз.','Не удалось открыть новый вопрос. Попробуй ещё раз.'],
    'zh-Hans':['题目未能加载，请重试。','无法打开新题目，请重试。'],
    ja:['問題を読み込めませんでした。もう一度試してください。','新しい問題を開けませんでした。もう一度試してください。'],
    hi:['सवाल लोड नहीं हुए। फिर कोशिश करो।','नया सवाल नहीं खुला। फिर कोशिश करो।'],
  };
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

  const stillOwned=entry=>Number.isSafeInteger(entry?.lot)&&owned(entry.id)?.lot===entry.lot;
  function restoreSelection(){
    if(memoryOnly)return;
    try{
      const saved=JSON.parse(localStorage.getItem(selectionKey));
      recent=Array.isArray(saved)?saved.slice(0,2).filter(stillOwned):[];
    }catch{recent=[];}
  }
  function select(id){
    const next=owned(id),previous=owned(selected);
    if(id===selected||!next)return;
    recent=[next,previous].filter(Boolean).map(({id,lot})=>({id,lot}));
    try{localStorage.setItem(selectionKey,JSON.stringify(recent));memoryOnly=false;}
    catch{memoryOnly=true;}
    resetQuestionLoad();
    selected=id;paintChoice=null;paintResult=null;painted="";
    update(true);
  }
  function ensureSelection(){
    // Selling and buying the same model again creates a new ownership record.
    recent=recent.filter(stillOwned);
    const pick=!recent.length&&typeof K5Save!=="undefined"?K5Save.get(K5Save.PICK):null;
    const id=recent[0]?.id??(stillOwned(pick)?pick.id:owned("roadster")?"roadster":shop().owned[0]?.id??null);
    if(id!==selected){resetQuestionLoad();selected=id;paintChoice=null;paintResult=null;painted="";}
  }
  function slots(level,n){
    const max=Math.min(level,3);
    const all=shop().owned.map(x=>x.id);
    // Construction visuals before completion are not a purchase, and a sold 10/10 never returns implicitly.
    if(!shop().complete&&n>0&&!all.includes("roadster"))all.unshift("roadster");
    if(all.includes("roadster")&&max>1){all.splice(all.indexOf("roadster"),1);all.unshift("roadster");}
    // Pick the two most recent cars first. Keep their physical order stable
    // when changing focus. The Roadster uses the left lift only when present.
    const priority=new Set([selected,...recent.map(x=>x.id),...all].filter(Boolean));
    const visible=[...priority].slice(0,max);
    return all.filter(id=>visible.includes(id)).map((id,slot)=>{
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
    const tile=id=>'<button type="button" class="g-tile" data-tool="'+id+'" aria-controls="g-panel-'+id+'" aria-expanded="false"></button>';
    const toolPanel=(id,inside)=>'<section id="g-panel-'+id+'" class="g-panel" data-panel="'+id+'" hidden>'+inside+'</section>';
    dialog.innerHTML='<header><h2 id="garaz-l1-title"></h2><span class="g-choice" role="status" hidden></span><span class="g-header-count" hidden></span><button type="button" class="g-close"></button></header>'+
      '<div class="g-body"><div class="g-view"><div role="status" class="g-status"></div></div><div class="g-side">'+
      '<div class="g-dock">'+tile("cars")+'<div class="g-race-slot" hidden></div>'+tile("upgrades")+tile("paint")+tile("build")+tile("view")+'</div>'+
      '<button type="button" class="g-expand" hidden>'+icon("build")+'<span></span><b></b></button>'+
      '<p class="g-expand-error" role="status" hidden></p>'+
      '<div class="g-detail" hidden>'+
      toolPanel("cars",'<div class="g-my-cars"><label></label><select class="g-car-select" data-g-select></select><p class="g-car-info" role="status" hidden></p></div>')+
      toolPanel("upgrades",'<section class="g-upgrades" hidden><div class="g-upgrade-meta"><b class="g-level"></b><span class="g-series"></span></div><p class="g-guide"></p><div class="g-task"></div>'+
        '<p class="g-message" role="status" hidden></p><button type="button" class="g-question"></button></section>')+
      toolPanel("paint",'<fieldset class="g-lak" hidden><legend class="g-sr"></legend><p class="g-lak-current g-sr"></p>'+
        '<div class="g-lak-colors"></div><p class="g-lak-wallet" hidden></p><p class="g-lak-info" role="status"></p>'+
        '<div class="g-lak-actions" hidden><button type="button" class="g-lak-confirm"></button><button type="button" class="g-lak-cancel"></button></div></fieldset>')+
      toolPanel("build",'<div class="g-work"><div class="g-building-meta"><b class="g-counter"></b><progress max="10"></progress></div><p class="g-next"></p><p role="status" class="g-new" hidden></p>'+
        '<button type="button" class="g-build"></button></div>')+
      toolPanel("view",'<div class="g-pohlad"><button type="button" class="g-inside"></button><button type="button" class="g-outside"></button></div>')+
      '</div></div></div><p class="g-race-message" role="status" hidden></p>';
    document.body.append(dialog);
    const q=s=>dialog.querySelector(s);
    ui={dialog,title:q("h2"),close:q(".g-close"),host:q(".g-view"),status:q(".g-status"),inside:q(".g-inside"),outside:q(".g-outside"),counter:q(".g-counter"),bar:q("progress"),next:q(".g-next"),added:q(".g-new"),build:q(".g-build"),upgrades:q(".g-upgrades"),upgradeLevel:q(".g-level"),series:q(".g-series"),guide:q(".g-guide"),task:q(".g-task"),message:q(".g-message"),question:q(".g-question")};
    ui.tools=Object.fromEntries(panels.map(id=>[id,q('[data-tool="'+id+'"]')]));
    ui.panels=Object.fromEntries(panels.map(id=>[id,q('[data-panel="'+id+'"]')]));
    ui.choice=q(".g-choice");ui.detail=q(".g-detail");ui.count=q(".g-header-count");ui.raceSlot=q(".g-race-slot");
    for(const [id,tile] of Object.entries(ui.tools)){
      ui.panels[id].setAttribute("aria-labelledby","g-tool-"+id);tile.id="g-tool-"+id;
      tile.onclick=()=>openPanel(id);
    }
    ui.expand=q(".g-expand");ui.expandTitle=q(".g-expand span");ui.expandMeta=q(".g-expand b");
    ui.expandError=q(".g-expand-error");
    ui.expand.onclick=async()=>{
      const path=state?.garageExpansion;
      if(!path||!dialog.open||panel||ui.expand.disabled||expanding||!expandGarage)return;
      expanding=true;expansionError=false;out=true;
      update(true);
      try{
        expansionError=!(await expandGarage(path));
        if(!expansionError)document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"wrench"}));
      }catch(error){console.error(error);expansionError=true;}
      finally{
        expanding=false;
        if(path.ready&&!expansionError){
          // A fast double tap must not buy the next tier as well.
          clearTimeout(expandUnlock);
          expandUnlock=setTimeout(()=>{expandUnlock=0;update(true);},700);
        }
        update(true);
      }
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
    if(typeof K5Garage!=="undefined"){
      ui.k5=K5Garage.button(ui.raceSlot,()=>selected?owned(selected):null);
      ui.race=q("#k5-choose-roadster");
      ui.race.classList.add("g-tile");
      const status=q(".k5-garage-start p");
      status.textContent="";
      const message=q(".g-race-message");
      new MutationObserver(()=>{
        message.textContent=status.textContent;message.hidden=!message.textContent;
      }).observe(status,{childList:true});
    }
    ui.inside.onclick=()=>{out=false;update(true)};
    ui.outside.onclick=()=>{out=true;paintChoice=null;paintResult=null;update(true)};
    ui.close.onclick=()=>dialog.close();
    const questionDialog=document.getElementById("otazkovy-dialog");
    questionDialog.addEventListener("close",()=>{if(dialog.open)update(true);});
    ui.question.onclick=async()=>{
      if(busy||questionFlight||panel!=='upgrades'||performance.now()<blockedTo||!owned(selected))return;
      const model=selected,lot=owned(model).lot,u=modelState()?.progress,source=captureCurrent?.();
      if(!u||u.pending||u.stupen>=u.max||!source)return;
      const ticket={generation:questionGeneration};
      const current=()=>ui.dialog.open&&panel==='upgrades'&&questionGeneration===ticket.generation&&selected===model&&owned(model)?.lot===lot;
      questionFlight=ticket;questionNotice=null;update(true);
      let bank=null;
      try{
        const api=await import('./garaz-kos.mjs?v=vlna1-go-20261221');
        if(questionFlight===ticket&&current()&&MestoGarazUpravy.catalogueRevision===api.revision)bank=await api.prepareUpgradeCatalogue(u.conf);
      }catch(_){/* no local fallback and no write on a failed or unavailable verified bank */}
      if(questionFlight!==ticket)return;
      questionFlight=null;
      if(!current()){update(true);return;}
      const info=questionMessages[ui.dialog.lang]||questionMessages.sk;
      if(!bank){questionNotice=info[0];update(true);return;}
      await commit(s=>current()&&source.matches(s)?MestoGarazUpravy.open(s,model,lot,bank,source.revision):null,false,model,info[1]);
    };
    ui.build.onclick=()=>{
      const goal=target();
      if(!goal || parts()===CASTI_AUTA.length || document.getElementById("otazkovy-dialog").open)return;
      // Regular K29 Native Language construction path; the existing panel owns every attempt and award.
      document.dispatchEvent(new CustomEvent("mesto:vyber-stavbu",{detail:goal.kluc||goal.id}));
    };
    dialog.addEventListener("close",()=>{
      if(dialog.open)return;
      if(typeof MestoHlas!=="undefined")MestoHlas.stop();
      resetQuestionLoad();
      clearTimeout(timer);clearTimeout(gateTimer);painted="";
      if(frame){frame.remove();frame=null;}
      launched=false;lastCount=null;lastKey="";paintChoice=null;paintResult=null;selected=null;panel=null;
    });
  }
  function openPanel(id){
    if(!ui.dialog.open||ui.tools[id].hidden||busy||paintBusy)return;
    const next=panel===id?null:id;
    if(panel==="paint"&&next!=="paint"){paintChoice=null;paintResult=null;}
    if(panel==='upgrades')resetQuestionLoad();
    panel=next;
    if(panel==="paint")out=false;
    ui.detail.scrollTop=0;update(true);
  }
  async function commit(change,isAnswer=false,model=selected,failure=null){
    if(busy||!write||!ui?.dialog.open)return;
    busy=true;ui.question.disabled=true;ui.task.inert=true;
    if(isAnswer)blockedTo=performance.now()+450;
    let ok=false;
    try{ok=await write(change,model);}catch(e){console.error(e);}
    finally{
      busy=false;
      if(ui?.dialog.open){
        update(true);
        if(ok&&isAnswer){
          const fb=modelState()?.progress?.feedback;
          if(fb?.token===isAnswer){
            MestoOdpovede.sound(fb.correct?1:fb.partial?0.5:0);
            if(typeof MestoOdmena!=="undefined"){
              MestoOdmena.recordAndPlay({
                token:"garage/"+fb.token,
                correct:Boolean(fb.correct),
                partial:Boolean(fb.partial),
                garageUpgrade:Boolean(fb.added),
                lang:ui.dialog.lang,
                soundEnabled:Boolean(window.MestoZvukStav?.()),
              });
            }
            if(fb.added)document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"wrench"}));
          }
        }
        if(ok)ui.detail.scrollTop=0;
        if(!ok){ui.message.hidden=false;ui.message.textContent=failure||(stages[ui.dialog.lang]||stages.sk)[10];}
        clearTimeout(gateTimer);
        const unlock=()=>{if(ui?.dialog.open){ui.question.disabled=busy||Boolean(questionFlight);ui.task.inert=busy;}};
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
    ui.upgradeLevel.textContent=u.stupen+"/"+u.max;
    ui.upgradeLevel.setAttribute("aria-label",t[0]+" "+u.stupen+"/"+u.max);
    ui.series.textContent="●".repeat(u.seria)+"○".repeat(3-u.seria);
    ui.series.setAttribute("aria-label",t[1]+" "+u.seria+"/3");
    ui.series.hidden=u.stupen===u.max;
    ui.guide.textContent=u.stupen===u.max?t[7]:t[9];ui.guide.hidden=!!u.pending;
    const q=u.pending, fb=u.feedback;
    const model=selected,lot=owned(model)?.lot;
    const taskKey=q?model+"/"+lot+"/"+q.token:"";
    if(taskKey!==painted){
      painted=taskKey;ui.task.replaceChildren();
      if(q){
        const subject=document.createElement("b");subject.className="g-subject";
        const name=q.subject==="matematika"?["Matematika","Mathematics"]:MestoPredmety.names[q.subject];
        subject.textContent=name?hernyText(u.conf,...name):"";
        const title=document.createElement("h3");
        title.textContent=q.q.catalogueExact===true?q.q.prompt:MestoPrekladUloh.display(q.id,q.q.prompt,q.lang,u.conf.rocnik);
        title.lang=q.q.sourceLang||q.lang;
        const uiCode=kodRozhrania(u.conf);
        const optTexts=Array.isArray(q.q.options)?q.q.options.map(v=>q.q.catalogueExact===true?v:MestoPrekladUloh.display(q.id,v,q.lang,u.conf.rocnik)):[];
        const titleNode=typeof MestoHlas!=="undefined"?MestoHlas.attach(title,title.textContent,title.lang,uiCode,q.subject,optTexts):title;
        const answers=document.createElement("div");
        const diag=typeof MestoDiagramy!=="undefined"?MestoDiagramy.create(q.id,title.textContent,q.subject):null;
        ui.task.append(...(diag?[subject,titleNode,diag,answers]:[subject,titleNode,answers]));
        MestoOdpovede.render(answers,q.q,u.conf.jazyk,q.token,
          value=>{if(typeof MestoHlas!=="undefined")MestoHlas.stop();commit(s=>MestoGarazUpravy.submit(s,q.token,value,model,lot),q.token,model);},q.lang,u.conf.rocnik);
        const hint=answers.querySelector(".vyber-pokyn");
        if(hint&&q.q.required===2)hint.textContent=pairHint[q.lang]||pairHint.sk;
      }
    }
    ui.task.hidden=!q;
    if(q && panel==="upgrades" && ui.dialog.open)MestoHistoria.observe(q,q.token,"garaz",null,ui.task);
    ui.task.inert=busy;
    ui.message.hidden=!fb;
    if(fb){
      const sol=fb.exact===true?fb.solution:MestoPrekladUloh.display(fb.id,fb.solution,fb.lang,u.conf.rocnik);
      ui.message.textContent=fb.added?"✓ "+t[6]+(model==="roadster"?": "+t[11][u.stupen-1]:""):
        fb.correct?"✓ "+t[4]:(fb.partial?"½":t[5])+" "+t[8]+": "+sol;
      if(!fb.correct&&fb.kind==="chyba"){
        ui.message.textContent=t[5]+" "+MestoOdpovede.solution({kind:fb.kind,answers:[sol]},fb.lang);
        ui.message.style.whiteSpace="pre-line";
      }
      if(fb.partial)MestoOdpovede.practice(ui.message,fb.practice,fb.lang,u.conf.rocnik);
      if(!fb.correct&&fb.why&&fb.why!==sol){
        const reason=document.createElement("span");
        reason.textContent=fb.why;
        ui.message.append(typeof MestoHlas!=="undefined"?MestoHlas.attachExplanation(reason,fb.why,fb.lang,kodRozhrania(u.conf)):reason);
      }
      if(typeof MestoOdmena!=="undefined" && ui.message.parentElement){
        const info=MestoOdmena.peek({
          token:"garage/"+fb.token,
          correct:Boolean(fb.correct),
          partial:Boolean(fb.partial),
          garageUpgrade:Boolean(fb.added),
          lang:ui.dialog.lang,
        });
        MestoOdmena.mount(ui.message.parentElement,ui.message,info,{
          ozdoby:state?.ozdoby||state?.priebeh?.ozdoby,
          lang:ui.dialog.lang,
          animate:info.fresh,
          compact:true,
        });
        MestoOdmena.consumeFresh("garage/"+fb.token);
      }
    }else if(typeof MestoOdmena!=="undefined" && ui.message.parentElement){
      MestoOdmena.clear(ui.message.parentElement);
    }
    ui.question.hidden=!!q||u.stupen===u.max;
    if(questionNotice&&!q){
      if(typeof MestoOdmena!=="undefined" && ui.message.parentElement)MestoOdmena.clear(ui.message.parentElement);
      ui.message.hidden=false;ui.message.textContent=questionNotice;
    }
    ui.question.disabled=busy||Boolean(questionFlight)||performance.now()<blockedTo;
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
    ui.lakWallet.textContent=t[11]+": "+(ui.dialog.lang==="sk" ? pocetMinci(amount,"sk") : formatter.format(amount)+" "+t[5]);
    ui.lakWallet.hidden=!paintChoice;
    ui.lakButtons.forEach(([ob,nm],i)=>{
      nm.textContent=names[i];ob.dataset.paintId=ids[i];ob.firstElementChild.className="g-lak-swatch";
      ob.firstElementChild.style.backgroundColor=paintSpec().palette[ids[i]];
      ob.setAttribute("aria-label",names[i]+(ids[i]===c.id?" · "+t[1]:""));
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
      (!state.lakUkladanie?t[9]:amount<cost?t[7]:"") :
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
      if(paintResult==="garazLakPotvrdeny")document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:"spray"}));
      if(ui?.dialog.open)update(true);
    }
  }
  function showExpansion(){
    const path=state.garageExpansion,lang=ui.dialog.lang;
    ui.expand.hidden=!!panel||!path;
    ui.expandError.hidden=ui.expand.hidden||!expansionError;
    if(ui.expand.hidden)return;
    const t=MestoGarazExpansionText[lang]??MestoGarazExpansionText.sk;
    const price=pocetMinci(path.cost,lang),short=path.ready&&state.mince<path.cost;
    ui.expandTitle.textContent=t[0]+" · L"+(path.level+1);
    ui.expandMeta.textContent=short?price+" · "+t[2]+" "+pocetMinci(path.cost-state.mince,lang)
      :path.ready?price:path.done+"/"+path.steps;
    ui.expand.title=path.ready?price:t[1];
    ui.expand.setAttribute("aria-label",ui.expandTitle.textContent+" · "+
      (path.ready?ui.expandMeta.textContent:t[1]+" "+ui.expandMeta.textContent));
    ui.expand.disabled=short||busy||paintBusy||expanding||!!expandUnlock;
    ui.expandError.textContent=t[3];
  }
  function showConstruction(){
    if(!state||!open(state))return false;
    if(parts()===CASTI_AUTA.length)out=true;
    update(true);
    return true;
  }
  function showInventory(carStatus){
    const inventory=shop(),{root,select,who,notice}=ui.inventory, lang=ui.dialog.lang;
    const w=MestoGarazObchodText.row(lang),listKey=lang+":"+inventory.owned.map(x=>x.id).join();
    root.hidden=!inventory.complete;
    select.hidden=!inventory.owned.length;
    select.disabled=busy||paintBusy;
    who.textContent=inventory.owned.length?w[2]+" · "+inventory.owned.length+"/"+inventory.capacity:w[4];
    select.setAttribute("aria-label",w[3]);
    const hint=levelOf(state)===2?(twoBays[lang]??twoBays.sk):w[30];
    notice.textContent=carStatus==="loading"?w[26]:carStatus==="error"?w[27]:inventory.owned.length>Math.min(levelOf(state),3)?hint:"";
    notice.hidden=!notice.textContent;
    if(listKey!==ui.inventory.key){
      ui.inventory.key=listKey;
      select.replaceChildren(...inventory.owned.map(o=>new Option(MestoGarazObchodText.name(lang,o.id),o.id)));
    }
    if(selected)select.value=selected;
  }
  function showTools(u,n){
    const t=tools[ui.dialog.lang]||tools.sk, text=words();
    const available={cars:shop().complete,upgrades:!!u?.available,
      paint:!fallback&&!!modelState()?.paint.available&&(out||panel==="paint"||paintAllowed()),
      build:n<10,view:launched&&!fallback};
    if(panel&&!available[panel]){panel=null;paintChoice=null;}
    const idx={cars:0,upgrades:2,paint:3,build:4,view:5};
    for(const [key,tile] of Object.entries(ui.tools)){
      tile.hidden=!available[key];tile.disabled=busy||paintBusy||expanding;
      tile.setAttribute("aria-expanded",String(panel===key));
      if(tile.dataset.lang!==ui.dialog.lang){
        toolIcon(tile,key,t[idx[key]]);tile.dataset.lang=ui.dialog.lang;
      }
      ui.panels[key].hidden=panel!==key;
    }
    ui.detail.hidden=!panel;
    ui.dialog.dataset.gPanel=panel??"";
    if(ui.k5){
      ui.k5.set(selected?owned(selected):null);
      ui.race.disabled=busy||paintBusy||expanding||ui.race.hasAttribute("aria-busy");
      ui.raceSlot.hidden=ui.race.closest("section").hidden;
      const raceName=ui.race.textContent;toolIcon(ui.race,"race",t[1],raceName);ui.race.title=raceName;
    }
    if(ui.close.dataset.lang!==ui.dialog.lang){
      toolIcon(ui.close,"close","",text[4]);
      ui.close.dataset.lang=ui.dialog.lang;
    }
  }
  function update(force=false){
    if(!ui?.dialog.open)return;
    const text=words(),n=parts(),goal=target(),cas=MestoCas.here(),night=(cas.night ?? 0)>.55;
    const season=(typeof MestoCas.theme==="function"?MestoCas.theme(state?.mesto?.vzhlad?.items,cas.season):null)||"leto";
    ensureSelection();
    const u=modelState()?.progress;
    const c=modelState()?.paint;
    const plan=slots(levelOf(state),n);
    const carStatus=selected&&!fallback?frame?.contentWindow?.garazL1View?.carState?.(selected,u?.stupen??0):null;
    const key=[state.jazykRozhrania,levelOf(state),n,!!goal,out,night,season,fallback,selected,shop().rev,carStatus,state.garageExpansion?.done,document.getElementById("otazkovy-dialog").open,state.mesto?.rozvoj?.stages?.TR,u?.stupen,u?.seria,u?.pending?.token,u?.feedback?.correct,u?.feedback?.id,c?.rev,JSON.stringify(plan),state.mince,state.lakUkladanie].join("/");
    if(!force&&key===lastKey)return;
    lastKey=key;
    ui.dialog.lang=state.jazykRozhrania||state.jazyk||"sk";
    ui.title.textContent=text[0]+" · L"+levelOf(state);ui.inside.textContent=text[1];ui.outside.textContent=text[2];
    ui.count.hidden=n===10;ui.count.textContent=n+"/10";ui.count.setAttribute("aria-label",text[5]+" "+ui.count.textContent);
    ui.inside.setAttribute("aria-pressed",String(!out));ui.outside.setAttribute("aria-pressed",String(out));
    ui.choice.hidden=!selected;
    ui.choice.textContent=selected?MestoGarazObchodText.name(ui.dialog.lang,selected)+" · S"+(u?.stupen??0):"";
    ui.dialog.dataset.lighting=night?"night":"day";
    ui.dialog.dataset.season=season;
    showInventory(carStatus);
    ui.counter.textContent=text[5];ui.bar.value=n;ui.bar.setAttribute("aria-label",text[5]);
    ui.next.textContent=n===10?text[6]:text[7]+": "+text[13][n];
    if(lastCount!==null&&n>lastCount){
      ui.added.textContent=text[8]+": "+text[13][n-1];ui.added.hidden=n===10||panel!=="build";
    }
    lastCount=n;
    ui.counter.closest(".g-work").hidden=n===10;
    ui.build.hidden=!goal||n===10;
    ui.build.textContent=text[3];
    showTools(u,n);
    showExpansion();
    showUpgrades(u);
    showPaint();
    ui.status.textContent=text[fallback?10:9];
    ui.status.hidden=launched&&!fallback;
    if(frame){
      const angles=frame.contentDocument?.getElementById("angles");
      if(angles)angles.style.display=document.getElementById("otazkovy-dialog").open?"none":"";
      frame.title=text[0]+" · 3D";
      frame.contentWindow?.garazL1View?.set({plan,selected,focus:panel==="paint",out,night,season,turnLeft:text[11],turnRight:text[12],canvasLabel:frame.title});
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
    fresh.src="garaz-l1/pohlad.html?v=etapa2-garaz-3d-1&uroven="+level;
    frame=fresh;
    ui.host.prepend(fresh);
    timer=setTimeout(()=>{if(frame===fresh&&!launched){fallback=true;update(true);}},10000);
  }
  function open(snapshot){
    if(!accepts(snapshot))return false;
    state=snapshot;
    mount();
    if(ui.dialog.open)return true;
    resetQuestionLoad();
    out=false;lastCount=null;selected=null;panel=null;ui.added.hidden=true;expansionError=false;
    restoreSelection();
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
  window.addEventListener("garazL1:choose",event=>{
    if(!ui?.dialog.open||!frame||event.detail?.source!==frame.contentWindow||busy||paintBusy||paintChoice||
      questionFlight||panel==="upgrades"||!owned(event.detail.id))return;
    select(event.detail.id);
  });
  window.addEventListener("garazL1:car-changed",event=>{
    if(frame&&event.detail===frame.contentWindow)update(true);
  });
  return {open,accepts,showConstruction,bindExpansion(fn){expandGarage=fn;},bind(value,witness){write=value;captureCurrent=witness;},bindPaint(value){paintWrite=value;},
    refreshPaintWallet(mince,lakUkladanie){
      if(!state||!ui?.dialog.open)return;
      state={...state,mince,lakUkladanie};update();
    }};

})();

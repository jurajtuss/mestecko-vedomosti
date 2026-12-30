"use strict";

const uvodDomu = {
  sk: {title:"Vitaj v Mestečku vedomostí!", welcome:"Toto mestečko postavíš ty. Začni svojím domčekom. Odpovedz správne na desať otázok a môžeš sa nasťahovať. Potom si ho vďaka tomu, čo sa naučíš, budeš skrášľovať.", start:"Začať stavať", building:"Staviame tvoj dom", resume:"Pokračovať v stavbe", ready:"Tvoj dom je hotový!", move:"Nasťahovať sa", bonus:"Bonusová otázka", bonusHint:"Za správnu odpoveď získaš odmenu. Ak sa najprv nasťahuješ, bonusová otázka ťa počká.", next:"Pokračovať", help:"Za každú správnu odpoveď dom trochu podrastie. Aj keď odpovieš nesprávne, rozostavaná časť domčeka ti zostane.", site:"Rozostavaný dom"},
  en: {title:"Welcome to Know-It Town!", welcome:"You get to build this town. Start with your own little house. Answer ten questions correctly and you can move in. As you learn, you’ll find new things to make it your own.", start:"Start building", building:"Build your home", resume:"Keep building", ready:"Your home is ready!", move:"Move in", bonus:"Bonus question", bonusHint:"Answer correctly to win a reward. If you move in first, the bonus question will wait for you.", next:"Continue", help:"Each correct answer helps your home grow. You keep your progress if you make a mistake.", site:"House under construction"},
  de: {title:"Willkommen in der Wissensstadt!", welcome:"Du baust diese Stadt. Fang mit deinem eigenen Haus an. Beantworte zehn Fragen richtig, dann kannst du einziehen. Beim Lernen findest du neue Dinge für dein Zuhause.", start:"Bau beginnen", building:"Dein Haus entsteht", resume:"Weiterbauen", ready:"Dein Haus ist fertig!", move:"Einziehen", bonus:"Bonusfrage", bonusHint:"Für die richtige Antwort bekommst du eine Belohnung. Ziehst du zuerst ein, wartet die Bonusfrage auf dich.", next:"Weiter", help:"Mit jeder richtigen Antwort wächst dein Haus. Bei einem Fehler behältst du deinen Fortschritt.", site:"Haus im Bau"},
  ru: {title:"Добро пожаловать в Город знаний!", welcome:"Этот город построишь ты. Начни со своего домика. Реши десять лёгких примеров и сможешь в него заселиться. А потом новые знания помогут тебе украсить дом.", start:"Начать стройку", building:"Строим твой дом", resume:"Продолжить стройку", ready:"Твой дом готов!", move:"Заселиться", bonus:"Бонусный вопрос", bonusHint:"За верный ответ ты получишь награду. Если сначала заселишься, бонусный вопрос тебя подождёт.", next:"Продолжить", help:"С каждым правильным ответом твой дом растёт. Ошибка не отменяет уже сделанное.", site:"Строящийся дом"},
  "zh-Hans": {title:"欢迎来到知识小镇！", welcome:"这座小镇由你来建造。先从自己的小屋开始吧。正确回答十个问题，你就可以搬进去了。以后还可以边学习边装饰自己的家。", start:"开始建造", building:"建造你的小屋", resume:"继续建造", ready:"你的小屋建好了！", move:"搬进去", bonus:"奖励题", bonusHint:"答对就有奖励。你也可以先搬进去，奖励题会等你回来。", next:"继续", help:"每答对一题，小屋就会建好一点。答错了也会保留之前的进度。", site:"在建的小屋"},
  ja: {title:"知識の町へようこそ！", welcome:"この町をつくるのはきみだよ。まずは自分のおうちから。10問の質問に正しく答えると、引っこしできるよ。学ぶたびに、おうちをすてきにかざっていこう。", start:"つくりはじめる", building:"おうちをつくろう", resume:"つづきをつくる", ready:"おうちができたよ！", move:"引っこす", bonus:"ボーナス問題", bonusHint:"正解するとごほうびがもらえるよ。先に引っこしても、あとでボーナス問題に答えられるよ。", next:"つづける", help:"正解するたびに、おうちができていくよ。まちがえても、できたところはそのままだよ。", site:"建てているおうち"},
  hi: {title:"ज्ञान नगरी में स्वागत है!", welcome:"यह नगर तुम बनाओगे। शुरुआत अपने छोटे से घर से करो। दस सवालों के सही जवाब दो और अपने घर में रहने आ जाओ। फिर जैसे-जैसे तुम सीखोगे, अपने घर को सजाते जाओगे।", start:"घर बनाना शुरू करो", building:"तुम्हारा घर बन रहा है", resume:"घर बनाना जारी रखो", ready:"तुम्हारा घर तैयार है!", move:"घर में आओ", bonus:"बोनस सवाल", bonusHint:"सही जवाब पर इनाम मिलेगा। पहले घर में जाओ तो भी बोनस सवाल बाद में हल कर सकते हो।", next:"आगे बढ़ो", help:"हर सही जवाब से तुम्हारा घर थोड़ा और बनता है। गलती होने पर भी अब तक की मेहनत बनी रहती है।", site:"बनता हुआ घर"}
};

const houseNamesEn=["Bookshop","Sloped-roof tower","Brick tower","Bell tower","Gold-spired tower","My house",
      "Bakery","Corner tower","Domed tower","Glass pyramid","Villa with a pool","Summer kitchen","Butterfly garden",
      "Children’s garden","Apple orchard","Herb garden","Pergola terrace","Garden pond","Villa with a greenhouse",
      "Terraced garden","Shop beneath the balconies","Corner café","Apartment block with loggias","Brick corner building",
      "Town residence","Arcaded house","Shop with a yellow awning","Rooftop garden","Shop in the arcade","Sweet shop under the awning"];

const vyberStavby = {
  sk:["Čo chceš postaviť?",null,"Park","Vyber si stavbu na mape alebo na obrázku. Každá správna odpoveď pomôže dokončiť jej ďalšiu časť."],
  en:["What will you build?",null,"Park","Choose a building on the map or in the pictures. Each correct answer helps you finish its next part."],
  de:["Was möchtest du bauen?",null,"Park","Wähle ein Bauwerk auf der Karte oder auf einem Bild. Jede richtige Antwort hilft dir, den nächsten Teil zu bauen."],
  ru:["Что хочешь построить?",null,"Парк","Выбери постройку на карте или на картинке. Каждый верный ответ помогает построить следующую часть."],
  "zh-Hans":["你想建什么？",null,"公园","在地图上或图片中选一座建筑。每答对一题，就离建好下一部分更近一步。"],
  ja:["何を建てたい？",null,"公園","地図か絵から建物を選んでね。問題に正解するたびに、次の部分が少しずつできていくよ。"],
  hi:["तुम क्या बनाना चाहोगे?",null,"पार्क","नक्शे पर या तस्वीरों में कोई इमारत चुनो। हर सही जवाब से उसका अगला हिस्सा बनाने में मदद मिलेगी।"]
};
function nazovStavby(id,nastavenia) {
  const words=vyberStavby[kodRozhrania(nastavenia)];
  if(id==="k-parkom")return pokracovanieStavby[kodRozhrania(nastavenia)][0];
  if(/^P[1-3]$/.test(id))return words[2]+" "+id.slice(1);
  if(NAZVY_PREVADZOK[id]) return hernyText(nastavenia,...NAZVY_PREVADZOK[id]);
  const plot=PARCELY.find(p=>p.id===id);
  if(plot) return hernyText(nastavenia,...plot.meno);
  return hernyText(nastavenia,MESTO_DATA.objects[id].name,houseNamesEn[Number(id)-1]);
}

const pokracovanieStavby={
  sk:["K parkom","Ďalšie otázky","Hotovo!","Nová stavba","Čo chceš robiť ďalej?","Postav halu","Pridaj stroje","Spusť výrobu"],
  en:["Towards the parks","More questions","Finished!","New building","What would you like to do next?","Build the hall","Install the machines","Start production"],
  de:["Auf zu den Parks","Weitere Fragen","Geschafft!","Neues Bauziel","Was möchtest du als Nächstes tun?","Halle bauen","Maschinen einbauen","Produktion starten"],
  ru:["К паркам","Ещё вопросы","Готово!","Новая стройка","Чем займёшься дальше?","Построй цех","Установи станки","Запусти производство"],
  "zh-Hans":["向公园前进","更多问题","完成啦！","新建筑","接下来想做什么？","建厂房","安装机器","开始生产"],
  ja:["公園をめざそう","もっと問題に挑戦","完成！","次の建物","次は何をしたい？","工場の建物を建てよう","機械を取り付けよう","生産を始めよう"],
  hi:["पार्क की ओर","और सवाल","पूरा हो गया!","नई इमारत","अब तुम क्या करना चाहोगे?","कारखाने का हॉल बनाओ","मशीनें लगाओ","उत्पादन शुरू करो"]
};
function nazovTreningu(predmet,n,vetva=MestoStavba.branches(predmet,MestoPredmety.settings({nastavenia:n}))[0]){
  const mena={domy:["Domy a parky","Houses and parks"],auto:["Garáž a auto","Garage and car"],
    tovarne:["Továrne","Factories"],draha:NAZVY_PREVADZOK.TR,stadion:["Štadión a tím","Stadium and team"]};
  return hernyText(n,...mena[vetva]);
}
function spravaStavby(stavba,n){
  const {id,faza,celkom,dalsi,prestavba}=stavba, words=pokracovanieStavby[kodRozhrania(n)];
  if(prestavba){
    if(prestavba.facility){
      const part=id==="STD"?CASTI_STADIONA[faza-1]:null;
      const items=[nazovStavby(id,n),"L"+prestavba.to];
      if(part)items.push(hernyText(n,...part));
      items.push(faza+"/"+celkom);
      const lines=[(prestavba.hotovo?words[2]+" ":"")+items.join(" · ")];
      if(dalsi && dalsi!=="k-parkom")lines.push(words[3]+" · "+nazovStavby(dalsi,n));
      return lines.join("\n");
    }
    const lines=[[nazovStavby(id,n),"L"+prestavba.to,faza+"/"+celkom].join(" · ")];
    if(prestavba.hotovo && OBVODY[prestavba.district]){
      lines.push(words[2]+" "+hernyText(n,...OBVODY[prestavba.district])+" · L"+prestavba.to);
    }
    if(dalsi && dalsi!=="k-parkom")lines.push(words[3]+" · "+nazovStavby(dalsi,n));
    return lines.join("\n");
  }
  const casti={GAR:CASTI_AUTA,TR:CASTI_DRAHY,STD:CASTI_STADIONA};
  const part=celkom>1 ? casti[id]?.[faza-1] || stavTovarne(id,faza) : null;
  const lines=[];
  if(id!=="k-parkom"){
    const popis=[nazovStavby(id,n)];
    if(part)popis.push(hernyText(n,...part),faza+"/"+celkom);
    lines.push((faza===celkom?words[2]+" ":"")+popis.join(" · "));
  }
  if(dalsi && dalsi!=="k-parkom")lines.push(words[3]+" · "+nazovStavby(dalsi,n));
  return lines.join("\n");
}

function spravaParcely(vysledok,n){
  if(!Number.isInteger(vysledok.postupParcely))return "";
  const plot=PARCELY.find(item=>item.id===vysledok.parcela);
  if(!plot)return "";
  const words=pokracovanieStavby[kodRozhrania(n)];
  const done=vysledok.postupParcely>=KROKY_PARCELY;
  const lines=[(done?words[2]+" ":"")+hernyText(n,...plot.meno)+" · "+vysledok.postupParcely+"/"+KROKY_PARCELY];
  if(vysledok.dalsiaParcela && vysledok.dalsiaParcela!=="k-parkom")
    lines.push(words[3]+" · "+nazovStavby(vysledok.dalsiaParcela,n));
  return lines.join("\n");
}

// Texty detskej navigácie a kontextová pomoc.
const slovaNavigacie={
  sk:{progress:"Môj pokrok",look:"Vzhľad",upgrades:"Vylepšenia",town:"Tu môžeš pomenovať mesto a zmeniť farbu domov.",bonus:"Za správnu odpoveď na bonusovú otázku môžeš doma objaviť prekvapenie.",exam:"Skúška má desať otázok. Výsledok rozhodne o ďalšom stupni."},
  en:{progress:"My progress",look:"Appearance",upgrades:"Upgrades",town:"Name your town and choose a colour for the houses.",bonus:"A correct bonus answer can bring a surprise to your home.",exam:"The test has ten questions. Your score determines your next level."},
  de:{progress:"Mein Fortschritt",look:"Aussehen",upgrades:"Ausbau",town:"Gib deiner Stadt einen Namen und wähle eine Farbe für die Häuser.",bonus:"Bei einer richtigen Bonusantwort kann zu Hause eine Überraschung auf dich warten.",exam:"Der Test hat zehn Fragen. Dein Ergebnis bestimmt die nächste Stufe."},
  ru:{progress:"Мои успехи",look:"Внешний вид",upgrades:"Улучшения",town:"Дай городу имя и выбери цвет домов.",bonus:"За верный ответ на бонусный вопрос дома тебя может ждать сюрприз.",exam:"В проверке десять вопросов. От результата зависит твой следующий уровень."},
  "zh-Hans":{progress:"我的进度",look:"外观",upgrades:"升级",town:"给小镇起个名字，再为房屋选一种颜色。",bonus:"答对奖励题，回家可能会发现一份惊喜。",exam:"小测验有十道题。成绩将决定你接下来的等级。"},
  ja:{progress:"がんばりの記録",look:"見た目",upgrades:"改良",town:"町に名前をつけて、家の色を選べるよ。",bonus:"ボーナスの問題に正解すると、家でお楽しみが見つかることがあるよ。",exam:"テストは10問だよ。正解した数で次のレベルが決まるよ。"},
  hi:{progress:"मेरी प्रगति",look:"रंग-रूप",upgrades:"सुधार",town:"अपने शहर का नाम रखो और घरों का रंग चुनो।",bonus:"बोनस सवाल का सही जवाब देने पर घर में कोई सरप्राइज़ मिल सकता है।",exam:"इस जाँच में दस सवाल हैं। तुम्हारे जवाबों से अगला स्तर तय होगा।"}
};
function temaVetvy(vetva,n){
  return nazovTreningu(null,n,vetva);
}
function temaHry(predmet,n){
  // Generic subject/garage labels retain their old topic names. Actual
  // construction cards and progress labels use their explicit branch.
  if(predmet==="logika"&&n.jazyk==="sk")return hernyText(n,"Logika","Logic");
  const vetva={matematika:"domy",slovencina:"auto",anglictina:"tovarne",fyzika:"draha",
    prirodoveda:"draha",chemia:"stadion",logika:"tovarne"}[predmet];
  return vetva?nazovTreningu(predmet,n,vetva):"";
}
function popisStupna(stav,level){
  const n=stav.nastavenia;
  return hernyText(n,"Ročník","Grade")+" "+MestoPredmety.settings(stav).rocnik+" · "+hernyText(n,"Stupeň","Practice level")+" "+level;
}
function napovedaOtazky(stav,typ,dve=false){
  const n=stav.nastavenia,words=slovaNavigacie[kodRozhrania(n)];
  if(typ==="bonus")return words.bonus;
  if(typ==="exam" || typ==="skuska")return words.exam;
  return dve?hernyText(n,"Vyber dve odpovede a potvrď výber.","Choose two answers and confirm your selection."):
    hernyText(n,"Vyber jednu odpoveď.","Choose one answer.");
}
function pripravitOtazkovyDialog(read,goToTown){
  const el=id=>document.getElementById(id),dialog=el("otazkovy-dialog");
  const help=el("otazka-pomoc"),info=el("otazka-info");
  const hosts={school:el("spolocna-otazka")};
  let mode=null,onExit=null,launcher=null;
  function toggle(show){
    help.hidden=!show;info.setAttribute("aria-expanded",String(show));
  }
  const backButton=el("otazka-spat");
  // On narrow screens the garage can use the space left by a short question.
  const garageSize=new ResizeObserver(()=>{
    if(dialog.open&&dialog.hasAttribute("data-garage"))
      el("garaz-l1")?.style.setProperty("--question-height",Math.ceil(dialog.getBoundingClientRect().height)+"px");
  });
  function show(next,leave,backLabel=null){
    if(mode===next && dialog.open)return;
    launcher=document.activeElement;
    backButton.textContent=backLabel||hernyText(read().nastavenia,backButton.dataset.sk,backButton.dataset.en);
    dialog.toggleAttribute("data-garage",!!backLabel);
    mode=next;onExit=leave;toggle(false);dialog.scrollTop=0;
    for(const [key,host] of Object.entries(hosts))host.hidden=key!==mode;
    if(!dialog.open)dialog.showModal();
    if(backLabel)garageSize.observe(dialog);
  }
  function hide(){
    garageSize.disconnect();
    mode=null;onExit=null;toggle(false);dialog.removeAttribute("data-garage");
    Object.values(hosts).forEach(host=>{host.hidden=true;});
    if(dialog.open)dialog.close();
  }
  function back(){
    const leave=onExit,target=launcher;
    const inGarage=dialog.hasAttribute("data-garage")&&document.getElementById("garaz-l1")?.open;
    hide();leave?.();
    if(!inGarage)goToTown();
    else if(!target?.closest("#garaz-l1")||!target.getClientRects().length||target.disabled){
      document.querySelector("#garaz-l1 .g-close")?.focus();return;
    }
    const fallback=document.querySelector('#uvitanie-dom:not([hidden]) button:not([hidden]),#island-subjects [data-ciel],#otvor-obchod');
    (target?.isConnected && target.getClientRects().length?target:fallback)?.focus({preventScroll:true});
  }
  info.onclick=()=>toggle(help.hidden);
  el("otazka-spat").onclick=back;
  dialog.addEventListener("cancel",e=>{e.preventDefault();back();});
  return {get mode(){return mode;},show,hide,back,describe(title,tip){
    dialog.lang=kodRozhrania(read().nastavenia);
    el("otazka-nazov").textContent=title;el("otazka-tip").textContent=tip;
    if(mode!=="math")el("cena").hidden=true;
  }};
}

const napovedaMesta = {
  sk: {
    zaciatok:"Ťukni na rozostavaný domček alebo na tlačidlo v uvítacej bubline.",
    prvyBonus:"Tvoj domček už stojí. Otvor bonusovú otázku. Ak odpovieš správne, doma nájdeš prekvapenie.",
    dalej:"Vyber si z ponúkaných činností. Môžeš ďalej riešiť otázky aj po dokončení stavby.",
    mapa:"Ako ovládať mapu", klavesy:"Klávesom Tab prejdi na mapu a stlač Enter. Šípkami vyber objekt. Klávesom Tab prejdi na Otvoriť a potvrď klávesom Enter.",
    pokrok:"Pri každej téme vidíš svoj stupeň a získané odznaky. Čísla pri úlohe ukazujú, koľko už máš a koľko potrebuješ.",
    mesto:"Odomknuté minihry nájdeš pod mapou. V časti Pozemky si môžeš vybrať parcelu a vo Vylepšeniach zlepšiť budovy."
  },
  en: {
    zaciatok:"Tap the unfinished house or the button below the welcome message.",
    prvyBonus:"Your house is ready. Open the bonus question. Answer correctly to find a surprise at home.",
    dalej:"Choose an activity. You can keep answering questions after a building is finished.",
    mapa:"Map controls",klavesy:"Press Tab to reach the map, then Enter. Choose an object with the arrow keys. Press Tab to reach Open, then press Enter.",
    pokrok:"Each topic shows your level and the badges you have earned. The numbers beside each goal show how much you have done and how much you need.",
    mesto:"You can find unlocked minigames below the map. Choose a plot under Land or improve buildings under Upgrades."
  },
  de: {
    zaciatok:"Tippe auf das unfertige Haus oder auf die Schaltfläche unter dem Willkommensgruß.",
    prvyBonus:"Dein Haus ist fertig. Öffne die Bonusfrage. Wenn du richtig antwortest, wartet zu Hause eine Überraschung auf dich.",
    dalej:"Wähle aus, was du tun möchtest. Du kannst auch nach dem Bauen weitere Fragen beantworten.",
    mapa:"Kartensteuerung",klavesy:"Gehe mit der Tabulatortaste zur Karte und drücke Enter. Wähle mit den Pfeiltasten ein Objekt. Gehe mit der Tabulatortaste auf Öffnen und drücke Enter.",
    pokrok:"Bei jedem Thema siehst du deine Stufe und deine Abzeichen. Die Zahlen neben einem Ziel zeigen, wie viel du schon geschafft hast und wie viel du brauchst.",
    mesto:"Freigeschaltete Minispiele findest du unter der Karte. Du kannst ein Grundstück auswählen oder deine Gebäude ausbauen."
  },
  ru: {
    zaciatok:"Нажми на недостроенный домик или на кнопку под приветствием.",
    prvyBonus:"Твой домик готов. Открой бонусный вопрос. Если ответишь правильно, дома тебя ждёт сюрприз.",
    dalej:"Выбери занятие. Даже когда постройка готова, можно и дальше отвечать на вопросы.",
    mapa:"Как управлять картой",klavesy:"Перейди к карте клавишей Tab и нажми Enter. Выбери объект стрелками. Клавишей Tab перейди к кнопке открытия и нажми Enter.",
    pokrok:"Рядом с каждой темой показаны твой уровень и полученные значки. Числа рядом с целью показывают, сколько уже сделано и сколько нужно.",
    mesto:"Открытые мини-игры находятся под картой. Здесь также можно выбрать участок и улучшить здания в соответствующих разделах."
  },
  "zh-Hans": {
    zaciatok:"点一下还没建好的小屋，或点欢迎语下面的按钮。",
    prvyBonus:"你的小屋建好啦！打开奖励题。答对了，回家就能发现惊喜。",
    dalej:"选一项你想做的活动。建筑完工后，你也可以继续答题。",
    mapa:"怎样操作地图",klavesy:"按 Tab 键移到地图，再按 Enter 键。用方向键选择物体，按 Tab 键移到打开按钮，再按 Enter 键确认。",
    pokrok:"每个主题旁都会显示你的等级和已获得的徽章。目标旁的数字表示你已经完成了多少，以及一共要完成多少。",
    mesto:"已解锁的小游戏在地图下方。你可以在地块区选择地块，也可以在升级区改进建筑。"
  },
  ja: {
    zaciatok:"作りかけの家か、あいさつの下にあるボタンを押してね。",
    prvyBonus:"おうちができたよ！ ボーナスの問題を開こう。正解すると、おうちでお楽しみが見つかるよ。",
    dalej:"やってみたいことを選んでね。建物が完成したあとも、問題に挑戦できるよ。",
    mapa:"地図の使い方",klavesy:"Tab キーで地図に移動して Enter キーを押すよ。矢印キーで場所を選び、Tab キーで開くボタンに移動して、Enter キーを押してね。",
    pokrok:"テーマごとに、いまのレベルともらったバッジが見られるよ。目標の横の数字は、いくつできたかと、いくつで達成できるかを表しているよ。",
    mesto:"解放したミニゲームは地図の下にあるよ。土地を選んだり、改良のところで建物をよくしたりできるよ。"
  },
  hi: {
    zaciatok:"अधूरे घर पर या स्वागत संदेश के नीचे दिए बटन पर टैप करो।",
    prvyBonus:"तुम्हारा घर तैयार है! बोनस सवाल खोलो। सही जवाब देने पर घर में एक सरप्राइज़ मिलेगा।",
    dalej:"अपनी पसंद का काम चुनो। इमारत पूरी होने के बाद भी तुम सवालों के जवाब दे सकते हो।",
    mapa:"नक्शे का इस्तेमाल",klavesy:"Tab कुंजी से नक्शे पर जाओ और Enter दबाओ। तीर वाली कुंजियों से कोई जगह चुनो। फिर Tab से खोलने वाले बटन पर जाओ और Enter दबाओ।",
    pokrok:"हर विषय के पास तुम्हारा स्तर और जीते हुए बैज दिखते हैं। लक्ष्य के पास की संख्याएँ बताती हैं कि तुमने कितना पूरा किया है और कुल कितना करना है।",
    mesto:"खुले हुए छोटे खेल नक्शे के नीचे मिलेंगे। ज़मीन वाले हिस्से में जगह चुनो और सुधार वाले हिस्से में इमारतों को बेहतर बनाओ।"
  }
};


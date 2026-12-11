"use strict";

const MestoGarazObchodText = (() => {
 const rows={
 sk:["Obchod s autami","Späť do dielne","Moje autá","Vybrať auto","Prázdna garáž","Najprv dokonči všetkých 10 dielov auta Roadster.","Garáž je plná. Ak chceš ďalšie auto, najprv vyber jedno na predaj.","Kúpiť","Predať","Vziať Roadster späť","Potvrdiť kúpu","Potvrdiť predaj","Potvrdiť návrat","Zrušiť","mincí","Peňaženka","V garáži","Auto je kúpené.","Auto je predané.","Roadster je späť.","Stav garáže sa zmenil. Vyber znova.","Nemáš dosť mincí.","Zmenu sa nepodarilo bezpečne uložiť.","Cenu ani mince nemeníme bez potvrdenia.","Keď auto získaš späť, bude mať pôvodný lak aj tvoje úpravy.","Jazda a preteky tu nie sú zapojené.","Načítavam vybrané auto…","Model sa nepodarilo načítať.","Nová úprava","Hra si aj po predaji zapamätá základnú podobu auta a jeho úpravy.","V tomto zábere je menej boxov. Auto si vieš vybrať zo zoznamu."],
 en:["Car shop","Back to workshop","My cars","Select car","Empty garage","Finish all 10 Roadster parts first.","The garage is full. Choose a car to sell before buying another.","Buy","Sell","Reclaim Roadster","Confirm purchase","Confirm sale","Confirm return","Cancel","coins","Wallet","In garage","Car purchased.","Car sold.","Roadster is back.","The garage changed. Choose again.","Not enough coins.","Could not save this change safely.","No coins change until you confirm.","The paint and upgrades will remain saved for its return.","Driving and races are not connected here.","Loading selected car…","Could not load the model.","New upgrade","The saved build and upgrades remain after selling.","Fewer bays are shown here. You can choose a car from the list."],
 de:["Autohandel","Zurück zur Werkstatt","Meine Autos","Auto auswählen","Leere Garage","Baue zuerst alle 10 Teile des Roadsters.","Die Garage ist voll. Wähle vor einem weiteren Kauf ein Auto zum Verkaufen.","Kaufen","Verkaufen","Roadster zurückholen","Kauf bestätigen","Verkauf bestätigen","Rückkehr bestätigen","Abbrechen","Münzen","Geldbeutel","In der Garage","Auto gekauft.","Auto verkauft.","Der Roadster ist zurück.","Die Garage hat sich geändert. Wähle erneut.","Nicht genug Münzen.","Die Änderung konnte nicht sicher gespeichert werden.","Erst nach Bestätigung ändern sich deine Münzen.","Lack und Umbauten bleiben für die Rückkehr gespeichert.","Fahren und Rennen sind hier nicht verbunden.","Ausgewähltes Auto wird geladen…","Modell konnte nicht geladen werden.","Neuer Umbau","Ausbau und Umbauten bleiben nach dem Verkauf gespeichert.","Hier sind weniger Stellplätze sichtbar. Wähle ein Auto aus der Liste."],
 ru:["Магазин машин","В мастерскую","Мои машины","Выбрать машину","Пустой гараж","Сначала собери все 10 деталей родстера.","Гараж полон. Выбери машину для продажи, прежде чем покупать другую.","Купить","Продать","Вернуть родстер","Подтвердить покупку","Подтвердить продажу","Подтвердить возврат","Отмена","монет","Кошелёк","В гараже","Машина куплена.","Машина продана.","Родстер вернулся.","Состояние гаража изменилось. Выбери снова.","Монет не хватает.","Не удалось безопасно сохранить изменение.","Монеты меняются только после подтверждения.","Окраска и улучшения сохранятся до возврата машины.","Вождение и гонки здесь не связаны.","Выбранная машина загружается…","Не удалось загрузить модель.","Новое улучшение","Сборка и улучшения сохраняются после продажи.","Здесь видно меньше мест. Машину можно выбрать из списка."],
 "zh-Hans":["汽车商店","返回车间","我的汽车","选择汽车","车库空置","请先完成敞篷车的全部 10 个零件。","车库已满。购买其他汽车前，请先选择一辆出售。","购买","出售","领回敞篷车","确认购买","确认出售","确认领回","取消","枚金币","钱包","在车库中","汽车已购买。","汽车已出售。","敞篷车回来了。","车库状态已变化，请重新选择。","金币不足。","无法安全保存此次更改。","确认之前金币不会变化。","车漆和改装会保留，汽车回来时可继续使用。","这里还没有连接驾驶或赛车。","正在加载所选汽车…","无法加载模型。","新改装","出售后仍保留已完成的组装和改装。","这里显示的车位较少，可以从列表中选择汽车。"],
 ja:["車のお店","作業場に戻る","持っている車","車を選ぶ","車がありません","先にロードスターの部品を10個すべて組み立てよう。","ガレージがいっぱいです。次の車を買う前に、売る車を選んでください。","買う","売る","ロードスターを取り戻す","購入を確定","売却を確定","取り戻す","キャンセル","コイン","所持金","ガレージにあります","車を買いました。","車を売りました。","ロードスターが戻りました。","ガレージの状態が変わりました。もう一度選んでください。","コインが足りません。","変更を安全に保存できませんでした。","確定するまでコインは変わりません。","車が戻るまで色や改造は保存されます。","ここから走行やレースには進めません。","選んだ車を読み込み中…","車のモデルを読み込めませんでした。","新しい改造","売却しても組み立てと改造は保存されます。","ここでは一部の車だけを表示します。リストから選べます。"],
 hi:["गाड़ियों की दुकान","कार्यशाला में वापस","मेरी गाड़ियाँ","गाड़ी चुनो","गैराज खाली है","पहले रोडस्टर के सभी 10 पुर्जे जोड़ो।","गैराज भर गया है। दूसरी गाड़ी खरीदने से पहले बेचने के लिए एक चुनो।","खरीदो","बेचो","रोडस्टर वापस लो","खरीद पक्की करो","बिक्री पक्की करो","वापसी पक्की करो","रद्द करो","सिक्के","बटुआ","गैराज में है","गाड़ी खरीद ली।","गाड़ी बेच दी।","रोडस्टर वापस आ गई।","गैराज बदल गया है। फिर से चुनो।","सिक्के कम हैं।","बदलाव सुरक्षित रूप से सहेजा नहीं जा सका।","पक्का करने से पहले सिक्के नहीं बदलेंगे।","गाड़ी लौटेगी तो उसका रंग और सुधार सहेजे हुए मिलेंगे।","यहाँ से अभी ड्राइविंग या रेस शुरू नहीं होती।","चुनी हुई गाड़ी लोड हो रही है…","गाड़ी का मॉडल लोड नहीं हो सका।","नया सुधार","बेचने के बाद भी बने हुए पुर्जे और सुधार सहेजे रहते हैं।","यहाँ कम खाने दिखते हैं। सूची से गाड़ी चुन सकते हो।"],
 };
 const names={
 sk:["Roadster","Modré kupé","Zlatý šprint","Červený klin","Fialový vlk","Smaragdový oblúk","Perleťová strela"],
 en:["Roadster","Blue Coupé","Golden Sprint","Red Wedge","Violet Wolf","Emerald Arc","Pearl Arrow"],
 de:["Roadster","Blaues Coupé","Goldener Sprint","Roter Keil","Violetter Wolf","Smaragdbogen","Perlenpfeil"],
 ru:["Родстер","Синее купе","Золотой спринт","Красный клин","Фиолетовый волк","Изумрудная дуга","Жемчужная стрела"],
 "zh-Hans":["敞篷车","蓝色双门车","金色冲刺","红色尖锋","紫狼","翡翠弧光","珍珠之箭"],
 ja:["ロードスター","ブルークーペ","ゴールデンスプリント","赤いくさび","バイオレットウルフ","エメラルドアーク","パールアロー"],
 hi:["रोडस्टर","नीली कूपे","सुनहरी दौड़","लाल नोक","बैंगनी भेड़िया","पन्ना चाप","मोती का तीर"],
 };
 return {row:lang=>rows[lang]??rows.sk,name:(lang,id)=>(names[lang]??names.sk)[MestoGarazObchodAuta.ids.indexOf(id)]??""};
})();

// Main Auto shop labels.
const MestoSpojenyObchodText=code=>{
  const labels={
    sk:["Auto","Autá do 3D garáže","Katalóg sa otvorí po postavení garáže."],
    en:["Car","Cars for the 3D garage","Build the garage to open the catalogue."],
    de:["Auto","Autos für die 3D-Garage","Baue die Garage, um den Katalog zu öffnen."],
    ru:["Авто","Автомобили для 3D-гаража","Построй гараж, чтобы открыть каталог."],
    "zh-Hans":["汽车","3D 车库车辆","建好车库后即可查看车辆目录。"],
    ja:["車","3Dガレージの車","ガレージを建てると車の一覧が開きます。"],
    hi:["गाड़ी","3D गैराज की गाड़ियाँ","गाड़ियों की सूची खोलने के लिए गैराज बनाओ।"],
  };
  return labels[code]??labels.sk;
};

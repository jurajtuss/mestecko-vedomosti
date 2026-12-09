"use strict";

const MestoObchodText = (() => {
  const keys="shop town cars character stadium defaultName balance categories name colour saveName applyColour original free preview price saved notSaved stadiumOpen stadiumHint unavailable buildings townShop catalogueBuildings cataloguePlots catalogueBack".split(" ");
  const rows={
    sk:["Obchod","Mesto","Autá","Postavička","Štadión","Mestečko","Mince","Kategórie obchodu","Názov mesta","Farba domov","Uložiť názov","Použiť farbu","Pôvodné","Zadarmo","Náhľad domov","Zmena stojí 50 mincí. Návrat k pôvodnému je zadarmo.","Uložené.","Zmenu sa nepodarilo uložiť.","Otvoriť štadión","Hráčov a ohňostroj nájdeš na štadióne.","Štadión sa nepodarilo otvoriť.","Stavby a pozemky","Vzhľad v obchode","Stavby","Pozemky","Späť do mesta"],
    en:["Shop","Town","Cars","Character","Stadium","Town","Coins","Shop categories","Town name","House colours","Save name","Apply colour","Original","Free","House preview","A change costs 50 coins. Restoring the original is free.","Saved.","Could not save the change.","Open stadium","Find players and fireworks in the stadium.","Could not open the stadium.","Buildings and land","Appearance in the shop","Buildings","Plots","Back to town"],
    de:["Laden","Stadt","Autos","Spielfigur","Stadion","Städtchen","Münzen","Ladenkategorien","Name der Stadt","Hausfarben","Name speichern","Farbe anwenden","Original","Gratis","Hausvorschau","Eine Änderung kostet 50 Münzen. Zurück zum Original geht es gratis.","Gespeichert.","Änderung nicht gespeichert.","Stadion öffnen","Spieler und Feuerwerk gibt es im Stadion.","Das Stadion ließ sich nicht öffnen.","Gebäude und Land","Aussehen im Laden","Bauten","Grundstücke","Zurück zur Stadt"],
    ru:["Магазин","Город","Машины","Персонаж","Стадион","Городок","Монеты","Разделы магазина","Название города","Цвет домов","Сохранить имя","Применить цвет","Исходный","Бесплатно","Предпросмотр дома","Изменение стоит 50 монет. Вернуть исходный вариант можно бесплатно.","Сохранено.","Не удалось сохранить изменение.","Открыть стадион","Игроки и фейерверк доступны на стадионе.","Не удалось открыть стадион.","Здания и участки","Внешний вид в магазине","Постройки","Участки","Назад в город"],
    "zh-Hans":["商店","小镇","汽车","角色","球场","小镇","金币","商店分类","小镇名称","房屋颜色","保存名称","应用颜色","原样","免费","房屋预览","更改需花费50金币，恢复原样免费。","已保存。","无法保存更改。","打开球场","可在球场购买球员和烟花。","无法打开球场。","建筑与地块","在商店修改外观","建筑","地块","返回小镇"],
    ja:["ショップ","町","車","キャラクター","スタジアム","町","コイン","ショップの分類","町の名前","家の色","名前を保存","色を決定","元に戻す","無料","家のプレビュー","変更は50コイン。元に戻すのは無料です。","保存しました。","変更を保存できませんでした。","スタジアムを開く","選手と花火はスタジアムで購入できます。","スタジアムを開けませんでした。","建物と土地","ショップで外観を変更","建物","区画","町に戻る"],
    hi:["दुकान","कस्बा","गाड़ियाँ","किरदार","स्टेडियम","कस्बा","सिक्के","दुकान की श्रेणियाँ","कस्बे का नाम","घरों का रंग","नाम सहेजें","रंग लगाएँ","मूल","मुफ़्त","घर का पूर्वावलोकन","बदलाव के लिए 50 सिक्के लगेंगे। मूल रूप में लौटना मुफ़्त है।","सहेज लिया।","बदलाव सहेज नहीं पाए।","स्टेडियम खोलें","खिलाड़ी और आतिशबाज़ी स्टेडियम में मिलेंगे।","स्टेडियम नहीं खुल पाया।","इमारतें और ज़मीन","दुकान में रूप बदलें","इमारतें","ज़मीन के टुकड़े","कस्बे में लौटें"],
  };
  const names={
    sk:["Piesková","Ružová","Zlatá","Zelená","Mätová","Modrá","Fialová","Sivá"],
    en:["Sand","Rose","Gold","Green","Mint","Blue","Violet","Grey"],
    de:["Sand","Rosa","Gold","Grün","Minze","Blau","Violett","Grau"],
    ru:["Песочный","Розовый","Золотой","Зелёный","Мятный","Голубой","Фиолетовый","Серый"],
    "zh-Hans":["沙色","玫瑰色","金色","绿色","薄荷绿","蓝色","紫色","灰色"],
    ja:["砂色","ピンク","金色","緑","ミント","青","紫","灰色"],
    hi:["रेतीला","गुलाबी","सुनहरा","हरा","मिंट","नीला","बैंगनी","धूसर"],
  };
  const indexed=Object.fromEntries(Object.entries(rows).map(([lang,row])=>[lang,Object.freeze(Object.fromEntries(keys.map((key,i)=>[key,row[i]])))]));
  return Object.freeze({get:lang=>indexed[lang]??indexed.sk,colors:lang=>names[lang]??names.sk});
})();

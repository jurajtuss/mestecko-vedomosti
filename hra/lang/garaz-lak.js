"use strict";

// Same stable color IDs for all seven UI languages.
const MestoGarazLakText = {
 sk:["Lak karosérie","Aktuálna farba","Bezplatný náhľad","Potvrdiť za","Zrušiť náhľad","mincí","Farbu sme uložili.","Nemáš dosť mincí.","Farba sa medzitým zmenila. Vyber znova.","Farbu sa nepodarilo uložiť.","Táto farba už je na aute.","Peňaženka",["Pálená červená","Petrolejová modrá","Lesná zelená"],"Obnoviť pôvodný lak zadarmo"],
 en:["Body paint","Current colour","Free preview","Confirm for","Cancel preview","coins","Paint saved.","Not enough coins.","The colour changed elsewhere. Choose again.","Could not save the paint.","This colour is already applied.","Wallet",["Burnt red","Petrol blue","Forest green"],"Restore original paint for free"],
 de:["Karosserielack","Aktuelle Farbe","Kostenlose Vorschau","Bestätigen für","Vorschau abbrechen","Münzen","Lackierung gespeichert.","Nicht genug Münzen.","Die Farbe wurde geändert. Wähle erneut.","Lackierung konnte nicht gespeichert werden.","Diese Farbe ist bereits auf dem Auto.","Geldbeutel",["Gebranntes Rot","Petrolblau","Waldgrün"],"Originallack kostenlos wiederherstellen"],
 ru:["Цвет кузова","Текущий цвет","Бесплатный просмотр","Подтвердить за","Отменить просмотр","монет","Цвет сохранён.","Не хватает монет.","Цвет изменился. Выбери заново.","Не удалось сохранить цвет.","Машина уже этого цвета.","Кошелёк",["Кирпично-красный","Сине-бирюзовый","Лесной зелёный"],"Бесплатно вернуть исходный цвет"],
 "zh-Hans":["车身颜色","当前颜色","免费预览","确认支付","取消预览","枚金币","车身颜色已保存。","金币不足。","颜色已在别处更改，请重新选择。","无法保存车身颜色。","这已是汽车的当前颜色。","钱包",["砖红色","深蓝绿色","森林绿"],"免费恢复原始车身颜色"],
 ja:["ボディカラー","今の色","無料プレビュー","購入する：","プレビューを取り消す","コイン","色を保存したよ。","コインが足りません。","別の画面で色が変わりました。もう一度選んでください。","色を保存できませんでした。","車はすでにこの色です。","所持金",["レンガ色","深い青緑","フォレストグリーン"],"元の色に無料で戻す"],
 hi:["गाड़ी का रंग","मौजूदा रंग","मुफ़्त झलक","इतने में पक्का करो:","झलक रद्द करो","सिक्के","रंग सहेज दिया गया।","सिक्के कम हैं।","रंग बदल गया है। फिर से चुनो।","रंग सहेजा नहीं जा सका।","गाड़ी पहले से इसी रंग की है।","बटुआ",["ईंट जैसा लाल","गहरा नीला-हरा","जंगल जैसा हरा"],"मूल रंग मुफ़्त में वापस लगाओ"],
};

const MestoGarazAutaText = {
 sk:["Skúšobné autá","Základ a úpravy","Pohľad na podlahe dielne","Načítavam auto…","Toto auto sa nepodarilo načítať.", ["Ametystová fialová","Medená hnedá","Hlboká modrá"], ["Smaragdová zelená","Rubínová vínová","Oceľová modrá"]],
 en:["Trial cars","Base and upgrades","On the workshop floor","Loading the car…","This car could not be loaded.", ["Amethyst purple","Copper brown","Deep blue"], ["Emerald green","Ruby wine","Steel blue"]],
 de:["Testautos","Basis und Umbauten","Auf dem Werkstattboden","Auto wird geladen…","Dieses Auto konnte nicht geladen werden.", ["Amethystviolett","Kupferbraun","Tiefblau"], ["Smaragdgrün","Rubinrot","Stahlblau"]],
 ru:["Пробные машины","База и улучшения","На полу мастерской","Загружается машина…","Не удалось загрузить эту машину.", ["Аметистовый","Медно-коричневый","Насыщенный синий"], ["Изумрудный","Рубиновый","Стально-синий"]],
 "zh-Hans":["试用汽车","基础款与改装款","停在车间地板上","正在加载汽车…","无法加载这辆车。", ["紫水晶色","铜棕色","深蓝色"], ["祖母绿色","红宝石酒红色","钢蓝色"]],
 ja:["試乗用の車","標準と改造","作業場の床に展示","車を読み込み中…","この車を読み込めませんでした。", ["アメジスト色","銅色","深い青"], ["エメラルドグリーン","ルビーワイン色","スチールブルー"]],
 hi:["परीक्षण की गाड़ियाँ","मूल और सुधरा रूप","कार्यशाला की फ़र्श पर","गाड़ी लोड हो रही है…","यह गाड़ी लोड नहीं हो सकी।", ["जामुनी","तांबई भूरा","गहरा नीला"], ["पन्ना हरा","माणिक लाल","इस्पाती नीला"]],
};

const MestoGarazDalsieFarby = {
 sk:{stage:"Náhľad stupňa úprav",k01:["Petrolejová modrá","Machová zelená","Slivková"],k02:["Medovo zlatá","Ľadovomodrá","Karmínová"],k03:["Žeravá červená","Morská zelená","Fialová"],k06:["Teplá perleť","Mesačné striebro","Teplý piesok"]},
 en:{stage:"Upgrade stage preview",k01:["Petrol blue","Moss green","Plum"],k02:["Honey gold","Glacier blue","Crimson"],k03:["Ember red","Sea green","Violet"],k06:["Warm pearl","Moon silver","Warm sand"]},
 de:{stage:"Vorschau der Ausbaustufe",k01:["Petrolblau","Moosgrün","Pflaume"],k02:["Honiggold","Gletscherblau","Karminrot"],k03:["Glutrot","Meergrün","Violett"],k06:["Warme Perle","Mondsilber","Warmer Sand"]},
 ru:{stage:"Просмотр уровня улучшений",k01:["Сине-бирюзовый","Мшисто-зелёный","Сливовый"],k02:["Медовое золото","Ледяной синий","Кармазиновый"],k03:["Огненно-красный","Морской зелёный","Фиолетовый"],k06:["Тёплый жемчуг","Лунное серебро","Тёплый песок"]},
 "zh-Hans":{stage:"预览改装等级",k01:["深蓝绿色","苔藓绿","李子紫"],k02:["蜜金色","冰川蓝","深红色"],k03:["火焰红","海绿色","紫色"],k06:["暖珍珠色","月银色","暖沙色"]},
 ja:{stage:"改造段階をプレビュー",k01:["深い青緑","苔色","プラム色"],k02:["はちみつ色","氷河ブルー","深紅"],k03:["炎の赤","海の緑","紫"],k06:["温かい真珠色","月の銀色","暖かい砂色"]},
 hi:{stage:"सुधार के स्तर की झलक",k01:["गहरा नीला-हरा","काई जैसा हरा","आलूबुखारे जैसा"],k02:["शहद जैसा सुनहरा","बर्फ़ीला नीला","गहरा लाल"],k03:["अंगारे जैसा लाल","समुद्री हरा","बैंगनी"],k06:["गर्म मोती जैसा","चाँदनी चाँदी","गर्म रेत जैसा"]},
};

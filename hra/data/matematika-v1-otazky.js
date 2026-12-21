"use strict";
// Shared by construction and the two sports. One immutable ID per problem,
// independent of locale, level and the position in the file.
globalThis.MestoMatematikaA = (() => {
  const locales = ['sk','en','de','ru','zh-Hans','ja','hi'];
  const rows = new Map();
  function add(grade, topic, type, variants, prompt, hint, solve) {
    const render = (text, args) => text.split('|').map(s => s.replace(/@(\d)/g, (_, i) => args[i]));
    for (const data of variants) {
      const [answer, work, extra = [], step = 1] = solve(...data);
      const values = [...data, answer];
      const key = data.map(x => String(x).replaceAll('●','o').replaceAll('■','s').replaceAll('▲','t'));
      const id = ['mat', grade, 'a', type, ...key].join('-');
      const p = render(prompt, values), h = render(hint, values);
      const choices = new Set([answer]);
      for (const n of [...extra, ...[1,-1,2,-2,3,-3].map(d => answer + d*step)]) {
        if (n >= 0 && (grade !== 1 || n <= 10)) choices.add(n);
        if (choices.size === 4) break;
      }
      const why = h.map(s => work ? s + ' ' + work : s);
      const task = {idOtazky:id, skolskyPredmet:'matematika', tema:topic,
        narocnost:grade===1 ? 1 : 2, spravnaOdpoved:String(answer),
        volby:[...choices].map(String), texty:{sk:p[0],en:p[1]}, vysvetlenie:{sk:why[0],en:why[1]}};
      // The garage requires an exact translation, including the explanation.
      if (typeof ucivoPodlaId !== 'undefined') {
        ucivoPodlaId[id] = {[p[1]]:p.slice(2), [why[1]]:why.slice(2)};
      }
      if (!rows.has(grade)) rows.set(grade, []);
      rows.get(grade).push({task, p, why});
    }
  }

  // Grade 1. Count, compare, locate and compose within 0–10.
  const ten = Array.from({length:10}, (_,i) => [i+1]);
  add(1,'ciselna-os','pred',ten,
    'Ktoré číslo je hneď pred @0?|Which number comes just before @0?|Welche Zahl kommt direkt vor @0?|Какое число стоит прямо перед @0?|@0 前面紧挨着的数是几？|@0 の ひとつ まえの かずは？|@0 से ठीक पहले कौन सी संख्या आती है?',
    'Urob krok späť.|Go back one step.|Gehe einen Schritt zurück.|Сделай шаг назад.|往回数一步。|ひとつ もどろう。|एक कदम पीछे जाओ।',
    n => [n-1,n+' − 1 = '+(n-1)]);
  add(1,'ciselna-os','za',ten.map(([n])=>[n-1]),
    'Ktoré číslo je hneď za @0?|Which number comes just after @0?|Welche Zahl kommt direkt nach @0?|Какое число идёт сразу после @0?|@0 后面紧挨着的数是几？|@0 の つぎの かずは？|@0 के ठीक बाद कौन सी संख्या आती है?',
    'Urob krok vpred.|Go forward one step.|Gehe einen Schritt vor.|Сделай шаг вперёд.|往后数一个数。|ひとつ すすもう。|एक कदम आगे जाओ।',
    n => [n+1,n+' + 1 = '+(n+1)]);
  const sorted = (...ns) => [...ns].sort((a,b)=>a-b).join(' < ');
  const compare = 'Zoraď čísla od najmenšieho.|Put the numbers in increasing order.|Ordne die Zahlen der Größe nach, die kleinste zuerst.|Расположи числа от меньшего к большему.|把数从小到大排列。|ちいさい じゅんに ならべよう。|संख्याओं को छोटे से बड़े क्रम में रखो।';
  add(1,'porovnanie','min',[[4,2,7],[0,6,3],[7,10,5],[2,1,6],[9,4,8],[6,9,10],[5,7,3],[9,8,10],[1,8,4],[8,10,7]],
    'Vyber najmenšie číslo zo skupiny @0, @1, @2.|Which is smallest among @0, @1 and @2?|Welche Zahl ist am kleinsten – @0, @1 oder @2?|Какое число самое маленькое из трёх – @0, @1 или @2?|@0、@1、@2 中哪个数最小？|@0、@1、@2 で いちばん ちいさい かずは？|@0, @1 और @2 में सबसे छोटी संख्या कौन सी है?', compare,
    (...ns)=>[Math.min(...ns),sorted(...ns),ns]);
  add(1,'porovnanie','max',[[3,4,1],[9,3,7],[5,0,2],[4,2,10],[0,1,2],[7,5,2],[3,8,0],[6,1,4],[2,0,3],[10,6,5]],
    'Vyber najväčšie číslo zo skupiny @0, @1, @2.|Which is largest among @0, @1 and @2?|Welche Zahl ist am größten – @0, @1 oder @2?|Какое число самое большое из трёх – @0, @1 или @2?|@0、@1、@2 中哪个数最大？|@0、@1、@2 で いちばん おおきい かずは？|@0, @1 और @2 में सबसे बड़ी संख्या कौन सी है?', compare,
    (...ns)=>[Math.max(...ns),sorted(...ns),ns]);
  const count = 'Počítaj iba trojuholníky.|Count only the requested shapes.|Zähle nur die gesuchten Formen.|Считай только нужные фигуры.|只数题目要求的图形。|きかれた かたち だけ かぞえよう。|केवल पूछी गई आकृतियाँ गिनो।';
  add(1,'tvary','troj', ['●■●■','■▲●','▲■●▲■','●▲▲■▲','▲▲●▲■▲','▲●▲▲▲■▲','■▲▲▲●▲▲▲','▲▲▲■▲▲▲▲','▲▲▲▲●▲▲▲▲','▲▲▲▲▲■▲▲▲▲'].map(s=>[s]),
    'Koľko trojuholníkov vidíš? @0|How many triangles can you see? @0|Wie viele Dreiecke siehst du? @0|Сколько здесь треугольников? @0|有几个三角形？@0|さんかくは いくつ？@0|कितने त्रिभुज हैं? @0',count,
    s=>[s.split('▲').length-1,'▲ → '+(s.split('▲').length-1)]);
  add(1,'poradie','poz',ten.map(([n])=>['●'.repeat(n-1)+'■'+'●'.repeat(Math.min(10-n,3))]),
    'Na ktorom mieste zľava je štvorec? @0|What is the position of the square from the left? @0|An welcher Stelle von links steht das Quadrat? @0|На каком месте слева квадрат? @0|从左往右数，正方形排第几？@0|しかくは ひだりから なんばんめ？@0|बाएँ से गिनने पर वर्ग किस स्थान पर है? @0',
    'Počítaj zľava od 1 až po štvorec.|Count from 1 on the left up to and including the square.|Zähle von links ab 1 bis zum Quadrat mit.|Считай слева с единицы до квадрата включительно.|从左边的第一个开始数，数到正方形为止。|ひだりから しかくまで 1 から かぞえよう。|बाईं ओर से 1 से गिनना शुरू करो और वर्ग तक गिनो।',
    s=>[s.indexOf('■')+1,'■ → '+(s.indexOf('■')+1)]);
  add(1,'rozklad','domino',[[1,2],[3,1],[2,4],[5,2],[3,5],[6,3],[4,6],[4,1],[2,7],[5,5]].map(([a,b])=>['●'.repeat(a),'●'.repeat(b)]),
    'Koľko bodiek je na oboch poloviciach spolu? @0 / @1|How many dots are there on both halves altogether? @0 / @1|Wie viele Punkte sind auf beiden Hälften zusammen? @0 / @1|Сколько всего точек на двух половинках? @0 / @1|两边一共有几个点？@0 / @1|りょうほうの てんは あわせて いくつ？@0 / @1|दोनों हिस्सों में कुल कितने बिंदु हैं? @0 / @1',
    'Spočítaj bodky naľavo aj napravo.|Add the dots on the left and right.|Addiere die Punkte links und rechts.|Сложи число точек слева и справа.|把左右两边的点数相加。|ひだりと みぎの てんを たそう。|बाईं और दाईं ओर के बिंदु जोड़ो।',
    (a,b)=>[a.length+b.length,a.length+' + '+b.length+' = '+(a.length+b.length),[a.length,b.length]]);
  add(1,'rozklad','ubudlo',[[5,2],[6,4],[7,3],[8,3],[9,2],[10,6],[7,5],[9,6],[8,7],[10,2]],
    'Na strome bolo @0 jabĺk. Ostalo ich @1. Koľko ich spadlo?|There were @0 apples on a tree. Now @1 remain. How many fell?|Am Baum hingen @0 Äpfel. Jetzt hängen dort noch @1. Wie viele sind heruntergefallen?|На дереве было @0 яблок. Осталось @1. Сколько упало?|树上原有 @0 个苹果，现在还剩 @1 个。掉了几个？|りんごが @0 こ ありました。のこりは @1 こ。いくつ おちたかな？|पेड़ पर @0 सेब थे। अब @1 सेब बचे हैं। कितने गिरे?',
    'Od pôvodného počtu odčítaj zvyšok.|Subtract the number left from the starting number.|Ziehe den Rest von der ursprünglichen Anzahl ab.|Из начального количества вычти остаток.|用原来的数量减去剩下的数量。|はじめの かずから のこりを ひこう。|पहले जितने थे उनमें से बचे हुए सेबों की संख्या घटाओ।',
    (a,b)=>[a-b,a+' − '+b+' = '+(a-b),[a,b]]);

  // Grade 3. Place value, rounding, reading and converting time.
  const digits = 'Stovky sú na treťom mieste sprava.|Hundreds are in the third place from the right.|Die Hunderterstelle ist die dritte von rechts.|Сотни — третий разряд справа.|从右往左数，第三位是百位。|右から三つ目が百のくらいです。|दाईं ओर से तीसरा अंक सैकड़े का होता है।';
  add(3,'miestna-hodnota','stovky',[427,930,2008,6519,3150,4825,7392,1742,8630,5961].map(n=>[n]),
    'Ktorá číslica je na mieste stoviek v čísle @0?|What is the hundreds digit in @0?|Welche Ziffer steht bei @0 an der Hunderterstelle?|Какая цифра стоит в разряде сотен числа @0?|@0 的百位数字是几？|@0 の百のくらいの数字は何ですか。|@0 में सैकड़े के स्थान पर कौन सा अंक है?',
    digits, n=>[Math.floor(n/100)%10,n+' → '+(Math.floor(n/100)%10),[...String(n)].map(Number)]);
  add(3,'miestna-hodnota','zloz',[[2,6,3],[8,1,7],[1,4,8],[6,9,2],[9,7,1],[3,5,4],[4,2,6],[5,3,7],[7,4,9],[2,8,1]],
    'Zlož číslo. Stovky – @0, desiatky – @1, jednotky – @2.|What number has @0 hundreds, @1 tens and @2 ones?|Welche Zahl hat @0 Hunderter, @1 Zehner und @2 Einer?|Составь число. Сотни — @0, десятки — @1, единицы — @2.|@0 个百、@1 个十和 @2 个一组成的数是多少？|百のくらいが @0、十のくらいが @1、一のくらいが @2 の数は？|सैकड़े के स्थान पर @0, दहाई पर @1 और इकाई पर @2 है। संख्या क्या है?',
    'Sčítaj hodnoty číslic.|Add the place values.|Addiere die Stellenwerte.|Сложи разрядные слагаемые.|把各数位的值相加。|それぞれのくらいの数を合わせよう。|हर अंक का स्थानीय मान जोड़ो।',
    (a,b,c)=>[a*100+b*10+c,a+'00 + '+b+'0 + '+c+' = '+a+b+c,[a*100+c*10+b,b*100+a*10+c,c*100+b*10+a]]);
  add(3,'zaokruhlovanie','desat',[34,57,125,162,291,406,648,773,889,995].map(n=>[n]),
    'Zaokrúhli @0 na desiatky.|Round @0 to the nearest ten.|Runde @0 auf Zehner.|Округли @0 до десятков.|把 @0 四舍五入到十位。|@0 を一のくらいでししゃごにゅうして十のくらいまでの数にしよう。|@0 को निकटतम दहाई तक पूर्णांकित करो।',
    'Ak je na mieste jednotiek 5 alebo viac, zaokrúhli nahor.|Round up if the ones digit is 5 or more.|Runde ab einer Einerziffer von 5 auf.|Если цифра единиц не меньше 5, округляй вверх.|个位满五就向十位进一。|一のくらいが 5 いじょうなら切り上げよう。|इकाई का अंक 5 या अधिक हो तो अगली दहाई लो।',
    n=>[Math.round(n/10)*10,n+' ≈ '+Math.round(n/10)*10,[],10]);
  add(3,'cas','minuty',[[1,15],[2,30],[3,10],[1,5],[2,25],[1,50],[3,45],[2,20],[1,40],[3,35]],
    'Koľko minút je @0 h @1 min?|How many minutes are in @0 h @1 min?|Wie viele Minuten sind @0 h @1 min?|Сколько минут в @0 ч @1 мин?|@0 小时 @1 分钟等于多少分钟？|@0 時間 @1 分は全部で何分ですか。|@0 घंटे @1 मिनट में कुल कितने मिनट हैं?',
    'Hodina má 60 minút.|An hour has 60 minutes.|Eine Stunde hat 60 Minuten.|В одном часе 60 минут.|一小时是 60 分钟。|1 時間は 60 分です。|एक घंटे में 60 मिनट होते हैं।',
    (a,b)=>[60*a+b,a+' × 60 + '+b+' = '+(60*a+b),[a*100+b,60*a,60*a-b]]);

  // Grade 4. Perimeter by addition, elapsed time, lengths and practical problems.
  const perimeter = 'Sčítaj dĺžky všetkých strán.|Add the lengths of all sides.|Addiere alle Seitenlängen.|Сложи длины всех сторон.|把所有边的长度相加。|すべての辺の長さをたそう。|सभी भुजाओं की लंबाइयाँ जोड़ो।';
  add(4,'obvod','obdlznik',[[6,4],[8,3],[10,7],[12,4],[9,6],[13,5],[15,8],[7,4],[11,8],[16,9]],
    'Obdĺžnik má strany dlhé @0 cm a @1 cm. Aký je jeho obvod v cm?|A rectangle measures @0 cm by @1 cm. What is its perimeter in cm?|Ein Rechteck ist @0 cm lang und @1 cm breit. Wie groß ist der Umfang in cm?|Стороны прямоугольника равны @0 см и @1 см. Чему равен периметр в см?|长方形长 @0 厘米，宽 @1 厘米。周长是多少厘米？|たて @0 cm、横 @1 cm の長方形のまわりの長さは何 cm ですか。|एक आयत की लंबाई @0 सेमी और चौड़ाई @1 सेमी है। उसका परिमाप कितने सेमी है?',
    perimeter,(a,b)=>[2*(a+b),[a,b,a,b].join(' + ')+' = '+(2*(a+b)),[a+b,a*b,2*a+b,2*b+a]]);
  add(4,'obvod','trojuholnik',[[3,4,5],[4,5,6],[7,8,9],[6,6,8],[9,9,9],[8,8,13],[12,14,16],[15,20,25],[10,13,17],[16,17,20]],
    'Trojuholník má strany @0 cm, @1 cm a @2 cm. Koľko cm meria jeho obvod?|A triangle has sides of @0 cm, @1 cm and @2 cm. What is its perimeter in cm?|Die Seiten eines Dreiecks sind @0 cm, @1 cm und @2 cm lang. Wie groß ist der Umfang in cm?|Стороны треугольника равны @0 см, @1 см и @2 см. Чему равен периметр в см?|三角形的三条边分别长 @0、@1、@2 厘米。周长是多少厘米？|三辺が @0 cm、@1 cm、@2 cm の三角形のまわりの長さは何 cm ですか。|त्रिभुज की भुजाएँ @0 सेमी, @1 सेमी और @2 सेमी हैं। उसका परिमाप कितने सेमी है?',
    perimeter,(a,b,c)=>[a+b+c,[a,b,c].join(' + ')+' = '+(a+b+c),[a+b,b+c,2*c]]);
  add(4,'trvanie','cesta',[[8,45,9,15],[9,40,10,5],[10,35,11,30],[11,55,12,10],[12,20,13,5],[13,50,14,25],[14,15,15,20],[15,5,16,10],[16,30,17,40],[17,25,18,45]].map(ns=>ns.map(n=>String(n).padStart(2,'0'))),
    'Vlak odišiel o @0:@1 a prišiel o @2:@3. Koľko minút trvala cesta?|A train left at @0:@1 and arrived at @2:@3. How many minutes did the trip take?|Abfahrt um @0:@1 Uhr, Ankunft um @2:@3 Uhr. Wie viele Minuten dauerte die Fahrt?|Поезд отправился в @0:@1 и прибыл в @2:@3. Сколько минут заняла поездка?|火车 @0:@1 出发，@2:@3 到达。行程是多少分钟？|電車は @0:@1 に出発して @2:@3 に着きました。何分かかりましたか。|रेलगाड़ी @0:@1 पर चली और @2:@3 पर पहुँची। यात्रा में कितने मिनट लगे?',
    'Najprv dopočítaj minúty do celej hodiny.|First count the minutes up to the next full hour.|Zähle zuerst die Minuten bis zur nächsten vollen Stunde.|Сначала посчитай минуты до начала следующего часа.|先算到下一个整点还有几分钟。|まず次の正時までの分数を求めよう。|पहले अगले पूरे घंटे तक के मिनट गिनो।',
    (a,b,c,d)=>[60-b+Number(d),'60 − '+Number(b)+' + '+Number(d)+' = '+(60-b+Number(d)),[],5]);
  add(4,'dlzka','stuha',[[2,15],[3,8],[4,20],[5,42],[6,70],[7,35],[8,9],[9,25],[10,50],[12,5]],
    'Stuha meria @0 m @1 cm. Koľko je to centimetrov?|A ribbon is @0 m @1 cm long. How long is it in centimetres?|Ein Band ist @0 m @1 cm lang. Wie viele Zentimeter sind das?|Длина ленты @0 м @1 см. Сколько это сантиметров?|一条丝带长 @0 米 @1 厘米，一共是多少厘米？|@0 m @1 cm のリボンの長さは何 cm ですか。|फीते की लंबाई @0 मीटर @1 सेमी है। यह कुल कितने सेमी है?',
    'Jeden meter má 100 centimetrov.|One metre is 100 centimetres.|Ein Meter hat 100 Zentimeter.|В одном метре 100 сантиметров.|1 米等于 100 厘米。|1 m は 100 cm です。|एक मीटर में 100 सेंटीमीटर होते हैं।',
    (a,b)=>[100*a+b,(100*a)+' + '+b+' = '+(100*a+b),[10*a+b,100*a-b,100*a]]);
  add(4,'peniaze','vydavok',[[500,135],[200,75],[500,286],[1000,625],[500,360],[1000,428],[1000,795],[500,209],[200,118],[1000,578]],
    'Nákup stojí @1 centov. Zaplatíš @0 centov. Koľko centov ti vydajú?|You pay @0 cents for something that costs @1 cents. How many cents do you get back?|Du bezahlst @0 Cent für einen Einkauf von @1 Cent. Wie viel Cent bekommst du zurück?|Покупка стоит @1 центов. Ты даёшь @0 центов. Сколько центов получишь сдачи?|商品的价格是 @1 美分，付了 @0 美分。应找回多少美分？|@1 セントの品物に @0 セント出しました。おつりは何セントですか。|किसी वस्तु का दाम @1 सेंट है। तुमने @0 सेंट दिए। कितने सेंट वापस मिलेंगे?',
    'Od zaplatenej sumy odčítaj cenu.|Subtract the price from the amount paid.|Ziehe den Preis vom gezahlten Betrag ab.|Из уплаченной суммы вычти цену.|用付的钱减去价格。|出した金額から代金をひこう。|दी गई राशि में से दाम घटाओ।',
    (a,b)=>[a-b,a+' − '+b+' = '+(a-b),[b,a-b+100,a-b-10]]);
  add(4,'udaje','kniznica',[[136,95,78],[240,185,69],[157,163,72],[315,206,140],[276,97,62],[195,284,103],[428,196,185],[345,293,168],[210,89,65],[380,162,125]],
    'V knižnici bolo @0 kníh. Pribudlo @1 a čitatelia si požičali @2. Koľko kníh tam ostalo?|A library had @0 books. It received @1 more and lent out @2. How many books are left there?|Eine Bibliothek hatte @0 Bücher. Sie bekam @1 dazu und verlieh @2. Wie viele sind noch da?|В библиотеке было @0 книг. Поступило ещё @1, а читателям выдали @2. Сколько книг осталось?|图书馆原有 @0 本书，又收到 @1 本，借出 @2 本。还剩多少本？|図書館に本が @0 冊あり、@1 冊増えました。@2 冊貸し出すと何冊残りますか。|पुस्तकालय में @0 किताबें थीं। @1 और आईं। फिर @2 किताबें उधार दी गईं। कितनी किताबें बचीं?',
    'Pripočítaj nové knihy a odčítaj požičané.|Add the new books and subtract those on loan.|Addiere die neuen Bücher und ziehe die ausgeliehenen ab.|Прибавь новые книги и вычти выданные.|加上新书的数量，再减去借出的数量。|増えた分をたし、貸し出した分をひこう。|नई किताबें जोड़ो और उधार दी गई किताबें घटाओ।',
    (a,b,c)=>[a+b-c,a+' + '+b+' − '+c+' = '+(a+b-c),[a+b+c,a+b,a-c]]);

  // Grade 6. Angles and arithmetic mean.
  add(6,'uhly','uhol',[[35,70],[45,90],[52,68],[85,32],[50,50],[34,112],[78,64],[19,82],[57,46],[60,60]],
    'Dva vnútorné uhly trojuholníka majú @0° a @1°. Koľko stupňov má tretí?|Two angles of a triangle are @0° and @1°. How many degrees is the third angle?|Zwei Innenwinkel eines Dreiecks betragen @0° und @1°. Wie viel Grad hat der dritte?|Два угла треугольника равны @0° и @1°. Сколько градусов в третьем угле?|三角形的两个内角分别为 @0° 和 @1°，第三个内角是多少度？|三角形の内角のうち二つは @0° と @1° です。残りの角は何度ですか。|त्रिभुज के दो कोण @0° और @1° हैं। तीसरा कोण कितने डिग्री का है?',
    'Súčet vnútorných uhlov je 180°.|The angles add up to 180°.|Die Innenwinkel ergeben zusammen 180°.|Сумма углов треугольника равна 180°.|三角形的内角和是 180°。|三角形の内角の和は 180° です。|त्रिभुज के कोणों का योग 180° है।',
    (a,b)=>[180-a-b,'180° − '+a+'° − '+b+'° = '+(180-a-b)+'°',[a+b,180-a,180-b]]);
  add(6,'priemer','priemer',[[6,9,15],[3,12,6],[24,18,27],[11,8,17],[35,14,26],[28,34,13],[60,30,36],[42,37,35],[75,81,90],[19,30,20]],
    'Aký je aritmetický priemer čísel @0, @1 a @2?|What is the mean of @0, @1 and @2?|Was ist das arithmetische Mittel von @0, @1 und @2?|Чему равно среднее арифметическое чисел @0, @1 и @2?|@0、@1 和 @2 的平均数是多少？|@0、@1、@2 の平均はいくつですか。|@0, @1 और @2 का औसत क्या है?',
    'Súčet vydeľ počtom čísel.|Divide the sum by the number of values.|Teile die Summe durch die Anzahl der Werte.|Раздели сумму на количество чисел.|用总和除以数据的个数。|合計を数の個数で割ろう。|योग को संख्याओं की गिनती से भाग दो।',
    (a,b,c)=>[(a+b+c)/3,'('+a+' + '+b+' + '+c+') ÷ 3 = '+(a+b+c)/3,[a,b,c]]);
  // Grade 7. Ratios, scale, direct proportion and volume.
  add(7,'pomer','pomer',[[2,3,8],[3,4,15],[4,5,12],[5,2,35],[3,7,12],[2,5,18],[5,3,40],[4,7,20],[3,2,27],[5,6,30]],
    'Pomer počtu modrých a bielych guľôčok je @0 ∶ @1. Modrých je @2. Koľko je bielych?|The ratio of blue to white marbles is @0 ∶ @1. There are @2 blue marbles. How many are white?|Das Verhältnis von blauen zu weißen Kugeln ist @0 ∶ @1. Es gibt @2 blaue Kugeln. Wie viele weiße sind es?|Отношение числа синих шариков к числу белых равно @0 ∶ @1. Синих шариков @2. Сколько белых?|蓝球和白球的数量比为 @0 ∶ @1。蓝球有 @2 个，白球有几个？|青い玉と白い玉の個数の比は @0 ∶ @1 です。青い玉が @2 個なら、白い玉は何個ですか。|नीली और सफ़ेद गोलियों की संख्या का अनुपात @0 ∶ @1 है। नीली गोलियाँ @2 हैं। सफ़ेद कितनी हैं?',
    'Najprv zisti veľkosť jedného dielu.|First find the value of one part.|Berechne zuerst den Wert eines Anteils.|Сначала найди величину одной части.|先算出每份有几个。|まず 1 単位分を求めよう。|पहले एक भाग का मान निकालो।',
    (a,b,c)=>[c/a*b,c+' ÷ '+a+' × '+b+' = '+(c/a*b),[c/a,c,b*c]]);
  add(7,'mierka','plan',[[100,7],[200,4],[500,6],[1000,3],[2000,9],[2500,2],[5000,8],[10000,5],[200,7],[500,12]],
    'Na pláne v mierke 1 ∶ @0 meria chodník @1 cm. Koľko metrov meria v skutočnosti?|A path is @1 cm long on a plan at a scale of 1 ∶ @0. How long is it in metres in real life?|Ein Weg ist im Maßstab 1 ∶ @0 auf dem Plan @1 cm lang. Wie viele Meter ist er in Wirklichkeit lang?|На плане масштаба 1 ∶ @0 длина дорожки равна @1 см. Какова её длина на местности в метрах?|比例尺为 1 ∶ @0 的图上，一条小路长 @1 厘米。实际长多少米？|縮尺 1 ∶ @0 の図で道の長さは @1 cm です。実際の長さは何 m ですか。|1 ∶ @0 के पैमाने वाले नक्शे पर रास्ता @1 सेमी लंबा है। असल में उसकी लंबाई कितने मीटर है?',
    'Vynásob a premeň centimetre na metre.|Multiply, then convert centimetres to metres.|Multipliziere und rechne Zentimeter in Meter um.|Умножь и переведи сантиметры в метры.|先相乘，再把厘米换算成米。|かけ算をしてから cm を m に直そう。|गुणा करके सेंटीमीटर को मीटर में बदलो।',
    (a,b)=>[a*b/100,b+' × '+a+' ÷ 100 = '+(a*b/100),[a*b/10,a/100,b+a/100]]);
  add(7,'umera','listky',[[6,18,5],[8,32,7],[7,35,6],[5,30,9],[6,42,10],[5,40,8],[6,54,7],[8,88,6],[5,60,8],[6,30,11]],
    'Za @0 lístkov zaplatíš @1 €. Koľko eur stojí @2 lístkov za rovnakú cenu za kus?|You pay €@1 for @0 tickets. How many euros would @2 tickets cost at the same price per ticket?|@0 Karten kosten @1 €. Wie viel Euro kosten @2 Karten zum gleichen Stückpreis?|Цена за один билет одинакова. За @0 билетов заплатили @1 евро. Сколько евро стоят @2 билетов?|@0 张票共 @1 欧元。单价不变，@2 张票要多少欧元？|チケット @0 枚で @1 ユーロです。同じ単価で @2 枚買うと何ユーロですか。|@0 टिकटों का दाम @1 यूरो है। इसी दर से @2 टिकटों का दाम कितने यूरो होगा?',
    'Zisti cenu jedného lístka.|Find the price of one ticket.|Bestimme den Preis einer Karte.|Найди цену одного билета.|先求一张票的价格。|まず 1 枚の値段を求めよう。|पहले एक टिकट का दाम निकालो।',
    (a,b,c)=>[b/a*c,b+' ÷ '+a+' × '+c+' = '+(b/a*c),[b/a,b*c,b+c]]);
  add(7,'objem','kvader',[[2,3,5],[3,4,7],[2,6,8],[5,6,7],[4,5,9],[3,8,10],[6,7,8],[4,6,12],[3,5,14],[2,9,15]],
    'Kváder má rozmery @0 cm × @1 cm × @2 cm. Aký je jeho objem v cm³?|A cuboid measures @0 cm × @1 cm × @2 cm. What is its volume in cm³?|Ein Quader misst @0 cm × @1 cm × @2 cm. Wie groß ist sein Volumen in cm³?|Размеры прямоугольного параллелепипеда @0 см × @1 см × @2 см. Чему равен его объём в см³?|长方体的长、宽、高分别是 @0、@1、@2 厘米。体积是多少立方厘米？|辺の長さが @0 cm、@1 cm、@2 cm の直方体の体積は何 cm³ ですか。|एक घनाभ की लंबाई, चौड़ाई और ऊँचाई @0 सेमी, @1 सेमी और @2 सेमी हैं। आयतन कितने सेमी³ है?',
    'Vynásob všetky tri rozmery.|Multiply the three dimensions.|Multipliziere alle drei Maße.|Перемножь три измерения.|长、宽、高相乘。|たて、横、高さをかけよう。|तीनों मापों को गुणा करो।',
    (a,b,c)=>[a*b*c,[a,b,c].join(' × ')+' = '+(a*b*c),[a*b,a+b+c,2*(a*b+b*c+a*c)]]);

  // Grade 8. Areas, interior angles and the radius–diameter relationship.
  add(8,'obsah-trojuholnika','trojobsah',[[6,5],[8,3],[7,4],[12,7],[9,6],[5,10],[14,9],[18,8],[11,12],[16,5]],
    'Základňa trojuholníka meria @0 cm a výška na ňu @1 cm. Aký je obsah v cm²?|A triangle has a base of @0 cm and a corresponding height of @1 cm. What is its area in cm²?|Ein Dreieck hat die Grundseite @0 cm und die zugehörige Höhe @1 cm. Wie groß ist die Fläche in cm²?|Основание треугольника равно @0 см, а высота к нему — @1 см. Чему равна площадь в см²?|三角形的底是 @0 厘米，对应的高是 @1 厘米。面积是多少平方厘米？|底辺 @0 cm、高さ @1 cm の三角形の面積は何 cm² ですか。|त्रिभुज का आधार @0 सेमी और उस पर ऊँचाई @1 सेमी है। क्षेत्रफल कितने वर्ग सेमी है?',
    'Súčin základne a výšky vydeľ dvoma.|Halve the product of base and height.|Halbiere das Produkt aus Grundseite und Höhe.|Раздели произведение основания и высоты на два.|底乘高，再除以 2。|底辺と高さの積を 2 で割ろう。|आधार और ऊँचाई के गुणनफल को दो से भाग दो।',
    (a,b)=>[a*b/2,a+' × '+b+' ÷ 2 = '+a*b/2,[a*b,a+b,2*(a+b)]]);
  add(8,'obsah-lichobeznika','lichobeznik',[[4,8,3],[3,7,5],[5,9,4],[8,14,7],[6,9,8],[11,15,6],[7,12,10],[9,17,5],[6,13,4],[12,20,7]],
    'Základne lichobežníka merajú @0 cm a @1 cm, výška @2 cm. Aký je obsah v cm²?|A trapezium has parallel sides of @0 cm and @1 cm and a height of @2 cm. What is its area in cm²?|Die parallelen Seiten eines Trapezes messen @0 cm und @1 cm, die Höhe @2 cm. Wie groß ist die Fläche in cm²?|Основания трапеции равны @0 см и @1 см, высота равна @2 см. Чему равна площадь в см²?|梯形的上底为 @0 厘米，下底为 @1 厘米，高为 @2 厘米。面积是多少平方厘米？|上底 @0 cm、下底 @1 cm、高さ @2 cm の台形の面積は何 cm² ですか。|समलंब की समांतर भुजाएँ @0 सेमी और @1 सेमी हैं। ऊँचाई @2 सेमी है। क्षेत्रफल कितने वर्ग सेमी है?',
    'Priemer dĺžok základní vynásob výškou.|Multiply the mean of the parallel side lengths by the height.|Multipliziere den Mittelwert der parallelen Seitenlängen mit der Höhe.|Умножь полусумму оснований на высоту.|两底之和乘高，再除以 2。|上底と下底の和に高さをかけて 2 で割ろう。|समांतर भुजाओं की औसत लंबाई को ऊँचाई से गुणा करो।',
    (a,b,c)=>[(a+b)*c/2,'('+a+' + '+b+') × '+c+' ÷ 2 = '+(a+b)*c/2,[a*c,b*c,(a+b)*c]]);
  add(8,'uhly-stvoruholnika','stvrty',[[70,82,94],[90,115,90],[80,85,110],[62,102,126],[113,92,68],[74,94,105],[100,60,130],[58,125,87],[88,105,63],[77,118,92]],
    'Tri vnútorné uhly štvoruholníka majú @0°, @1° a @2°. Koľko stupňov má štvrtý?|Three interior angles of a quadrilateral are @0°, @1° and @2°. How many degrees is the fourth?|Drei Innenwinkel eines Vierecks sind @0°, @1° und @2° groß. Wie viel Grad hat der vierte?|Три угла четырёхугольника равны @0°, @1° и @2°. Сколько градусов в четвёртом угле?|四边形的三个内角分别为 @0°、@1°、@2°。第四个内角是多少度？|四角形の内角のうち三つが @0°、@1°、@2° です。残りの内角は何度ですか。|चतुर्भुज के तीन आंतरिक कोण @0°, @1° और @2° हैं। चौथा कोण कितने डिग्री का है?',
    'Súčet vnútorných uhlov je 360°.|The interior angles add up to 360°.|Die Innenwinkel ergeben zusammen 360°.|Сумма внутренних углов равна 360°.|四边形的内角和是 360°。|四角形の内角の和は 360° です。|आंतरिक कोणों का योग 360° है।',
    (a,b,c)=>[360-a-b-c,'360° − '+a+'° − '+b+'° − '+c+'° = '+(360-a-b-c)+'°',[],5]);
  add(8,'kruh','polomer',[12,18,24,32,46,54,76,82,110,138].map(n=>[n]),
    'Kruh má priemer @0 mm. Aký je jeho polomer v mm?|A circle has a diameter of @0 mm. What is its radius in mm?|Ein Kreis hat einen Durchmesser von @0 mm. Wie groß ist sein Radius in mm?|Диаметр круга равен @0 мм. Чему равен его радиус в мм?|圆的直径是 @0 毫米，半径是多少毫米？|直径 @0 mm の円の半径は何 mm ですか。|वृत्त का व्यास @0 मिमी है। त्रिज्या कितने मिमी है?',
    'Polomer je polovica priemeru.|The radius is half the diameter.|Der Radius ist halb so groß wie der Durchmesser.|Радиус равен половине диаметра.|半径是直径的一半。|半径は直径の半分です。|त्रिज्या व्यास का आधा होती है।',
    n=>[n/2,n+' ÷ 2 = '+n/2,[2*n,n]]);

  function tasks(grade, level) {
    return (rows.get(grade) || []).map(({task}) => ({...task,uroven:level}));
  }
  function sport(locale, grade) {
    const col = locales.indexOf(locale);
    if (col < 0) return [];
    return (rows.get(grade) || []).map(({task, p, why}) => {
      const key = [...task.idOtazky].reduce((v,c) => (v*31+c.codePointAt(0))>>>0, 0) % 4;
      const options = task.volby.slice(1);
      options.splice(key,0,task.spravnaOdpoved);
      return [task.idOtazky,p[col],options,key,why[col]];
    });
  }
  return Object.freeze({tasks,sport});
})();

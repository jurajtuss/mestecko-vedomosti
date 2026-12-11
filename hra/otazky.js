/* Zásobník otázok – Mestečko vedomostí
   Formát: "otázka|správna|zlá|zlá…#vysvetlenie"  (výber z možností)
           "T:otázka|odpoveď;iná správna odpoveď#vysvetlenie"  (písaná odpoveď) */
window.OTAZKY = {
logika: {
l1: [
"[classify] Na ktorej poličke budú spolu iba zvieratá?|pes a mačka|pes a lopta|mačka a hrnček#Pes aj mačka sú zvieratá. Lopta a hrnček sú veci.",
"[pattern] Koráliky sa striedajú: žltý, modrý, žltý, modrý. Aký pridáš?|žltý|modrý|zelený#Vždy sa opakuje dvojica žltý a modrý.",
"[order] Miško stojí pred Evou. V rade sú iba oni dvaja. Kto je posledný?|Eva|Miško|obaja#Keď Miško stojí vpredu, Eva stojí za ním.",
"[classify] Čo má rohy ako štvorec?|obdĺžnik|kruh|guľa#Obdĺžnik má štyri rohy. Kruh ani guľa rohy nemajú.",
"[space] Kocka je v taške a taška je v skrini. Kde je aj kocka?|v skrini|pod skriňou|na skrini#Všetko v taške je spolu s ňou v skrini.",
"[matching] Oto má na každej ruke jednu rukavicu. Jednu si dá dole. Koľko ich má ešte na rukách?|1|0|2#Na jednej ruke už rukavica nie je. Na druhej zostala.",
"[space] Na stole je tanier. Na ňom je obrúsok a na obrúsku lyžička. Čo je medzi tanierom a lyžičkou?|obrúsok|stôl|lyžička|tanier#Odspodu ležia tanier, obrúsok a lyžička. Obrúsok je v strede.",
"[deduction] Minca je pod jedným z dvoch hrnčekov, bieleho alebo modrého. Zdvihneš biely a je prázdny. Kam sa pozrieš?|pod modrý hrnček|znova pod biely hrnček|do vrecka|pod stôl#Hrnčeky sú len dva. Keď pod bielym minca nie je, musí byť pod modrým.",
"[order] Zvonček zazvonil až po tlesknutí. Potom niekto zaklopal. Ktorý zvuk si počul ako prvý?|tlesknutie|zvonček|klopanie|všetky naraz#Najprv niekto tleskol, potom zazvonil zvonček a nakoniec sa ozvalo klopanie.",
"[classify] Do vrecka patria veci, ktoré sa dajú obuť. Čo tam dáš k čižme?|papuču|čiapku|rukavicu|šál#Čižmu aj papuču si obúvaš na nohu.",
"[classify] Čím sa nedá cestovať?|vankúšom|vlakom|autobusom#Vlakom a autobusom sa cestuje. Na vankúši sa spí.",
"[pattern] Tlesk, dup, dup, tlesk, dup, dup, tlesk. Čo bude ďalej?|dup|tlesk|skok#Stále sa opakuje tlesk, dup, dup.",
"[order] Zoraď ich od najmenšieho: melón, hrášok, jablko. Čo bude prvé?|hrášok|jablko|melón#Hrášok je najmenší, potom je jablko a najväčší je melón.",
"[matching] Kľúč patrí k zámku. Čo patrí k zubnej kefke?|zubná pasta|čiapka|lopta#Zubnou kefkou a zubnou pastou si čistíš zuby.",
"[space] Lopta je naľavo od stoličky. Kde je stolička?|napravo od lopty|naľavo od lopty|pod loptou#Keď je lopta naľavo od stoličky, stolička je napravo od lopty.",
"[order] Ktorý deň príde hneď po pondelku?|utorok|nedeľa|streda#Dni idú za sebou: pondelok, utorok, streda."
],
l2: [
"[pattern] Obrúsky ukladáme v poradí: kruh, kruh, hviezda. Čo príde po dvoch ďalších kruhoch?|hviezda|kruh|štvorec#Každú trojicu uzatvára hviezda.",
"[classify] Do škatule patria iba červené veci. Ktorá do nej patrí?|červený gombík|modrý gombík|žltý gombík#Rozhoduje farba. Zo zadaných možností má požadovanú farbu iba červený gombík.",
"[order] Ráno si Lea najprv obula ponožky a potom topánky. Čo mala na nohách skôr?|ponožky|topánky|oboje naraz#Slovo „najprv“ označuje prvý krok.",
"[order] Nina stojí medzi Tomom a Leou. Tom je prvý. Kto je tretí?|Lea|Nina|Tom#Poradie je Tom, Nina, Lea.",
"[deduction] V košíku sú tri rovnaké zelené jablká. Jedno vyberieš bez pozerania. Čo vieš určite?|bude zelené|bude červené|bude žlté#Každé jablko v tomto košíku je zelené.",
"[space] Kráčaš o jedno políčko vpravo a potom o jedno vľavo. Kde skončíš?|na štartovom políčku|o dve vpravo|o jedno vľavo#Druhý krok vráti prvý krok späť.",
"[deduction] Mia a Tom majú po jednom z dvoch zvierat, psa alebo rybu. Tom má zviera s plutvami. Čo má Mia?|psa|rybu|obe zvieratá|žiadne zviera#Plutvy má ryba. Tú má Tom, takže Mii zostal pes.",
"[space] Na poličke sú zľava hrnček, kniha a kľúč. Hrnček a kľúč si vymenia miesta. Čo zostane v strede?|kniha|hrnček|kľúč|nič#Vymenili sa len veci na krajoch. Kniha bola v strede a nik ju neposunul.",
"[conditions] Dvere otvorí iba veľký modrý kľúč. Ktorý kľúč použiješ?|veľký modrý|malý modrý|veľký zelený|malý zelený#Kľúč musí mať naraz správnu veľkosť aj farbu.",
"[matching] Na stole sú tri šálky a dva tanieriky. Každú šálku chceme položiť na vlastný tanierik. Čo ešte treba priniesť?|jeden tanierik|jednu šálku|dve šálky|nič#Dva tanieriky stačia pre dve šálky. Tretia ešte potrebuje svoj tanierik."
],
l3: [
"[conditions] Do hry môže vstúpiť len postava s klobúkom aj kľúčom. Kto môže vstúpiť?|Ela má oboje|Sam má len kľúč|Ida má len klobúk#Treba splniť obe podmienky naraz.",
"[order] Lukáš je vyšší ako Ján a Ján je vyšší ako Edo. Kto je najnižší?|Edo|Ján|Lukáš#Od najvyššieho idú Lukáš, Ján, Edo.",
"[space] Cesta od domu k lavičke vedie na sever. Akým smerom sa tou istou cestou vrátiš?|na juh|na sever|na východ#Pri návrate ideš opačným smerom. Opakom severu je juh.",
"[classify] Na stole sú modrý kruh, červený kruh a modrý štvorec. Ktorý tvar nie je ani červený, ani hranatý?|modrý kruh|červený kruh|modrý štvorec#Červený kruh vylúči farba a modrý štvorec vylúčia rohy.",
"[deduction] Každý z troch kamarátov má jednu inú farbu: žltú, modrú alebo zelenú. Soňa má žltú a Ivo modrú. Čo má Max?|zelenú|modrú|žltú#Žltú aj modrú už niekto má. Zostala zelená.",
"[counting] Vyberáš si jednu z dvoch čiapok a jednu z dvoch šálov. Koľko rôznych dvojíc vieš vytvoriť?|4|2|3#Ku každej z dvoch čiapok sa hodia oba šály. To sú dve a dve možnosti.",
"[order] Najprv musí byť hotový most, až potom môže prejsť vozík. Lampa sa rozsvieti až po prejazde. Čo bude hotové ako druhé?|prejazd vozíka|stavba mosta|rozsvietenie lampy|všetko naraz#Most musí byť prvý. Vozík prejde medzi dokončením mosta a rozsvietením lampy.",
"[classify] V jednom vrecku sú iba gombíky so štyrmi dierkami. Ktorý nález ukáže, že sme otvorili iné vrecko?|gombík s dvoma dierkami|malý gombík so štyrmi dierkami|červený gombík so štyrmi dierkami|veľký gombík so štyrmi dierkami#Rozhoduje počet dierok. Veľkosť ani farba pravidlo neporušujú.",
"[pattern] Robot opakuje tri pohyby v poradí: skok, drep, otočka. Práve dokončil druhú otočku. Čo urobí hneď potom?|skok|drep|otočku|dve otočky#Otočkou sa trojica končí. Ďalšia trojica sa začína skokom.",
"[deduction] V troch obálkach je po jednom rôznom písmene A, B a C. Zelená má B. Žltá nemá A. Ktoré písmeno má biela?|A|B|C|žiadne#Po odložení B zostáva A a C. Žltá má C, takže biela má A."
],
l4: [
"[pattern] V pondelok číta Iva, v utorok Tom, v stredu Iva. Ak sa striedajú každý deň, kto číta v piatok?|Iva|Tom|obaja#Vo štvrtok je na rade Tom a v piatok opäť Iva.",
"[counting] Sú dve cesty z A do B a tri z B do C. Koľko rôznych ciest z A cez B do C môžeš zvoliť?|6|5|3#Na každú z dvoch prvých ciest nadväzujú tri ďalšie možnosti.",
"[deduction] Kľúč je práve v jednej z troch zásuviek. Horná je prázdna a dolná tiež. Ktorú otvoríš?|strednú|hornú|dolnú#Po vylúčení hornej a dolnej zostane stredná.",
"[sets] V triede sú deti s okuliarmi aj bez nich. Ktorý údaj stačí na zistenie počtu detí bez okuliarov, ak poznáš celkový počet detí?|počet detí s okuliarmi|počet lavíc|počet okien#Od celkového počtu odpočítaš deti s okuliarmi.",
"[conditions] Nápis dovoľuje vstup deťom od 8 rokov vrátane. Ktoré dieťa podmienku spĺňa?|osemročné|sedemročné|šesťročné#Slovo „vrátane“ znamená, že stačí mať presne osem rokov.",
"[space] Korytnačka má pokyny: krok, otočka doprava, krok. Ktorý pokyn vráti späť len otočku doprava?|rovnako veľká otočka doľava|ďalší krok|dva kroky dopredu#Otočenie o rovnaký uhol opačným smerom obnoví pôvodný smer.",
"[space] Šípka smeruje hore. Otočíš ju o štvrť obrátky doprava a potom ešte raz rovnako. Kam smeruje?|dole|hore|doprava|doľava#Prvá otočka ju nasmeruje doprava. Druhá ju nasmeruje dole.",
"[order] Na pretekoch prišla Lea po Nine, ale pred Otom. Bežali iba títo traja. Kto dobehol druhý?|Lea|Nina|Oto|všetci naraz#Nina bola pred Leou a Oto za ňou. Lea bola medzi nimi.",
"[deduction] V každom z troch košov je iné ovocie: slivky, hrušky alebo jablká. V prvom sú hrušky. V druhom nie sú slivky. Čo je v treťom?|slivky|hrušky|jablká|všetky tri druhy#Druhému košu zostávajú po hruškách jablká alebo slivky. Keďže slivky nemá, sú v treťom.",
"[conditions] Na výlet ide každý, kto odovzdal súhlas aj si priniesol lístok. Kto určite ide?|Zora má oboje|Rudo má iba súhlas|Ela má iba lístok|Tom nemá ani jedno#Zora splnila obe podmienky súčasne."
],
l5: [
"[conditions] Každý člen zboru spieva. Oliver spieva. Čo vieme o jeho členstve v zbore?|môže, ale nemusí byť členom|určite je členom|určite nie je členom#Spievať môžu aj ľudia mimo zboru.",
"[sets] V skupine hrá 6 detí šach, 5 kreslí a 2 robia oboje. Koľko robí aspoň jednu z činností?|9|11|13#V súčte 6 + 5 sa dve deti počítajú dvakrát. Odpočítame ich raz.",
"[deduction] Číslo je väčšie ako 20, menšie ako 30 a deliteľné piatimi. Ktoré to je?|25|20|30#Z násobkov piatich leží medzi 20 a 30 iba 25.",
"[pattern] Strojček vymení každé A za B a každé B za A naraz. Čo vznikne z ABB?|BAA|BAB|AAB#Prvé A sa zmení na B. Obe pôvodné B sa zmenia na A.",
"[order] V rade stoja iba Ela, Max a Nina. Ela nestojí na kraji, Max je pred ňou. Aké je poradie?|Max, Ela, Nina|Ela, Max, Nina|Nina, Ela, Max#Ela musí byť v strede. Pred ňou zostáva prvé miesto pre Maxa.",
"[counting] Máme tri rôzne vlajky. Na stožiar idú dve, jedna hore a druhá dole. Koľko usporiadaní vznikne?|6|3|9#Na horné miesto sú tri možnosti, na dolné zostanú dve: 3 × 2.",
"[space] Na kocke sú protiľahlé dvojice farieb červená a modrá, zelená a biela, žltá a sivá. Ktoré dve steny nemôžu mať spoločnú hranu?|zelená a biela|červená a zelená|žltá a modrá|sivá a biela#Protiľahlé steny sa nedotýkajú. Z ponúk je protiľahlá iba zelená a biela.",
"[strategy] Hľadáš meno v abecednom zozname. Otvoríš stred a nájdeš meno Novák. Hľadáš Kováča. Kde má zmysel pokračovať?|pred Novákom|za Novákom|iba na poslednom riadku|iba pri písmene Z#V abecede je K pred N. Časť za Novákom môžeš vyradiť.",
"[order] Knižnica otvorí po pekárni a pred poštou. Pekáreň otvorí po stánku. Kto otvorí hneď po pekárni, ak sú to jediné štyri prevádzky?|knižnica|stánok|pošta|žiadna prevádzka#Poradie je stánok, pekáreň, knižnica, pošta.",
"[deduction] Adam a Bea majú rozdielne celé čísla od 1 do 4. Ich súčet je 7. Adam má menšie číslo. Čo má Bea?|4|3|2|1#Súčet 7 v tomto rozsahu dajú iba 3 a 4. Bea má väčšie z nich."
],
l6: [
"[conditions] Ak prší, ihrisko zatvoria. Dnes je ihrisko otvorené. Čo vyplýva z pravidla?|dnes neprší|dnes určite prší|na ihrisku nikto nie je#Pri daždi by bolo zatvorené, čo odporuje tomu, že je otvorené.",
"[conditions] Ktorý príklad vyvracia vetu „Každé párne číslo je deliteľné štyrmi“?|6|8|12#Šesť je párne, ale pri delení štyrmi zostane zvyšok dva.",
"[space] Na výber je trasa dlhá 11 km alebo dve nadväzujúce časti po 4 a 6 km. Ktorá je kratšia a o koľko?|trasa cez dve časti o 1 km|priama trasa o 1 km|obe sú rovnaké#Dve časti majú spolu 10 km, čo je o kilometer menej ako 11 km.",
"[counting] Kód má dve miesta. Na každom môže byť A, B alebo C, aj opakovane. Koľko je kódov?|9|6|3#Na prvom mieste sú tri možnosti a na druhom opäť tri. Súčin je deväť.",
"[sets] Všetky žetóny sú buď okrúhle, alebo hranaté. Zo 14 žetónov je 9 okrúhlych. Koľko je hranatých?|5|9|14#Skupiny sa neprekrývajú a spolu majú 14 žetónov. Preto 14 − 9 = 5.",
"[deduction] Kľúč je v jednej z viacerých skriniek. Na červenej je nápis „Kľúč je v modrej“. Nápis je nepravdivý. Čo vieš určite?|kľúč nie je v modrej|kľúč je v červenej|všetky skrinky sú prázdne#Nepravdivosť nápisu vylučuje modrú skrinku. Z toho ešte nevieme, v ktorej inej skrinke je.",
"[order] Štyri balíky A, B, C a D sa doručujú po jednom. D ide prvý, A po B a C po A. Ktorý ide tretí?|A|B|C|D#Po D musia nasledovať B, A a C v tomto poradí.",
"[space] Na mriežke ide robot 3 kroky na východ, 2 na sever a 1 na západ. Ako sa od štartu dostaneš rovno na jeho koncové políčko dvoma úsekmi?|2 na východ a 2 na sever|4 na východ a 2 na sever|2 na západ a 2 na sever|2 na východ a 2 na juh#Jeden krok na západ zrušil jeden krok na východ. Dva kroky na sever zostali.",
"[strategy] Očíslované zásuvky 1 až 8 rozdelíš jedinou otázkou o tajnom čísle na dve rovnako veľké skupiny. Ktorú otázku zvolíš?|Je číslo väčšie ako 4?|Je číslo 1?|Je číslo väčšie ako 6?|Je číslo menšie ako 3?#Čísla 1 až 4 dajú odpoveď nie a 5 až 8 áno. Obe skupiny majú štyri čísla.",
"[pattern] Stroj číta dvojicu písmen zľava a každú dvojicu otočí. Ako zapíše dvojice AB CD EF?|BA DC FE|FE DC BA|AB DC EF|BA CD EF#Každá dvojica si vymení svoje písmená. Poradie dvojíc sa nemení."
],
l7: [
"[strategy] V krabici sú len modré a biele guľôčky, z každej farby aspoň tri. Koľko ich stačí vytiahnuť naslepo, aby boli určite dve rovnakej farby?|3|2|1#Prvé dve môžu mať rôzne farby. Tretia sa musí zhodovať s jednou z nich.",
"[sets] Na krúžok prišlo 12 ľudí. Každý hrá šach alebo kreslí, traja robia oboje. Ak osem hrá šach, koľkí kreslia?|7|4|5#Štyria nehrajú šach, takže všetci štyria kreslia. Pridaj troch, ktorí robia oboje.",
"[conditions] Všetky lístky označené X sú platné. Aspoň jeden lístok označený X je zelený. Čo vieme určite?|aspoň jeden zelený lístok je platný|všetky zelené lístky sú platné|každý platný lístok je zelený#Zelený lístok so značkou X spĺňa pravidlo platnosti.",
"[counting] Štyria kamaráti si podajú ruky, každý s každým práve raz. Koľko je podaní?|6|12|4#Prvý si podá ruku s tromi, druhý má dve nové dvojice a tretí jednu. Teda 3 + 2 + 1.",
"[conditions] Veta znie „Všetky svetlá svietia“. Ktorá veta je jej presným popretím?|aspoň jedno svetlo nesvieti|žiadne svetlo nesvieti|práve jedno svetlo svieti#Na vyvrátenie slova „všetky“ stačí jediné zhasnuté svetlo.",
"[order] Krabičky A, B a C treba presunúť tak, aby A šla pred C a B šla pred C. Čo musí platiť?|C pôjde posledná|A pôjde prvá|B pôjde prvá#Obe ostatné krabičky musia predchádzať C. Ich vzájomné poradie je voľné.",
"[strategy] Máš 16 rovnako možných hesiel. Každá odpoveď áno alebo nie vylúči presne polovicu zvyšných hesiel. Koľko odpovedí potrebuješ na určenie jediného?|4|3|5|8#Počty možností po odpovediach sú 8, 4, 2 a 1.",
"[space] Pečiatka má šípku doprava a bodku nad ňou. Odtlačok zrkadlí ľavú a pravú stranu. Ako vyzerá?|šípka doľava, bodka hore|šípka doľava, bodka dole|šípka doprava, bodka dole|šípka doprava, bodka hore#Pri tejto zrkadlovej zmene sa vymení ľavá a pravá. Výška bodky sa nezmení.",
"[pattern] Kód posunie každé písmeno v kruhu A → B → C → A o jeden krok. Aký bol pôvodný odkaz, ak po zakódovaní čítame AAC?|CCB|BBA|CCA|BBC#Pri dekódovaní urob krok späť. Pred A je C a pred C je B.",
"[deduction] Trojciferný kód používa číslice 1, 2 a 3 každú raz. Je väčší ako 300 a končí sa párnou číslicou. Aký je kód?|312|321|132|213#Stovky musia byť 3 a posledná číslica musí byť 2. Na prostredné miesto zostáva 1."
],
l8: [
"[conditions] Každá karta má na jednej strane písmeno a na druhej číslo. Pravidlo znie: „Za A musí byť 2.“ Vidíš karty A, B, 2, 3. Ktoré musíš otočiť, aby si pravidlo overil?|A a 3|A a 2|B a 2#Za A musí byť 2. Za 3 nesmie byť A. Zvyšné dve karty pravidlo nemôžu vyvrátiť.",
"[strategy] Osem mincí vyzerá rovnako. Jedna je ťažšia, ostatných sedem má rovnakú hmotnosť. Aký najmenší počet vážení na rovnoramenných váhach bez závaží zaručí jej nájdenie?|2|1|4#Odváž tri proti trom. Podľa výsledku zostanú najviac tri možnosti. Druhé váženie jednej proti jednej ich rozlíši. Jedno váženie má iba tri možné výsledky, čo na osem mincí nestačí.",
"[counting] Na turnaji sa stretlo päť tímov. Každý hral s každým raz. Koľko zápasov sa odohralo?|10|20|5#Každý z piatich tímov má štyroch súperov. Súčin 5 × 4 počíta každý zápas dvakrát.",
"[conditions] Dvere sa otvoria práve vtedy, keď svietia obe kontrolky. Dvere sú zatvorené. Čo platí?|aspoň jedna kontrolka nesvieti|obe kontrolky nesvietia|presne jedna kontrolka svieti#Keby svietili obe, dvere by sa otvorili. Zhasnutá môže byť jedna aj obe.",
"[space] Štvorcová sieť má 2 políčka na šírku a 2 na výšku. Koľko rôznych najkratších ciest vedie po čiarach z ľavého dolného do pravého horného rohu?|6|4|8#Každá cesta má štyri kroky. Vyber, ktoré dva budú doprava. Zvyšné dva vedú hore. Existuje šesť dvojíc miest.",
"[conditions] Máme odhaliť, či platí pravidlo „Všetky červené dieliky sú malé“. Ktorý objav ho vyvráti?|veľký červený dielik|malý modrý dielik|malý červený dielik#Protipríklad musí byť červený a zároveň porušiť podmienku malej veľkosti.",
"[order] Úlohy A a B musia byť hotové pred C. Úloha D môže začať až po C. Ktoré poradie dovoľujú tieto pravidlá?|B, A, C, D|A, C, B, D|B, D, A, C|C, A, B, D#A a B možno vymeniť. Obe však musia byť pred C a D musí byť posledná.",
"[invariant] Na tabuli je sedem mínusov. Jedným ťahom zmeníš ľubovoľné dva znaky na opačné. Ktorý počet mínusov je po sérii ťahov nemožný?|4|1|3|5#Počet mínusov sa mení o dva alebo zostane rovnaký. Začal nepárny a taký zostane.",
"[sets] V skupine sú všetci buď bežci, alebo plavci, niektorí sú oboje. Je ich 18, z toho 11 bežcov a 10 plavcov. Koľkí patria práve do jednej skupiny?|15|3|18|21#V oboch skupinách sú 11 + 10 − 18 = 3 ľudia. Zvyšných 15 patrí iba do jednej.",
"[deduction] Tri skrinky A, B, C majú po jednom nápise. Na A je „Kľúč je v A“, na B „Kľúč nie je v A“ a na C „Kľúč nie je v B“. Pravdivý je presne jeden nápis. Kde je jediný kľúč?|v B|v A|v C|nedá sa určiť#Prvé dva nápisy sú presné opaky, takže jeden z nich je pravdivý. Tretí musí byť nepravdivý. Kľúč je v B."
],
l9: [
"[sets] V triede je 20 detí. Pláva 13 a korčuľuje 12. Koľko detí musí robiť oboje prinajmenšom?|5|0|12#Spolu je 25 účastí, ale len 20 detí. Najmenej päť účastí preto patrí deťom započítaným druhýkrát.",
"[deduction] Na ostrove je každý buď pravdovravný, alebo vždy klame. Ela povie: „Obaja s Maxom klameme.“ Aký je Max?|pravdovravný|klamár|nedá sa určiť#Ela nemôže hovoriť pravdu, lebo by sama patrila ku klamárom. Jej veta je teda nepravdivá. Keďže ona klame, Max musí hovoriť pravdu.",
"[counting] Heslo má štyri rôzne znaky A, B, C, D, každý práve raz. Musí začínať samohláskou. Koľko hesiel je možných?|6|12|24#Prvý znak musí byť A. Zvyšné tri písmená sa dajú zoradiť 3 × 2 × 1 spôsobmi.",
"[conditions] Brána pustí hráča, ak má kľúč alebo pozná kód. Ktoré tvrdenie vyplýva iba z tohto pravidla?|samotný kľúč na vstup stačí|kľúč je na vstup nevyhnutný|hráč musí mať kľúč aj kód#Kľúč je postačujúca podmienka. Aj bez neho môže hráč splniť druhú podmienku.",
"[counting] Z piatich ľudí vyberáme dvojicu rovnocenných zástupcov. Koľko rôznych dvojíc vznikne?|10|20|25#Prvé meno možno vybrať päťkrát a druhé štyrikrát. Poradie nerozhoduje, preto 5 × 4 delíme dvoma.",
"[invariant] Stroj pri každom ťahu pridá k počtu bodov 2 alebo odpočíta 4. Začne na 3 bodoch. Ktoré skóre nikdy nedosiahne?|10|7|9#Obe zmeny sú párne, takže nepárny počiatočný počet zostane nepárny. Číslo 10 je párne.",
"[strategy] Spomedzi 27 mincí je jedna ľahšia, zvyšné vážia rovnako. Pri každom vážení na rovnoramenných váhach rozdelíš podozrivé mince na tri rovnaké skupiny a porovnáš dve z nich. Koľko vážení stačí v najhoršom prípade?|3|2|4|9#Výsledok vždy určí jednu podozrivú tretinu. Z 27 zostane 9, potom 3 a napokon 1.",
"[order] Štyri úlohy A, B, C a D sa robia postupne. A musí byť pred B aj C. Obe úlohy B a C musia byť pred D. Koľko poradí spĺňa pravidlá?|2|1|4|6#A musí byť prvá a D posledná. B a C si môžu vymeniť poradie.",
"[space] Robot číta kód zľava: F znamená krok dopredu a R štvrťobrátku doprava na mieste. Začína smerom na sever. Ktorý kód ho vráti na štart aj do pôvodného smeru?|FRFRFRFR|FFFFRRRR|FFRFFRRR|FRFRFRFF#Kód FRFRFRFR ho vedie po štyroch stranách štvorca. Posledná otočka ho nasmeruje opäť na sever.",
"[conditions] Pre každé celé číslo n platí: ak je n deliteľné šiestimi, je deliteľné tromi. Ktoré tvrdenie z toho určite vyplýva?|Číslo nedeliteľné tromi nie je deliteľné šiestimi.|Každé číslo deliteľné tromi je deliteľné šiestimi.|Žiadne párne číslo nie je deliteľné tromi.|Každé nepárne číslo je deliteľné tromi.#Ak by bolo číslo deliteľné šiestimi, muselo by byť deliteľné tromi. Keď druhá podmienka neplatí, nemôže platiť ani prvá."
]
},
slovencina: {
u2: [ /* Učiteľ – vloz_do_hry.py */
"[sl-u2-001 abeceda] Ktoré písmeno ide v abecede hneď po písmene „c“?|č|d|b|e#V abecede po písmene c nasleduje č.",
"[sl-u2-002 abeceda] Ktoré písmeno ide v abecede hneď po písmene „h“?|ch|i|g|k#V abecede po h nasleduje ch, ktoré píšeme dvoma znakmi, ale v abecede je to jedno písmeno.",
"[sl-u2-003 abeceda] Ktoré písmeno ide v abecede hneď po písmene „ch“?|i|h|j|k#V abecede po ch nasleduje i.",
"[sl-u2-004 abeceda] Ktoré písmeno ide v abecede hneď po písmene „s“?|š|t|r|z#V abecede po s nasleduje š.",
"[sl-u2-005 abeceda] Ktoré písmeno ide v abecede hneď po písmene „z“?|ž|y|s|a#V abecede po z nasleduje ž.",
"[sl-u2-006 abeceda] Ktoré slová sú zoradené podľa abecedy?|auto, dom, škola|dom, auto, škola|škola, dom, auto|auto, škola, dom#Slová auto, dom, škola idú podľa prvého písmena: a, potom d, potom š.",
"[sl-u2-007 abeceda] Ktoré slovo je v abecede prvé: jablko, hruška alebo čerešňa?|čerešňa|jablko|hruška|všetky sú na rovnakom mieste#Čerešňa sa začína na č a č je v abecede pred h aj pred j.",
"[sl-u2-008 abeceda] Ktorým písmenom sa začína slovenská abeceda?|a|b|á|e#Slovenská abeceda sa začína písmenom a.",
"[sl-u2-009 slabiky] V ktorej skupine sú iba písmená označujúce krátke samohlásky?|a, ä, e, i, o, u, y|b, c, d, f|k, l, m, n|č, š, ž#Písmenami a, ä, e, i, o, u a y zapisujeme krátke samohlásky.",
"[sl-u2-010 slabiky] Ktorá samohláska je krátka?|e|é|í|ó#Písmenom e zapisujeme krátku samohlásku, napríklad v slove „pes“.",
"[sl-u2-011 slabiky] Ktorá samohláska je dlhá?|ú|u|o|a#Písmenom ú zapisujeme dlhú samohlásku, napríklad v slove „múka“.",
"[sl-u2-012 slabiky] Ktoré slovo má dlhú samohlásku?|múka|voda|pero|kolo#V slove múka je dlhé ú.",
"[sl-u2-013 slabiky] Ktoré slovo má v prvej slabike krátku samohlásku?|pero|sýpka|múka|bábika#V slove pero je v prvej slabike „pe“ krátke e.",
"[sl-u2-014 slabiky] Ktorá samohláska je dlhým náprotivkom krátkeho o?|ó|á|ú|í#Dlhým náprotivkom krátkeho o je ó.",
"[sl-u2-015 slabiky] Ktorá dvojica slov sa líši dĺžkou samohlásky a má iný význam?|vila a víla|pes a les|dom a lom|mak a rok#Vila je budova a víla je rozprávková bytosť. Slová sa líšia dĺžkou samohlásky.",
"[sl-u2-016 slabiky] Koľko krátkych samohlások je v slove „pes“?|1|2|3|0#V slove pes je jedna krátka samohláska e.",
"[sl-u2-017 dvojhlasky] Ktorá dvojica písmen označuje dvojhlásku?|ia|ch|á|st#Spojenie ia je dvojhláska, počujeme ju v jednej slabike.",
"[sl-u2-018 dvojhlasky] Ktoré slovo obsahuje dvojhlásku ie?|chlieb|pes|mak|dom#V slove chlieb je dvojhláska ie.",
"[sl-u2-019 dvojhlasky] Ktoré slovo obsahuje dvojhlásku ô?|stôl|sklo|krík|ryba#V slove stôl je dvojhláska ô.",
"[sl-u2-020 dvojhlasky] Ktoré slovo obsahuje dvojhlásku ia?|piatok|pes|kvet|les#V slove piatok je dvojhláska ia.",
"[sl-u2-021 dvojhlasky] V ktorom riadku sú iba dvojhlásky?|ia, ie, iu, ô|a, e, i, o|á, é, í, ó|b, c, d, f#Dvojhlásky sú ia, ie, iu a ô.",
"[sl-u2-022 dvojhlasky] Koľko slabík má slovo „chlieb“?|1|2|3|4#Slovo chlieb má len jednu slabiku, aj keď obsahuje dvojhlásku.",
"[sl-u2-023 spoluhlasky] Ktoré z písmen š, k, g, h označuje mäkkú spoluhlásku?|š|k|g|h#Písmenom š zapisujeme mäkkú spoluhlásku. K, g a h sú tvrdé.",
"[sl-u2-024 spoluhlasky] Ktoré z písmen ť, t, d, n označuje mäkkú spoluhlásku?|ť|t|d|n#Písmenom ť zapisujeme mäkkú spoluhlásku. T, d a n sú tvrdé.",
"[sl-u2-025 spoluhlasky] Ktoré z písmen g, š, č, j označuje tvrdú spoluhlásku?|g|š|č|j#Písmenom g zapisujeme tvrdú spoluhlásku. Š, č a j sú mäkké.",
"[sl-u2-026 spoluhlasky] Ktoré z písmen ch, ž, c, ň označuje tvrdú spoluhlásku?|ch|ž|c|ň#Písmenom ch zapisujeme tvrdú spoluhlásku. Ž, c a ň sú mäkké.",
"[sl-u2-027 spoluhlasky] V ktorej skupine sú iba mäkké spoluhlásky?|č, š, ž|k, g, h|d, t, n|b, p, m#Mäkké spoluhlásky sú napríklad č, š a ž.",
"[sl-u2-028 spoluhlasky] V ktorej skupine sú iba tvrdé spoluhlásky?|h, ch, k, g, d, t, n, l|c, č, š, ž|b, m, p, r|a, e, i, o#Tvrdé spoluhlásky sú h, ch, k, g, d, t, n, l.",
"[sl-u2-029 spoluhlasky] Ktoré písmeno označuje obojakú spoluhlásku?|r|k|č|h#Spoluhláska r je obojaká. Píšeme po nej napríklad i v slove „rizoto“ a y v slove „ryba“.",
"[sl-u2-030 spoluhlasky] Po mäkkej spoluhláske píšeme:|i alebo í|y alebo ý|iba y|hocijaké písmeno#Po mäkkej spoluhláske píšeme i alebo í.",
"[sl-u2-031 iy] Doplň i, í, y alebo ý: ch_trý (šikovný)|chytrý|chitrý|chýtrý|chítrý#Po tvrdej spoluhláske ch píšeme y, preto je správne chytrý.",
"[sl-u2-032 iy] Doplň i, í, y alebo ý: k_vať hlavou|kývať|kívať|kyvať|kivať#Po tvrdej spoluhláske k píšeme ý, preto je správne kývať.",
"[sl-u2-033 iy] Doplň i, í, y alebo ý: h_dina (sliepky, kačice, husi)|hydina|hidina|hýdina|hídina#Po tvrdej spoluhláske h píšeme y, preto je správne hydina.",
"[sl-u2-034 iy] Doplň i, í, y alebo ý: č_slo|číslo|čýslo|čislo|čyslo#Po mäkkej spoluhláske č píšeme í, preto je správne číslo.",
"[sl-u2-035 iy] Doplň i, í, y alebo ý: š_ška (rastie na smreku)|šiška|šyška|šíška|šýška#Po mäkkej spoluhláske š píšeme i, preto je správne šiška.",
"[sl-u2-036 iy] Doplň i, í, y alebo ý: ž_hadlo (u včely)|žihadlo|žyhadlo|žíhadlo|žýhadlo#Po mäkkej spoluhláske ž píšeme i, preto je správne žihadlo.",
"[sl-u2-037 iy] Doplň i, í, y alebo ý: c_tiť vôňu|cítiť|cýtiť|citiť|cytiť#V slove cítiť píšeme po c písmeno í.",
"[sl-u2-038 iy] Ktorý zápis slova pre chalúpku alebo izbu je správny?|chyža|chiža|chýža|chíža#Po tvrdej spoluhláske ch píšeme y, preto je správny zápis chyža.",
"[sl-u2-039 iy] Ktorý zápis slova s významom „nie špinavý“ je správny?|čistý|čystý|čýstý|čysty#Po mäkkej spoluhláske č píšeme i, preto je správny zápis čistý.",
"[sl-u2-040 iy] Prečo píšeme ý v slove „kývajú“?|po tvrdej spoluhláske k|po mäkkej spoluhláske|lebo slovo je krátke|náhodou#V slove kývajú je ý, lebo pred ním je tvrdá spoluhláska k.",
"[sl-u2-041 slabiky] Koľko slabík má slovo „škola“?|2|1|3|4#Slovo škola rozdelíme na ško-la, to sú dve slabiky.",
"[sl-u2-042 slabiky] Koľko slabík má slovo „jahoda“?|3|2|4|1#Slovo jahoda rozdelíme na ja-ho-da, to sú tri slabiky.",
"[sl-u2-043 slabiky] Koľko slabík má slovo „strom“?|1|2|3|4#Slovo strom má len jednu slabiku.",
"[sl-u2-044 slabiky] Koľko slabík má slovo „učiteľ“?|3|2|4|1#Slovo učiteľ rozdelíme na u-či-teľ, to sú tri slabiky.",
"[sl-u2-045 slabiky] Ako správne rozdelíme slovo „jahoda“ na slabiky?|ja-ho-da|jah-oda|jaho-da|ja-hoda#Slovo jahoda delíme na slabiky ja-ho-da.",
"[sl-u2-046 slabiky] Ktoré slovo má dve slabiky?|pero|strom|jahoda|učiteľka#Slovo pero má dve slabiky: pe-ro.",
"[sl-u2-047 slabiky] Keď sa slovo na konci riadka nezmestí, delíme ho:|na slabiky|kdekoľvek medzi písmenami|po každom písmene|nikdy ho nedelíme#Keď sa slovo na konci riadka nezmestí, delíme ho na slabiky.",
"[sl-u2-048 slabiky] Koľko slabík má slovo „stôl“?|1|2|3|4#Slovo stôl má jednu slabiku, lebo dvojhlásku ô vyslovíme v jednej slabike.",
"[sl-u2-049 vety] Urči druh vety: „Dnes svieti slnko.“|oznamovacia|opytovacia|rozkazovacia#Veta „Dnes svieti slnko.“ niečo oznamuje, preto je oznamovacia.",
"[sl-u2-050 vety] Urči druh vety: „Ideš do školy?“|opytovacia|oznamovacia|rozkazovacia#Veta „Ideš do školy?“ sa pýta, preto je opytovacia.",
"[sl-u2-051 vety] Urči druh vety: „Umy si ruky!“|rozkazovacia|opytovacia|oznamovacia#Veta „Umy si ruky!“ niekoho vyzýva, preto je rozkazovacia.",
"[sl-u2-052 vety] Aké znamienko patrí na koniec oznamovacej vety?|.|?|!#Oznamovacia veta sa končí bodkou.",
"[sl-u2-053 vety] Aké znamienko patrí na koniec jasnej rozkazovacej vety?|!|.|?#Jasná rozkazovacia veta sa končí výkričníkom.",
"[sl-u2-054 vety] Ktorá veta je opytovacia?|Kde je moja čiapka?|Čiapka je na stole.|Daj mi čiapku!#Veta „Kde je moja čiapka?“ sa pýta, preto je opytovacia.",
"[sl-u2-055 vety] Ktorá veta je rozkazovacia?|Zober si bundu!|Mám bundu.|Máš bundu?#Veta „Zober si bundu!“ niekoho vyzýva, preto je rozkazovacia.",
"[sl-u2-056 vety] Ktorá veta je oznamovacia?|Pes spí v búde.|Spí pes v búde?|Ľahni si!#Veta „Pes spí v búde.“ niečo oznamuje, preto je oznamovacia.",
"[sl-u2-057 velke] Ktoré slovo píšeme s veľkým začiatočným písmenom?|Bratislava|mesto|ulica|rieka#Názov mesta Bratislava píšeme s veľkým začiatočným písmenom.",
"[sl-u2-058 vyznam] Ktoré slovo má opačný význam ako „horúci“?|studený|teplý|sladký|rýchly#Opak slova horúci je studený.",
"[sl-u2-059 vyznam] Ktoré slovo sa rýmuje so slovom „rak“?|mak|pes|kniha|auto#Slovo mak sa rýmuje so slovom rak, lebo sa končí rovnako.",
"[sl-u2-060 vyznam] Ktoré slovo má opačný význam ako „veselý“?|smutný|šťastný|rýchly|tichý#Opak slova veselý je smutný.",
"[doplnpismeno:2] Doplň i, í alebo y: d_ňa (veľké zelené ovocie s červenou dužinou)|y|i|í#Po tvrdej spoluhláske d píšeme y: dyňa.",
"[doplnpismeno:2] Doplň i, í alebo y: ch_tať loptu|y|i|í#Po tvrdej spoluhláske ch píšeme y: chytať.",
"[doplnpismeno:2] Doplň i, y alebo ý: c_trón|i|y|ý#Po mäkkej spoluhláske c píšeme i: citrón.",
"[chyba:2] Ktoré slovo je napísané zle?|Pes má dlhí chvost.|dlhí#Chvost je jeden, preto píšeme dlhý, na konci s ý.",
"[chyba:2] Ktoré slovo je napísané zle?|Na lúke skáče malí zajac.|malí#Zajac je jeden, preto píšeme malý, na konci s ý.",
"[chyba:2] Ktoré slovo je napísané zle?|Na strome spieva čýžik.|čýžik#Po mäkkej spoluhláske č píšeme í: čížik.",
"[poskladaj:2] Poskladaj vetu.|Jarka/kreslí/farebný/obrázok.|Jarka kreslí farebný obrázok.#Kto? Jarka. Čo robí? Kreslí. Čo kreslí? Farebný obrázok.",
"[poskladaj:2] Poskladaj vetu.|V/lese/rastú/huby.|V lese rastú huby.#Veta začína veľkým písmenom V a končí bodkou za slovom huby.",
"[poskladaj:2] Poskladaj vetu.|Dedko/si/číta/noviny.|Dedko si číta noviny.#Kto? Dedko. Čo robí? Číta si noviny.",
"[antonyma:2] Ktoré slovo znamená opak slova „teplý“?|studený|horúci|mokrý|sladký#Teplý a studený sú protiklady. Horúci je ešte teplejší.",
"[antonyma:2] Ktoré slovo znamená opak slova „deň“?|noc|ráno|večer|týždeň#Deň a noc sú protiklady.",
"[antonyma:2] Ktoré slovo má podobný význam ako slovo „kamarát“?|priateľ|sused|brat|učiteľ#Kamarát a priateľ znamenajú takmer to isté.",
"[nepatri:2] Ktoré slovo sem nepatrí?|kladivo|pondelok|streda|piatok#Pondelok, streda a piatok sú dni v týždni. Kladivo je nástroj.",
"[nepatri:2] Ktoré slovo sem nepatrí?|mrkva|jeseň|zima|leto#Jeseň, zima a leto sú ročné obdobia. Mrkva je zelenina.",
"[nepatri:2] Ktoré slovo sem nepatrí?|skáče|lopta|bábika|kocka#Lopta, bábika a kocka sú hračky. Skáče je činnosť.",
"[text:2] Adam má sestru Zuzku. Zuzka má šesť rokov a Adam osem. Kto je starší?|Adam|Zuzka|sú rovnako starí#Osem je viac ako šesť, preto je starší Adam.",
"[text:2] V sobotu prší. Deti sa hrajú doma a skladajú puzzle. Prečo sú deti doma?|lebo prší|lebo je nedeľa|lebo sú choré#V prvej vete sa píše, že prší.",
"[text:2] Babka zasadila v záhrade mrkvu a hrášok. Dedko zasadil zemiaky. Čo zasadil dedko?|zemiaky|mrkvu|hrášok#V druhej vete sa píše, že dedko zasadil zemiaky.",
"[tvary:2] Doplň: jedna kniha, tri …|knihy|knihu|knihe#Jedna kniha, tri knihy.",
"[tvary:2] Doplň: jeden kôň, dva …|kone|koňa|koni#Jeden kôň, dva kone.",
"[tvary:2] Ako znie jednotné číslo slova „deti“?|dieťa|detí|deťom#Jedno dieťa, veľa detí.",
"[slabiky:2] Rozdeľ slovo na slabiky.|malina|ma-li-na#Slovo malina má tri slabiky: ma-li-na.",
"[slabiky:2] Rozdeľ slovo na slabiky.|zelenina|ze-le-ni-na#Slovo zelenina má štyri slabiky: ze-le-ni-na.",
"[slabiky:2] Rozdeľ slovo na slabiky.|lokomotíva|lo-ko-mo-tí-va#Slovo lokomotíva má päť slabík: lo-ko-mo-tí-va.",
"[interpunkcia:2] Ktorá veta je napísaná správne?|Kde je moja taška?|Kde je moja taška.|kde je moja taška?#Veta začína veľkým písmenom. Na konci otázky píšeme otáznik.",
"[interpunkcia:2] Aké znamienko patrí na koniec vety „Zajtra pôjdeme k babke“?|.|?|,#Veta niečo oznamuje, preto na jej konci je bodka.",
"[interpunkcia:2] Aké znamienko patrí na koniec vety „Ako sa voláš“?|?|.|!#Veta sa pýta, preto na jej konci je otáznik."
],
u1: [ /* Učiteľ – vloz_do_hry.py */
"[sl-u1-001 abeceda] Ktorým písmenom sa začína slovo „mama“?|m|p|s|l#Slovo mama sa začína písmenom m.",
"[sl-u1-002 abeceda] Ktorým písmenom sa začína slovo „pes“?|p|k|n|t#Slovo pes sa začína písmenom p.",
"[sl-u1-003 abeceda] Ktorým písmenom sa začína slovo „lopta“?|l|d|b|r#Slovo lopta sa začína písmenom l.",
"[sl-u1-004 abeceda] Akým písmenom sa končí slovo les?|s|b|a|o#Slovo les sa končí písmenom s.",
"[sl-u1-005 abeceda] Akým písmenom sa začína slovo „auto“?|a|u|t|o#Slovo auto sa začína písmenom a.",
"[sl-u1-006 slabiky] Ktoré z týchto písmen označuje samohlásku?|e|b|s|t#Písmenom e zapisujeme krátku samohlásku.",
"[sl-u1-007 slabiky] Ktorú samohlásku počuješ na začiatku slova „ihla“?|i|d|l|p#Na začiatku slova „ihla“ počujeme samohlásku i.",
"[sl-u1-008 spoluhlasky] Ktoré z týchto písmen označuje spoluhlásku?|k|a|e|u#Písmenom k zapisujeme spoluhlásku, ktorú počuješ na začiatku slova „koleso“.",
"[sl-u1-009 spoluhlasky] Ktorým písmenom zapisujeme spoluhlásku?|n|o|i|á#Písmenom n zapisujeme spoluhlásku, ktorú počuješ na začiatku slova „nos“.",
"[sl-u1-010 citanie] Ako ideme pri čítaní po riadku?|zľava doprava|sprava doľava|odzadu na stred#Pri čítaní ideme po riadku zľava doprava.",
"[sl-u1-011 slabiky] Koľko hlások má slovo „nos“?|3|2|4|1#V slove nos počuješ tri hlásky: n, o a s.",
"[sl-u1-012 slabiky] Koľko hlások má slovo „mak“?|3|2|4#V slove mak počuješ tri hlásky: m, a a k.",
"[sl-u1-013 slabiky] Koľko slabík má slovo „kolo“?|2|1|3|4#Slovo kolo rozdelíme na ko-lo, to sú dve slabiky.",
"[sl-u1-014 slabiky] Koľko slabík má slovo „auto“?|2|1|3#Slovo auto rozdelíme na au-to, to sú dve slabiky.",
"[sl-u1-015 slabiky] Koľko slabík má slovo „mäso“?|2|1|3#Slovo mäso rozdelíme na mä-so, to sú dve slabiky.",
"[sl-u1-016 slabiky] Koľko slabík má slovo „dom“?|1|2|3#Slovo dom má len jednu slabiku.",
"[sl-u1-017 slabiky] Koľko slabík má slovo „banán“?|2|3|4#Slovo banán rozdelíme na ba-nán, to sú dve slabiky.",
"[sl-u1-018 vety] Koľko slov má veta „Pes beží“?|2|1|3|4#Vo vete „Pes beží.“ sú dve slová: Pes a beží.",
"[sl-u1-019 vety] Koľko slov má veta „Mama má mak“?|3|2|4#Vo vete „Mama má mak.“ sú tri slová.",
"[sl-u1-020 abeceda] Ktorá možnosť pomenúva budovu?|dom|m|t#Slovo „dom“ pomenúva budovu.",
"[sl-u1-021 abeceda] Kde je iba jedno písmeno?|t|les|pes#Písmeno t nie je slovo, je to len jedno písmeno.",
"[sl-u1-022 abeceda] Ktoré slovo sa začína na „k“ ako kvet?|kolo|mama|auto|les#Slovo kolo sa začína na k, tak ako kvet.",
"[sl-u1-023 vety] Čím sa začína veta?|veľkým písmenom|malým písmenom|čiarkou#Vetu vždy začíname veľkým písmenom.",
"[sl-u1-024 vety] Ktorá veta je napísaná správne?|Pes spí.|pes spí.|pes Spí#Veta „Pes spí.“ sa začína veľkým písmenom a končí bodkou.",
"[sl-u1-025 vety] Aké znamienko patrí na koniec oznámenia „Ide mama“?|.|?|!#Veta „Ide mama“ niečo oznamuje, preto na koniec dáme bodku.",
"[sl-u1-026 vety] Aké znamienko patrí na koniec otázky „Kde je pes“?|?|.|!#Veta „Kde je pes“ sa pýta, preto na koniec dáme otáznik.",
"[sl-u1-027 vety] Ktoré znamienko na konci slova „Pozri“ vyjadrí dôraznú výzvu?|!|.|?#Dôraznú výzvu „Pozri!“ ukončíme výkričníkom.",
"[sl-u1-028 vety] Táto veta niečo oznamuje: „Prší.“ Čo to je?|oznámenie|otázka|výzva#Veta „Prší.“ niečo oznamuje, je to oznámenie.",
"[sl-u1-029 vety] Táto veta sa pýta: „Kde je mama?“ Čo to je?|otázka|oznámenie|výzva#Veta „Kde je mama?“ sa pýta, je to otázka.",
"[sl-u1-030 vety] Táto veta niekoho vyzýva: „Poď sem!“ Čo to je?|výzva|otázka|oznámenie#Veta „Poď sem!“ niekoho vyzýva, je to výzva.",
"[sl-u1-031 citanie] Ktoré slovo patrí k obrázku domu?|dom|les|pes#K obrázku domu patrí napísané slovo dom.",
"[sl-u1-032 citanie] Ktoré slovo patrí k obrázku psa?|pes|mak|nos#K obrázku psa patrí napísané slovo pes.",
"[sl-u1-033 citanie] Ktoré slovo patrí k obrázku lesa?|les|lak|sok#K obrázku lesa patrí napísané slovo les.",
"[sl-u1-034 citanie] Ktoré slovo patrí k obrázku slnka?|slnko|slama|sova#K obrázku slnka patrí napísané slovo slnko.",
"[sl-u1-035 citanie] Veta: Pes spí. Čo pes robí?|spí|beží|je#Vo vete „Pes spí.“ sa dozvieš, že pes spí.",
"[sl-u1-036 citanie] Veta: Ema má loptu. Čo má Ema?|loptu|knihu|auto#Vo vete „Ema má loptu.“ sa dozvieš, že Ema má loptu.",
"[sl-u1-037 citanie] Ktoré slovo je „mama“?|mama|máta|rama#Správne napísané slovo je mama.",
"[sl-u1-038 citanie] Ktorý nápis patrí k obrázku koňa?|kôň|kosa|kos#K obrázku koňa patrí nápis kôň.",
"[sl-u1-039 diakritika] Ktoré písmeno má dĺžeň?|á|a|o#Písmeno á má dĺžeň, čiarku nad písmenom.",
"[sl-u1-040 diakritika] Ktoré slovo má dĺžeň?|bábika|pes|dom#V slove bábika má písmeno á dĺžeň.",
"[sl-u1-041 diakritika] V ktorom slove počuješ dlhú samohlásku?|sýty|pes|les#V slove sýty počuješ dlhé ý.",
"[sl-u1-042 diakritika] Ktoré písmeno má mäkčeň?|ň|n|m#Písmeno ň má mäkčeň, malú značku nad písmenom.",
"[sl-u1-043 diakritika] Ktoré slovo má mäkčeň?|žaba|kosa|kolo#V slove žaba má písmeno ž mäkčeň.",
"[sl-u1-044 diakritika] Ktoré slovo je napísané správne?|mám|mam|maam#Správne píšeme mám s dĺžňom, lebo počujeme dlhé á.",
"[sl-u1-045 vyznam] Aký je opak slova „smutný“?|veselý|unavený|tichý#Opak slova smutný je veselý.",
"[sl-u1-046 vyznam] Aký je opak slova „otvorený“?|zatvorený|veľký|nový#Opak slova otvorený je zatvorený.",
"[sl-u1-047 vyznam] Aký je opak slova „čistý“?|špinavý|biely|mokrý#Opak slova čistý je špinavý.",
"[sl-u1-048 vyznam] Ktoré slovo sa rýmuje so slovom „dom“?|strom|les|auto#Slovo strom sa rýmuje so slovom dom, lebo sa končí rovnako.",
"[sl-u1-049 vyznam] Ktoré slovo sa rýmuje so slovom „kvet“?|svet|kolo|mama#Slovo svet sa rýmuje so slovom kvet, lebo sa končí rovnako.",
"[sl-u1-050 vyznam] Ktoré slová patria k sebe?|topánka a noha|topánka a ucho|topánka a nos#Topánka a noha patria k sebe, lebo topánku si obúvame na nohu.",
"[sl-u1-051 vyznam] Ako sa volá mláďa mačky?|mačiatko|šteňa|teľa#Mláďa mačky je mačiatko.",
"[sl-u1-052 vyznam] Ako zmenšene povieme slovo „dom“?|domček|domovník|dvere#Dom zmenšene povieme domček.",
"[sl-u1-053 komunikacia] Čo povieš, keď dostaneš darček?|Ďakujem.|Nie.|Zmizni.#Keď dostaneš darček, slušne povieš „Ďakujem.“",
"[sl-u1-054 komunikacia] Čo povieš, keď niekomu nechtiac stúpiš na nohu?|Prepáč.|Ďakujem.|Dobrú chuť.#Keď niekomu nechtiac ublížiš, povieš „Prepáč.“",
"[sl-u1-055 komunikacia] Ako pozdravíš ráno učiteľku?|Dobré ráno.|Dobrú noc.|Dovidenia.#Ráno učiteľku pozdravíš slovami „Dobré ráno.“",
"[sl-u1-056 komunikacia] Ako slušne požiadaš o pastelku?|Prosím, požičaj mi pastelku.|Daj!|Ja chcem.#Slušná prosba sa začína slovom prosím, napríklad „Prosím, požičaj mi pastelku.“",
"[sl-u1-057 citanie] Veta: Pes spí. Ktorý obrázok k nej patrí?|spiaci pes|bežiaci kôň|lietajúci vták#K vete „Pes spí.“ patrí obrázok spiaceho psa.",
"[sl-u1-058 citanie] Na obrázku je dieťa v pláštenke. Čo asi príde v príbehu?|dážď|sneh v lete|stan v izbe#Dieťa v pláštenke naznačuje, že v príbehu príde dážď.",
"[sl-u1-059 citanie] Čo na stránke je kresba, nie písaný text?|obrázok stromu|veta Pes beží.|slovo mama#Obrázok stromu je kresba, nie písaný text.",
"[sl-u1-060 citanie] Ako sa asi skončí: Je zima. Padá …|sneh|lístie v lete|piesok z mora#Vetu „Je zima. Padá …“ doplníme slovom sneh.",
"[doplnpismeno:1] Doplň chýbajúce písmeno: ko_a (zviera, ktoré dáva mlieko)|z|s|r#Koza dáva mlieko. Píšeme k-o-z-a.",
"[doplnpismeno:1] Doplň chýbajúce písmeno: _lnko (svieti na oblohe)|s|z|c#Slnko sa začína písmenom s: s-l-n-k-o.",
"[doplnpismeno:1] Doplň písmeno s mäkčeňom: ma_ka (zvieratko, ktoré mňauká)|č|c|š#Mačka mňauká. Píšeme m-a-č-k-a, s mäkčeňom na č.",
"[poskladaj:1] Poskladaj vetu.|Ocko/číta/noviny.|Ocko číta noviny.#Najprv povieme, kto niečo robí, potom čo robí: Ocko číta noviny.",
"[poskladaj:1] Poskladaj vetu.|Mačka/pije/mlieko.|Mačka pije mlieko.#Veta začína veľkým písmenom a na konci má bodku.",
"[poskladaj:1] Poskladaj vetu.|Vonku/svieti/slnko.|Vonku svieti slnko.#Veta začína veľkým písmenom a na konci má bodku.",
"[nepatri:1] Ktoré slovo sem nepatrí?|ruža|jablko|hruška|slivka#Jablko, hruška a slivka sú ovocie. Ruža je kvet.",
"[nepatri:1] Ktoré slovo sem nepatrí?|lyžica|modrá|červená|žltá#Modrá, červená a žltá sú farby. Lyžica je vec.",
"[nepatri:1] Ktoré slovo sem nepatrí?|autobus|krava|ovca|sliepka#Krava, ovca a sliepka sú zvieratá. Autobus je dopravný prostriedok.",
"[text:1] Tomáš má psa. Pes sa volá Bobík. Ako sa volá pes?|Bobík|Tomáš|Mica#V druhej vete sa píše: Pes sa volá Bobík.",
"[text:1] Je ráno. Lucia si oblečie bundu a ide do školy. Kam ide Lucia?|do školy|do obchodu|na ihrisko#V druhej vete sa píše, že Lucia ide do školy.",
"[text:1] Na stole je koláč. Babka ho upiekla pre Petra. Kto upiekol koláč?|babka|Peter|mama#V druhej vete sa píše, že koláč upiekla babka.",
"[tvary:1] Doplň: jedna ruka, dve …|ruky|ruke|rukou#Jedna ruka, dve ruky.",
"[tvary:1] Doplň: jeden strom, dva …|stromy|stromu|stromom#Jeden strom, dva stromy.",
"[tvary:1] Doplň: jedno auto, dve …|autá|auto|autom#Jedno auto, dve autá.",
"[slabiky:1] Rozdeľ slovo na slabiky.|koruna|ko-ru-na#Slovo koruna má tri slabiky: ko-ru-na.",
"[slabiky:1] Rozdeľ slovo na slabiky.|raketa|ra-ke-ta#Slovo raketa má tri slabiky: ra-ke-ta.",
"[slabiky:1] Rozdeľ slovo na slabiky.|papuča|pa-pu-ča#Slovo papuča má tri slabiky: pa-pu-ča.",
"[interpunkcia:1] Aké znamienko patrí na koniec vety „Mám nové topánky“?|.|?|,#Veta niečo oznamuje, preto na jej konci je bodka.",
"[interpunkcia:1] Aké znamienko patrí na koniec vety „Kedy príde ocko“?|?|.|,#Veta sa pýta, preto na jej konci je otáznik.",
"[interpunkcia:1] Aké znamienko patrí na koniec vety „Hurá, máme prázdniny“?|!|?|,#Veta vyjadruje radosť, preto na jej konci je výkričník."
],
g12: [
"[sl-g12-001 slabiky] Ktoré písmeno označuje samohlásku?|a|b|k|m",
"[sl-g12-002 slabiky] Ktoré písmeno označuje samohlásku?|o|t|s|p",
"[sl-g12-003 slabiky] Ktoré písmeno označuje samohlásku?|u|v|r|n",
"[sl-g12-004 slabiky] Koľko slabík má slovo „mama“?|2|1|3|4#ma-ma",
"[sl-g12-005 slabiky] Koľko slabík má slovo „lopata“?|3|2|4|1#lo-pa-ta",
"[sl-g12-006 slabiky] Koľko slabík má slovo „pes“?|1|2|3#Slovo „pes“ má jednu slabiku.",
"[sl-g12-007 iy] Doplň i alebo y: ch_ba (omyl)|chyba|chiba#Po tvrdej spoluhláske ch píšeme y.",
"[sl-g12-008 iy] Doplň i alebo y: k_tica (kvetov)|kytica|kitica#Po tvrdej spoluhláske k píšeme y.",
"[sl-g12-009 iy] Doplň í alebo ý: h_bať sa|hýbať sa|híbať sa#Po tvrdej spoluhláske h píšeme y/ý.",
"[sl-g12-010 iy] Doplň i alebo y: c_buľa|cibuľa|cybuľa#Po mäkkej spoluhláske c píšeme i.",
"[sl-g12-011 iy] Doplň í alebo ý: č_tanka|čítanka|čýtanka#Po mäkkej spoluhláske č píšeme i/í.",
"[sl-g12-012 iy] Doplň i alebo y: ž_rafa|žirafa|žyrafa#Po mäkkej spoluhláske ž píšeme i.",
"[sl-g12-013 iy] Doplň í alebo ý: š_pka (plod šípovej ruže)|šípka|šýpka#Po mäkkej spoluhláske š píšeme i/í.",
"[sl-g12-014 iy] Doplň i alebo y: k_slý (citrón)|kyslý|kislý#Po tvrdej spoluhláske k píšeme y.",
"[sl-g12-015 spoluhlasky] Ktoré písmeno označuje mäkkú spoluhlásku?|č|k|h|d",
"[sl-g12-016 spoluhlasky] Ktoré písmeno označuje mäkkú spoluhlásku?|ž|g|ch|n",
"[sl-g12-017 spoluhlasky] Ktoré písmeno označuje tvrdú spoluhlásku?|h|č|ž|c",
"[sl-g12-018 spoluhlasky] Ktoré písmeno označuje tvrdú spoluhlásku?|k|š|j|ť",
"[sl-g12-019 velke] Ktoré slovo píšeme s veľkým začiatočným písmenom?|Peter|pes|stôl|kniha#Mená ľudí píšeme s veľkým písmenom.",
"[sl-g12-020 velke] Ktoré slovo píšeme s veľkým začiatočným písmenom?|Slovensko|krajina|hora|rieka#Názvy štátov píšeme s veľkým písmenom.",
"[sl-g12-021 vety] Akým písmenom začíname každú vetu?|veľkým písmenom|malým písmenom|hocijakým písmenom",
"[sl-g12-022 vety] Ktoré znamienko patrí na koniec opytovacej vety?|?|.|!",
"[sl-g12-023 vety] Urči druh vety: „Kde bývaš?“|opytovacia|oznamovacia|rozkazovacia",
"[sl-g12-024 vety] Urči druh vety: „Zatvor dvere!“|rozkazovacia|opytovacia|oznamovacia",
"[sl-g12-025 vety] Urči druh vety: „Vonku prší.“|oznamovacia|opytovacia|rozkazovacia",
"[sl-g12-026 abeceda] Ktoré písmeno nasleduje v abecede hneď po písmene „b“?|c|d|a|e",
"[sl-g12-027 abeceda] Ktoré písmeno nasleduje v abecede hneď po písmene „k“?|l|m|j|o",
"[sl-g12-028 diakritika] Ktorá samohláska je dlhá?|á|a|e|o",
"[sl-g12-029 diakritika] Ktoré slovo má dlhú samohlásku?|vták|pes|mak|les",
"[sl-g12-030 vyznam] Ktoré slovo má opačný význam ako „veľký“?|malý|vysoký|pekný",
"[sl-g12-031 vyznam] Ktoré slovo má opačný význam ako „deň“?|noc|ráno|svetlo",
"[sl-g12-032 vyznam] Ktoré slovo sa rýmuje so slovom „mačka“?|hračka|pes|stôl",
"[sl-g12-033 dvojhlasky] Ktoré slovo obsahuje dvojhlásku?|kôň|pes|mak|dom#Dvojhlásky sú ia, ie, iu, ô.",
"[sl-g12-034 iy] T:Doplň i alebo y: k_slá kapusta|y#Po tvrdej spoluhláske k píšeme y: kyslá.",
"[sl-g12-035 iy] T:Doplň i alebo y: c_trón|i#Po mäkkej spoluhláske c píšeme i: citrón.",
"[sl-g12-036 iy] T:Doplň i alebo y: ch_tať loptu|y#Po tvrdej spoluhláske ch píšeme y: chytať."
],
g34: [
"[sl-g34-001 vybrane] Ktoré slovo je napísané správne?|ryba|riba#Ryba je vybrané slovo po r.",
"[sl-g34-002 vybrane] Ktoré slovo je napísané správne?|syr|sir#Syr je vybrané slovo po s.",
"[sl-g34-003 vybrane] Ktoré slovo je napísané správne?|mydlo|midlo#Mydlo je vybrané slovo po m.",
"[sl-g34-004 vybrane] Ktoré slovo je napísané správne?|jazyk|jazik#Jazyk je vybrané slovo po z.",
"[sl-g34-005 vybrane] Ktoré slovo je napísané správne?|dobytok|dobitok#Dobytok je vybrané slovo po b.",
"[sl-g34-006 vybrane] Ktoré slovo je napísané správne?|kobyla|kobila#Kobyla je vybrané slovo po b.",
"[sl-g34-007 vybrane] Ktoré slovo je napísané správne?|myš|miš#Myš je vybrané slovo po m.",
"[sl-g34-008 vybrane] Ktoré slovo je napísané správne?|sýkorka|síkorka#Sýkorka je vybrané slovo po s.",
"[sl-g34-009 vybrane] Ktoré slovo je napísané správne?|vydra|vidra#Vydra je vybrané slovo po v.",
"[sl-g34-010 vybrane] Ktoré slovo je napísané správne?|pýcha|pícha#Pýcha je vybrané slovo po p.",
"[sl-g34-011 vybrane] Ktoré slovo je napísané správne?|rýchly|ríchly#Rýchly je vybrané slovo po r.",
"[sl-g34-012 vybrane] Ktoré slovo je napísané správne?|syn|sin#Syn je vybrané slovo po s.",
"[sl-g34-013 vybrane] Doplň: Chcem b_ť lekárom.|byť|biť#„Byť“ (existovať) je vybrané slovo, „biť“ znamená udierať.",
"[sl-g34-014 vybrane] Doplň: M_ sme kamaráti.|My|Mi#„My“ znamená my všetci (1. pád množného čísla), „mi“ znamená „mne“.",
"[sl-g34-015 vybrane] Doplň: Daj m_ knihu.|mi|my#„Mi“ znamená „mne“.",
"[sl-g34-016 vybrane] Doplň: Strom je v_soký.|vysoký|visoký#Vysoký je vybrané slovo po v.",
"[sl-g34-017 vybrane] Doplň: Na lúke rastie b_lina.|bylina|bilina#Bylina je vybrané slovo po b.",
"[sl-g34-018 vybrane] Ktoré slovo je vybrané slovo?|myš|miska|písať",
"[sl-g34-019 druhy] Aký slovný druh je slovo „stôl“?|podstatné meno|prídavné meno|sloveso",
"[sl-g34-020 druhy] Aký slovný druh je slovo „zelený“?|prídavné meno|podstatné meno|sloveso",
"[sl-g34-021 druhy] Aký slovný druh je slovo „skáče“?|sloveso|podstatné meno|prídavné meno",
"[sl-g34-022 druhy] Aký slovný druh je slovo „my“?|zámeno|podstatné meno|číslovka",
"[sl-g34-023 druhy] Aký slovný druh je slovo „sedem“?|číslovka|zámeno|prídavné meno",
"[sl-g34-024 druhy] Ktoré slovo je podstatné meno?|mačka|rýchly|spí|ona",
"[sl-g34-025 druhy] Ktoré slovo je sloveso?|kreslí|farebný|obraz|on",
"[sl-g34-026 velke] Ktoré slovo je vlastné meno?|Dunaj|rieka|voda|breh#Názvy riek sú vlastné mená.",
"[sl-g34-027 velke] Ktoré slovo píšeme s veľkým začiatočným písmenom?|Tatry|hory|vrch|dolina",
"[sl-g34-028 vyznam] Ktoré slovo má opačný význam ako „rýchly“?|pomalý|bystrý|veselý",
"[sl-g34-029 vyznam] Ktoré slovo má podobný význam ako „veselý“?|radostný|smutný|tichý",
"[sl-g34-030 slabiky] Koľko slabík má slovo „čokoláda“?|4|3|5#čo-ko-lá-da",
"[sl-g34-031 rod] Aký rod má podstatné meno „kniha“?|ženský|mužský|stredný#tá kniha",
"[sl-g34-032 rod] Aký rod má podstatné meno „mesto“?|stredný|ženský|mužský#to mesto",
"[sl-g34-033 rod] Aký rod má podstatné meno „strom“?|mužský|ženský|stredný#ten strom",
"[sl-g34-034 vybrane] T:Doplň i alebo y: r_ža (jedlo)|y#Ryža je vybrané slovo po r.",
"[sl-g34-035 vybrane] T:Doplň i alebo y: s_peme piesok|y#Sypať je vybrané slovo po s.",
"[sl-g34-036 vybrane] T:Doplň i alebo y: v_dra (zviera)|y#Vydra je vybrané slovo po v.",
"[sl-g34-037 vybrane] T:Doplň i alebo y: m_ska na polievku|i#Miska nie je vybrané slovo, preto píšeme i.",
"[doplnpismeno:3] Doplň i, í alebo y: Potok je veľmi b_strý.|y|i|í#Bystrý je vybrané slovo po b, preto píšeme y.",
"[doplnpismeno:3] Doplň i, í alebo y: Mačka sa m_je labkou.|y|i|í#Myť (sa) je vybrané slovo po m, preto píšeme myje.",
"[doplnpismeno:3] Doplň i, y alebo ý: Na hodine sa učíme cudzí jaz_k.|y|i|ý#Jazyk je vybrané slovo po z, preto píšeme y.",
"[chyba:3] Ktoré slovo je napísané zle?|Na jar sme videli prvého motíľa.|motíľa#Motýľ je vybrané slovo po m, píšeme motýľa.",
"[chyba:3] Ktoré slovo je napísané zle?|Starý mlinár mlel múku.|mlinár#Mlynár je príbuzné slovo k vybranému slovu mlyn, preto píšeme y.",
"[chyba:3] Ktoré slovo je napísané zle?|Dedko vipil celý pohár mlieka.|vipil#Predpona vy- sa píše s y: vypil.",
"[poskladaj:3] Poskladaj vetu.|Včera/sme/boli/v/zoo.|Včera sme boli v zoo.#Veta začína slovom Včera a končí bodkou za slovom zoo.",
"[poskladaj:3] Poskladaj vetu.|Mama/upiekla/na/oslavu/tortu.|Mama upiekla na oslavu tortu.;Mama na oslavu upiekla tortu.#Kto? Mama. Čo urobila? Upiekla tortu na oslavu.",
"[poskladaj:3] Poskladaj vetu.|Peter/sa/teší/na/prázdniny.|Peter sa teší na prázdniny.#Kto? Peter. Na čo sa teší? Na prázdniny.",
"[antonyma:3] Ktoré slovo znamená opak slova „lacný“?|drahý|nový|pekný|malý#Lacný a drahý sú protiklady.",
"[antonyma:3] Ktoré slovo znamená opak slova „pravda“?|lož|otázka|rozprávka|odpoveď#Pravda a lož sú protiklady.",
"[antonyma:3] Ktoré slovo má podobný význam ako slovo „hovoriť“?|rozprávať|počúvať|mlčať|písať#Hovoriť a rozprávať znamenajú takmer to isté.",
"[nepatri:3] Ktoré slovo sem nepatrí?|pekný|beží|spieva|píše#Beží, spieva a píše sú slovesá. Pekný je prídavné meno.",
"[nepatri:3] Ktoré slovo sem nepatrí?|veselo|pes|stôl|kniha#Pes, stôl a kniha sú podstatné mená. Veselo nie je podstatné meno.",
"[nepatri:3] Ktoré slovo nie je vybrané ani príbuzné slovo po b?|bicykel|bylina|kobyla|byt#Bylina, kobyla a byt sú vybrané alebo príbuzné slová. Bicykel je cudzie slovo s i.",
"[text:3] Marek chcel ísť na ihrisko. Najprv si však musel urobiť domácu úlohu. Potom si zobral loptu a odišiel. Čo urobil Marek najskôr?|domácu úlohu|zobral si loptu|išiel na ihrisko#Slovo najprv ukazuje, že domácu úlohu urobil ako prvú.",
"[text:3] Do triedy chodí 24 detí. Dve z nich dnes pre chorobu chýbajú. Koľko detí je dnes v triede?|22|24|26#24 mínus 2 je 22.",
"[text:3] Jazvec spí cez deň v nore. Potravu hľadá v noci. Kedy jazvec hľadá potravu?|v noci|ráno|na obed|cez deň#V druhej vete sa píše, že potravu hľadá v noci.",
"[tvary:3] Doplň správny tvar: Vidím dvoch …|chlapcov|chlapci|chlapcami#Správne je: Vidím dvoch chlapcov.",
"[tvary:3] Aký rod má podstatné meno „ihrisko“?|stredný|mužský|ženský#Hovoríme to ihrisko, preto je stredného rodu.",
"[tvary:3] Doplň: Ja čítam, my …|čítame|čítajú|čítate#Ja čítam, ty čítaš, my čítame.",
"[slabiky:3] Rozdeľ slovo na slabiky.|motýľ|mo-týľ#Slovo motýľ má dve slabiky: mo-týľ.",
"[slabiky:3] Rozdeľ slovo na slabiky.|l/ie/n/k/a|lien-ka#Slovo lienka má dve slabiky: lien-ka. Dvojhláska ie patrí do jednej slabiky.",
"[slabiky:3] Rozdeľ slovo na slabiky.|pomaranč|po-ma-ranč#Slovo pomaranč má tri slabiky: po-ma-ranč.",
"[interpunkcia:3] Kam patrí čiarka? „Kúpili sme jablká hrušky a slivky.“|za slovo jablká|za slovo hrušky|za slovo slivky#Pri vymenúvaní dávame čiarku, ale pred spojkou „a“ ju nepíšeme.",
"[interpunkcia:3] Ktorá veta je napísaná správne?|Na výlet si zober čiapku, šál a rukavice.|Na výlet si zober čiapku šál, a rukavice.|Na výlet si zober, čiapku šál a rukavice.#Čiarka oddeľuje vymenované veci. Pred spojkou a čiarka nie je.",
"[interpunkcia:3] Aké znamienko patrí na koniec vety „Aký krásny deň“?|!|?|,#Veta vyjadruje obdiv, preto na jej konci je výkričník.",
"[doplnpismeno:4] Doplň i, í alebo y: Pes celú noc v_l na mesiac.|y|i|í#Vyť je vybrané slovo po v, preto píšeme vyl.",
"[doplnpismeno:4] Doplň i, í alebo ý: Deti sa sp_tali na cestu.|ý|í|i#Pýtať sa je vybrané slovo po p, preto píšeme spýtali.",
"[doplnpismeno:4] Doplň i, í alebo y: Kačky plávajú na r_bníku.|y|i|í#Rybník je príbuzné slovo k vybranému slovu ryba, preto píšeme y.",
"[chyba:4] Ktoré slovo je napísané zle?|Mama kúpila na trhu čerstvé riby.|riby#Ryba je vybrané slovo po r, preto píšeme ryby.",
"[chyba:4] Ktoré slovo je napísané zle?|Zlatá medaila bola pre celú triedu veľkou píchou.|píchou#Pýcha je vybrané slovo po p, preto píšeme pýchou.",
"[chyba:4] Ktoré slovo je napísané zle?|Po kúpaní sme si sušili mokré vlasi.|vlasi#Jeden vlas, veľa vlasov. V množnom čísle píšeme vlasy, rovnako ako stromy či hrady.",
"[poskladaj:4] Poskladaj vetu.|Keď/prší,/zostaneme/doma.|Keď prší, zostaneme doma.#Čiarka za slovom prší oddeľuje dve časti súvetia.",
"[poskladaj:4] Poskladaj vetu.|Náš/pes/každé/ráno/šteká.|Náš pes každé ráno šteká.#Kto? Náš pes. Kedy? Každé ráno. Čo robí? Šteká.",
"[poskladaj:4] Poskladaj vetu.|Žiaci/išli/s/pani/učiteľkou/do/múzea.|Žiaci išli s pani učiteľkou do múzea.;Žiaci s pani učiteľkou išli do múzea.#Kto? Žiaci. S kým? S pani učiteľkou. Kam? Do múzea.",
"[antonyma:4] Ktoré slovo znamená opak slova „odvážny“?|bojazlivý|silný|múdry|rýchly#Odvážny a bojazlivý sú protiklady.",
"[antonyma:4] Ktoré slovo znamená opak slova „začiatok“?|koniec|stred|polovica|cesta#Začiatok a koniec sú protiklady.",
"[antonyma:4] Ktoré slovo má podobný význam ako slovo „šikovný“?|zručný|lenivý|pomalý|hlučný#Šikovný a zručný znamenajú takmer to isté.",
"[nepatri:4] Ktoré slovo sem nepatrí?|ja|pod|nad|pri#Pod, nad a pri sú predložky. Ja je zámeno.",
"[nepatri:4] Ktoré podstatné meno nie je mužského rodu?|ulica|hrad|chlapec|stôl#Hovoríme ten hrad, ten chlapec, ten stôl, ale tá ulica.",
"[nepatri:4] Ktoré slovo nie je príbuzné so slovom „ryba“?|ryža|rybár|rybník|rybička#Rybár, rybník a rybička majú spoločný základ ryb-. Ryža je iné vybrané slovo.",
"[text:4] Kika chcela piecť palacinky. Mlieko mala, ale vajíčka jej chýbali. Požičala si ich od susedky. Čo si Kika požičala?|vajíčka|mlieko|múku|palacinky#Chýbali jej vajíčka, preto si ich požičala.",
"[text:4] Vlak mal odísť o 8:15. Meškal však desať minút. Kedy vlak odišiel?|o 8:25|o 8:05|o 8:15|o 8:10#8:15 a ešte desať minút je 8:25.",
"[text:4] Sova má veľké oči, a preto dobre vidí aj v tme. Cez deň väčšinou odpočíva. Prečo sova vidí v tme?|lebo má veľké oči|lebo cez deň odpočíva|lebo má silné krídla#V prvej vete sa píše, že vďaka veľkým očiam vidí aj v tme.",
"[tvary:4] Vo vete „Sme v škole.“ je slovo „škole“ v páde:|lokál|nominatív|akuzatív|datív#Pýtame sa: o kom, o čom, kde? V škole. To je lokál.",
"[tvary:4] Ktoré podstatné meno je v množnom čísle?|domy|dom|domu|domček#Domy označujú viac domov, sú v množnom čísle.",
"[tvary:4] Doplň správny tvar: Išli sme na výlet s …|kamarátmi|kamaráti|kamarátov#S kým? S kamarátmi.",
"[slabiky:4] Rozdeľ slovo na slabiky.|vŕba|vŕ-ba#Slabiku tvorí aj ŕ: vŕ-ba.",
"[slabiky:4] Rozdeľ slovo na slabiky.|kŕdeľ|kŕ-deľ#Slabiku tvorí aj ŕ: kŕ-deľ.",
"[slabiky:4] Rozdeľ slovo na slabiky.|kolotoč|ko-lo-toč#Slovo kolotoč má tri slabiky: ko-lo-toč.",
"[interpunkcia:4] Ktorá veta je napísaná správne?|Peter, poď sem!|Peter poď sem!|Peter poď, sem!#Oslovenie oddeľujeme čiarkou.",
"[interpunkcia:4] Ktorá veta je napísaná správne?|Mama povedala: „Večera je hotová.“|Mama povedala „Večera je hotová.“|Mama povedala: Večera je hotová.#Za uvádzacou vetou je dvojbodka a priama reč je v úvodzovkách.",
"[interpunkcia:4] Kam patrí čiarka? „Neprišiel lebo bol chorý.“|pred slovo lebo|za slovo lebo|za slovo bol#Pred spojkou lebo píšeme čiarku."
],
g56: [
"[sl-g56-001 pady] Koľko pádov má slovenčina?|6|7|5|4#V slovenčine sa učíš šesť pádov: nominatív, genitív, datív, akuzatív, lokál a inštrumentál.",
"[sl-g56-002 pady] Na ktoré otázky odpovedá 1. pád (nominatív)?|kto? čo?|koho? čoho?|komu? čomu?#Prvý pád (nominatív) zistíš otázkami kto? čo?",
"[sl-g56-003 pady] Na ktoré otázky odpovedá 3. pád (datív)?|komu? čomu?|kto? čo?|s kým? s čím?#Tretí pád (datív) zistíš otázkami komu? čomu?",
"[sl-g56-004 pady] Na ktoré otázky odpovedá 7. pád (inštrumentál)?|s kým? s čím?|o kom? o čom?|koho? čo?#Siedmy pád (inštrumentál) zistíš otázkami s kým? s čím?",
"[sl-g56-005 pady] V akom páde je „s kamarátom“?|7. pád (inštrumentál)|3. pád (datív)|6. pád (lokál)#Spojenie „s kamarátom“ odpovedá na otázku s kým, preto je v 7. páde.",
"[sl-g56-006 pady] V akom páde je „o škole“?|6. pád (lokál)|2. pád (genitív)|1. pád (nominatív)#Spojenie „o škole“ odpovedá na otázku o čom, preto je v 6. páde.",
"[sl-g56-007 pady] Podľa akého vzoru sa skloňuje slovo „učiteľ“?|chlap|hrdina|dub|stroj#Učiteľ je životné podstatné meno mužského rodu zakončené na spoluhlásku, preto sa skloňuje podľa vzoru chlap.",
"[sl-g56-008 pady] Podľa akého vzoru sa skloňuje slovo „turista“?|hrdina|chlap|žena|dub#Turista je životné podstatné meno mužského rodu zakončené na -a, preto sa skloňuje podľa vzoru hrdina.",
"[sl-g56-009 pady] Podľa akého vzoru sa skloňuje slovo „most“?|dub|stroj|chlap|kosť#Most je neživotné podstatné meno mužského rodu zakončené na tvrdú spoluhlásku, preto sa skloňuje podľa vzoru dub.",
"[sl-g56-010 pady] Podľa akého vzoru sa skloňuje slovo „počítač“?|stroj|dub|chlap|ulica#Počítač je neživotné podstatné meno mužského rodu zakončené na mäkkú spoluhlásku, preto sa skloňuje podľa vzoru stroj.",
"[sl-g56-011 pady] Podľa akého vzoru sa skloňuje slovo „kniha“?|žena|ulica|dlaň|kosť#Kniha je ženského rodu a končí sa na -a po tvrdej spoluhláske, preto sa skloňuje podľa vzoru žena.",
"[sl-g56-012 pady] Podľa akého vzoru sa skloňuje slovo „ruža“?|ulica|žena|kosť|dlaň#Ruža je ženského rodu a končí sa na -a po mäkkej spoluhláske, preto sa skloňuje podľa vzoru ulica.",
"[sl-g56-013 pady] Podľa akého vzoru sa skloňuje slovo „radosť“?|kosť|dlaň|žena|ulica#Podstatné mená ženského rodu zakončené na -osť sa skloňujú podľa vzoru kosť.",
"[sl-g56-014 pady] Podľa akého vzoru sa skloňuje slovo „jablko“?|mesto|srdce|vysvedčenie|dievča#Jablko je stredného rodu a končí sa na -o, preto sa skloňuje podľa vzoru mesto.",
"[sl-g56-015 pady] Podľa akého vzoru sa skloňuje slovo „námestie“?|vysvedčenie|mesto|srdce|dievča#Námestie je stredného rodu a končí sa na -ie, preto sa skloňuje podľa vzoru vysvedčenie.",
"[sl-g56-016 pady] Podľa akého vzoru sa skloňuje slovo „kura“?|dievča|mesto|srdce|žena#Kura je stredného rodu, označuje mláďa a v 2. páde má tvar „kuraťa“ ako „dievčaťa“, preto sa skloňuje podľa vzoru dievča.",
"[sl-g56-017 pady] Podľa akého vzoru sa skloňuje slovo „pole“?|srdce|mesto|vysvedčenie|dievča#Pole je stredného rodu a končí sa na -e, preto sa skloňuje podľa vzoru srdce.",
"[sl-g56-018 pady] Podľa akého vzoru sa skloňuje slovo „báseň“?|dlaň|kosť|žena|ulica#Báseň je ženského rodu, končí sa na mäkkú spoluhlásku a v 2. páde má tvar „básne“ ako „dlane“, preto sa skloňuje podľa vzoru dlaň.",
"[sl-g56-019 druhy] Aký slovný druh je slovo „rýchlo“?|príslovka|prídavné meno|sloveso#Na otázku „Ako?“ odpovedáme slovom „rýchlo“. Je to príslovka, ktorá bližšie určuje dej.",
"[sl-g56-020 druhy] Aký slovný druh je „na“ vo vete „Kniha je na stole.“?|predložka|spojka|príslovka",
"[sl-g56-021 druhy] Aký slovný druh je „a“ vo vete „Mama a otec spievajú.“?|spojka|predložka|častica",
"[sl-g56-022 druhy] Aký slovný druh je slovo „au“?|citoslovce|častica|príslovka#Slovo „au“ vyjadruje bolesť, preto je to citoslovce.",
"[sl-g56-023 druhy] Koľko slovných druhov má slovenčina?|10|8|12|6#Slovenčina má desať slovných druhov, päť ohybných a päť neohybných.",
"[sl-g56-024 druhy] Ktoré slovné druhy sú neohybné?|príslovky, predložky, spojky, častice, citoslovcia|podstatné mená a slovesá|prídavné mená a zámená#Neohybné slovné druhy sa neskloňujú ani nečasujú.",
"[sl-g56-025 druhy] V akom čase je sloveso „pôjdem“?|budúci čas|minulý čas|prítomný čas#Tvar „pôjdem“ vyjadruje dej, ktorý sa ešte len stane, preto je v budúcom čase.",
"[sl-g56-026 druhy] V akom čase je sloveso „písala“?|minulý čas|prítomný čas|budúci čas#Tvar „písala“ vyjadruje dej, ktorý sa už stal, preto je v minulom čase.",
"[sl-g56-027 druhy] V akej osobe a čísle je sloveso „píšeme“?|1. osoba množného čísla|3. osoba jednotného čísla|2. osoba množného čísla#Tvar „píšeme“ patrí k zámenu „my“, preto je v 1. osobe množného čísla.",
"[sl-g56-028 vyznam] Ktoré slovo má podobný význam ako „hovoriť“?|rozprávať|mlčať|počúvať#Hovoriť a rozprávať majú podobný význam, sú to synonymá.",
"[sl-g56-029 vyznam] Ktoré slovo má opačný význam ako „začiatok“?|koniec|štart|stred#Začiatok a koniec majú opačný význam, sú to antonymá.",
"[sl-g56-030 iy] Ktoré slovo je napísané správne?|výlet|vílet#Predponu vy-/vý- píšeme s y.",
"[sl-g56-031 vybrane] Ktoré slovo je napísané správne?|nazývať|nazívať#Nazývať je vybrané slovo po z.",
"[sl-g56-032 vybrane] Ktoré slovo je napísané správne?|umývať|umívať#Umývať je príbuzné s vybraným slovom myť.",
"[sl-g56-033 pady] T:Napíš slovo „mama“ v 3. páde jednotného čísla (komu?).|mame#Komu? mame.",
"[sl-g56-034 pady] T:Napíš slovo „brat“ v 2. páde jednotného čísla (koho?).|brata#Koho? brata.",
"[doplnpismeno:5] Doplň i, í alebo y: Deti sa v_bláznili v snehu.|y|i|í#Predpona vy- sa píše s y: vybláznili sa.",
"[doplnpismeno:5] Doplň ä, e alebo a: Na stole ležal m_kký chlieb.|ä|e|a#Mäkký sa píše s ä.",
"[doplnpismeno:5] Doplň i, y alebo ý: Dodržiavame starý rodinný zv_k.|y|i|ý#Zvyk je vybrané slovo po z, preto píšeme y.",
"[chyba:5] Ktoré slovo je napísané zle?|Cez prázdniny sme u babky pásli husy.|husy#Hus je ženského rodu a skloňuje sa podľa vzoru kosť, preto píšeme husi.",
"[chyba:5] Ktoré slovo je napísané zle?|Včera sme si pozreli film o dynosauroch.|dynosauroch#Dinosaurus je cudzie slovo, píšeme ho s i.",
"[chyba:5] Ktoré slovo je napísané zle?|Chlapci vonku hraly futbal.|hraly#V spisovnej slovenčine je minulý čas v množnom čísle vždy s i: hrali.",
"[poskladaj:5] Poskladaj vetu.|Hoci/pršalo,/išli/sme/na/výlet.|Hoci pršalo, išli sme na výlet.#Vedľajšia veta „Hoci pršalo“ stojí na začiatku a za ňou je čiarka.",
"[poskladaj:5] Poskladaj vetu.|Kniha,/ktorú/som/čítal,/bola/napínavá.|Kniha, ktorú som čítal, bola napínavá.#Vedľajšia veta „ktorú som čítal“ je vložená medzi dve čiarky.",
"[poskladaj:5] Poskladaj vetu.|Na/lúke/kvitli/žlté/púpavy.|Na lúke kvitli žlté púpavy.#Kde? Na lúke. Čo kvitlo? Žlté púpavy.",
"[antonyma:5] Ktoré slovo je synonymum slova „smutný“?|zarmútený|veselý|hladný|zvedavý#Synonymá majú podobný význam: smutný a zarmútený.",
"[antonyma:5] Ktoré slovo je antonymum slova „pomaly“?|rýchlo|ticho|neskoro|opatrne#Antonymá majú opačný význam: pomaly a rýchlo.",
"[antonyma:5] Ktoré slovo je antonymum slova „priateľ“?|nepriateľ|kamarát|sused|spolužiak#Priateľ a nepriateľ majú opačný význam.",
"[nepatri:5] Ktoré slovo sem nepatrí?|rýchlo|rýchly|rýchla|rýchlemu#Rýchly, rýchla a rýchlemu sú prídavné mená. Rýchlo je príslovka.",
"[nepatri:5] Ktoré slovo sem nepatrí?|a|v|na|s#V, na a s sú predložky. A je spojka.",
"[nepatri:5] Ktoré slovo sem nepatrí?|kniha|nožnice|okuliare|dvere#Nožnice, okuliare a dvere sú pomnožné podstatné mená, majú len množné číslo.",
"[text:5] Lukáš sa pozrel z okna a videl, že ulica je biela. Zobral si sánky a zavolal kamarátom. Aké bolo asi počasie?|napadol sneh|bolo horúco|pršalo|fúkal teplý vietor#Biela ulica a sánky naznačujú, že napadol sneh.",
"[text:5] Prvý prišiel do cieľa Jano. Za ním dobehla Soňa a ako posledný Ivo. Kto skončil druhý?|Soňa|Jano|Ivo#Jano bol prvý, za ním Soňa, teda Soňa bola druhá.",
"[text:5] Včely zbierajú z kvetov nektár. V úli z neho vyrábajú med. Čo vyrábajú včely z nektáru?|med|peľ|mlieko|džem#V druhej vete sa píše, že z nektáru vyrábajú med.",
"[tvary:5] Aký je 2. stupeň prídavného mena „dobrý“?|lepší|dobrejší|najlepší#Dobrý, lepší, najlepší. Druhý stupeň je lepší.",
"[tvary:5] Vo vete „Dal som bratovi darček.“ je slovo „bratovi“ v páde:|datív|genitív|akuzatív|lokál#Pýtame sa: komu, čomu? Bratovi. To je datív.",
"[tvary:5] Doplň správny tvar slovesa: Včera sme … do kina.|išli|ideme|pôjdeme#Slovo včera ukazuje minulý čas: išli sme.",
"[interpunkcia:5] Kam patrí čiarka? „Myslím že vyhráme.“|za slovo „myslím“|za slovo „že“|za slovo „vyhráme“#V tejto vete píšeme čiarku pred spojkou „že“. Správny zápis je „Myslím, že vyhráme.“",
"[interpunkcia:5] Ktorá veta je napísaná správne?|„Kedy prídeš?“ spýtala sa mama.|„Kedy prídeš?“, spýtala sa mama.|„Kedy prídeš“ spýtala sa mama?#Otáznik patrí do úvodzoviek k priamej reči a za ním už čiarku nepíšeme.",
"[interpunkcia:5] Ktorá veta je napísaná správne?|Na výlet pôjde Eva, Ivan aj Juraj.|Na výlet pôjde Eva, Ivan, aj Juraj.|Na výlet, pôjde Eva Ivan aj Juraj.#Čiarka oddeľuje mená, ale pred spojkou aj ju nepíšeme.",
"[prislovie:5] Doplň príslovie: „Bez práce nie sú …“|koláče|peniaze|hračky|knihy#Bez práce nie sú koláče: bez námahy nič nezískaš.",
"[prislovie:5] Doplň príslovie: „Kto druhému jamu kope, …“|sám do nej padne|ten ju zasype|ten sa narobí|ten vyhrá#Kto chce druhému ublížiť, často ublíži sám sebe.",
"[prislovie:5] Doplň príslovie: „Lepší vrabec v hrsti ako …“|holub na streche|sokol na nebi|vrana na plote|orol na skale#Lepšie je mať istú malú vec ako len dúfať vo veľkú.",
"[doplnpismeno:6] Doplň i, í alebo y: Na kopcoch stoja staré hrad_.|y|i|í#Hrad sa skloňuje podľa vzoru dub, v množnom čísle hrady.",
"[doplnpismeno:6] Doplň i, í alebo y: Chlapc_ hrali futbal.|i|y|í#Chlapec sa skloňuje podľa vzoru chlap, v 1. páde množného čísla chlapci.",
"[doplnpismeno:6] Doplň i, í alebo y: Bratia sú dobrí športovc_.|i|y|í#Športovec sa skloňuje podľa vzoru chlap, v 1. páde množného čísla športovci.",
"[chyba:6] Ktoré slovo je v nesprávnom tvare?|Išli sme na výlet zo spolužiakmi.|zo#S kým? So spolužiakmi. Predložka zo sa spája s 2. pádom (odkiaľ).",
"[chyba:6] Ktoré slovo je napísané zle?|Na výlete sme navštívili spišský hrad.|spišský#Spišský hrad je vlastné meno, preto ho píšeme s veľkým S.",
"[chyba:6] Ktoré slovo je v nesprávnom tvare?|Susedia mali na dvore veľa koňov.|koňov#Po slove veľa píšeme 2. pád množného čísla: veľa koní.",
"[poskladaj:6] Poskladaj vetu.|Keby/som/mal/čas,/prišiel/by/som.|Keby som mal čas, prišiel by som.#Podmienka je vo vedľajšej vete a za ňou je čiarka.",
"[poskladaj:6] Poskladaj vetu.|Dom,/v/ktorom/bývame,/je/starý.|Dom, v ktorom bývame, je starý.#Vedľajšia veta „v ktorom bývame“ je vložená medzi dve čiarky.",
"[poskladaj:6] Poskladaj vetu.|Žiaci,/ktorí/sa/učili,/uspeli.|Žiaci, ktorí sa učili, uspeli.#Vedľajšia veta „ktorí sa učili“ je vložená medzi dve čiarky.",
"[antonyma:6] Ktoré slovo je synonymum slova „pozorovať“?|sledovať|počúvať|zabúdať|hľadať#Pozorovať a sledovať majú podobný význam.",
"[antonyma:6] Ktoré slovo je antonymum slova „výstup“ (na horu)?|zostup|vstup|nástup|príchod#Na horu vystupujeme a z hory zostupujeme.",
"[antonyma:6] Ktoré slovo je synonymum slova „odvaha“?|statočnosť|strach|únava|zlosť#Odvaha a statočnosť majú podobný význam.",
"[nepatri:6] Ktoré slovo sem nepatrí?|tretí|päť|sedem|dvanásť#Päť, sedem a dvanásť sú základné číslovky. Tretí je radová číslovka.",
"[nepatri:6] Ktoré slovo sem nepatrí?|tento|môj|tvoj|svoj#Môj, tvoj a svoj sú privlastňovacie zámená. Tento je ukazovacie zámeno.",
"[nepatri:6] Ktoré slovo sem nepatrí?|Tatry|Dunaj|Váh|Hron#Dunaj, Váh a Hron sú rieky. Tatry sú pohorie.",
"[text:6] Mária Terézia vládla v 18. storočí. Zaviedla povinnú školskú dochádzku. Čo zaviedla Mária Terézia?|povinnú školskú dochádzku|letné prázdniny|školské uniformy|písanie perom#V druhej vete sa píše, že zaviedla povinnú školskú dochádzku.",
"[text:6] Martin si šetril na bicykel. Mal už 80 eur a bicykel stál 120 eur. Koľko eur mu ešte chýbalo?|40|80|120|200#120 mínus 80 je 40.",
"[text:6] Hoci bol Tomáš unavený, dokončil úlohu. Až potom si ľahol. Ako sa Tomáš správal?|zodpovedne|lenivo|nahnevane|smutne#Aj napriek únave najprv dokončil prácu, to je zodpovedné správanie.",
"[tvary:6] Aký je rozkazovací spôsob slovesa „písať“ v 2. osobe jednotného čísla?|píš|píšeš|písal|písaj#Rozkazovací spôsob vyjadruje výzvu: Píš!",
"[tvary:6] Podľa ktorého vzoru sa skloňuje slovo „radosť“?|kosť|dlaň|ulica|žena#Radosť je ženského rodu a končí sa na -osť, preto vzor kosť.",
"[tvary:6] Ktorý tvar je v podmieňovacom spôsobe?|čítal by som|čítam|čítal som|čítaj#Podmieňovací spôsob tvoríme pomocou slova by.",
"[prislovie:6] Doplň príslovie: „Kto sa smeje naposledy, …“|ten sa smeje najlepšie|ten plače|ten vyhrá|ten mlčí#Kto sa smeje naposledy, ten sa smeje najlepšie: neraduj sa predčasne.",
"[prislovie:6] Doplň príslovie: „Opakovanie je matkou …“|múdrosti|šťastia|pokoja|zábavy#Opakovanie je matkou múdrosti: čo si zopakuješ, to si lepšie zapamätáš.",
"[prislovie:6] Čo znamená príslovie „Aký otec, taký syn“?|deti sa často podobajú na rodičov|syn musí poslúchať otca|otec je vždy starší|synovia sú lepší ako otcovia#Príslovie hovorí, že deti často preberajú vlastnosti rodičov."
],
g79: [
"[sl-g79-001 sklad] Čo je podmet?|vetný člen, o ktorom sa vo vete niečo hovorí|vetný člen, ktorý vyjadruje dej|rozvíjajúci vetný člen",
"[sl-g79-002 sklad] Ktoré slovo je podmet vo vete „Malý pes šteká.“?|pes|malý|šteká",
"[sl-g79-003 sklad] Čo je prísudok vo vete „Deti sa hrajú v parku.“?|hrajú sa|deti|v parku",
"[sl-g79-004 sklad] Aký vetný člen je „malý“ vo vete „Malý pes šteká.“?|prívlastok|predmet|podmet",
"[sl-g79-005 sklad] Aký vetný člen je „knihu“ vo vete „Čítam knihu.“?|predmet|prísudok|prívlastok",
"[sl-g79-006 sklad] Aký vetný člen je „ráno“ vo vete „Ráno vstávam.“?|príslovkové určenie času|predmet|podmet",
"[sl-g79-007 sklad] Ako sa volá spojenie podmetu a prísudku?|prisudzovací sklad|určovací sklad|priraďovací sklad",
"[sl-g79-008 sklad] Koľko jednoduchých viet má súvetie „Prišiel domov a sadol si.“?|2|1|3",
"[sl-g79-009 vety] Ktorá veta je napísaná správne?|Viem, že prídeš.|Viem že, prídeš.|Viem že prídeš,#Pred spojkou „že“ píšeme čiarku.",
"[sl-g79-010 vety] Ktorá veta je napísaná správne?|Prišiel, ale neostal.|Prišiel ale, neostal.|Prišiel ale neostal.#Pred spojkou „ale“ píšeme čiarku.",
"[sl-g79-011 frazeologia] Čo je frazeologizmus?|ustálené slovné spojenie s preneseným významom|nové cudzie slovo|skratka",
"[sl-g79-012 frazeologia] Čo znamená frazeologizmus „mať maslo na hlave“?|mať niečo na svedomí|byť hladný|byť šikovný",
"[sl-g79-013 frazeologia] Čo znamená frazeologizmus „hádzať hrach na stenu“?|robiť niečo zbytočne|variť obed|hrať sa",
"[sl-g79-014 tvorenie] Ktoré slovo vzniklo skladaním?|vodopád|učiteľ|domček#Vodopád = voda + padať.",
"[sl-g79-015 tvorenie] Ktoré slovo vzniklo odvodzovaním?|domček|vodopád|napr.#Domček vznikol z dom + prípona -ček.",
"[sl-g79-016 tvorenie] Ktoré slovo je skratka?|napr.|auto|vodopád",
"[sl-g79-017 sloh] Do ktorého jazykového štýlu patrí žiadosť?|administratívny|umelecký|hovorový",
"[sl-g79-018 sloh] Do ktorého jazykového štýlu patrí poviedka?|umelecký|administratívny|odborný",
"[sl-g79-019 vyznam] Čo je synonymum?|slovo s rovnakým alebo podobným významom|slovo s opačným významom|slovo s rovnakým znením, ale iným významom",
"[sl-g79-020 vyznam] Čo je homonymum?|slovo s rovnakým znením, ale iným významom|slovo s opačným významom|slovo s podobným významom",
"[sl-g79-021 sklad] Ktorá veta je súvetie?|Keď prší, zostanem doma.|Zostanem doma.|Dnes prší.",
"[sl-g79-022 sklad] Aká vedľajšia veta je v súvetí „Viem, že prídeš.“?|predmetová|podmetová|prívlastková#Pýtame sa: Viem čo? – že prídeš. Vedľajšia veta nahrádza predmet.",
"[sl-g79-023 velke] Ktorá veta je napísaná správne?|Bývam na Hlavnej ulici.|Bývam na hlavnej Ulici.|Bývam na Hlavnej Ulici.",
"[sl-g79-024 velke] Ktorý zápis je správny?|Slovenská republika|slovenská Republika|Slovenská Republika",
"[sl-g79-025 velke] Ktorý zápis názvu sviatku je správny?|Vianoce|vianoce|Vianóce",
"[sl-g79-026 spisovnost] Ktoré spojenie je správne?|desať chlapcov|desať chlapci|desiati chlapcov",
"[sl-g79-027 pady] Ktoré spojenie je správne?|s pánom učiteľom|so pánom učiteľom|z pánom učiteľom",
"[sl-g79-028 pady] Doplň predložku: „Idem ___ školy.“|zo|so|s#Odkiaľ? zo školy – predložka z/zo s 2. pádom.",
"[sl-g79-029 pady] Doplň predložku: „Vrátil sa ___ výletu.“|z|s|so#Odkiaľ? z výletu.",
"[sl-g79-030 pady] Doplň predložku: „Idem do kina ___ sestrou.“|so|zo|z#S kým? so sestrou – predložka s/so so 7. pádom.",
"[sl-g79-031 spisovnost] Čo je bohemizmus?|nespisovné slovo prevzaté z češtiny|slovo prevzaté z angličtiny|staré slovenské slovo",
"[sl-g79-032 spisovnost] Ktoré slovo je spisovné?|skoro|brzo|brzy#„Brzo“ je bohemizmus, spisovne „skoro“.",
"[sl-g79-033 spisovnost] Ktoré slovo je spisovné?|zbytočný|zbytečný|sbytočný#„Zbytečný“ je bohemizmus, spisovne „zbytočný“.",
"[chyba:7] Ktoré slovo je napísané zle?|Na exkurzii sme navštívili Slovenské národné múzeum v bratislave.|bratislave#Bratislava je názov mesta, preto ho píšeme s veľkým B.",
"[chyba:7] Ktoré slovo je napísané zle?|Súťaž vyhral spolužiak, ktorý trénoval celí rok.|celí#Prídavné meno celý sa skloňuje podľa vzoru pekný, preto celý rok.",
"[chyba:7] Ktoré slovo je v nesprávnom tvare?|Chlapci sa rozprávali o nových počítačových hier.|hier#O čom? O hrách. Predložka o sa tu spája s lokálom.",
"[antonyma:7] Ktoré slovo je synonymum slova „pravdepodobne“?|asi|určite|nikdy|isto#Pravdepodobne a asi vyjadrujú, že si niečím nie sme úplne istí.",
"[antonyma:7] Ktoré slovo je antonymum slova „optimista“?|pesimista|realista|egoista|turista#Optimista čaká dobré veci, pesimista zlé.",
"[antonyma:7] Ktoré slovo je synonymum slova „dôležitý“?|podstatný|zbytočný|malý|zábavný#Dôležitý a podstatný majú podobný význam.",
"[text:7] Dážďovky žijú v pôde. Svojimi chodbičkami ju prevzdušňujú a pomáhajú rozkladať odumreté listy. Preto ich záhradkári považujú za užitočné. Prečo sú dážďovky užitočné?|prevzdušňujú pôdu a rozkladajú listy|jedia škodcov|opeľujú kvety|odháňajú krty#V druhej vete sa píše, že prevzdušňujú pôdu a pomáhajú rozkladať listy.",
"[text:7] Samostatná Slovenská republika vznikla v roku 1993. Predtým bolo Slovensko súčasťou Československa. Čo platilo pred rokom 1993?|Slovensko bolo súčasťou Československa|Slovensko bolo samostatné|Slovensko bolo súčasťou Poľska#V druhej vete sa píše, že predtým bolo Slovensko súčasťou Československa.",
"[text:7] Ema sa celý týždeň pripravovala na súťaž. Keď vyhlásili výsledky, od radosti vyskočila. Ako dopadla súťaž pre Emu?|dobre, bola spokojná|zle, bola sklamaná|nezúčastnila sa|súťaž zrušili#Skok od radosti ukazuje, že bola s výsledkom spokojná.",
"[prislovie:7] Doplň príslovie: „Kto nič nerobí, …“|nič nepokazí|nič nezje|nič nemá|nič nevie#Kto nič nerobí, nič nepokazí: chyby robí len ten, kto pracuje.",
"[prislovie:7] Doplň príslovie: „Trpezlivosť ruže …“|prináša|pestuje|láme|kreslí#Trpezlivosť ruže prináša: kto vydrží, dočká sa odmeny.",
"[prislovie:7] Čo znamená príslovie „Kde sa dvaja bijú, tretí víťazí“?|zo sporu dvoch má úžitok niekto tretí|bitka je vždy zlá|traja sú viac ako dvaja|víťaz musí bojovať#Kým sa dvaja hádajú, výhodu získa niekto iný.",
"[chyba:8] Ktoré slovo je napísané zle?|Na stretnutí boli aj zástupcovia európskej únie.|európskej#Európska únia je vlastné meno, prvé slovo píšeme s veľkým E.",
"[chyba:8] Ktoré slovo je napísané zle?|Hoci sme mali málo času, stihli sme navštíviť všetkich príbuzných.|všetkich#Pýtame sa koho? čoho? Všetkých, s dlhým ý, rovnako ako pekných.",
"[chyba:8] Ktoré slovo je napísané zle?|Na koncerte vystúpil známi huslista.|známi#Huslista je jeden, je mužského rodu, preto známy (vzor pekný).",
"[antonyma:8] Ktoré slovo je antonymum slova „konkrétny“?|abstraktný|presný|skutočný|jasný#Konkrétny a abstraktný majú opačný význam.",
"[antonyma:8] Ktoré slovo je synonymum slova „zvláštny“?|čudný|obyčajný|bežný|nudný#Zvláštny a čudný majú podobný význam.",
"[antonyma:8] Ktoré slovo je antonymum slova „dobrovoľný“?|povinný|ochotný|platený|voľný#Dobrovoľné robíme, keď chceme. Povinné musíme.",
"[text:8] Fotosyntéza prebieha v zelených častiach rastlín. Rastlina pri nej za pomoci svetla vytvára z oxidu uhličitého a vody cukry a uvoľňuje kyslík. Čo rastlina pri fotosyntéze uvoľňuje?|kyslík|oxid uhličitý|dusík|vodík#V druhej vete sa píše, že rastlina uvoľňuje kyslík.",
"[text:8] Autor článku tvrdí, že mobil pred spaním zhoršuje spánok. Na podporu uvádza výsledky výskumu. V závere odporúča odložiť mobil hodinu pred spaním. Čo autor odporúča?|odložiť mobil hodinu pred spaním|kúpiť si nový mobil|spať s mobilom pri posteli|vôbec nespať#Odporúčanie je v poslednej vete.",
"[text:8] Hlavná postava poviedky celý deň mlčala. Večer napokon priznala, že rozbila vázu. Prečo asi celý deň mlčala?|mala výčitky svedomia|bola chorá|nevedela rozprávať|bola veľmi veselá#Priznanie večer ukazuje, že ju trápilo, čo urobila.",
"[prislovie:8] Doplň príslovie: „Komu sa nelení, tomu sa …“|zelení|stmieva|lení|ženie#Komu sa nelení, tomu sa zelení: kto je usilovný, tomu sa darí.",
"[prislovie:8] Doplň príslovie: „Vrana k vrane sadá, …“|rovný rovného si hľadá|sova k sove letí|každý sa jej bojí|vrabec sa nehnevá#Ľudia, ktorí sú si podobní, sa radi spájajú.",
"[prislovie:8] Čo znamená príslovie „Nehádž flintu do žita“?|nevzdávaj sa|nechoď do poľa|neplytvaj jedlom|nehádž veci#Hodiť flintu do žita znamená vzdať sa. Príslovie radí nevzdávať sa.",
"[chyba:9] Ktoré slovo je napísané zle?|Vo vlaku sme stretli skupinu turystov z Japonska.|turystov#Turista je cudzie slovo, píšeme ho s i: turistov.",
"[chyba:9] Ktoré slovo je napísané zle?|Úloha bola jednoduchšia, ako sme predpokladaly.|predpokladaly#Minulý čas v množnom čísle sa v spisovnej slovenčine píše vždy s i: predpokladali.",
"[chyba:9] Ktoré slovo je napísané zle?|Najvyšším vrchom Slovenska je Gerlachovsky štít.|Gerlachovsky#Prídavné meno sa skloňuje podľa vzoru pekný, preto Gerlachovský s dlhým ý.",
"[antonyma:9] Ktoré slovo je synonymum slova „eliminovať“?|odstrániť|pridať|zvýšiť|vytvoriť#Eliminovať znamená odstrániť.",
"[antonyma:9] Ktoré slovo je antonymum slova „subjektívny“?|objektívny|osobný|pravdivý|citový#Subjektívny vychádza z osobného pocitu, objektívny z faktov.",
"[antonyma:9] Ktoré slovo je synonymum slova „pominuteľný“?|dočasný|večný|trvalý|stály#Pominuteľný a dočasný znamenajú, že niečo netrvá dlho.",
"[text:9] Ľudovít Štúr v roku 1843 presadil spisovnú slovenčinu založenú na stredoslovenských nárečiach. Neskôr ju upravili Martin Hattala a Michal Miloslav Hodža. Na čom bola založená Štúrova spisovná slovenčina?|na stredoslovenských nárečiach|na západoslovenských nárečiach|na češtine|na latinčine#V prvej vete sa píše, že bola založená na stredoslovenských nárečiach.",
"[text:9] Inzerát: „Predám bicykel, takmer nepoužívaný, cena dohodou.“ Čo z inzerátu vyplýva?|cena nie je pevne stanovená|bicykel je zadarmo|bicykel je pokazený|bicykel je úplne nový#Cena dohodou znamená, že sa o nej dá dohodnúť.",
"[text:9] Básnik píše: „Jeseň maľuje lístie do zlata.“ Aký básnický prostriedok použil?|personifikáciu|prirovnanie|rečnícku otázku|zdrobneninu#Jeseň nemôže maľovať ako človek, preto ide o personifikáciu (zosobnenie).",
"[prislovie:9] Doplň príslovie: „Nie je všetko zlato, …“|čo sa blyští|čo je drahé|čo sa predáva|čo je ťažké#Nie všetko, čo vyzerá krásne, je aj cenné.",
"[prislovie:9] Čo znamená príslovie „Darovanému koňovi na zuby nepozeraj“?|dar nekritizuj|kone sú nebezpečné|daruj len zdravé zvieratá|zuby treba čistiť#Za dar poďakuj a nehľadaj na ňom chyby.",
"[prislovie:9] Doplň príslovie: „Ráno je múdrejšie …“|večera|obeda|noci|dňa#Ráno je múdrejšie večera: dôležité rozhodnutia je lepšie robiť po odpočinku."
],
},
anglictina: {
u2: [ /* Učiteľ – vloz_do_hry.py */
"[an-u2-001 pozdravy] Čo znamená „Good night“?|Dobrú noc|Dobré ráno|Ďakujem|Dovidenia#Pozdrav „Good night“ znamená „Dobrú noc“.",
"[an-u2-002 pozdravy] Čo znamená „Excuse me“?|S dovolením / prepáčte|Ďakujem|Dovidenia|Áno#Spojenie „Excuse me“ znamená „S dovolením / prepáčte“.",
"[an-u2-003 pozdravy] Čo znamená „Sorry“?|Prepáč|Prosím|Ďakujem|Áno#Slovo „Sorry“ znamená „Prepáč“.",
"[an-u2-004 pozdravy] Čo znamená „I’m fine“?|Mám sa dobre|Som smutný|Ďakujem|Dovidenia#Spojenie „I’m fine“ znamená „Mám sa dobre“.",
"[an-u2-005 pozdravy] Čo znamená „See you“?|Dovidenia / uvidíme sa|Ďakujem|Prepáč|Áno#Spojenie „See you“ znamená „Dovidenia / uvidíme sa“.",
"[an-u2-006 pozdravy] Ako sa po anglicky opýtaš „Ako sa máš?“|How are you?|What is your name?|How old are you?|Where are you?#Keď sa chceš opýtať „Ako sa máš?“, po anglicky povieš „How are you?“",
"[an-u2-007 cisla] Čo znamená „eleven“?|jedenásť|dvanásť|sedem|jeden#Slovo „eleven“ znamená „jedenásť“.",
"[an-u2-008 cisla] Čo znamená „twelve“?|dvanásť|dvadsať|dva|jedenásť#Slovo „twelve“ znamená „dvanásť“.",
"[an-u2-009 cisla] Čo znamená „fifteen“?|pätnásť|päť|päťdesiat|štrnásť#Slovo „fifteen“ znamená „pätnásť“.",
"[an-u2-010 cisla] Ako sa po anglicky povie „dvadsať“?|twenty|twelve|two|ten#Slovo „dvadsať“ sa po anglicky povie „twenty“.",
"[an-u2-011 cisla] Ako sa po anglicky povie „osem“?|eight|seven|nine|six#Slovo „osem“ sa po anglicky povie „eight“.",
"[an-u2-012 cisla] Čo znamená „six“?|šesť|sedem|šestnásť|tri#Slovo „six“ znamená „šesť“.",
"[an-u2-013 farby] Ako sa po anglicky povie „ružová“?|pink|red|brown|orange#Slovo „ružová“ sa po anglicky povie „pink“.",
"[an-u2-014 farby] Ako sa po anglicky povie „hnedá“?|brown|black|blue|pink#Slovo „hnedá“ sa po anglicky povie „brown“.",
"[an-u2-015 farby] Ako sa po anglicky povie „oranžová“?|orange|yellow|pink|brown#Slovo „oranžová“ sa po anglicky povie „orange“.",
"[an-u2-016 farby] Čo znamená „grey“?|sivá|zelená|biela|hnedá#Slovo „grey“ znamená „sivá“.",
"[an-u2-017 farby] Ako sa po anglicky povie „topánky“?|shoes|socks|shirt|hat#Slovo „topánky“ sa po anglicky povie „shoes“.",
"[an-u2-018 farby] Ako sa po anglicky povie „klobúk“?|hat|shoes|coat|dress#Slovo „klobúk“ sa po anglicky povie „hat“.",
"[an-u2-019 farby] Čo znamená „coat“?|kabát|šaty|nohavice|ponožky#Slovo „coat“ znamená „kabát“.",
"[an-u2-020 farby] Čo znamená „socks“?|ponožky|topánky|rukavice|šatka#Slovo „socks“ znamená „ponožky“.",
"[an-u2-021 rodina] Ako sa po anglicky povie „sestra“?|sister|brother|mother|friend#Slovo „sestra“ sa po anglicky povie „sister“.",
"[an-u2-022 rodina] Ako sa po anglicky povie „brat“?|brother|sister|father|boy#Slovo „brat“ sa po anglicky povie „brother“.",
"[an-u2-023 rodina] Čo znamená „grandmother“?|babička|dedko|mama|teta#Slovo „grandmother“ znamená „babička“.",
"[an-u2-024 rodina] Čo znamená „grandfather“?|dedko|babička|otec|ujo#Slovo „grandfather“ znamená „dedko“.",
"[an-u2-025 rodina] Ako sa po anglicky povie „kamarát“?|friend|brother|teacher|child#Slovo „kamarát“ sa po anglicky povie „friend“.",
"[an-u2-026 rodina] Čo znamená „family“?|rodina|škola|trieda|dom#Slovo „family“ znamená „rodina“.",
"[an-u2-027 skola] Ako sa po anglicky povie „ceruzka“?|pencil|pen|rubber|bag#Slovo „ceruzka“ sa po anglicky povie „pencil“.",
"[an-u2-028 skola] Ako sa po anglicky povie „pero“?|pen|pencil|book|ruler#Slovo „pero“ sa po anglicky povie „pen“.",
"[an-u2-029 skola] Čo znamená „bag“?|taška|stôl|lavica|dvere#Slovo „bag“ znamená „taška“.",
"[an-u2-030 skola] Čo znamená „teacher“?|učiteľ|žiak|riaditeľ|kamarát#Slovo „teacher“ znamená „učiteľ“.",
"[an-u2-031 skola] Ako sa po anglicky povie „žiak“?|pupil|teacher|school|book#Slovo „žiak“ sa po anglicky povie „pupil“.",
"[an-u2-032 skola] Čo znamená „desk“?|lavica|tabuľa|taška|dvere#Slovo „desk“ znamená „lavica“.",
"[an-u2-033 skola] Ako sa po anglicky povie „tabuľa“?|board|door|window|wall#Slovo „tabuľa“ sa po anglicky povie „board“.",
"[an-u2-034 skola] Čo znamená „school“?|škola|trieda|dom|obchod#Slovo „school“ znamená „škola“.",
"[an-u2-035 jedlo] Ako sa po anglicky povie „chlieb“?|bread|milk|cheese|water#Slovo „chlieb“ sa po anglicky povie „bread“.",
"[an-u2-036 jedlo] Ako sa po anglicky povie „mlieko“?|milk|water|juice|tea#Slovo „mlieko“ sa po anglicky povie „milk“.",
"[an-u2-037 jedlo] Čo znamená „banana“?|banán|jablko|hruška|pomaranč#Slovo „banana“ znamená „banán“.",
"[an-u2-038 jedlo] Čo znamená „water“?|voda|mlieko|džús|čaj#Slovo „water“ znamená „voda“.",
"[an-u2-039 jedlo] Ako sa po anglicky povie „syr“?|cheese|bread|egg|meat#Slovo „syr“ sa po anglicky povie „cheese“.",
"[an-u2-040 jedlo] Čo znamená „egg“?|vajíčko|syr|chlieb|múka#Slovo „egg“ znamená „vajíčko“.",
"[an-u2-041 jedlo] Ako sa po anglicky povie „mrkva“?|carrot|potato|tomato|apple#Slovo „mrkva“ sa po anglicky povie „carrot“.",
"[an-u2-042 jedlo] Čo znamená „cake“?|torta|chlieb|syr|polievka#Slovo „cake“ znamená „torta“.",
"[an-u2-043 telo_pokyny] Ako sa po anglicky povie „hlava“?|head|hand|hair|hat#Slovo „hlava“ sa po anglicky povie „head“.",
"[an-u2-044 telo_pokyny] Ako sa po anglicky povie „oko“?|eye|ear|nose|mouth#Slovo „oko“ sa po anglicky povie „eye“.",
"[an-u2-045 telo_pokyny] Čo znamená „leg“?|noha|ruka|hlava|chrbát#Slovo „leg“ znamená „noha“.",
"[an-u2-046 telo_pokyny] Ako sa po anglicky povie „nos“?|nose|mouth|ear|face#Slovo „nos“ sa po anglicky povie „nose“.",
"[an-u2-047 telo_pokyny] Čo znamená „mouth“?|ústa|nos|oko|zub#Slovo „mouth“ znamená „ústa“.",
"[an-u2-048 telo_pokyny] Ako sa po anglicky povie „ucho“?|ear|eye|hair|head#Slovo „ucho“ sa po anglicky povie „ear“.",
"[an-u2-049 zvierata] Ako sa po anglicky povie „králik“?|rabbit|mouse|duck|frog#Slovo „králik“ sa po anglicky povie „rabbit“.",
"[an-u2-050 zvierata] Ako sa po anglicky povie „prasa“?|pig|sheep|duck|goat#Slovo „prasa“ sa po anglicky povie „pig“.",
"[an-u2-051 zvierata] Čo znamená „sheep“?|ovca|koza|krava|kôň#Slovo „sheep“ znamená „ovca“.",
"[an-u2-052 zvierata] Čo znamená „frog“?|žaba|myš|kačica|ryba#Slovo „frog“ znamená „žaba“.",
"[an-u2-053 zvierata] Ako sa po anglicky povie „kačica“?|duck|hen|bird|goose#Slovo „kačica“ sa po anglicky povie „duck“.",
"[an-u2-054 zvierata] Čo znamená „mouse“?|myš|mačka|pes|vták#Slovo „mouse“ znamená „myš“.",
"[an-u2-055 domov] Ako sa po anglicky povie „kuchyňa“?|kitchen|bedroom|bathroom|garden#Slovo „kuchyňa“ sa po anglicky povie „kitchen“.",
"[an-u2-056 domov] Čo znamená „bedroom“?|spálňa|kuchyňa|kúpeľňa|záhrada#Slovo „bedroom“ znamená „spálňa“.",
"[an-u2-057 domov] Ako sa po anglicky povie „bicykel“?|bike|bus|train|boat#Slovo „bicykel“ sa po anglicky povie „bike“.",
"[an-u2-058 domov] Čo znamená „doll“?|bábika|lopta|kocka|medvedík#Slovo „doll“ znamená „bábika“.",
"[an-u2-059 domov] Ako sa po anglicky povie „skakať“?|jump|run|swim|sing#Slovo „skakať“ sa po anglicky povie „jump“.",
"[an-u2-060 domov] Čo znamená „swim“?|plávať|bežať|spievať|sedieť#Slovo „swim“ znamená „plávať“.",
"V obchode sa ťa opýtajú „Can I help you?“ Ako si slušne vypýtaš ceruzku?|I’d like a pencil, please.|I need a pencil yesterday.|Where is the pencil?#„I’d like …, please“ je zdvorilá prosba o vec.",
"Doplň anglickú vetu: „She ___ to school every day.“|walks|walk|walking#Pri she v prítomnom čase pridáme k slovesu -s.",
"Ben povie: „My kite is red.“ Akej farby je jeho šarkan?|červený|modrý|zelený#„My kite“ je „môj šarkan“ a „red“ znamená „červený“.",
"Chceš, aby kamarát zopakoval svoju vetu. Ako ho o to požiadaš?|Can you say that again, please?|Can I play too, please?|Can I use your pen, please?#„Say that again“ znamená „povedz to ešte raz“.",
"Doplň anglickú vetu: „There ___ two apples on the table.“|are|is|am#Pri množnom čísle „two apples“ použijeme are.",
"T:Napíš po anglicky „kniha“.|book#Book znamená „kniha“."
],
u1: [ /* Učiteľ – vloz_do_hry.py */
"[an-u1-001 pozdravy] Čo povieš po anglicky, keď prídeš do triedy?|Hello|Goodbye|Sorry#Keď prídeš do triedy, pozdravíš po anglicky slovom Hello.",
"[an-u1-002 pozdravy] Čo povieš po anglicky, keď odchádzaš?|Bye|Hello|Please#Keď odchádzaš, po anglicky sa rozlúčiš slovom Bye.",
"[an-u1-003 pozdravy] Čo znamená Please?|prosím|ďakujem|ahoj#Slovo Please znamená prosím.",
"[an-u1-004 pozdravy] Čo odpovieš na Thank you?|You're welcome|Goodbye|Sit down#Na „Thank you“ odpovieš „You're welcome“.",
"[an-u1-005 pozdravy] Čo znamená Yes?|áno|nie|prosím#Slovo Yes znamená áno.",
"[an-u1-006 pozdravy] Čo znamená No?|nie|áno|ahoj#Slovo No znamená nie.",
"[an-u1-007 pozdravy] Ako sa po anglicky popraje dobré ráno?|Good morning|Good night|Happy birthday#Dobré ráno sa po anglicky povie Good morning.",
"[an-u1-008 pozdravy] Čo znamená Happy birthday?|všetko najlepšie k narodeninám|dobrú chuť|dobrú noc#Happy birthday znamená všetko najlepšie k narodeninám.",
"[an-u1-009 farby] Akú farbu má pomaranč na obrázku? Po anglicky.|orange|blue|black#Pomaranč je oranžový, po anglicky orange.",
"[an-u1-010 farby] Ktoré anglické slovo patrí k červenému balónu?|red|green|blue#Červená je po anglicky red.",
"[an-u1-011 farby] Ktoré anglické slovo patrí k žltému slnku?|yellow|black|pink#Žltá je po anglicky yellow.",
"[an-u1-012 farby] What colour is it? Aká je to farba? Na obrázku je zelený list.|green|orange|grey#Zelená je po anglicky green.",
"[an-u1-013 cisla] Koľko je four?|4|3|5|6#Slovo four znamená číslo 4.",
"[an-u1-014 cisla] Koľko je six?|6|5|7|8#Slovo six znamená číslo 6.",
"[an-u1-015 cisla] Koľko je seven?|7|6|8|9#Slovo seven znamená číslo 7.",
"[an-u1-016 cisla] Koľko je eight?|8|7|9|10#Slovo eight znamená číslo 8.",
"[an-u1-017 cisla] Koľko je nine?|9|8|10|1#Slovo nine znamená číslo 9.",
"[an-u1-018 cisla] Koľko je zero?|0|1|10|2#Slovo zero znamená číslo 0.",
"[an-u1-019 cisla] Ktoré anglické slovo je číslo 1?|one|ten|nine#Číslo 1 je po anglicky one.",
"[an-u1-020 zvierata] Ktoré anglické slovo patrí k obrázku prasaťa?|pig|hen|duck#K obrázku prasaťa patrí anglické slovo pig.",
"[an-u1-021 zvierata] Ktoré anglické slovo patrí k obrázku sliepky?|hen|frog|bear#K obrázku sliepky patrí anglické slovo hen.",
"[an-u1-022 zvierata] Ktoré anglické slovo patrí k obrázku králika?|rabbit|mouse|sheep#K obrázku králika patrí anglické slovo rabbit.",
"[an-u1-023 zvierata] Ktoré anglické slovo patrí k obrázku myšky?|mouse|duck|pig#K obrázku myšky patrí anglické slovo mouse.",
"[an-u1-024 zvierata] Ktoré anglické slovo patrí k obrázku medveďa?|bear|hen|frog#K obrázku medveďa patrí anglické slovo bear.",
"[an-u1-025 zvierata] Ktoré anglické slovo patrí k obrázku žaby?|frog|sheep|rabbit#K obrázku žaby patrí anglické slovo frog.",
"[an-u1-026 zvierata] Ktoré anglické slovo patrí k obrázku ovce?|sheep|bear|mouse#K obrázku ovce patrí anglické slovo sheep.",
"[an-u1-027 zvierata] Ktoré anglické slovo patrí k obrázku kačice?|duck|hen|pig#K obrázku kačice patrí anglické slovo duck.",
"[an-u1-028 rodina] Čo znamená anglické slovo „sister“?|sestra|brat|babička#Anglické slovo „sister“ znamená „sestra“.",
"[an-u1-029 rodina] Čo znamená anglické slovo „brother“?|brat|sestra|mama#Anglické slovo „brother“ znamená „brat“.",
"[an-u1-030 rodina] Čo znamená anglické slovo „grandma“?|babička|dedko|mama#Anglické slovo „grandma“ znamená „babička“.",
"[an-u1-031 rodina] Čo znamená anglické slovo „grandpa“?|dedko|babička|otec#Anglické slovo „grandpa“ znamená „dedko“.",
"[an-u1-032 rodina] Čo znamená anglické slovo „baby“?|bábätko|pes|učiteľ#Anglické slovo „baby“ znamená „bábätko“.",
"[an-u1-033 domov] Ktoré anglické slovo patrí k obrázku domu?|house|car|book#K obrázku domu patrí anglické slovo house.",
"[an-u1-034 rodina] Ako sa po anglicky povie „rodina“?|family|school|friend#Rodina je po anglicky family.",
"[an-u1-035 skola] Ktoré anglické slovo patrí k obrázku ceruzky?|pencil|rubber|bag#K obrázku ceruzky patrí anglické slovo pencil.",
"[an-u1-036 skola] Ktoré anglické slovo patrí k obrázku tašky?|bag|pencil|ruler#K obrázku tašky patrí anglické slovo bag.",
"[an-u1-037 skola] Ktoré anglické slovo patrí k obrázku gumy na mazanie?|rubber|pencil|pen#K obrázku gumy na mazanie patrí anglické slovo rubber.",
"[an-u1-038 domov] Ktoré anglické slovo patrí k obrázku bábiky?|doll|ball|car#K obrázku bábiky patrí anglické slovo doll.",
"[an-u1-039 domov] Ktoré anglické slovo patrí k obrázku plyšového medvedíka?|teddy|doll|bag#K obrázku plyšového medvedíka patrí anglické slovo teddy.",
"[an-u1-040 skola] Ktoré anglické slovo patrí k obrázku školy?|school|house|park#K obrázku školy patrí anglické slovo school.",
"[an-u1-041 skola] Čo znamená anglické slovo „teacher“?|učiteľ alebo učiteľka|žiak|vodič#Anglické slovo „teacher“ znamená „učiteľ alebo učiteľka“.",
"[an-u1-042 jedlo] Ktoré anglické slovo patrí k obrázku banánu?|banana|milk|bread#K obrázku banánu patrí anglické slovo banana.",
"[an-u1-043 jedlo] Ktoré anglické slovo patrí k obrázku mlieka?|milk|water|juice#K obrázku mlieka patrí anglické slovo milk.",
"[an-u1-044 jedlo] Ktoré anglické slovo patrí k obrázku chleba?|bread|cake|egg#K obrázku chleba patrí anglické slovo bread.",
"[an-u1-045 jedlo] Ktoré anglické slovo patrí k obrázku vody?|water|milk|juice#K obrázku vody patrí anglické slovo water.",
"[an-u1-046 jedlo] Ktoré anglické slovo patrí k obrázku koláča?|cake|bread|cheese#K obrázku koláča patrí anglické slovo cake.",
"[an-u1-047 jedlo] Ktoré anglické slovo patrí k obrázku vajíčka?|egg|cheese|banana#K obrázku vajíčka patrí anglické slovo egg.",
"[an-u1-048 jedlo] Ktoré anglické slovo patrí k obrázku syra?|cheese|bread|milk#K obrázku syra patrí anglické slovo cheese.",
"[an-u1-049 telo_pokyny] Čo znamená anglické slovo „head“?|hlava|ruka|noha#Anglické slovo „head“ znamená „hlava“.",
"[an-u1-050 telo_pokyny] Čo znamená anglické slovo „eyes“?|oči|uši|ústa#Anglické slovo „eyes“ znamená „oči“.",
"[an-u1-051 telo_pokyny] Čo znamená anglické slovo „nose“?|nos|ústa|ucho#Anglické slovo „nose“ znamená „nos“.",
"[an-u1-052 telo_pokyny] Čo znamená anglické slovo „mouth“?|ústa|nos|oko#Anglické slovo „mouth“ znamená „ústa“.",
"[an-u1-053 telo_pokyny] Čo znamená Sit down?|sadni si|vstaň|pozeraj#Sit down znamená sadni si.",
"[an-u1-054 telo_pokyny] Čo znamená Stand up?|vstaň|sadni si|počúvaj#Stand up znamená vstaň.",
"[an-u1-055 telo_pokyny] Čo znamená Listen?|počúvaj|skákaj|spi#Slovo Listen znamená počúvaj.",
"Je ráno. Ako doplníš pozdrav „Good ___, Anna!“?|morning|night|bye#Pri rannom stretnutí povieme „Good morning“, teda „Dobré ráno“.",
"Učiteľ povie „Sit down, please.“ Čo urobíš?|sadnem si|postavím sa|zamávam#„Sit down“ znamená „sadni si“. „Please“ znamená „prosím“.",
"Ktoré slovo zdvorilo doplní prosbu: „___ open the door.“|Please|Thanks|Sorry#„Please“ znamená „prosím“ a robí prosbu zdvorilou.",
"Ktoré anglické slovo označuje farbu?|green|chair|bread#Green znamená zelenú farbu; chair je stolička a bread je chlieb.",
"Kamarát ti povie „Thank you.“ Čo mu odpovieš?|You’re welcome.|Good night.|I’m eight.#„You’re welcome“ je bežná odpoveď na poďakovanie.",
"T:Napíš po anglicky „mačka“.|cat#Cat znamená „mačka“."
],
g12: [
"[an-g12-001 zvierata] Ako sa po anglicky povie „pes“?|dog|cat|cow|bird",
"[an-g12-002 zvierata] Ako sa po anglicky povie „mačka“?|cat|dog|mouse|fish",
"[an-g12-003 farby] Ako sa po anglicky povie „červená“?|red|blue|green|yellow",
"[an-g12-004 farby] Ako sa po anglicky povie „modrá“?|blue|red|black|white",
"[an-g12-005 farby] Ako sa po anglicky povie „zelená“?|green|yellow|brown|pink",
"[an-g12-006 farby] Ako sa po anglicky povie „žltá“?|yellow|green|orange|grey",
"[an-g12-007 farby] Ako sa po anglicky povie „čierna“?|black|white|blue|red",
"[an-g12-008 farby] Ako sa po anglicky povie „biela“?|white|black|green|purple",
"[an-g12-009 cisla] Čo znamená „one“?|jeden|dva|tri|desať",
"[an-g12-010 cisla] Čo znamená „three“?|tri|dva|päť|osem",
"[an-g12-011 cisla] Čo znamená „five“?|päť|štyri|šesť|deväť",
"[an-g12-012 cisla] Čo znamená „ten“?|desať|dva|sedem|jedenásť",
"[an-g12-013 cisla] Čo znamená „two“?|dva|desať|tri|jeden",
"[an-g12-014 zvierata] Ako sa po anglicky povie „ryba“?|fish|frog|fox|bird",
"[an-g12-015 zvierata] Ako sa po anglicky povie „vták“?|bird|bear|bee|bat",
"[an-g12-016 zvierata] Ako sa po anglicky povie „krava“?|cow|horse|pig|sheep",
"[an-g12-017 zvierata] Ako sa po anglicky povie „kôň“?|horse|house|hen|goat",
"[an-g12-018 pozdravy] Čo znamená „Hello“?|Ahoj|Dovidenia|Ďakujem|Prosím",
"[an-g12-019 pozdravy] Čo znamená „Goodbye“?|Dovidenia|Ahoj|Dobrú noc|Prosím",
"[an-g12-020 pozdravy] Čo znamená „Thank you“?|Ďakujem|Prepáč|Prosím|Ahoj",
"[an-g12-021 jedlo] Čo znamená „apple“?|jablko|banán|hruška|slivka",
"[an-g12-022 domov] Čo znamená „house“?|dom|myš|strom|auto",
"[an-g12-023 slovicka] Čo znamená „sun“?|slnko|mesiac|hviezda|dážď",
"[an-g12-024 domov] Čo znamená „ball“?|lopta|bábika|kocka|auto",
"[an-g12-025 rodina] Čo znamená „mother“?|mama|otec|sestra|babka",
"[an-g12-026 rodina] Čo znamená „father“?|otec|brat|dedko|mama",
"[an-g12-027 slovicka] Čo znamená „car“?|auto|vlak|loď|bicykel",
"[an-g12-028 skola] Čo znamená „book“?|kniha|zošit|pero|stôl",
"[an-g12-029 slovicka] Čo znamená „tree“?|strom|kvet|tráva|les",
"[an-g12-030 zvierata] T:Napíš po anglicky „pes“.|dog",
"[an-g12-031 zvierata] T:Napíš po anglicky „mačka“.|cat",
"[an-g12-032 cisla] T:Napíš po anglicky číslo 4.|four"
],
g34: [
"[an-g34-001 gramatika] Doplň: I ___ a pupil.|am|is|are",
"[an-g34-002 gramatika] Doplň: She ___ my sister.|is|am|are",
"[an-g34-003 gramatika] Doplň: They ___ happy.|are|is|am",
"[an-g34-004 gramatika] Doplň: We ___ friends.|are|is|am",
"[an-g34-005 gramatika] Aké je množné číslo slova „cat“?|cats|cates|caties",
"[an-g34-006 gramatika] Aké je množné číslo slova „box“?|boxes|boxs|boxies",
"[an-g34-007 gramatika] Aké je množné číslo slova „child“?|children|childs|childes",
"[an-g34-008 gramatika] Aké je množné číslo slova „mouse“?|mice|mouses|mices",
"[an-g34-009 gramatika] Aké je množné číslo slova „man“?|men|mans|mens",
"[an-g34-010 rodina] Ako sa po anglicky povie „brat“?|brother|sister|father|uncle",
"[an-g34-011 rodina] Ako sa po anglicky povie „sestra“?|sister|brother|aunt|mother",
"[an-g34-012 rodina] Ako sa po anglicky povie „babka“?|grandmother|grandfather|aunt|daughter#Grandmother znamená babka alebo stará mama.",
"[an-g34-013 jedlo] Ako sa po anglicky povie „chlieb“?|bread|butter|milk|cheese#Bread znamená chlieb; butter je maslo.",
"[an-g34-014 jedlo] Ako sa po anglicky povie „mlieko“?|milk|water|juice|tea#Milk je mlieko; water, juice a tea sú nápoje, ale majú iný význam.",
"[an-g34-015 jedlo] Ako sa po anglicky povie „syr“?|cheese|cherry|chicken|bread#Cheese je syr; cherry znamená čerešňa a chicken kura.",
"[an-g34-016 slovicka] Ako sa po anglicky povie „pondelok“?|Monday|Sunday|Friday|Tuesday#Monday je pondelok; Sunday je nedeľa.",
"[an-g34-017 slovicka] Ako sa po anglicky povie „nedeľa“?|Sunday|Saturday|Monday|Thursday#Sunday je nedeľa; Saturday je sobota.",
"[an-g34-018 gramatika] Doplň: I ___ a dog.|have got|has got|am got#Po I používame have got; has got patrí k he, she alebo it.",
"[an-g34-019 gramatika] Doplň: He ___ a bike.|has got|have got|are got#Pri he používame has got; have got patrí k I, you, we alebo they.",
"[an-g34-020 gramatika] Doplň: ___ you like apples?|Do|Does|Are#Otázku v prítomnom čase tvoríme s Do pri you; Does patrí k he/she/it.",
"[an-g34-021 gramatika] Doplň: I can ___.|swim|swims|swimming#Po can nasleduje základný tvar slovesa bez -s a bez -ing.",
"[an-g34-022 protiklady] Ktoré slovo má opačný význam ako „big“?|small|tall|long|old#Small je opak big; tall opisuje výšku, nie veľkosť všeobecne.",
"[an-g34-023 protiklady] Ktoré slovo má opačný význam ako „hot“?|cold|warm|wet|new#Cold je opak hot; warm znamená teplý.",
"[an-g34-024 protiklady] Ktoré slovo má opačný význam ako „happy“?|sad|good|nice|funny#Sad je opak happy; good a nice znamenajú pozitívne vlastnosti.",
"[an-g34-025 domov] Čo znamená „kitchen“?|kuchyňa|spálňa|kúpeľňa|záhrada#Kitchen je miestnosť, v ktorej sa pripravuje jedlo.",
"[an-g34-026 skola] Čo znamená „school“?|škola|ulica|obchod|park#School je miesto, kam chodia žiaci na vyučovanie.",
"[an-g34-027 skola] Čo znamená „teacher“?|učiteľ|žiak|lekár|kuchár#Teacher je človek, ktorý učí žiakov.",
"[an-g34-028 cisla] Čo znamená „twelve“?|dvanásť|dvadsať|jedenásť|dva#Twelve je číslo 12; eleven je 11 a twenty je 20.",
"[an-g34-029 cisla] Koľko je „seven + three“?|ten|nine|eleven|eight#Seven plus three je ten: 7 + 3 = 10.",
"[an-g34-030 jedlo] T:Napíš po anglicky „mlieko“.|milk#Milk sa píše m-i-l-k a znamená mlieko.",
"[an-g34-031 farby] T:Napíš po anglicky „červená“.|red#Red znamená červená farba.",
"[an-g34-032 gramatika] T:Napíš množné číslo slova „book“.|books#Pri pravidelnom podstatnom mene pridáme -s: book → books.",
"Prečítaj: „Mia missed the bus. Dad drove her to school.“ Ako prišla Mia do školy?|autom|autobusom|pešo#„Missed the bus“ znamená, že jej autobus ušiel. „Dad drove her“ hovorí, že ju otec odviezol autom.",
"Ako si v kaviarni slušne vypýtaš vodu?|Could I have some water, please?|I want a water now.|Bring me water.#„Could I have …, please?“ je zdvorilá prosba.",
"Doplň: „They ___ playing football now.“|are|is|am#Pri they používame are.",
"Pri dverách visí oznam „Open Monday to Friday“. Kedy môže Sam prísť podľa oznamu?|v stredu|v sobotu|v nedeľu#„Monday to Friday“ znamená od pondelka do piatka. Streda patrí medzi tieto dni.",
"Kamarát sa ťa opýta „Would you like to play?“ Súhlasíš. Čo povieš?|Yes, I’d love to.|Sorry, I’m busy.|Maybe another day.#„Yes, I’d love to“ prijíma pozvanie.",
"T:Doplň: „Yesterday we ___ (visit) Grandma.“|visited#Pri pravidelnom slovese tvoríme minulý čas pridaním -ed."
],
g56: [
"[an-g56-001 gramatika] Doplň: She ___ to school every day.|goes|go|going",
"[an-g56-002 gramatika] Doplň: He ___ football on Sundays.|plays|play|playing",
"[an-g56-003 casy] Doplň: Look! The baby ___.|is sleeping|sleeps|sleep",
"[an-g56-004 casy] Doplň: I ___ TV now.|am watching|watch|watches",
"[an-g56-005 casy] Doplň: They ___ in London last year.|were|was|are",
"[an-g56-006 casy] Doplň: I ___ at home yesterday.|was|were|am",
"[an-g56-007 casy] Aký je minulý čas slovesa „go“?|went|goed|gone",
"[an-g56-008 casy] Aký je minulý čas slovesa „see“?|saw|seed|seen",
"[an-g56-009 casy] Aký je minulý čas slovesa „eat“?|ate|eated|eaten",
"[an-g56-010 casy] Aký je minulý čas slovesa „have“?|had|haved|has",
"[an-g56-011 casy] Aký je minulý čas slovesa „play“?|played|plaied|plaid",
"[an-g56-012 casy] Aký je minulý čas slovesa „buy“?|bought|buyed|brought#Minulý čas slovesa buy je nepravidelný tvar bought; buyed nie je správne.",
"[an-g56-013 gramatika] Doplň: ___ she like chocolate?|Does|Do|Is#Pri she v otázke použijeme Does; po Does zostáva sloveso like v základnom tvare.",
"[an-g56-014 gramatika] Doplň: We didn't ___ the film.|see|saw|seen#Po didn’t použijeme základný tvar see, nie minulý saw.",
"[an-g56-015 gramatika] Kniha leží na stole. Doplň: The book is ___ the table.|on|at|of#Predmet leží na povrchu stola, preto použijeme predložku on.",
"[an-g56-016 gramatika] Doplň: I was born ___ 2014.|in|on|at#Pri roku používame predložku in: in 2014.",
"[an-g56-017 gramatika] Doplň: My birthday is ___ Monday.|on|in|at#Pri dni v týždni používame on: on Monday.",
"[an-g56-018 gramatika] Doplň: The lesson starts ___ 8 o'clock.|at|on|in#Pri presnom čase používame at: at 8 o’clock.",
"[an-g56-019 slovicka] Ako sa po anglicky opýtaš: „Koľko to stojí?“|How much is it?|How many is it?|What is it cost?#How much sa pýtame na cenu alebo množstvo nepočítateľnej veci.",
"[an-g56-020 slovicka] Čo znamená veta: „Where do you live?“|Kde bývaš?|Kedy prídeš?|Ako sa máš?#Where do you live? znamená „Kde bývaš?“ Slovo where sa pýta na miesto.",
"[an-g56-021 slovicka] Čo znamená „often“?|často|nikdy|niekedy|vždy#Often znamená často; never je nikdy a sometimes je niekedy.",
"[an-g56-022 slovicka] Čo znamená „never“?|nikdy|vždy|často|zriedka#Never znamená nikdy, teda ani raz.",
"[an-g56-023 slovicka] Čo znamená „weather“?|počasie|voda|vietor|víkend#Weather znamená počasie, nie samotnú vodu ani vietor.",
"[an-g56-024 slovicka] Čo znamená „usually“?|zvyčajne|nikdy|teraz|včera#Usually znamená zvyčajne alebo obyčajne.",
"[an-g56-025 gramatika] Doplň: There ___ two cats in the garden.|are|is|be#Pri množnom čísle two cats použijeme are.",
"[an-g56-026 gramatika] Doplň: There ___ a cat on the sofa.|is|are|am#Pri jednej mačke použijeme is: There is a cat.",
"[an-g56-027 gramatika] Doplň: This is ___ apple.|an|a|many#Apple sa začína samohláskovým zvukom, preto pred ním použijeme an.",
"[an-g56-028 gramatika] Doplň: She has ___ new car.|a|an|many#New sa začína spoluhláskovým zvukom, preto použijeme a.",
"[an-g56-029 gramatika] Ktoré slovo je slovesom vo vete „I run to school“?|run|happy|table|blue#Vo vete „I run to school“ slovo run vyjadruje, čo robím: bežím.",
"[an-g56-030 gramatika] Peter o sebe používa he/him. Doplň: „Peter is here. ___ is here.“|he|she|it|they#Peter je mužské meno jednej osoby, preto ho nahradí zámeno he.",
"[an-g56-031 gramatika] Ktoré zámeno môže nahradiť „Anna and I“?|we|they|you|she#Anna and I znamená „Anna a ja“, teda we.",
"[an-g56-032 casy] T:Napíš minulý čas slovesa „go“.|went#Go má nepravidelný minulý tvar went.",
"[an-g56-033 casy] T:Napíš minulý čas slovesa „play“.|played#Play je pravidelné sloveso: minulý čas vznikne pridaním -ed.",
"[an-g56-034 casy] T:Doplň správny tvar (prítomný čas): She ___ (have) a cat.|has#Pri she v prítomnom čase má have tvar has.",
"Lena píše: „Bring your swimsuit. Meet me by the pool at four.“ Ktorú vec si máš priniesť?|plavky|korčule|tenisovú raketu#„Bring your swimsuit“ znamená „prines si plavky“. Druhá veta určuje miesto a čas stretnutia.",
"Tvoj vlak má meškanie. Chceš vedieť, ako dlho potrvá. Čo sa opýtaš?|How long is the delay?|Which platform is it?|How much is a ticket?#„How long“ sa pýta na trvanie. „Which platform“ je otázka na nástupište.",
"Doplň: „If it rains, we ___ inside.“|will stay|stayed|stays#V prvej podmienkovej vete použijeme vo výsledku will + sloveso.",
"Prečítaj: „Nora tried the puzzle twice. On her third try, she saw the pattern.“ Čo znamená „on her third try“?|pri treťom pokuse|pred prvým pokusom|po dvoch úspechoch#„Third“ je tretí a „try“ tu znamená pokus.",
"Spolužiak sa bojí písomky. Ktorá odpoveď ho podporí?|You can do your best. I’ll help you revise.|You should give up.|I don’t care about your test.#Ponuka pomoci a povzbudenie spolužiaka podporia.",
"T:Doplň jedno slovo v otázke „Where ___ you live?“|do#V otázke v prítomnom jednoduchom čase pri „you“ použijeme pomocné sloveso „do“."
],
g79: [
"[an-g79-001 casy] Doplň: I have ___ finished my homework.|already|yet|ago",
"[an-g79-002 casy] Doplň: Have you ever ___ to London?|been|was|go",
"[an-g79-003 casy] Doplň: She has lived here ___ 2015.|since|for|ago",
"[an-g79-004 casy] Doplň: We have known him ___ five years.|for|since|ago",
"[an-g79-005 casy] Doplň: I saw him two days ___.|ago|since|for",
"[an-g79-006 gramatika] Aký je 2. stupeň prídavného mena „big“?|bigger|biger|more big",
"[an-g79-007 gramatika] Aký je 3. stupeň prídavného mena „good“?|the best|the goodest|the better",
"[an-g79-008 gramatika] Aký je 2. stupeň prídavného mena „bad“?|worse|badder|worst",
"[an-g79-009 gramatika] Aký je 2. stupeň prídavného mena „beautiful“?|more beautiful|beautifuller|most beautiful",
"[an-g79-010 gramatika] Doplň: She is ___ than her brother.|taller|tallest|more tall",
"[an-g79-011 casy] Doplň: If it rains, I ___ at home.|will stay|stayed|would stayed",
"[an-g79-012 casy] Doplň: If I ___ rich, I would buy a house.|were|am|will be#V nereálnej podmienke If I … rich sa používa were; v druhej časti vety je preto would buy.",
"[an-g79-013 gramatika] Doplň: The bridge ___ built in 1990.|was|were|is#Bridge je jednotné číslo a ide o trpný rod v minulosti: was built.",
"[an-g79-014 gramatika] Doplň: English ___ spoken all over the world.|is|are|be#English je jednotné číslo; preto je správne is spoken.",
"[an-g79-015 gramatika] Doplň: You ___ wear a helmet. It's the rule.|must|mustn't|can't#Must vyjadruje povinnosť, ktorú stanovuje pravidlo.",
"[an-g79-016 gramatika] Doplň: I'm looking forward ___ you.|to seeing|to see|seeing#Vo väzbe look forward to je to predložka, preto po nej nasleduje seeing.",
"[an-g79-017 gramatika] Doplň: He asked me where I ___.|lived|lives|living#V nepriamej otázke po minulom asked posunieme čas: live → lived.",
"[an-g79-018 casy] Doplň minulý priebehový čas: While I ___ TV, the phone rang.|was watching|watched|am watching#Dlhší dej was watching prerušil krátky dej the phone rang.",
"[an-g79-019 gramatika] Doplň: She ___ like coffee.|doesn't|don't|isn't#Pri she v zápore použijeme doesn’t a základný tvar like.",
"[an-g79-020 gramatika] Doplň: How ___ water do you drink?|much|many|lot#Water je nepočítateľné podstatné meno, preto sa pýtame How much.",
"[an-g79-021 gramatika] Doplň: How ___ friends do you have?|many|much|lot#Friends sa dajú počítať, preto sa pýtame How many.",
"[an-g79-022 gramatika] Ktoré sloveso je nepravidelné?|write|walk|play|watch#Write je nepravidelné sloveso (write–wrote–written); ostatné možnosti tvoria minulý čas pravidelne.",
"[an-g79-023 casy] Aký je 3. tvar (past participle) slovesa „write“?|written|wrote|writed#Write–wrote–written: tretí tvar je written, nie wrote.",
"[an-g79-024 casy] Aký je 3. tvar slovesa „take“?|taken|took|taked#Take–took–taken: tretí tvar je taken.",
"[an-g79-025 casy] Aký je 3. tvar slovesa „do“?|done|did|doed#Do–did–done: tretí tvar je done.",
"[an-g79-026 slovicka] Čo znamená „although“?|hoci|preto|pretože|potom#Although znamená hoci a uvádza protiklad medzi dvoma časťami vety.",
"[an-g79-027 slovicka] Čo znamená „because“?|pretože|hoci|ale|ak#Because znamená pretože a uvádza dôvod.",
"[an-g79-028 slovicka] Čo znamená „environment“?|životné prostredie|vláda|zariadenie|spotreba#Environment znamená životné prostredie, teda okolie, v ktorom žijú organizmy.",
"[an-g79-029 slovicka] Čo znamená „to improve“?|zlepšiť|zhoršiť|zabudnúť|zlomiť#To improve znamená zlepšiť alebo urobiť lepším.",
"[an-g79-030 gramatika] Doplň: This is the girl ___ won the race.|who|which|where#Who používame pre osobu, ktorá vyhrala preteky.",
"[an-g79-031 gramatika] Doplň: That's the house ___ I was born.|where|who|which#Where používame pre miesto; veta hovorí o dome, v ktorom sa niekto narodil.",
"[an-g79-032 casy] T:Napíš 3. tvar slovesa „go“.|gone#Go–went–gone: tretí tvar slovesa go je gone.",
"[an-g79-033 gramatika] T:Napíš 2. stupeň prídavného mena „small“.|smaller#Pri krátkom prídavnom mene small pridáme -er: smaller.",
"[an-g79-034 casy] T:Napíš minulý čas slovesa „write“.|wrote#Write má nepravidelný minulý tvar wrote.",
"Oznam znie: „The library closes at two today. Please return books to the box outside after that.“ Je pol tretej. Čo má Eva urobiť s knihou?|vložiť ju do vonkajšej schránky|odovzdať ju vnútri pri pulte|počkať, kým sa o tretej otvorí#„After that“ odkazuje na čas po zatvorení. „The box outside“ je schránka vonku.",
"V obchode nevidíš cenu. Ktorá otázka je zdvorilá?|Could you tell me how much this costs?|Tell me the price now.|How many money is this?#„Could you tell me…?“ je zdvorilá otázka na cenu.",
"Doplň: „If I had more time, I ___ learn the guitar.“|would|will|am#Pri predstavenej situácii s If I had použijeme would.",
"Na zastávke je oznam: „The 8:10 bus goes straight to town. For the sports centre, take the next bus at 8:25.“ Ktoré spojenie využiješ na tréning v športovom centre?|autobus o 8.25|autobus o 8.10|oba idú cez športové centrum#„Goes straight to town“ znamená, že prvý spoj ide priamo do mesta. Na športové centrum odkazuje druhá veta.",
"Kamarát píše: „I’m sorry, I can’t meet at six. Can we meet at seven?“ Čo mu odpovieš, ak ti siedma vyhovuje?|Seven is fine. See you then.|I met you yesterday.|Six o’clock is better for me.#Odpoveď potvrdzuje nový dohodnutý čas stretnutia.",
"T:Doplň: „She has lived here ___ 2020.“|since#Since uvádza začiatok obdobia: rok 2020."
]
},
fyzika: {
priroda1a: [
"Ktorým zmyslom počuješ zvonček?|sluchom|zrakom|čuchom#Ucho zachytí zvuk zvončeka.",
"Ktorá časť rastliny spája koreň s listami?|stonka|kvet|plod#Stonka spája koreň s listami.",
"Ktorý predmet je tuhý a udrží si tvar, keď ho položíš na stôl?|kameň|voda|vzduch#Kameň si zachová tvar, voda tečie a vzduch sa rozptýli.",
"Čo sa ľahko leje do pohára?|voda|krieda|drevená kocka#Voda tečie a prispôsobí sa nádobe.",
"Ktorý predmet prepustí najviac svetla?|číre sklo|kartón|kovová lyžica#Číre sklo prepúšťa svetlo.",
"Čo patrí medzi neživé časti pôdy?|kamienok|mravec|živý koreň#Kamienok nežije, hoci je v pôde.",
"Ktorá časť rastliny býva pod pôdou?|koreň|kvet|plod#Koreň rastie v pôde a upevňuje rastlinu.",
"Ktoré je tuhé skupenstvo vody?|ľad|dážď|vodná para#Ľad je voda v tuhom skupenstve.",
"Ktorý predmet priťahuje magnet?|železná sponka|papierová servítka|drevená palička#Železná sponka je z kovu, ktorý priťahuje magnet.",
"Ktorá vec je plodom rastliny?|jablko|koreň mrkvy|list šalátu#Jablko vzniká z kvetu a obsahuje semená."
],
priroda1b: [
"Chceš vidieť tieň ruky na stene. Ako zoradiť lampu, ruku a stenu?|lampa – ruka – stena|ruka – lampa – stena|lampa – stena – ruka#Svetlo zasiahne ruku a za ňou vytvorí tieň na stene.",
"Ktorý dáždnik najlepšie ochráni pred dažďom?|nepremokavý látkový|papierový|sieťovaný#Nepremokavá látka vodu neprepustí ľahko.",
"Guľôčka z modelovacej hmoty klesla vo vode. Ako môže z tej istej hmoty vzniknúť plávajúca miska?|vytvarovať ju na širokú dutú misku|znovu ju stlačiť na pevnú guľku|urobiť z nej hrubý plný kváder#Dutá miska vytlačí viac vody než guľôčka a môže plávať.",
"Suché semienko má začať klíčiť. Čo mu treba pridať?|trochu vody|suchý piesok|farebnú kriedu#Voda pomáha semienku začať klíčiť.",
"Medzi lampou a stenou je ceruzka. Čo najskôr zväčší jej tieň na stene?|posunúť ceruzku bližšie k lampe|posunúť ceruzku bližšie k stene|posunúť lampu za stenu#Keď je ceruzka bližšie k lampe, jej tieň na stene býva väčší.",
"Plytká miska s vodou stojí na teplom slnku. Čo sa s vodou môže stať?|časť sa vyparí|zamrzne|zmení sa na olej#Teplo môže meniť tekutú vodu na vodnú paru.",
"Chceš zistiť, či je kocka z dreva. Čo ti pomôže?|pozrieť si kresbu na povrchu a ohmatať ju|odhadnúť materiál podľa farby|zistiť, či ju pritiahne magnet#Zrak a hmat pomáhajú skúmať materiál predmetu.",
"Chceš poliať rastlinu bez rozliatia. Čo použiť?|kanvičku s výlevkou|papierové vrecko|cedidlo#Výlevka usmerňuje vodu ku kvetináču.",
"Chceš prezrieť žilky na liste bez jeho odtrhnutia. Čo urobiť?|pozrieť sa na list zblízka z oboch strán|odmerať dĺžku stonky|porovnať farbu črepníka#Žilky môžeš pozorovať na liste, ktorý zostal na rastline.",
"Na slnku sa topí kocka ľadu. Čo ju udrží dlhšie tuhú?|zatieniť ju|položiť ju na teplý radiátor|držať ju v dlani#V tieni sa ľad zohrieva pomalšie než na slnku."
],
priroda1c: [
"Na parapete je rastlina a každý týždeň má nový list. Čo pozoruješ?|rastie|mení sa jej farba|prestala rásť#Nový list je viditeľný prejav rastu.",
"Tieň tyče bol ráno dlhý a napoludnie krátky. Čo sa pravdepodobne zmenilo?|poloha Slnka na oblohe|poloha tyče|farba tieňa#Keď sa zmení smer svetla, mení sa aj dĺžka tieňa.",
"Sponka klesla vo vode, korková zátka zostala na hladine. Aký záver sedí?|predmety z rôznych látok sa môžu správať odlišne|všetky pevné predmety klesnú|korok sa vo vode rozpustil#Kovová sponka klesla, ale korok plával.",
"Dve rovnaké kocky ľadu mali na začiatku hranu 4 cm. Po 20 minútach mala kocka na slnku hranu 2 cm a kocka v tieni 4 cm. Ktorá sa topila rýchlejšie?|kocka na slnku|kocka v tieni|obe rovnako#Po rovnakom čase bola kocka na slnku menšia.",
"Po daždi je zem tmavšia a vlhká. Čo spôsobilo vlhkosť?|dažďová voda|teplý vzduch|slnečné svetlo#Dažďová voda vsiakla do pôdy.",
"Rastlina mala ráno sklonený list a večer po poliatí sa zdvihol. Čo ukazuje pozorovanie?|zmena po pridaní vody|list sa nezmenil|rastlina zmenila miesto#Zdvihnutie listu nasledovalo po poliatí rastliny.",
"Do pohára s vodou vložili kocku ľadu a hladina stúpla. Čo zaberá miesto a vytlačilo vodu?|ľad|pohár sa zohrial|voda zmenila farbu#Hladina stúpla, lebo ľad zaberá priestor.",
"Po oblačnom počasí zasvietilo Slnko na strom. Kde bude jeho tieň?|na strane odvrátenej od Slnka|na tej istej strane ako Slnko|nad vrcholom stromu#Tieň vzniká na strane, kam svetlo zo Slnka nedopadá.",
"Kvet sa zmenil na plod so semienkami. Čo môže vyrásť zo semienka?|rastlina rovnakého druhu|hruška|kamienok#Semienko rastliny môže vyrásť na novú rastlinu toho istého druhu.",
"List na rastline sa po otočení k oknu znova nakláňa k svetlu. Čo z toho vyplýva?|rastlina reaguje na svetlo|svetlo nemá na rastlinu vplyv|rastlina sa pohybuje za zvukom okna#Nakláňanie k svetlu je reakcia na prostredie."
],
priroda1d: [
"Chceš zistiť, či sklo prepúšťa svetlo. Ktoré porovnanie je najlepšie?|zasvietiť rovnakou lampou cez sklo a potom cez kartón|svietiť cez sklo zblízka a cez kartón zďaleka|porovnať sklo ráno a kartón večer#Mení sa len materiál, cez ktorý svieti tá istá lampa.",
"Ktorý záznam ukáže, či semienko začalo klíčiť?|každý deň ho pozrieť a zapísať zmenu|pozrieť sa naň iba po mesiaci|zmerať šírku kvetináča#Každodenné pozorovanie ukáže, kedy sa objavil klíčok.",
"Dve kocky ľadu skúmame na topenie. Ktorý pokus je spravodlivejší?|rovnaké kocky v rovnakých miskách, jedna na slnku a jedna v tieni|veľká kocka v horúcej vode a malá na stole|jedna kocka ráno, druhá o týždeň#Rovnaké kocky a misky nechávajú meniť iba miesto.",
"Chceš zistiť, či sponka pláva. Ktorý údaj je presvedčivý?|vložiť ju do vody a pozorovať, či klesne alebo zostane na hladine|zvážiť ju v ruke|priložiť k nej magnet#Priame pozorovanie vo vode ukáže, či sponka pláva alebo klesá.",
"Kto najlepšie zistí, ktorá pôda prepustí viac vody?|naliať rovnaké množstvo vody cez rovnaké množstvo oboch pôd a zmerať odtok|naliať dvojnásobok vody cez prvú pôdu|zmerať iba jednu vzorku a druhú nechať bez merania#Rovnaké množstvo pôdy aj vody umožní férové porovnanie odtoku.",
"Chceš porovnať dĺžku tieňa palice ráno a napoludnie. Čo si zapísať?|dĺžku tieňa na tom istom mieste|čas, keď si si všimol iba jeden tieň|výšku palice odhadnutú z diaľky#Meranie tieňa v rôznych časoch ukáže jeho zmenu.",
"Ktoré pozorovanie najlepšie ukáže, že rastlina potrebuje vodu?|sledovať rovnakú rastlinu pred a po poliatí|porovnať dva rôzne kvety bez záznamu|odhadnúť to podľa farby črepníka#Záznam pred a po poliatí spája zmenu s pridanou vodou.",
"Dve miesta majú iné tiene. Ako zistíš, či ich mení poloha lampy?|nechať rovnaký predmet a plochu, meniť len polohu lampy|meniť predmet, lampu aj stenu naraz|pozorovať bez lampy v tme#Keď meníš iba lampu, vieš porovnať jej vplyv.",
"Ktorý záznam je užitočnejší na porovnanie dvoch tieňov?|oba odmerané rovnakým pravítkom|jeden odhadnutý a druhý odmeraný|iba veta „tieň bol veľký“#Rovnaké pravítko dá porovnateľné merania.",
"Ktoré tvrdenie o pôde je najlepšie podložené?|vo vzorke sú viditeľné kamienky aj kúsky listov|všetka pôda je rovnaká|pôda nemôže obsahovať vodu#Priame pozorovanie ukazuje neživé kamienky aj zvyšky rastlín."
],
priroda2a: [
"Čo sa vo vode rozpustí a často zmizne z dohľadu?|kryštálový cukor|kamienok|plastová kocka#Cukor sa vo vode rozptýli, kým kamienok a plast zostanú viditeľné.",
"Čo pomáha rastline stáť pevne v pôde?|korene|kvety|plody#Korene upevňujú rastlinu v pôde.",
"Čo v pôde vzniká z odumretých listov a iných zvyškov?|humus|piesok|kamienky#Humus tvorí rozložený materiál z odumretých organizmov.",
"Ktorý živočích má telo pokryté perím?|vrabec|žaba|dážďovka#Vrabec je vták a jeho telo pokrýva perie.",
"Ktoré meradlo ukáže dĺžku listu?|pravítko|teplomer|váha#Pravítko meria dĺžku.",
"Ktorá látka vo vode zostane viditeľná na dne?|piesok|soľ|cukor#Piesok sa vo vode nerozpúšťa a môže klesnúť na dno.",
"Ktorá trojica pomáha semienku klíčiť?|vodu, vzduch a vhodnú teplotu|vodu, pôdu a priame slnko|svetlo, hnojivo a teplo#Na klíčenie potrebuje semienko vodu, vzduch a vhodnú teplotu.",
"Ktorý živočích má žiabre a žije vo vode?|pstruh|včela|dážďovka#Pstruh je ryba, dýcha žiabrami a žije vo vode.",
"Čo je kvapalná voda?|voda v kaluži|ľadová kocka|vodná para#Voda v kaluži tečie a má kvapalné skupenstvo.",
"Čo pomáha rastúcej rastline tvoriť si potravu?|svetlo|tma celý deň|zakryté listy#Svetlo je dôležité pre rast rastliny a tvorbu potravy."
],
priroda2b: [
"V dvoch pohároch je rovnaká voda. V jednom sa cukor mieša lyžičkou. Kde sa rozpustí skôr?|v miešanom pohári|v pohári bez miešania|v pohári s väčšími kryštálmi cukru#Miešanie môže urýchliť rozpúšťanie cukru.",
"Zabudnutá rastlina má suchú pôdu a ovisnuté listy. Čo jej najviac pomôže?|poliať ju primeraným množstvom vody|presunúť ju na svetlejšie miesto|odstrihnúť všetky ovisnuté listy#Voda pomáha rastline, keď je pôda vyschnutá.",
"Chceš porovnať, ktorá z dvoch rastlín vyrástla viac za týždeň. Čo urobiť?|zmerať obe dnes aj o týždeň a porovnať ich prírastok|zmerať iba ich výšku o týždeň|porovnať farbu ich črepníkov#Rozdiel medzi prvým a druhým meraním ukáže, o koľko každá rastlina vyrástla.",
"Dážďovka žije v pôde. Ktoré miesto jej viac vyhovuje?|vlhká pôda|suchý piesok|suchý kameň#Dážďovka potrebuje vlhké prostredie a pôdu.",
"V ktorom prípade sa voda v pohári zohreje najviac?|pohár pri teplom radiátore|pohár v chladničke|pohár v tieni na chladnom mieste#Teplo z radiátora ohrieva vodu v pohári.",
"Voda v plytkom tanieri zmizla rýchlejšie než v úzkom pohári. Čo môžeš skúsiť nabudúce?|porovnať rovnaké množstvo vody v nádobách na rovnakom mieste|nechať tanier na slnku a pohár v chladničke|zmerať iba šírku pohára#Rovnaké množstvo a rovnaké miesto pomáhajú zistiť vplyv tvaru nádoby.",
"Vtáčikovi je zima a nemá kam sa ukryť. Čo mu pomôže prirodzene?|husté bezpečné kríky|otvorený trávnik|holá dlažba#Kríky môžu vtákom poskytnúť úkryt pred vetrom.",
"Chceš, aby sa farba z fixky nerozmazala do dažďa. Ktorý materiál zvoliť?|nepremokavý plastový obal|papierový obrúsok|otvorenú špongiu#Plastový obal neprepúšťa vodu tak ľahko ako papier alebo špongia.",
"Leješ vodu na pôdu v kvetináči. Pôda už viac vody nezadrží. Kadiaľ voda odtečie do podmisky?|otvorom na dne kvetináča|cez listy rastliny|cez horný okraj prázdnej podmisky#Voda pretečie pôdou a otvorom na dne vytečie do podmisky.",
"Slimák je na suchom chodníku. Kde bude mať viac vlhkosti?|pod vlhkým listom|na horúcej kovovej lavičke|na suchom múre#Vlhký list poskytuje slimákovi vlhkejšie miesto."
],
priroda2c: [
"V pohári A sa cukor miešal a zmizol. V pohári B ostal piesok na dne. Čo ukazujú výsledky?|cukor sa rozpustil, piesok nie|piesok sa rozpustil, cukor nie|obe látky zmizli#Cukor sa rozptýlil vo vode, piesok zostal viditeľný.",
"Rastlina A mala vodu a svetlo a po týždni nové listy. Rastlina B mala tiež vodu, ale bola v tme a nové listy nemala. Čo naznačuje porovnanie?|svetlo pomáha rastu rastliny|tma vytvorila nové listy|voda brzdí rast#Rastlina so svetlom vytvorila nové listy, kým rastlina v tme nie.",
"Miska A s vodou stála v teplej izbe a miska B v chladnej. Začali s rovnakým množstvom a nič sa nevylialo. Na druhý deň mala A menej vody. Čo sa pravdepodobne stalo?|časť vody v teple sa vyparila|voda v mise B zamrzla|tanier A vodu vsiakol#Teplo urýchľuje vyparovanie vody.",
"Vo vzorke pôdy vidno tmavé kúsky rozpadnutých listov. Čo môžeš usúdiť?|pôda môže obsahovať zvyšky rastlín|všetky tmavé kúsky sú čerstvé kamene|listy sa v pôde nemenia#Tmavé kúsky rozpadnutých listov sú zvyšky rastlín.",
"Dĺžka rastliny bola 5 cm a o týždeň 7 cm. O koľko narástla?|o 2 cm|o 5 cm|o 12 cm#Rozdiel medzi 7 cm a 5 cm je 2 cm.",
"V dvoch rovnakých vzorkách pôdy žije v jednej dážďovka a v druhej nie. Čo je viditeľné?|v pôde môže žiť živočích|dážďovka je neživá zložka pôdy|všetky živočíchy žijú iba nad zemou#Dážďovka je živý organizmus, ktorý môže žiť v pôde.",
"Meranie ukázalo, že pravítko má 15 cm a list 8 cm. O koľko je pravítko dlhšie?|o 7 cm|o 8 cm|o 23 cm#Od 15 cm odčítame 8 cm a dostaneme 7 cm.",
"Rovnaké semienka v dvoch vlhkých kvetináčoch vyklíčili. Jeden bol v teple a druhý v chlade. V teplom sa klíčky ukázali skôr. Čo naznačuje výsledok?|vhodné teplo môže urýchliť klíčenie|klíčenie urýchlil chlad|teplota nemôže ovplyvniť klíčenie#Klíčky sa objavili skôr v teplom prostredí.",
"Vtáky v parku jedia semienka, mačka loví vtáky. Ktorý záver sedí?|živočíchy môžu získavať potravu od iných organizmov|mačka sa živí rastlinnými semienkami|vtáky si potravu nikdy nehľadajú#Vtáky jedia rastlinné semienka a mačka môže loviť vtáky.",
"Dva kvetináče mali rovnakú rastlinu a vodu. Jeden stál pri svetle, druhý v tme. Listy v tme boli bledšie. Čo najlepšie vysvetľuje pozorovanie?|rastlina v tme mala menej svetla|rastlina v tme mala viac slnka|svetlo nemá vplyv na listy#Rozdiel v osvetlení súvisí s bledšími listami v tme."
],
priroda2d: [
"Chceš zistiť, či sa cukor rozpúšťa rýchlejšie v teplej vode. Ktorý test je najlepší?|rovnaký cukor a voda v rovnakých pohároch, mení sa iba teplota|teplá voda s cukrom, studená voda s pieskom|veľký pohár bez miešania a malý pohár s miešaním#Mení sa iba teplota, takže porovnanie je férovejšie.",
"Ktorý údaj najlepšie ukáže, či rastlina rastie?|výška zmeraná tým istým pravítkom každý týždeň|výška odhadnutá iba na konci týždňa|šírka črepníka zmeraná iným pravítkom#Rovnaké pravítko a pravidelné meranie ukážu zmenu výšky.",
"Chceš zistiť, ktorá pôda prepustí viac vody. Ktorý postup je presvedčivý?|rovnaké množstvo vody cez rovnaké množstvo oboch pôd a zmerať, čo vytieklo|naliať do vzorky A dvojnásobok vody oproti vzorke B|použiť inú nádobu pre každú pôdu#Meranie odtoku pri rovnakých podmienkach umožní porovnať pôdy.",
"Chceš zistiť, či dážďovka reaguje na svetlo. Ktoré pozorovanie je najlepšie?|pozorovať ju krátko pri svetle a v tieni, pričom pôda zostáva rovnako vlhká|meniť naraz svetlo aj vlhkosť pôdy|pozorovať iba jej farbu bez zmeny svetla#Pri porovnaní meníme svetlo a pôda zostáva rovnako vlhká.",
"Dve rastliny sa líšia výškou a jedna je staršia. Čo treba urobiť pri férovom porovnaní rastu?|vybrať rastliny rovnakého druhu a veku a obe zmerať na začiatku aj o týždeň|porovnať ich farby|zmerať iba vyššiu rastlinu na konci#Rovnaký druh a vek a dve merania ukážu prírastok každej rastliny.",
"Ktorý záznam presvedčivejšie ukazuje, že voda v teple ubúda?|odmerať hladinu každý deň na rovnakom mieste|pozrieť sa raz po týždni|zapísať, že pohár vyzerá prázdny#Pravidelné meranie na rovnakom mieste ukáže postupnú zmenu hladiny.",
"Chceš vedieť, či semienka potrebujú vodu na klíčenie. Ktorý pokus je férovejší?|rovnaký počet semien rovnakého druhu v dvoch črepníkoch, oba na rovnakom mieste; polievať iba jeden|rôzne druhy semien, každý v inom svetle|jedno semienko v pôde, druhé na parapete#Rovnaké skupiny semien a miesto, pričom sa mení len voda, umožnia porovnanie.",
"Ktorý výsledok podporuje tvrdenie, že cukor sa vo vode rozpustil?|voda je číra a cukor už nevidno, hoci tam bol pridaný|cukor leží na dne ako kamienok|pohár je suchý#Cukor sa vo vode rozptýlil a jednotlivé kryštáliky nevidno.",
"Chceš zistiť, či sa v pôde nachádza vzduch. Ktoré pozorovanie pomôže?|po vložení suchej pôdy do vody sledovať, či z nej vychádzajú bublinky|zmerať hmotnosť suchej pôdy|spočítať kamienky v pôde#Bublinky ukazujú, že z priestorov v pôde uniká vzduch.",
"Ktorý dôkaz najlepšie ukáže, že pôda obsahuje zvyšky živých organizmov?|v pôde vidno rozpadnuté kúsky listov|pôda je v hnedom vrecku|pôda je studená#Kúsky rozpadnutých listov pochádzajú z rastlín, ktoré kedysi žili."
],
priroda3a: [
"Čím odmeriaš teplotu vzduchu?|teplomerom|pravítkom|zrážkomerom#Teplomer ukazuje teplotu. Zrážkomer zachytáva zrážky.",
"Čo zostane z kocky ľadu, keď sa roztopí?|kvapalná voda|vodná para bez vody|zrnká soli#Pri topení sa pevný ľad mení na kvapalnú vodu.",
"Z čoho môže vyrásť nová fazuľa?|zo semena v zrelom struku|zo žilky listu|z prázdneho struku bez semien#V každom zrelom semene je zárodok novej rastliny.",
"Čím dýcha kapor pod vodou?|žiabrami|plutvami|šupinami#Žiabre mu umožňujú získavať kyslík z vody.",
"Čo vyjadruje údaj 200 ml vody?|objem vody|teplotu vody|čas od nalievania#Mililitre udávajú, koľko miesta voda zaberá.",
"Čo nazývame vetrom?|prúdiaci vzduch|vodu vo vnútri oblaku|tieň oblaku na zemi#Vietor je vzduch v pohybe.",
"Ktorý živočích sa vyvíja zo žubrienky?|žaba|kapor|užovka#Žubrienke postupne narastú nohy a vyvinie sa z nej žaba.",
"Na odmerke sú značky 100, 200 a 300 ml. Čo sa pri dolievaní vody zväčšuje?|objem vody|veľkosť odmerky|vzdialenosť medzi značkami#V rovnakej odmerke vyššia hladina znamená väčší objem vody.",
"Z ktorej časti tulipánu môže na jar znova vyrásť výhonok?|z cibule v pôde|z odpadnutého lupienka|zo suchej špičky listu#V cibuli je púčik a zásoba živín na nový rast.",
"Čím je pokryté telo kosa?|perím|srsťou|šupinami ako na kaprovi#Kos patrí medzi vtáky. Pre vtáky je typické perie.",
"Čím zmeriaš, ako dlho ti trvá obehnúť ihrisko?|stopkami|teplomerom|odmerkou#Stopky merajú čas, teplomer teplotu a odmerka objem.",
"Čo ti pomôže lepšie si prezrieť nohy malého mravca?|lupa|teplomer|váhy#Lupa zväčšuje drobné veci, ktoré máš blízko pred očami.",
"Ako voláme kvapky vody na tráve ráno, keď v noci nepršalo?|rosa|krúpy|sneh#Rosa vzniká, keď sa v chladnej noci vodná para zo vzduchu zmení na kvapky."
],
priroda3b: [
"Dve rovnaké mokré utierky sú vedľa seba. Jednu rozprestrieš a druhú zložíš. Ktorá skôr uschne?|rozprestretá|zložená|obe vždy presne naraz#Z rozprestretej utierky sa voda môže odparovať z väčšej plochy.",
"Do vody nasypeš piesok a premiešaš. Čím ho môžeš oddeliť od vody?|papierovým filtrom|teplomerom|pridaním ďalšieho piesku#Voda prejde cez filter a zrnká piesku sa na ňom zachytia.",
"Chceš zistiť, odkiaľ fúka vietor. Čo sa ti hodí?|veterná smerovka|odmerka na vodu|stopky bez ďalšej pomôcky#Voľne otočná smerovka sa natočí podľa smeru vetra.",
"Na studený džbán zvonka sadnú kvapky. Odkiaľ prišli, ak džbán nepreteká?|z vodnej pary vo vzduchu|zo skla, ktoré sa roztopilo|zo šťavy, ktorá prešla cez sklo#Vodná para zo vzduchu sa pri chladnom skle mení na kvapky.",
"Do ktorej nádoby môže napršať priamo aj za bezvetria?|do otvorenej nádoby pod oblohou|do nádoby so zatvoreným viečkom|do nádoby pod stolom#Otvor nesmie byť zakrytý, inak dážď nezachytí.",
"Ktorý záznam pomôže porovnať, kedy fazuľa vyklíčila?|deň výsevu a deň objavenia korienka|iba farba kvetináča|iba počet listov v lete#Rozdiel medzi dátumami ukáže, ako dlho trvalo klíčenie.",
"Máš kúsok korku a kúsok kameňa. Ako zistíš, ktorý na vode pláva?|polož oba na hladinu a pozoruj ich|porovnaj iba ich farbu|oba drž na dne#Po uvoľnení uvidíš, či predmet zostane na hladine alebo klesne.",
"T:Ráno má voda 9 °C a na obed 14 °C. O koľko stupňov sa zohriala? Napíš číslo.|5#Od poludňajších 14 odčítame ranných 9. Rozdiel je 5 stupňov.",
"Čo môžeš na školskom dvore pozorovať pri kvitnúcej čerešni bez rušenia živočíchov?|ktorý hmyz prilieta ku kvetom|ako vyzerá vnútro rozbitého hniezda|ako sa správa chytený vták v škatuľke#Prílety hmyzu sa dajú sledovať z odstupu.",
"Kam zapíšeš veľkosť zrážok, keď porovnávaš päť dní?|ku každému dňu zvlášť|iba ku dňu s najväčším dažďom|všetko pod jeden dátum bez rozlíšenia#Záznam pri každom dni umožní porovnať aj suché a daždivé dni."
],
priroda3c: [
"V pondelok napršali 2 mm, v utorok 7 mm, v stredu 1 mm. Čo ukazujú merania?|Najviac napršalo v utorok.|V pondelok pršalo najdlhšie.|V stredu nepršalo.#Sedem milimetrov je najviac. Z množstva nevieme určiť dĺžku dažďa.",
"Na kocke ľadu v miske sa objavila voda a kocka sa zmenšila. Čo prebiehalo?|topenie|tuhnutie|rozpúšťanie cukru#V miske sa pevná voda zmenila na kvapalnú.",
"T:V odmerke je 150 ml vody. Po ponorení kameňa hladina ukáže 170 ml. O koľko ml stúpol údaj?|20#Kameň vytlačil vodu. Rozdiel medzi hodnotami je 170 − 150 = 20 ml.",
"Žubrienku odfotili v pondelok a o mesiac. Až na druhej fotke vidno dve zadné nohy. Čo sa dá povedať?|Medzi pozorovaniami sa jej vyvinuli nohy.|Nohy jej narástli hneď v pondelok večer.|Každá žubrienka rastie presne mesiac.#Fotky ukazujú zmenu, ale neurčujú presný deň.",
"V uzavretom nafúknutom vrecku nevidíš vodu ani kamienky. Pri stlačení kladie odpor. Čo ho vypĺňa?|vzduch|iba prázdny priestor|skrytý ľad#Vzduch zaberá miesto aj vtedy, keď ho nevidíme.",
"Jedna vetvička má v marci púčiky, v apríli kvety a v júni malé čerešne. Čo bolo medzi púčikmi a plodmi?|kvitnutie|opadávanie zrelých plodov|zimný pokoj#Záznam z apríla ukazuje kvety pred vznikom plodov.",
"Na okraji mláky si ráno urobíš značku. Večer je voda ďalej od značky. Čo vieš isto?|Mláka na tomto mieste ustúpila.|Všetka voda sa iba vyparila.|Vodu určite vypil vták.#Značka ukazuje ústup okraja. Sama neukazuje, kam voda odišla.",
"Dva rovnaké poháre s vodou stáli hodinu na rôznych miestach. V prvom je 18 °C, v druhom 23 °C. Čo vieš bez ranného merania?|Teraz je voda v druhom teplejšia.|Druhá voda sa zohriala presne o 5 °C.|Prvá voda sa určite ochladila.#Poznáme súčasné teploty, nie teploty na začiatku.",
"Pri strome si trikrát videl drozda vyťahovať dážďovku. Ktorá veta zodpovedá záznamu?|Drozd tu zbieral dážďovky.|Všetky vtáky jedia iba dážďovky.|Na dvore žijú presne tri dážďovky.#Tri pozorovania hovoria o tomto drozdovi a mieste.",
"V jednom pohári sa soľ vo vode stratila z dohľadu. Po odparení vody zostali kryštáliky soli. Čo sa stalo so soľou?|Bola rozpustená vo vode.|Zmenila sa na čistú vodu.|Vznikla až z prázdneho pohára.#Soľ sa s vodou zmiešala a po odparení vody zostala v pohári."
],
priroda3d: [
"Chceš porovnať teplotu vzduchu na dvore v pondelok a utorok. Ktoré meranie je najlepšie?|rovnaký teplomer v tieni na tom istom mieste a v rovnakom čase|raz pri radiátore a raz v tieni|raz ráno v tráve a raz na obed na streche#Rovnaké miesto, čas a prístroj umožnia lepšie porovnať dni.",
"Mia tvrdí, že v závetrí schne utierka pomalšie. Čo treba zmeniť medzi dvoma rovnakými mokrými utierkami?|iba prúdenie vzduchu|prúdenie aj množstvo vody|iba farbu a veľkosť utierky#Keď sa líši len prúdenie, ľahšie zistíme jeho účinok na schnutie.",
"V nádobe pod odkvapom namerali oveľa viac vody než na voľnom dvore. Prečo prvá nádoba zle meria dážď nad sebou?|Zbiera aj vodu zo strechy.|Pod odkvapom voda vždy pribúda zdola.|Odmerka pod strechou mení objem kvapiek.#Do nádoby steká voda z väčšej plochy, než je jej otvor.",
"Pri meraní tej istej vody hneď za sebou zapísali 18, 18 a 81 °C. Čo urobiť pred záverom?|znovu odčítať teplomer a skontrolovať zápis|vyhlásiť 81 za jediný správny údaj|prepísať všetko na 18 bez kontroly#Jedna hodnota nápadne vybočuje. Opakovanie pomôže zistiť, či vznikla chyba.",
"Na vlhkej vate vyklíčilo jedno semeno, na suchej žiadne. Ako získaš presvedčivejší výsledok?|skús viac rovnakých semien v každej skupine|na suchú vatu daj iný druh semien|označ jedno semeno za dôkaz pre všetky rastliny#Viac semien pomôže odlíšiť účinok vody od toho, či jednotlivé semeno dokáže klíčiť.",
"Lívia chce zistiť, v ktorú hodinu pozoruje najviac vtákov. Ako má porovnať ráno a obed?|na tom istom mieste pozorovať rovnako dlho|ráno počítať hodinu a na obed minútu|na obed zapísať aj včerajšie vtáky#Pri rovnakom čase pozorovania a mieste sa počty dajú lepšie porovnať.",
"Päť rôznych kameňov kleslo vo vode na dno. Ktorý záver je najpresnejší?|Týchto päť kameňov kleslo.|Všetko malé klesá.|Čokoľvek z prírody klesne.#Pozorovanie sa týka skúšaných kameňov. Z ich správania nemožno usúdiť na všetky predmety.",
"Adam porovná topenie ľadu na slnku a v tieni. Čím by porovnanie pokazil?|na slnko by dal oveľa menší kus|na obe miesta by dal rovnaké misky|obe merania by začal naraz#Menší kus sa môže roztopiť skôr aj pre svoju veľkosť.",
"Trojica pozorovala na jazierku žaby iba počas jedného studeného rána. Žiadnu nevidela. Čo pomôže zistiť viac?|vrátiť sa aj inokedy a zapísať podmienky|zapísať, že v jazierku nežijú žaby|pridať do zápisu žabu, ktorú asi prehliadli#Jediná návšteva neukáže všetky živočíchy, ktoré miesto využívajú.",
"Sleduješ rast tej istej fazule. Ktorý postup dá porovnateľné výšky?|merať od pôdy po vrchol a zapisovať dátumy|raz merať od dna kvetináča a potom od pôdy|každý deň merať náhodný list#Rovnaké východiskové miesto a dátumy ukážu zmenu výšky rastliny."
],
priroda4a: [
"Ktorá pomôcka ukáže smer na sever aj na zamračenej lúke?|kompas|zrážkomer|lupa#Voľne otočná magnetická strelka sa ustáli približne v smere sever – juh.",
"Ktoré teleso obieha okolo Zeme?|Mesiac|Slnko|Mars#Mesiac je prirodzená družica Zeme.",
"Čo je pevným bodom jednoduchej hojdačky s doskou?|podpera pod doskou|sedačka na jednom konci|ruka na držadle#Podpera je miesto, okolo ktorého sa doska otáča.",
"Ktorá dvojica môže tvoriť začiatok potravového reťazca na lúke?|tráva a koník, ktorý ju žerie|kameň a rosa na ňom|oblak a jeho tieň#Koník získava potravu z rastliny. Tak medzi nimi prechádza energia.",
"Ako zistíš, ktorý predmet priťahuje magnet?|priblížiš ho ku každému predmetu zvlášť|vyberieš všetky lesklé predmety|odvážiš všetky predmety#Magnet priťahuje len niektoré materiály. Lesk ani hmotnosť o tom nerozhodnú.",
"Ktorý orgán rozvádza krv tým, že ju pumpuje?|srdce|žalúdok|pľúca#Srdce pumpuje krv do ciev a tie ju vedú po tele.",
"Kde je pri rybníku najvhodnejšie hľadať lekno?|na vodnej hladine a pod ňou|na suchej kôre vysokého stromu|v suchej štrkovej ceste#Lekno je vodná rastlina. Listy plávajú na hladine a rastlina je zakorenená v dne.",
"Čo meriaš, keď počítaš údery srdca za minútu?|tepovú frekvenciu|teplotu kože|objem jedného nádychu#Počet úderov za jednotku času vyjadruje, ako rýchlo srdce bije.",
"Ktorá pomôcka uľahčí pozorovanie vzdialených útvarov na Mesiaci?|ďalekohľad|mikroskop na kvapku vody|kompas#Ďalekohľad umožní rozoznať viac detailov na vzdialenom objekte.",
"Ktorý povrch je naklonená rovina?|šikmá rampa k dverám|vodorovná podlaha triedy|zvislá stena bez rampy#Rampa spája rôzne výšky po šikmom povrchu.",
"Na ktorej strane oblohy je u nás Slnko okolo poludnia?|na juhu|na severe|na východe#Slnko ráno vychádza na východe a okolo poludnia je u nás najvyššie nad južným obzorom.",
"Na ktorom okraji väčšiny máp je sever?|na hornom|na dolnom|na ľavom#Na mapách je zvyčajne sever hore, juh dole, západ vľavo a východ vpravo.",
"Ktorá hviezda ti v noci ukáže smer na sever?|Polárka|Slnko|Mesiac#Polárka svieti takmer presne na severe, preto podľa nej v noci nájdeš sever."
],
priroda4b: [
"Dva magnety sa pri priblížení koncov odpudzujú. Čo sa má stať po otočení jedného magnetu opačným koncom?|Začnú sa priťahovať.|Oba stratia všetky póly.|Budú sa odpudzovať pri každom otočení.#Rovnaké póly sa odpudzujú a opačné sa priťahujú.",
"Chceš rovnakou pákou ľahšie nadvihnúť bremeno. Kde zatlačíš, ak podpera aj bremeno ostanú na mieste?|ďalej od podpery na voľnom ramene|priamo na podpere|hneď vedľa podpery na tom istom ramene#Dlhšie rameno na strane ruky umožní zdvihnúť rovnaké bremeno menšou silou.",
"Baterka svieti na loptu, ktorá predstavuje Zem. Čo zodpovedá noci?|strana lopty odvrátená od lampy|miesto priamo pod svetlom|celá lopta naraz#Na strane odvrátenej od zdroja nedopadá priame svetlo.",
"V parku kvitne menej rastlín než vlani. Ktorý zdroj potravy môže chýbať čmeľom?|nektár a peľ|semená zo šišiek ako hlavná potrava|lístie na dne jazierka#Čmele získavajú nektár a peľ z kvetov.",
"Rovnakú debničku treba vytlačiť do rovnakej výšky po jednej z dvoch hladkých rámp. Ktorá vyžaduje menšiu silu?|dlhšia a miernejšia|kratšia s väčším sklonom|obe vždy rovnakú silu#Miernejšia rampa rozloží výstup na dlhšiu dráhu.",
"Ktorá zmena najlepšie ochráni vodu v potoku pri školskom výlete?|odniesť odpad až do koša|pustiť papierové obaly po prúde|zasypať odpad štrkom pri brehu#Odnesený odpad sa pri daždi nedostane z brehu do potoka.",
"Z dvoch papierov rovnakej veľkosti a hmotnosti jeden pokrčíš. Ktorý zvyčajne padá vo vzduchu rýchlejšie?|pokrčený|rozprestretý|nikdy sa nemôžu líšiť#Pokrčený papier zvyčajne kladie vzduchu pri páde menší odpor.",
"Pri ktorom postupe získaš zo slanej vody späť soľ?|necháš vodu pomaly odpariť z misky|preleješ ju cez hrubé sitko|prileješ vodu až po okraj#Voda odchádza ako para a rozpustená soľ zostáva v miske.",
"Prečo je lepšie sledovať hniezdiaceho vtáka z chodníka ďalekohľadom?|Vidíš detaily aj bez približovania k hniezdu.|Vták sa preto určite nehýbe.|Ďalekohľad určí vek každého mláďaťa.#Väčší odstup znižuje rušenie pri hniezde.",
"Na dvoch ozubených kolesách sa zuby priamo dotýkajú. Prvé sa otáča doprava. Kam sa otáča druhé pri pohľade z rovnakej strany?|doľava|doprava|stojí pri každej otáčke prvého#Zub prvého tlačí susedný zub druhého, takže kolesá sa točia opačne."
],
priroda4c: [
"T:Na lúke spočítali 6 čmeľov, 4 motýle a 3 muchy. Koľko pozorovaní hmyzu zapísali spolu?|13#Všetky tri skupiny patria medzi hmyz. Súčet je 6 + 4 + 3 = 13.",
"Strelka kompasu sa vychýlila pri oceľovej skrinke. Na lúke ďaleko od nej sa vrátila do pôvodného smeru. Čo naznačuje porovnanie?|Okolie skrinky mohlo ovplyvniť strelku.|Sever sa premiestnil so skrinkou.|Kompas funguje len v lese.#Magnetické materiály pri kompase môžu zmeniť smer strelky.",
"T:Počet úderov srdca za minútu bol 74 v pokoji a 102 po pohybe. O koľko úderov za minútu stúpol?|28#Rozdiel medzi meraniami je 102 − 74 = 28.",
"Šnúrkou merali dĺžku dvoch rámp. Obe končia v rovnakej výške. A má 80 cm, B má 120 cm. Ktorá je miernejšia?|B|A|sú rovnako strmé#Rampa B prekoná rovnakú výšku na dlhšej dráhe.",
"Deti tri večery zakreslili jasnú časť Mesiaca. Zakaždým jej bolo vidieť viac. Čo opisujú ich záznamy?|Zväčšovala sa viditeľná osvetlená časť.|Samotný Mesiac každú noc narástol.|Mesiac začal vyrábať viac svetla.#Na Mesiac svieti Slnko. Zo Zeme vidíme rôznu časť jeho osvetlenej polovice.",
"V tráve pri živom plote našli húsenicu, na vetve sýkorku s húsenicou v zobáku. Ktorá väzba je priamo doložená?|Sýkorka niesla húsenicu.|Sýkorka zjedla všetky húsenice v plote.|Húsenica sa živí sýkorkami.#Pozorovanie doložilo konkrétnu korisť v zobáku, nie počty v celom plote.",
"V dvoch rovnako širokých miskách bolo po 100 ml vody. Večer zostalo v A 80 ml a v B 65 ml. Z ktorej ubudlo viac?|z B|z A|z oboch rovnako#V A ubudlo 20 ml a v B 35 ml.",
"Na troch rovnakých spusteniach papierov dopadol pokrčený vždy prvý. Ktorý záver zodpovedá meraniu?|V týchto skúškach dopadol pokrčený prvý.|Každý pokrčený predmet padá rýchlejšie ako každý plochý.|Na všetky tvary pôsobí rovnaký odpor vzduchu.#Skúška vypovedá o použitých papieroch a podmienkach.",
"Pri každom z troch meraní magnet zdvihol železnú sponku aj cez hárok papiera. Čo ukázala skúška?|Priťahovanie pôsobilo aj cez tento papier.|Papier sa zmenil na magnet.|Magnet pritiahne každý predmet cez každú prekážku.#V danom usporiadaní papier nezabránil tomu, aby magnet pritiahol sponku.",
"Pod lupou vidíš na pôde korienky, kúsky listov a zrnká piesku. Aký opis sedí?|Vzorka obsahuje rôzne zložky.|Vzorka je čistý piesok.|Všetky časti vzorky boli živé.#Pozoruješ časti rastlín aj minerálne zrnká."
],
priroda4d: [
"Porovnávaš dosah dvoch magnetov. Ktorý postup umožní férové porovnanie?|posúvať tú istú sponku po tom istom pravítku ku každému magnetu|pre prvý magnet použiť sponku a pre druhý veľký klinec|jeden magnet skúšať cez stôl a druhý bez stola#Keď sa mení iba magnet, namerané vzdialenosti sa dajú porovnať.",
"Ktorý údaj potrebuješ, ak chceš zistiť, či sa žiakovi tep po chôdzi vrátil na jeho pôvodnú hodnotu?|jeho tep pred chôdzou aj merania po nej|iba najvyšší tep spolužiaka|iba počet krokov po chodbe#Na porovnanie treba východiskovú hodnotu toho istého človeka.",
"Dve skupiny sledujú, či čmele navštevujú viac záhon A alebo B. Čo musia vopred dohodnúť?|rovnaký čas pozorovania aj čo sa počíta za návštevu|že zapíšu vždy rovnaký výsledok|že jedna skupina bude počítať kvety a druhá minúty#Rovnaké pravidlá počítania umožnia porovnať návštevy oboch záhonov.",
"Dve rovnako dlhé rampy majú rôzny sklon. Jedna je hladká, druhá drsná. Čo treba zmeniť, aby sa pri ťahaní tej istej kocky skúmal iba vplyv sklonu?|použiť rovnaký povrch na oboch rampách|pridať závažie iba na jednu rampu|merať každú rampu inou jednotkou#Na hladkom a drsnom povrchu sa trenie líši. Obe rampy preto musia mať rovnaký povrch.",
"Niekto tvrdí, že každý lesklý predmet pritiahne magnet. Ktoré pozorovanie tvrdenie vyvráti?|Magnet nepritiahol lesklú hliníkovú fóliu.|Magnet pritiahol lesklú železnú sponku.|Matná drevená kocka sa nepohla.#Stačí jeden lesklý predmet, ktorý daný magnet nepritiahne.",
"Na návšteve lesa uvidíš pri potoku iba jednu stopu srny. Čo môžeš spoľahlivo usúdiť?|Na tomto mieste zanechala srna stopu.|V lese žije jediná srna.|Srna tadiaľ prešla práve ráno.#Stopa svedčí o prítomnosti živočícha. Sama neurčí počet ani presný čas.",
"Dve misky s vodou sa líšia šírkou aj teplotou. V jednej ubudlo viac vody. Ako zistíš účinok šírky?|zopakovať skúšku pri rovnakej teplote, množstve vody a čase|zopakovať obe pôvodné rozdiely a pridať vietor|merať iba prvú misku a druhú odhadnúť#Pri rovnakých ostatných podmienkach možno lepšie posúdiť odkrytú hladinu.",
"Nina merala smer kompasom raz pri magnete a raz bez neho. Chce svoj výsledok overiť. Aký ďalší krok dáva zmysel?|niekoľkokrát magnet oddialiť a priblížiť pri rovnakej polohe kompasu|meniť súčasne magnet, kompas aj miesto|podľa prvého pokusu zakresliť desať rovnakých výsledkov#Opakovanie pri rovnakej polohe ukáže, či sa zmena smeru vracia.",
"Dva tímy počítali rastliny na lúke. Prvý prešiel štvorec 1 × 1 m, druhý 3 × 3 m. Prečo samotné počty nestačia na porovnanie hustoty?|Tímy skúmali rôzne veľké plochy.|Rastliny sa nikdy nedajú počítať.|Meranie v metroch je pre lúku nepoužiteľné.#Na porovnanie hustoty treba počty za rovnako veľkú plochu.",
"Trieda opisuje pohyb tieňa počas dňa. Ktorý záznam by sa dal použiť na overenie záveru?|poloha tieňa tej istej tyče s časom každého záznamu|iba najdlhší tieň bez uvedenia času|náčrty rôznych tyčí bez označenia miest#Čas a pevná tyč umožnia sledovať, ako sa pohyboval jeden tieň."
],
u2: [ /* Učiteľ – vloz_do_hry.py */
"[fy-u2-001 pocasie] Ktorý prístroj meria teplotu vzduchu?|teplomer|hodiny|váhy|kompas#Teplotu vzduchu meriame teplomerom.",
"[fy-u2-002 pocasie] Čo je vietor?|pohybujúci sa vzduch|padajúca voda|svietiace slnko|tichý sneh#Vietor je vzduch, ktorý sa pohybuje.",
"[fy-u2-003 pocasie] Odkiaľ padá sneh?|z oblakov|zo zeme|zo Slnka|z Mesiaca#Sneh padá z oblakov, tak ako dážď.",
"[fy-u2-004 pocasie] Aké je počasie, keď z oblakov padajú kvapky vody?|prší|sneží|svieti iba slnko|je bezvetrie a sucho#Keď z oblakov padajú kvapky vody, prší.",
"[fy-u2-005 pocasie] Kedy na oblohe často vidíme dúhu?|keď svieti slnko a zároveň prší|keď je úplná tma|keď sneží v noci|keď je iba silný mráz#Dúhu často vidíme, keď svieti slnko a zároveň prší.",
"[fy-u2-006 pocasie] Prečo v zime nosíme teplú bundu?|vonku je chladný vzduch|vzduch je vždy horúci|bunda nás učí počítať|lebo prší piesok#V zime nosíme teplú bundu, lebo vonku je chladný vzduch.",
"[fy-u2-007 skupenstva] Čo vypĺňa aj priestory, ktoré vyzerajú prázdne?|vzduch|kamene|voda|piesok#Aj priestory, ktoré vyzerajú prázdne, vypĺňa vzduch.",
"[fy-u2-008 telo] Čo vo vzduchu potrebujeme na dýchanie?|kyslík|dym|piesok|olej#Na dýchanie potrebujeme zo vzduchu kyslík.",
"[fy-u2-009 pocasie] Aké oblaky bývajú na oblohe, keď začne silno pršať?|tmavé dažďové oblaky|žiadne oblaky|iba tenký mesiac|dúhové kamene#Keď začne silno pršať, na oblohe bývajú tmavé dažďové oblaky.",
"[fy-u2-010 pocasie] Čo máme urobiť pri búrke, keď sme vonku?|schovať sa do domu|stáť pod osamoteným vysokým stromom|držať kovovú tyč hore|bežať na kopec pod strom#Pri búrke sa schováme do domu a nestojíme pod osamoteným stromom.",
"[fy-u2-011 skupenstva] Na čo sa premení ľad, keď ho necháme v teplej izbe?|na kvapalnú vodu|na kameň|na soľ|na olej#Ľad sa v teplej izbe topí a premení sa na kvapalnú vodu.",
"[fy-u2-012 skupenstva] Prečo sa po daždi môžu na chodníku vysušiť kaluže?|voda sa vyparí|voda sa zmení na kameň|kaluž sa v lete vždy zmení na ľad|voda zmizne do slnka ako kameň#Kaluže po daždi môžu vyschnúť, lebo voda sa vyparí.",
"[fy-u2-013 voda_latky] Ktorá látka sa vo vode nerozpustí a ostane viditeľná?|piesok|cukor|soľ|šťava z citróna#Piesok sa vo vode nerozpustí, ostane viditeľný.",
"[fy-u2-014 voda_latky] Dá sa chuťou spoľahlivo spoznať, či je voda z potoka pitná?|nie|áno, vždy|iba keď je číra|iba keď je studená#Chuťou nespoznáš, či je voda z potoka pitná. Aj chutná voda môže byť znečistená.",
"[fy-u2-015 voda_latky] Prečo nesmieme piť vodu z neznámeho potoka?|môže byť znečistená|lebo je vždy sladká|lebo voda v potoku nie je mokrá|lebo potok nemá vzduch#Vodu z neznámeho potoka nepijeme, lebo môže byť znečistená.",
"[fy-u2-016 voda_latky] Čo potrebujú rastliny, živočíchy aj ľudia, aby mohli žiť?|vodu|iba kamene|iba tmu|iba plast#Rastliny, živočíchy aj ľudia potrebujú na život vodu.",
"[fy-u2-017 skupenstva] Čo stúpa nad hrniec, keď voda vrie?|para|piesok|ľad|cukor#Keď voda vrie, nad hrniec stúpa para.",
"[fy-u2-018 voda_latky] Ktorá voda je určená na pitie?|voda z overeného zdroja|voda z neznámej mláky|špinavá voda z cesty|voda s olejom#Na pitie je určená voda z overeného zdroja, nie z mláky ani z cesty.",
"[fy-u2-019 voda_latky] Ako môžeme oddeliť hlinu od vody?|preciedzaním cez filter|pridaním cukru|zamiešaním oleja|zaspievaním#Hlinu od vody oddelíme preciedzaním cez filter.",
"[fy-u2-020 voda_latky] Čo ostane na filtri, keď ním prelejeme vodu s hlinou?|hlina|čistá voda|cukor|vzduch#Na filtri ostane hlina, prečistená voda prejde ďalej.",
"[fy-u2-021 telo] Čo je oporou nášho tela?|kostra|žalúdok|vlasy|nechty#Oporou nášho tela je kostra.",
"[fy-u2-022 telo] Čo nám pomáha hýbať telom?|svaly|nechty|vlasy|zuby#Telom hýbeme vďaka svalom.",
"[fy-u2-023 telo] Ktorý orgán pumpuje krv po tele?|srdce|pľúca|žalúdok|koža#Srdce pumpuje krv po celom tele.",
"[fy-u2-024 telo] Kam ide vzduch, keď sa nadýchneme?|do pľúc|do vlasov|do nechtov|do kolien#Keď sa nadýchneme, vzduch ide do pľúc.",
"[fy-u2-025 telo] Prečo umývame ovocie pred jedlom?|môžu na ňom byť nečistoty|aby bolo ťažšie|aby zmenilo farbu|lebo ovocie nemá vodu#Ovocie pred jedlom umyjeme, lebo na ňom môžu byť nečistoty.",
"[fy-u2-026 telo] Prečo si čistíme zuby?|aby sme ich chránili pred kazom|aby rástli rýchlejšie|aby boli slané|lebo zuby k telu nepatria#Zuby si čistíme, aby sme ich chránili pred kazom.",
"[fy-u2-027 telo] Čo je pre svaly a zdravie veľmi dôležité?|pravidelný pohyb|sedieť celý deň|vôbec nespať|nepiť vodu#Pre svaly a zdravie je dôležitý pravidelný pohyb.",
"[fy-u2-028 telo] Prečo si umývame ruky pred jedlom?|aby sme nepreniesli nečistoty do úst|aby boli ruky slané|aby sme rýchlejšie behali|lebo voda ruky maľuje#Ruky si pred jedlom umyjeme, aby sme nepreniesli nečistoty do úst.",
"[fy-u2-029 telo] Čo treba urobiť, keď niekto zlomí kosť?|ísť k lekárovi|ešte viac skákať|sami si kosť napravovať|nerobiť nič a bežať ďalej#Keď niekto zlomí kosť, treba ísť k lekárovi.",
"[fy-u2-030 telo] Akú teplotu si ľudské telo bežne udržiava?|stálu, okolo 36 až 37 °C|každý deň úplne inú ako kameň|vždy 0 °C|vždy 100 °C#Ľudské telo si bežne udržiava stálu teplotu okolo 36 až 37 stupňov.",
"[fy-u2-031 telo] Ktorým zmyslom rozoznáme vôňu kvetu?|čuchom|zrakom|sluchom|hmatom#Vôňu kvetu rozoznáme čuchom.",
"[fy-u2-032 telo] Ktorým zmyslom zistíme, že je kocka cukru sladká?|chuťou|sluchom|zrakom|hmatom#Že je cukor sladký, zistíme chuťou.",
"[fy-u2-033 telo] Ktorým zmyslom zistíme, že je kameň drsný?|hmatom|chuťou|sluchom|čuchom#Že je kameň drsný, zistíme hmatom.",
"[fy-u2-034 telo] Koľko základných zmyslov má človek?|5|3|2|10#Človek má päť základných zmyslov.",
"[fy-u2-035 telo] Ktorý zmysel najviac použijeme v tmavej izbe pri hľadaní dverí?|hmat|chuť|zrak bez svetla|čuch na dvere#V tmavej izbe pri hľadaní dverí najviac použiješ hmat.",
"[fy-u2-036 telo] Prečo pri silnom hluku chránime uši?|aby sme si nepoškodili sluch|aby sme lepšie videli|aby nám rástli vlasy|lebo uši dýchajú#Pri silnom hluku chránime uši, aby sme si nepoškodili sluch.",
"[fy-u2-037 rastliny] Ktoré sú základné časti rastliny?|koreň, stonka, list, kvet a plod|iba krídla a zobák|iba kopytá|iba srsť#Základné časti rastliny sú koreň, stonka, list, kvet a plod.",
"[fy-u2-038 rastliny] Čo upevňuje rastlinu v pôde a čerpá vodu?|koreň|kvet|plod|tŕň#Koreň upevňuje rastlinu v pôde a čerpá vodu.",
"[fy-u2-039 rastliny] Čo môže vzniknúť z kvetu, keď sa naň prenesie peľ?|plod so semenami|kameň|vietor|tieň#Z kvetu, keď sa naň prenesie peľ, môže vzniknúť plod so semenami.",
"[fy-u2-040 rastliny] Čo potrebujú semená na klíčenie?|vodu, vzduch a vhodnú teplotu|iba tmu a soľ|iba suchý piesok bez vody|iba plastový sáčok#Semená na klíčenie potrebujú vodu, vzduch a vhodnú teplotu.",
"[fy-u2-041 rastliny] Čo potrebuje rastlina po vyklíčení navyše, aby mohla rásť?|svetlo a živiny z pôdy|iba kamene|iba tmu|plastový sáčok#Po vyklíčení potrebuje rastlina ešte svetlo a živiny z pôdy.",
"[fy-u2-042 rastliny] Čím je jablko pre jabloň?|plodom|koreňom|listom|stonkou#Jablko je plod jablone.",
"[fy-u2-043 rastliny] Mrkva, ktorú jeme, je predovšetkým:|koreň|kvet|list|plod#Mrkva, ktorú jeme, je predovšetkým koreň rastliny.",
"[fy-u2-044 rastliny] Šalát, ktorý jeme, tvoria predovšetkým:|listy|korene|kvety|kôra stromu#Šalát, ktorý jeme, tvoria predovšetkým listy.",
"[fy-u2-045 rastliny] Prečo sú rastliny dôležité pre človeka?|dávajú nám kyslík a potravu|vyrábajú iba dym|žijú bez vody naveky|vôbec ich nepotrebujeme#Rastliny sú pre nás dôležité, lebo nám dávajú kyslík a potravu.",
"[fy-u2-046 rastliny] Zo semena fazule vyrastie:|fazuľa|jabloň|dub|ruža#Zo semena fazule vyrastie zasa fazuľa.",
"[fy-u2-047 rastliny] Čo obsahuje úrodná pôda okrem hliny?|vodu, vzduch a zvyšky rastlín|iba sklo|iba plast|iba čistý kov#Úrodná pôda obsahuje okrem hliny aj vodu, vzduch a zvyšky rastlín.",
"[fy-u2-048 rastliny] Čo zlepšuje úrodnosť pôdy?|zvyšky odumretých rastlín (humus)|sklo|plast|staré batérie#Úrodnosť pôdy zlepšujú zvyšky odumretých rastlín, teda humus.",
"[fy-u2-049 rastliny] Čo sa nachádza pod vrstvou pôdy?|horniny|oblaky|hviezdy|dvere#Pod vrstvou pôdy sa nachádzajú horniny.",
"[fy-u2-050 rastliny] Prečo pôdu neznečisťujeme odpadom?|škodí rastlinám, živočíchom aj nám|pôda odpad potrebuje|odpad pôdu vždy vylepší|pôda premení odpad na cukor#Pôdu neznečisťujeme odpadom, lebo škodí rastlinám, živočíchom aj nám.",
"[fy-u2-051 rastliny] Ktoré živočíchy žijú v pôde a kypria ju?|dážďovky|lastovičky|delfíny|orly#Dážďovky žijú v pôde a kypria ju.",
"[fy-u2-052 rastliny] Prečo sú voda a vzduch v pôde dôležité?|pomáhajú rastlinám a živočíchom v pôde|pôdu vždy premenia na kameň|pôdu premenia na sklo|v pôde vzduch nie je potrebný#Voda a vzduch v pôde pomáhajú rastlinám a živočíchom, ktoré v nej žijú.",
"[fy-u2-053 priroda] Čo patrí medzi prejavy života?|pohyb, rast, dýchanie a príjem potravy|byť kameňom|byť nožom|byť sklom#Medzi prejavy života patrí pohyb, rast, dýchanie a príjem potravy.",
"[fy-u2-054 priroda] Čím sa líši kameň od mačky?|kameň nie je živý|kameň dýcha|kameň rastie ako dieťa|kameň hľadá potravu#Kameň nie je živý, mačka áno.",
"[fy-u2-055 priroda] Prečo sú včely pre rastliny dôležité?|prenášajú peľ z kvetu na kvet|jedia iba kamene|vyrábajú ľad|hasia oheň#Včely sú pre rastliny dôležité, lebo prenášajú peľ z kvetu na kvet.",
"[fy-u2-056 priroda] Kde žijú mravce vo veľkom spoločenstve?|v mravenisku|v hniezde orla|v rieke bez brehu|v oblakoch#Mravce žijú vo veľkom spoločenstve v mravenisku.",
"[fy-u2-057 priroda] V čom chová včelár včely?|úľ|mravenisko|brloh|klietka#Včelár chová včely v úli.",
"[fy-u2-058 priroda] Prečo nezbierame neznáme huby?|môžu byť jedovaté|všetky sú vždy jedlé|huby v lese nerastú|huby sú kamene#Neznáme huby nezbierame, lebo môžu byť jedovaté.",
"[fy-u2-059 priroda] Čím sa živé organizmy líšia od kameňa, noža či skla?|rastú, dýchajú a prijímajú potravu|sú vždy z kovu|nikdy nepotrebujú vodu|nemôžu rásť#Živé organizmy rastú, dýchajú a prijímajú potravu. Kameň, nôž ani sklo to nerobia.",
"[fy-u2-060 priroda] Prečo chránime prírodu?|potrebujeme ju na život|prírodu človek nepotrebuje|odpad prírode vždy pomáha|stromy vzduch neovplyvňujú#Prírodu chránime, lebo ju potrebujeme na život."
],
u1: [ /* Učiteľ – vloz_do_hry.py */
"[fy-u1-001 pozorovanie] Čo robíme, keď si niečo pozorne pozeráme a všímame si to?|pozorujeme|hádame naslepo|spíme#Keď si niečo pozorne pozeráme a všímame si to, pozorujeme.",
"[fy-u1-002 pozorovanie] Ktoré dve veci patria k sebe podľa farby?|červené jablko a červený balón|červené jablko a modrá lopta|červené jablko a žltá kačička#Červené jablko a červený balón majú rovnakú farbu, preto patria k sebe.",
"[fy-u1-003 pozorovanie] Ktoré dve veci patria k sebe podľa tvaru?|lopta a pomaranč|lopta a kniha|lopta a ceruzka#Lopta a pomaranč majú podobný okrúhly tvar, preto patria k sebe.",
"[fy-u1-004 pozorovanie] Ktorá vec je najťažšia?|kameň|pero|pierko#Kameň je ťažší ako pero aj pierko.",
"[fy-u1-005 pozorovanie] Ako zistíme, či je voda teplá alebo studená? Nesmieme ju ochutnať.|opatrne sa dotkneme pohára zvonka|hádame so zatvorenými očami|zatrasieme stolom#Teplotu vody zistíš tak, že sa opatrne dotkneš pohára zvonka. Vodu neochutnávaj.",
"[fy-u1-006 pozorovanie] Čo máme urobiť, keď si pri pozorovaní nie sme istí?|pozrieť sa ešte raz|vymyslieť si odpoveď|hneď sa prestať pozerať#Keď si nie si istý, pozri sa ešte raz a over si to.",
"[fy-u1-007 telo] Ktorým zmyslom cítime vôňu kvetu?|čuchom|zrakom|sluchom#Vôňu kvetu cítime čuchom, nosom.",
"[fy-u1-008 telo] Ktorým zmyslom ochutnáme jablko?|chuťou|hmatom|zrakom#Chuť jablka spoznáme chuťou, jazykom.",
"[fy-u1-009 telo] Ktorým zmyslom spoznáme, že je lopta hladká?|hmatom|chuťou|sluchom#Že je lopta hladká, spoznáme hmatom, dotykom.",
"[fy-u1-010 telo] Ktorým zmyslom vidíme farby?|zrakom|čuchom|chuťou#Farby vidíme zrakom, očami.",
"[fy-u1-011 telo] Koľko zmyslov má človek?|5|3|10|2#Človek má päť zmyslov: zrak, sluch, čuch, chuť a hmat.",
"[fy-u1-012 telo] Čo urobíme so zubami po jedle?|umyjeme ich|necháme ich tak|natrieme ich farbou#Po jedle si zuby umyjeme, aby ostali zdravé.",
"[fy-u1-013 telo] Kedy si umyjeme ruky?|pred jedlom a po WC|len na narodeniny|nikdy, keď sme vonku#Ruky si umyjeme pred jedlom a po WC, aby sme boli čistí.",
"[fy-u1-014 telo] Čo nám pomáha, aby sme boli zdraví?|pohyb, spánok a jedlo|iba sedenie pri obrazovke|vôbec nespať#Aby sme boli zdraví, potrebujeme pohyb, spánok a jedlo.",
"[fy-u1-015 voda_latky] Ktorá vec vo vani klesne na dno?|kameň|drevená doštička|plastová loptička#Kameň je ťažký a vo vode klesne na dno.",
"[fy-u1-016 voda_latky] Ktorá vec ostane na hladine vody?|korková zátka|železný kľúč|kamienok#Korková zátka je ľahká a ostane na hladine vody.",
"[fy-u1-017 voda_latky] Ktorá vec je mäkká?|vankúš|kameň|kľúč#Vankúš je mäkký, vieš ho stlačiť.",
"[fy-u1-018 voda_latky] Ktorá vec je tvrdá?|lyžica|deka|molitan#Lyžica je tvrdá, nestlačíš ju ako vankúš.",
"[fy-u1-019 voda_latky] Ktorá vec zaberá v krabici najviac miesta?|veľká lopta|gombík|ihla#Veľká lopta je najväčšia, preto v krabici zaberie najviac miesta.",
"[fy-u1-020 voda_latky] Čo ostane na dne pohára, lebo sa vo vode nerozpustí?|piesok|cukor|soľ#Piesok sa vo vode nerozpustí a ostane na dne.",
"[fy-u1-021 voda_latky] Ktorá vec sa v čaji rozpustí?|cukor|kamienok|drevo#Cukor sa v čaji rozpustí a prestaneš ho vidieť.",
"[fy-u1-022 svetlo_zvuk] Čo vznikne za stromom, keď na strom svieti slnko?|tieň|dážď|dúha#Keď na strom svieti slnko, za stromom vznikne tieň.",
"[fy-u1-023 svetlo_zvuk] Kedy je tieň dieťaťa dlhší?|ráno alebo večer, keď je slnko nízko|presne napoludnie, keď je slnko vysoko|tieň je vždy rovnaký#Tieň je dlhší ráno alebo večer, keď je slnko nízko nad zemou.",
"[fy-u1-024 svetlo_zvuk] Cez ktorú vec svetlo prejde a vidíme za ňu?|sklo v okne|drevené dvere|hrubú knihu#Cez sklo v okne svetlo prejde, preto vidíme aj zaň.",
"[fy-u1-025 skupenstva] Čo sa stane s kovovou lyžičkou v teplom čaji?|zohreje sa|zostane ľadovo studená|zmení sa na vodu#Kovová lyžička sa v teplom čaji zohreje, lebo teplo prejde do kovu.",
"[fy-u1-026 skupenstva] Ktorá vec je teplá?|hrejúci radiátor|kocka ľadu|snehová guľa#Radiátor hreje, preto je teplý.",
"[fy-u1-027 svetlo_zvuk] Čo potrebujeme, aby sme v noci videli v izbe?|svetlo|iba tmu|zatvorené oči#Aby sme v noci videli v izbe, potrebujeme svetlo.",
"[fy-u1-028 vesmir] Čo svieti a hreje vo dne na oblohe?|Slnko|Mesiac|hviezdy v noci#Vo dne na oblohe svieti a hreje Slnko.",
"[fy-u1-029 vesmir] Čo často vidíme v noci na oblohe?|Mesiac a hviezdy|iba slnko v noci|dúhu každý večer#V noci na oblohe často vidíme Mesiac a hviezdy.",
"[fy-u1-030 voda_latky] Čo potrebujú ľudia, zvieratá aj rastliny na život?|vodu|iba kamene|iba piesok#Ľudia, zvieratá aj rastliny potrebujú na život vodu.",
"[fy-u1-031 voda_latky] V akej podobe môžeme vidieť vodu v prírode?|rieka, dážď alebo sneh|iba vo fľaši v obchode|voda v prírode nie je#Vodu v prírode vidíme ako rieku, dážď alebo sneh.",
"[fy-u1-032 rastliny] Čo všetko môže byť v pôde?|kamienky, korene aj drobné živočíchy|iba čistý plast|iba sklo#V pôde môžu byť kamienky, korene aj drobné živočíchy.",
"[fy-u1-033 voda_latky] Je voda z mláky na ulici vhodná na pitie?|nie|áno, vždy|iba keď je hnedá#Voda z mláky na ulici nie je vhodná na pitie, môže byť špinavá.",
"[fy-u1-034 vesmir] Čo je Slnko?|hviezda, ktorá je k nám najbližšie|kúsok mesiaca|lampa v izbe#Slnko je hviezda, ktorá je k nám najbližšie.",
"[fy-u1-035 rastliny] Ktorá časť rastliny je väčšinou pod zemou?|koreň|list|kvet#Pod zemou je väčšinou koreň rastliny.",
"[fy-u1-036 rastliny] Ktorá časť rastliny drží listy a kvet nad zemou?|stonka|koreň|semeno v zemi#Stonka drží listy a kvet nad zemou.",
"[fy-u1-037 rastliny] Ktorá časť rastliny je väčšinou zelená a plochá?|list|koreň|kôra kmeňa#List je väčšinou zelený a plochý.",
"[fy-u1-038 rastliny] Ktorá časť rastliny býva farebná a voňavá?|kvet|koreň|hlina#Kvet rastliny býva farebný a voňavý.",
"[fy-u1-039 rastliny] Čo sa vyvinie z kvetu jablone?|plod (jablko)|koreň|tieň#Z kvetu jablone sa vyvinie plod, jablko.",
"[fy-u1-040 rastliny] Z ktorej časti rastliny je mrkva, ktorú jeme?|z koreňa|z kvetu|z listu#Mrkva, ktorú jeme, je koreň rastliny.",
"[fy-u1-041 rastliny] Čo v jablku môže dať vznik novému stromu?|semená|iba šťava bez semien|kôra#V jablku sú semená, z ktorých môže vyrásť nový strom.",
"[fy-u1-042 rastliny] Prečo sú pre nás rastliny dôležité?|lebo nám pomáhajú dýchať a dávajú potravu|lebo nám prekážajú na ceste|lebo nerobia nič užitočné#Rastliny sú dôležité, lebo nám pomáhajú dýchať a dávajú potravu.",
"[fy-u1-043 priroda] Ktoré zviera žije u nás doma ako miláčik?|mačka|srna|líška#Mačka žije u nás doma ako miláčik.",
"[fy-u1-044 priroda] Ktoré zviera patrí na farmu?|krava|veľryba|tučniak#Krava patrí na farmu medzi hospodárske zvieratá.",
"[fy-u1-045 priroda] Ktoré zviera žije vo voľnej prírode, nie ako domáci miláčik?|jeleň|pes|mačka#Jeleň žije vo voľnej prírode, nie ako domáci miláčik.",
"[fy-u1-046 priroda] Ako sa volá mláďa kravy?|teľa|kuriatko|prasiatko#Mláďa kravy je teľa.",
"[fy-u1-047 priroda] Ako sa volá mláďa sliepky?|kuriatko|teľa|šteňa#Mláďa sliepky je kuriatko.",
"[fy-u1-048 priroda] Komu sa šteňa najviac podobá?|psovi|kačici|rybe#Šteňa je mláďa psa, preto sa najviac podobá psovi.",
"[fy-u1-049 priroda] Ktoré zviera lieta?|vták|ryba|krt#Vták je zviera, ktoré lieta.",
"[fy-u1-050 priroda] Ktoré zviera žije vo vode a dýcha žiabrami?|ryba|pes|vrabec#Ryba žije vo vode a dýcha žiabrami.",
"[fy-u1-051 priroda] Ako sa máme správať k živým živočíchom?|ohľaduplne, neubližujeme im|môžeme im ubližovať|môžeme ich zahadzovať#K živým živočíchom sa správame ohľaduplne a neubližujeme im.",
"[fy-u1-052 obdobia] V ktorom období často padá sneh a je zima?|v zime|v lete|na jar, keď kvitnú čerešne#Sneh a mráz patria k zime.",
"[fy-u1-053 obdobia] V ktorom období je teplo a chodíme sa kúpať?|v lete|v zime|keď mrzne#V lete je teplo a chodíme sa kúpať.",
"[fy-u1-054 obdobia] V ktorom období stromy pučia a kvitnú prvé kvety?|na jar|v zime pri snehovej vánici|keď opadáva všetko lístie#Na jar stromy pučia a kvitnú prvé kvety.",
"[fy-u1-055 obdobia] V ktorom období padá zo stromov farebné lístie?|na jeseň|v lete, keď je všetko zelené|v zime pod snehom#Na jeseň padá zo stromov farebné lístie.",
"[fy-u1-056 obdobia] Čo si oblečieme, keď vonku mrzne?|čiapku, kabát a rukavice|plavky|krátke tričko bez rukávov#Keď vonku mrzne, oblečieme si čiapku, kabát a rukavice.",
"[fy-u1-057 priroda] Kam hodíme papier po desiate?|do koša na papier|na zem v parku|do potoka#Papier po desiate hodíme do koša na papier, aby sme triedili odpad.",
"[fy-u1-058 priroda] Je správne lámať živé konáre stromu len tak pre zábavu?|nie|áno|iba keď sa nám páčia#Živé konáre nelámeme pre zábavu, stromu by sme ublížili.",
"[fy-u1-059 priroda] Prečo máme chrániť prírodu?|aby v nej mohli žiť rastliny, zvieratá aj ľudia|lebo nám je to jedno|lebo príroda ochranu nepotrebuje#Prírodu chránime, aby v nej mohli žiť rastliny, zvieratá aj ľudia."
],
zaklad: [
"[fy-zaklad-001 skupenstva] Pri akej teplote zamŕza voda?|0 °C|10 °C|100 °C|−20 °C",
"[fy-zaklad-002 skupenstva] Pri akej teplote vrie voda (pri bežnom tlaku)?|100 °C|50 °C|0 °C|200 °C",
"[fy-zaklad-003 skupenstva] Ktorá látka je pri izbovej teplote kvapalná?|voda|ľad|kameň|drevo",
"[fy-zaklad-004 elektrina] Čo priťahuje magnet?|železný klinec|drevenú paličku|plastovú lyžičku|papier",
"[fy-zaklad-005 sily] Prečo predmet spadne na zem, keď ho pustíš?|priťahuje ho Zem (gravitácia)|fúka vietor|lebo je ráno",
"[fy-zaklad-006 vesmir] Okolo čoho obieha Zem?|okolo Slnka|okolo Mesiaca|okolo Marsu",
"[fy-zaklad-007 vesmir] Ako dlho trvá, kým sa Zem raz otočí okolo svojej osi?|približne 1 deň|1 týždeň|1 rok|1 hodinu",
"[fy-zaklad-008 vesmir] Ako dlho trvá, kým Zem obehne Slnko?|približne 1 rok|1 deň|1 mesiac",
"[fy-zaklad-009 rastliny] Čo potrebujú rastliny na rast?|svetlo, vodu a vzduch|len tmu|len piesok",
"[fy-zaklad-010 obdobia] Ktoré ročné obdobie nasleduje po jari?|leto|jeseň|zima",
"[fy-zaklad-011 svetlo_zvuk] Čo je zdrojom svetla?|Slnko|Mesiac|zrkadlo|okno#Mesiac iba odráža svetlo zo Slnka.",
"[fy-zaklad-012 elektrina] Ktorý materiál dobre vedie elektrický prúd?|meď|guma|drevo|plast#Meď je kov, ktorým elektrický prúd ľahko prechádza.",
"[fy-zaklad-013 voda_latky] Ktorý predmet bude plávať na vode?|drevená zátka|železný kľúč|kameň|minca#Suchá drevená zátka má menšiu hustotu než voda, preto pláva na hladine.",
"[fy-zaklad-014 skupenstva] Čo sa stane s ľadom na teplom slnku?|roztopí sa|zväčší sa|zmení sa na kameň#Ľad prijíma teplo a mení sa na kvapalnú vodu.",
"[fy-zaklad-015 skupenstva] Čo sa stane s vodou v mrazničke?|zamrzne|vyparí sa|zmizne#V mrazničke sa voda ochladí natoľko, že sa zmení na ľad.",
"[fy-zaklad-016 pocasie] Odkiaľ padá dážď?|z oblakov|zo zeme|zo Slnka#Keď kvapky vody v oblaku narastú, môžu z neho vypadnúť ako dážď.",
"[fy-zaklad-017 meranie] Čím meriame teplotu?|teplomerom|pravítkom|váhami|hodinami#Stupnica teplomera ukazuje, aké teplé alebo studené je merané miesto.",
"[fy-zaklad-018 meranie] Čím meriame dĺžku?|pravítkom alebo metrom|teplomerom|váhami|hodinami#Dĺžku odčítame zo stupnice na pravítku alebo meracom pásme.",
"[fy-zaklad-019 meranie] Čím meriame hmotnosť?|váhami|teplomerom|pravítkom|kompasom#Na váhach môžeš zistiť napríklad to, koľko gramov má jablko.",
"[fy-zaklad-020 meranie] Koľko centimetrov má 1 meter?|100|10|1 000|50#Desať úsekov po desať centimetrov vytvorí jeden meter.",
"[fy-zaklad-021 meranie] Koľko minút má 1 hodina?|60|100|30|24#Minútová ručička obíde ciferník za jednu hodinu a prejde pritom 60 dielikov.",
"[fy-zaklad-022 meranie] Koľko hodín má 1 deň?|24|12|60|100#Od polnoci do poludnia uplynie 12 hodín a do ďalšej polnoci ďalších 12.",
"[fy-zaklad-023 telo] Ktorým zmyslom počujeme?|sluchom|zrakom|čuchom|hmatom#Ušami zachytávame zvuky. Tento zmysel voláme sluch.",
"[fy-zaklad-024 telo] Ktorým orgánom dýchame?|pľúcami|žalúdkom|srdcom#Pri nádychu prúdi vzduch do pľúc, odkiaľ sa kyslík dostáva do krvi.",
"[fy-zaklad-025 vesmir] Kde vychádza Slnko?|na východe|na západe|na severe|na juhu#Zem sa otáča smerom na východ, preto ráno vidíme Slnko vychádzať na východnej strane oblohy.",
"[fy-zaklad-026 rastliny] Akú farbu majú listy väčšiny rastlín?|zelenú|modrú|čiernu#Väčšina listov obsahuje zelené farbivo zvané chlorofyl.",
"[fy-zaklad-027 svetlo_zvuk] Čo vznikne, keď svetlo dopadne na nepriehľadný predmet?|tieň|dúha|zvuk#Nepriehľadný predmet zablokuje svetlo. Za predmetom vznikne tieň.",
"[fy-zaklad-028 priroda] Ktoré zviera je cicavec?|pes|kapor|vrabec|žaba#Šteniatka pijú mlieko od mamy. Takto kŕmia mláďatá cicavce.",
"[fy-zaklad-029 vesmir] Ktorá planéta je najbližšie k Slnku?|Merkúr|Zem|Mars|Jupiter#Merkúr obieha najbližšie k Slnku. Za ním nasledujú Venuša a Zem.",
"[fy-zaklad-030 priroda] Čo potrebuje oheň na horenie?|vzduch (kyslík)|vodu|piesok#Drevo či papier pri horení spotrebúvajú kyslík zo vzduchu.",
"[fy-zaklad-031 priroda] T:Koľko nôh má pavúk?|8;osem#Pavúk má štyri páry nôh. Štyri páry sú osem nôh.",
"[fy-zaklad-032 meranie] T:Koľko dní má týždeň?|7;sedem#Od pondelka do nedele napočítaš sedem dní."
],
g67: [
"[fy-g67-001 meranie] Aká je základná jednotka dĺžky?|meter (m)|kilogram (kg)|sekunda (s)|liter (l)#Meter je základná jednotka dĺžky.",
"[fy-g67-002 meranie] Aká je základná jednotka hmotnosti?|kilogram (kg)|meter (m)|newton (N)|liter (l)#Kilogram je základná jednotka hmotnosti.",
"[fy-g67-003 meranie] Aká je základná jednotka času?|sekunda (s)|minúta (min)|hodina (h)|deň (d)#Sekunda je základná jednotka času.",
"[fy-g67-004 sily] Aká je jednotka sily?|newton (N)|joule (J)|watt (W)|kilogram (kg)#Sila sa meria v newtonoch (N).",
"[fy-g67-005 meranie] Koľko gramov má 1 kilogram?|1 000|100|10|10 000#Predpona kilo znamená tisíc.",
"[fy-g67-006 meranie] Koľko mililitrov má 1 liter?|1 000|100|10#Jeden liter obsahuje 1 000 mililitrov.",
"[fy-g67-007 meranie] Koľko metrov má 1 kilometer?|1 000|100|10 000#Jeden kilometer obsahuje 1 000 metrov.",
"[fy-g67-008 meranie] Koľko sekúnd má 1 minúta?|60|100|30#Jedna minúta obsahuje 60 sekúnd.",
"[fy-g67-009 meranie] Čo udáva hustota látky?|hmotnosť jednotkového objemu látky|rýchlosť pohybu|teplotu látky#Hustota vyjadruje hmotnosť pripadajúcu na jednotku objemu.",
"[fy-g67-010 meranie] Aká je približne hustota vody?|1 000 kg/m³|100 kg/m³|10 kg/m³|1 kg/m³#Hustota vody je približne 1 000 kg na meter kubický.",
"[fy-g67-011 sily] Kúsok dreva pláva na vode. Čím to vysvetlíš?|má menšiu hustotu ako voda|má väčšiu hustotu ako voda|je vždy suché#Tento kus dreva má menšiu priemernú hustotu ako voda.",
"[fy-g67-012 meranie] Čím meriame objem kvapaliny?|odmerným valcom|teplomerom|silomerom#Odmerný valec má stupnicu na meranie objemu kvapaliny.",
"[fy-g67-013 sily] Čím meriame silu?|silomerom|teplomerom|odmerným valcom#Silomer meria silu v newtonoch.",
"[fy-g67-014 sily] Ako z dráhy a času vypočítame priemernú rýchlosť?|v = s : t|v = s · t|v = t : s#Celkovú prejdenú dráhu vydelíme časom pohybu.",
"[fy-g67-015 sily] T:Auto prešlo 120 km za 2 hodiny. Aká bola jeho priemerná rýchlosť v km/h?|60#v = s : t = 120 : 2 = 60 km/h",
"[fy-g67-016 sily] T:Cyklista ide rýchlosťou 15 km/h. Koľko km prejde za 3 hodiny?|45#s = v · t = 15 · 3 = 45 km",
"[fy-g67-017 sily] T:Chodec prejde 10 km rýchlosťou 5 km/h. Koľko hodín ide?|2#t = s : v = 10 : 5 = 2 h",
"[fy-g67-018 sily] T:Bežec prebehol 100 m za 20 s. Aká bola jeho rýchlosť v m/s?|5#v = 100 : 20 = 5 m/s",
"[fy-g67-019 meranie] Koľko km/h je 10 m/s?|36 km/h|10 km/h|100 km/h|3,6 km/h#1 m/s = 3,6 km/h",
"[fy-g67-020 sily] Ktorá sila spôsobuje, že predmety padajú na zem?|gravitačná sila|trecia sila|magnetická sila#Gravitačná sila priťahuje predmety k Zemi.",
"[fy-g67-021 sily] Ktorá sila brzdí sánky na snehu?|trecia sila|gravitačná sila|vztlaková sila#Trenie pôsobí proti šmýkaniu saní po snehu.",
"[fy-g67-022 sily] Akou silou približne pôsobí Zem na teleso s hmotnosťou 1 kg?|10 N|1 N|100 N|0,1 N#Presnejšie je to 9,81 N.",
"[fy-g67-023 sily] T:Akou silou (v N) pôsobí Zem na teleso s hmotnosťou 5 kg? Ber g = 10 N/kg.|50#F = m · g = 5 · 10 = 50 N",
"[fy-g67-024 skupenstva] Pri akej teplote sa topí ľad?|0 °C|100 °C|−10 °C|4 °C#Ľad sa pri bežnom tlaku topí pri 0 °C.",
"[fy-g67-025 skupenstva] Ako sa volá zmena kvapaliny na plyn?|vyparovanie|topenie|tuhnutie|kondenzácia#Pri vyparovaní sa kvapalina mení na plyn.",
"[fy-g67-026 skupenstva] Ako sa volá zmena kvapaliny na pevnú látku?|tuhnutie|topenie|vyparovanie#Pri tuhnutí sa kvapalina mení na pevnú látku.",
"[fy-g67-027 skupenstva] Ako sa volá zmena plynu na kvapalinu?|kondenzácia (skvapalňovanie)|tuhnutie|topenie#Pri kondenzácii sa plyn mení na kvapalinu.",
"[fy-g67-028 skupenstva] Čo sa deje s väčšinou látok pri zahrievaní?|zväčšujú svoj objem|zmenšujú svoj objem|strácajú hmotnosť#Väčšina látok sa pri zahrievaní rozpína.",
"[fy-g67-029 skupenstva] Ktorý materiál je dobrý tepelný izolant?|vlna|meď|hliník|železo#Vlna spomaľuje prenos tepla, pretože zadržiava vzduch.",
"[fy-g67-030 sily] Ako sa volá pohyb, pri ktorom sa rýchlosť nemení?|rovnomerný|zrýchlený|spomalený#Pri rovnomernom pohybe sa rýchlosť nemení.",
"[fy-g67-031 meranie] Koľko minút je 0,5 hodiny?|30|50|5|60#Pol hodiny je 30 minút.",
"[fy-g67-032 meranie] V akých jednotkách bežne udávame teplotu?|v stupňoch Celzia (°C)|v metroch (m)|v newtonoch (N)#Teplotu bežne meriame v stupňoch Celzia.",
"[fy-g67-033 meranie] T:Koľko centimetrov je 2,5 m?|250#1 m = 100 cm",
"Vozík prejde 12 m za 3 s. Aká je jeho rýchlosť?|4 m/s|9 m/s|36 m/s#Rýchlosť je dráha delená časom: 12 ÷ 3 = 4 m/s.",
"Odmerný valec ukazuje 40 ml vody. Kameň úplne ponoríme a hladina stúpne na 55 ml. Aký je objem kameňa?|15 ml|55 ml|95 ml#Úplne ponorený kameň vytlačil 55 − 40 = 15 ml vody, čo je jeho objem.",
"Kovová lyžica a drevená lyžica sú v teplej polievke. Ktorá rukoväť sa zohreje rýchlejšie?|kovová|drevená|obe zostanú vždy ľadové#Kov vedie teplo lepšie než drevo, preto sa kovová rukoväť zohreje skôr.",
"Na stole leží zošit. Ktorá sila pôsobí na zošit smerom nadol?|gravitačná sila|magnetická sila|vztlaková sila#Zem priťahuje zošit gravitačnou silou smerom nadol.",
"Voda v tanieriku sa cez deň zmenšila, hoci nepršalo. Čo sa stalo?|časť vody sa vyparila|voda zamrzla|voda sa zmenila na kov#Kvapalná voda sa môže meniť na neviditeľnú vodnú paru a odísť do vzduchu.",
"Ktorý údaj najlepšie ukáže, či sa voda pri zohrievaní ohrieva?|teplota meraná teplomerom v rovnakých časoch|farba hrnca na konci|dĺžka varešky#Opakované merania teploty ukážu, ako sa voda menila v čase.",
"Prečo sa na chladnom pohári zvonka objavia kvapky?|vodná para zo vzduchu skondenzuje|voda prejde cez sklo|sklo vytvorí novú vodu#Vodná para pri chladnom povrchu chladne a mení sa na kvapalné kvapky.",
"Dve kocky majú rovnaký objem 10 cm³. Kocka A má hmotnosť 20 g a B 30 g. Ktorá má väčšiu hustotu?|B|A|majú rovnakú hustotu#Pri rovnakom objeme má väčšiu hustotu kocka s väčšou hmotnosťou, teda B."
],
g89: [
"[fy-g89-001 energia] Aká je jednotka práce a energie?|joule (J)|watt (W)|newton (N)|volt (V)#Práca aj energia sa merajú v jouloch.",
"[fy-g89-002 energia] Aká je jednotka výkonu?|watt (W)|joule (J)|ampér (A)|ohm (Ω)#Výkon sa meria vo wattoch.",
"[fy-g89-003 elektrina] Aká je jednotka elektrického prúdu?|ampér (A)|volt (V)|ohm (Ω)|watt (W)#Elektrický prúd sa meria v ampéroch.",
"[fy-g89-004 elektrina] Aká je jednotka elektrického napätia?|volt (V)|ampér (A)|joule (J)|newton (N)#Napätie sa meria vo voltoch.",
"[fy-g89-005 elektrina] Aká je jednotka elektrického odporu?|ohm (Ω)|volt (V)|watt (W)|ampér (A)#Elektrický odpor sa meria v ohmoch.",
"[fy-g89-006 elektrina] Ako znie Ohmov zákon?|I = U : R|I = U · R|I = R : U#Ohmov zákon: prúd sa rovná napätiu delenému odporom.",
"[fy-g89-007 elektrina] T:Napätie je 12 V a odpor 4 Ω. Aký prúd (v A) prechádza obvodom?|3#I = U : R = 12 : 4 = 3 A",
"[fy-g89-008 elektrina] T:Odpor je 10 Ω a prúd 2 A. Aké je napätie (vo V)?|20#U = R · I = 10 · 2 = 20 V",
"[fy-g89-009 energia] Ako vypočítame prácu stálej sily, ktorá pôsobí v smere pohybu?|W = F · s|W = F : s|W = m · t#V tomto prípade vynásobíme veľkosť sily dráhou, na ktorej pôsobila.",
"[fy-g89-010 energia] T:Sila 50 N posunie debnu o 4 m. Akú prácu (v J) vykoná?|200#W = F · s = 50 · 4 = 200 J",
"[fy-g89-011 energia] Ako vypočítame priemerný výkon z vykonanej práce a času?|P = W : t|P = W · t|P = F · m#Vykonanú prácu vydelíme časom, za ktorý sa vykonala.",
"[fy-g89-012 energia] T:Motor vykoná prácu 600 J za 3 s. Aký je jeho výkon (vo W)?|200#P = W : t = 600 : 3 = 200 W",
"[fy-g89-013 energia] Akú energiu má teleso vďaka svojmu pohybu?|pohybovú (kinetickú)|polohovú (potenciálnu)|chemickú#Pohybujúce sa teleso má pohybovú energiu.",
"[fy-g89-014 energia] Akú energiu má kniha položená na vysokej poličke?|polohovú (potenciálnu)|pohybovú (kinetickú)|elektrickú#Kniha vo výške má gravitačnú polohovú energiu.",
"[fy-g89-015 energia] Čo platí o celkovej energii sústavy, ktorá si s okolím nevymieňa látku ani energiu?|zachováva sa|stále rastie|stále klesá#Vo vnútri môžu prebiehať premeny energie. Ak energia cez hranicu sústavy neprechádza, jej celkové množstvo sa nemení.",
"[fy-g89-016 energia] Na akú energiu mení žiarovka elektrickú energiu?|na svetelnú a tepelnú|na pohybovú|na chemickú#Žiarovka mení elektrickú energiu na svetlo a teplo.",
"[fy-g89-017 energia] Na akú energiu mení elektromotor elektrickú energiu?|na pohybovú (mechanickú)|na svetelnú|na chemickú#Elektromotor mení elektrickú energiu na pohyb.",
"[fy-g89-018 energia] Ktorý zdroj energie je obnoviteľný?|slnečná energia|uhlie|ropa|zemný plyn#Slnečná energia sa prirodzene obnovuje a nemíňa sa ako fosílne palivá.",
"[fy-g89-019 elektrina] Ako sú zapojené spotrebiče v domácnosti?|paralelne (vedľa seba)|sériovo (za sebou)|bez vodičov#Paralelné zapojenie umožňuje spotrebičom fungovať nezávisle.",
"[fy-g89-020 elektrina] Čo platí pre prúd v sériovom zapojení?|je všade rovnaký|v každom spotrebiči je iný|je nulový#V sériovom obvode prechádza každou časťou rovnaký prúd.",
"[fy-g89-021 elektrina] Čím meriame elektrický prúd?|ampérmetrom|voltmetrom|teplomerom#Ampérmeter meria elektrický prúd.",
"[fy-g89-022 elektrina] Ako zapájame voltmeter?|paralelne k spotrebiču|sériovo so spotrebičom|vôbec ho nezapájame#Voltmeter sa pripája paralelne ku koncom spotrebiča.",
"[fy-g89-023 svetlo_zvuk] Akou rýchlosťou sa približne šíri svetlo vo vákuu?|300 000 km/s|340 m/s|300 km/h|1 000 m/s#Vo vákuu prejde svetlo približne 300 000 km za sekundu.",
"[fy-g89-024 svetlo_zvuk] Akou rýchlosťou sa približne šíri zvuk vo vzduchu?|340 m/s|300 000 km/s|3 m/s|34 000 m/s#Zvuk sa vo vzduchu šíri približne 340 metrov za sekundu.",
"[fy-g89-025 elektrina] Ktoré póly dvoch magnetov sa priťahujú?|nesúhlasné (severný a južný)|súhlasné (dva severné)|žiadne#Nesúhlasné póly magnetov sa priťahujú; súhlasné sa odpudzujú.",
"[fy-g89-026 elektrina] Čo vzniká okolo vodiča, ktorým prechádza prúd?|magnetické pole|zvuk|dúha#Elektrický prúd vytvára okolo vodiča magnetické pole.",
"[fy-g89-027 svetlo_zvuk] Čo nastáva pri dopade svetla na zrkadlo?|odraz svetla|lom svetla|pohltenie všetkého svetla#Zrkadlo odráža dopadajúce svetlo.",
"[fy-g89-028 svetlo_zvuk] Čo vznikne, keď biele svetlo prejde hranolom?|spektrum farieb (dúha)|tieň|zvuk#Hranol rozkladá biele svetlo na spektrum farieb.",
"[fy-g89-029 energia] T:Koľko wattov je 2 kW?|2000;2 000#Jeden kilowatt sa rovná 1 000 wattom.",
"[fy-g89-030 energia] T:Koľko joulov je 3 kJ?|3000;3 000#Jeden kilojoule sa rovná 1 000 joulom.",
"[fy-g89-031 meranie] Ako vypočítame hustotu?|ρ = m : V|ρ = m · V|ρ = V : m#Hustota sa rovná hmotnosti delenej objemom.",
"[fy-g89-032 sily] Ako vypočítame priemerný tlak kolmej sily na plochu?|p = F : S|p = F · S|p = S : F#Veľkosť kolmej sily vydelíme obsahom plochy, na ktorú pôsobí.",
"[fy-g89-033 sily] Aká je jednotka tlaku?|pascal (Pa)|newton (N)|joule (J)|kilogram (kg)#Tlak sa meria v pascaloch.",
"Motor vykoná prácu 600 J za 3 s. Aký má výkon?|200 W|1 800 W|603 W#Výkon je práca delená časom: 600 ÷ 3 = 200 W.",
"V obvode je odpor 4 Ω a napätie 12 V. Aký prúd tečie obvodom?|3 A|48 A|8 A#Podľa Ohmovho zákona I = U ÷ R, teda 12 ÷ 4 = 3 A.",
"Prečo sú domáce spotrebiče zapojené paralelne?|každý môže fungovať aj po vypnutí iného|vypnutie jedného vždy vypne všetky|každý dostane inú batériu#V paralelných vetvách má každý spotrebič vlastnú cestu prúdu.",
"Dve žiarovky sú v sérii. Jedna praskne a obvod sa otvorí. Čo sa stane s druhou?|zhasne|bude svietiť jasnejšie|zmení sa na batériu#V sériovom obvode prerušenie zastaví prúd v celej slučke.",
"Svetlo prejde zo vzduchu do skla a zmení smer. Ako sa jav volá?|lom svetla|odraz svetla|vyparovanie#Pri prechode medzi látkami sa svetlo môže odkloniť; to je lom.",
"Kniha s hmotnosťou 2 kg je na polici 3 m vysoko. Pri g ≈ 10 N/kg, akú má približne polohovú energiu?|60 J|6 J|15 J#Polohová energia ≈ mgh = 2 × 10 × 3 = 60 J.",
"Dve rovnaké fľaše obalíš rôznymi materiálmi. Ako porovnáš, ktorý lepšie udrží vodu teplú?|rovnaké množstvo vody, počiatočná teplota, hrúbka obalu aj čas merania|rovnaký čas, ale v jednej fľaši voda na začiatku teplejšia|rovnaké obaly, ale každá fľaša v inej miestnosti#Pri rovnakej hrúbke obalu a rovnakých podmienkach porovnáme pokles teploty. Menší pokles znamená lepšiu izoláciu.",
"Lampa svieti na bielu stenu. Aký predmet vytvorí najzreteľnejší tieň?|nepriehľadná kniha|číre sklo|čistá voda#Nepriehľadná kniha zastaví svetlo; číre sklo a voda ho väčšinou prepúšťajú."
]
},
chemia: {
u6: [ /* 6. ročník – Učiteľ 23. 11. 2026 (otazky_hra/chemia_6), len pri prepínači „chémia od 6. ročníka“ */
"[ch-u6-001 latky] Čo skúma chémia?|látky, ich vlastnosti a premeny|iba živé organizmy|iba pohyb telies a sily|iba počasie a podnebie#Chémia je veda o látkach: skúma ich zloženie, vlastnosti a to, ako sa menia na iné látky.",
"[ch-u6-002 bezpecnost] Ktorú ochrannú pomôcku si pred pokusom nasadíme na oči?|ochranné okuliare|laboratórny plášť|rukavice|rúško#Oči chránime ochrannými okuliarmi, aby sa do nich nedostala chemikália. Plášť a rukavice chránia telo a ruky.",
"[ch-u6-003 bezpecnost] Čo označuje výstražný piktogram s plameňom?|horľavinu|žieravinu|látku vhodnú na jedenie|látku, ktorú treba zmraziť#Piktogram s plameňom označuje horľavú látku. Pri práci s ňou nesmie byť v jej blízkosti otvorený oheň.",
"[ch-u6-004 bezpecnost] Čo označuje výstražný piktogram, na ktorom látka poleptáva ruku a podložku?|žieravinu|horľavinu|výbušninu|neškodnú látku#Tento piktogram označuje žieravinu: látka môže poleptať kožu, oči alebo poškodiť materiál.",
"[ch-u6-005 bezpecnost] Čo nesmieme urobiť s neznámou látkou v laboratóriu?|ochutnať ju|prečítať označenie na fľaši|použiť ochranné pomôcky|postupovať podľa návodu#Chemikálie nikdy neochutnávame. Vlastnosti zisťujeme pozorovaním a predpísanými pokusmi.",
"[ch-u6-006 bezpecnost] Ktorá laboratórna pomôcka slúži na odmeranie objemu kvapaliny?|odmerný valec|laboratórna lyžička|stojan|kahan#Objem kvapaliny odmeriame odmerným valcom. Lyžičkou naberáme tuhé látky, kahan slúži na zahrievanie.",
"[ch-u6-007 latky] Ktorú vlastnosť látky zistíme opatrne čuchom?|zápach alebo vôňu|hustotu|teplotu varu|tvrdosť#Zápach a vôňu zisťujeme opatrne čuchom, nie priamym vdýchnutím z nádoby. Hustotu, teplotu varu ani tvrdosť čuchom nezistíme.",
"[ch-u6-008 latky] Ktorá z týchto látok sa vo vode dobre rozpúšťa?|kuchynská soľ|piesok|kriedový prášok|jedlý olej#Kuchynská soľ sa vo vode rozpúšťa. Piesok, kriedový prášok ani olej sa vo vode nerozpustia, s vodou tvoria rôznorodú zmes.",
"[ch-u6-009 latky] Ktorá z týchto látok je horľavá?|etanol (lieh)|piesok|voda|kuchynská soľ#Etanol (lieh) je horľavina. Piesok, voda ani kuchynská soľ nehoria.",
"[ch-u6-010 latky] Čím sa líši topenie od rozpúšťania?|pri topení sa mení skupenstvo látky, pri rozpúšťaní sa látka rozptýli v rozpúšťadle|topenie a rozpúšťanie sú vždy ten istý dej|pri topení látka vždy navždy zmizne|pri rozpúšťaní látka vždy zhorí#Ľad sa topí na vodu: mení sa len skupenstvo. Cukor sa vo vode rozpúšťa, ale ostáva cukrom; vo vode ho len prestávame vidieť.",
"[ch-u6-011 latky] Prečo olej vo vode vypláva na povrch?|má menšiu hustotu ako voda|má väčšiu hustotu ako voda|voda ho priťahuje magnetom|olej je vždy teplejší ako voda#Látka s menšou hustotou ako voda pláva na hladine. Olej má menšiu hustotu, preto ostáva na hladine.",
"[ch-u6-012 latky] Ktorá vlastnosť vyjadruje, ako veľmi povrch látky odoláva poškriabaniu?|tvrdosť|zápach|horľavosť|chuť#Tvrdosť vyjadruje, ako veľmi látka odoláva poškriabaniu alebo odieraniu. Zápach, horľavosť ani chuť o tom nehovoria.",
"[ch-u6-013 zmesi] Čo je chemicky čistá látka?|látka, ktorá nie je zmesou iných látok a má stále zloženie|každá látka, ktorú umyjeme vodou|každá priesvitná kvapalina|každý výrobok z obchodu#Chemicky čistá látka má stále zloženie a stále vlastnosti. Nie je zmesou viacerých rôznych látok.",
"[ch-u6-014 zmesi] Ktorá z týchto látok je chemicky čistá?|destilovaná voda|morská voda|vzduch|sladký čaj#Destilovaná voda je v školských pokusoch príklad chemicky čistej látky. Morská voda, vzduch aj čaj sú zmesi.",
"[ch-u6-015 zmesi] Čím sa zmes líši od chemicky čistej látky?|zmes obsahuje viacero látok, ktoré si spravidla zachovávajú svoje vlastnosti|zmes vždy horí|zmes má vždy len jednu zložku|chemicky čistú látku vždy oddelíme filtráciou#Zmes vzniká zmiešaním viacerých látok. Tieto zložky si väčšinou zachovávajú svoje vlastnosti a často ich vieme vhodnou metódou oddeliť.",
"[ch-u6-016 zmesi] Ktorá zmes je rôznorodá (heterogénna)?|olej vo vode|cukor úplne rozpustený vo vode|vzduch|kuchynská soľ rozpustená vo vode#V rôznorodej zmesi zložky rozoznáme zrakom alebo lupou. Olej vo vode tvorí viditeľné vrstvy. Cukor alebo soľ úplne rozpustené vo vode aj vzduch sú rovnorodé zmesi.",
"[ch-u6-017 zmesi] Ktorá zmes je rovnorodá (homogénna)?|bronz (zliatina medi a cínu)|piesok vo vode|zeleninový šalát|žula#Zliatina je rovnorodá zmes kovov; zložky v nej voľným okom nerozoznáme. Piesok vo vode, šalát aj žula sú rôznorodé zmesi.",
"[ch-u6-018 zmesi] Ako sa volá rovnorodá zmes rozpustenej látky a rozpúšťadla?|roztok|suspenzia|zrazenina|para#Roztok je rovnorodá zmes, napríklad cukor rozpustený vo vode. Rozpúšťadlo a rozpustená látka v ňom voľným okom neodlíšime.",
"[ch-u6-019 zmesi] Čo je rozpúšťadlom v roztoku cukru vo vode?|voda|cukor|vzduch|lyžica#Rozpúšťadlo je látka, v ktorej sa druhá látka rozpúšťa. Vo vodnom roztoku cukru je rozpúšťadlom voda a rozpustenou látkou cukor.",
"[ch-u6-020 zmesi] Čo sa stane, keď do nasýteného roztoku soli pri rovnakej teplote pridáme ešte soľ a zamiešame?|soľ sa už nerozpustí a ostane na dne|soľ sa vždy celá rozpustí|voda sa zmení na ľad|soľ sa zmení na plyn#V nasýtenom roztoku je pri danej teplote rozpustené najviac látky, koľko sa dokáže rozpustiť. Ďalšia soľ ostane nerozpustená.",
"[ch-u6-021 oddelovanie] Ako sa volá oddeľovanie zložiek zmesi cez filtračný papier?|filtrácia|destilácia|kryštalizácia|sublimácia#Pri filtrácii prejde kvapalina cez filtračný papier a nerozpustené čiastočky ostanú na filtri.",
"[ch-u6-022 oddelovanie] Na čo slúži usadzovanie?|na oddelenie ťažších nerozpustených čiastočiek, ktoré klesnú na dno|na premenu vody na paru|na rozpúšťanie kovov|na meranie teploty#Pri usadzovaní klesnú ťažšie čiastočky na dno. Číru kvapalinu nad nimi potom môžeme opatrne zliať.",
"[ch-u6-023 oddelovanie] Ktorou metódou oddelíme rozpustenú kuchynskú soľ od vody tak, aby nám soľ ostala v miske?|odparovaním|filtráciou|magnetom|usadzovaním#Rozpustená soľ prejde s vodou cez filter. Usadzovaním sa nedá oddeliť, lebo na dno neklesne. Po odparení vody ostane soľ v miske.",
"[ch-u6-024 oddelovanie] Čím sa destilácia líši od obyčajného odparovania?|pri destilácii paru zachytíme a skondenzujeme naspäť na kvapalinu|destilácia prebieha iba v mrazničke|pri destilácii látky vždy zhoria|destilácia slúži len na oddelenie piesku#Pri destilácii sa kvapalina odparí a jej para sa v chladiči opäť premení na kvapalinu. Tak získame napríklad destilovanú vodu.",
"[ch-u6-025 oddelovanie] Ako sa volá vylučovanie rozpustenej látky z roztoku v podobe kryštálov?|kryštalizácia|filtrácia|horenie|magnetické oddeľovanie#Kryštalizácia je metóda, pri ktorej z roztoku vznikajú kryštály rozpustenej látky, napríklad kuchynskej soli.",
"[ch-u6-026 oddelovanie] Ako oddelíme farebné zložky atramentu na filtračnom papieri?|chromatografiou|magnetom|tavením|vážením#Chromatografia rozdelí zložky zmesi podľa toho, ako rýchlo putujú po papieri. Tak vieme oddeliť farby v atramente.",
"[ch-u6-027 oddelovanie] Prečo filtráciou neoddelíme cukor rozpustený vo vode?|rozpustený cukor prechádza spolu s vodou cez filtračný papier|cukor je príliš ťažký pre filter|filtračný papier cukor spáli|cukor je kov#Filter zachytí len nerozpustené čiastočky. Rozpustená látka je súčasťou roztoku, a preto cez filtračný papier prejde.",
"[ch-u6-028 voda] Ako nazývame vodu vyčistenú destiláciou?|destilovaná voda|minerálna voda|odpadová voda|morská voda#Destiláciou získame destilovanú vodu. Je to príklad chemicky čistej vody, bez rozpustených solí typických pre minerálnu alebo morskú vodu.",
"[ch-u6-029 voda] Ktorá voda je určená na pitie?|pitná voda|odpadová voda|úžitková voda určená na splachovanie|voda z mláky pri ceste#Pitná voda spĺňa zdravotné požiadavky na pitie. Odpadová ani úžitková voda na pitie nie sú určené.",
"[ch-u6-030 voda] Kam zaraďujeme dažďovú vodu podľa miesta výskytu?|medzi zrážkové vody|medzi podzemné vody|medzi odpadové vody|medzi destilované vody#Podľa výskytu delíme vody na zrážkové, povrchové a podzemné. Dažďová voda je zrážková.",
"[ch-u6-031 voda] Ktorá voda patrí medzi povrchové vody?|voda v rieke|voda v hlbokej studni pod zemou|dažďové kvapky ešte vo vzduchu|destilovaná voda v laboratóriu#Povrchové vody sú napríklad rieky, jazerá a rybníky. Voda v studni je podzemná, dážď ešte vo vzduchu je zrážková voda.",
"[ch-u6-032 voda] Prečo čistíme odpadové vody v čistiarni?|aby sme znížili znečistenie riek a životného prostredia|aby voda rýchlejšie zamrzla|aby sme z vody vždy získali zlato|aby voda stratila skupenstvo#Odpadové vody obsahujú nečistoty, ktoré by poškodili prírodu. V čistiarni sa voda upraví a až potom sa vracia do tokov.",
"[ch-u6-033 voda] Ktoré tvrdenie o pitnej vode z vodovodu je správne?|je to zmes, lebo obsahuje aj rozpustené látky|je to vždy destilovaná voda|je to chemicky čistý oxid uhličitý|neobsahuje žiadne rozpustené látky#Pitná voda z vodovodu nie je destilovaná. Obsahuje malé množstvo rozpustených látok, ktoré ovplyvňujú jej chuť a vlastnosti.",
"[ch-u6-034 vzduch] Čím je vzduch z chemického hľadiska?|zmesou plynov|chemicky čistou látkou|jediným chemickým prvkom|kvapalinou#Vzduch je rovnorodá zmes plynov. Najviac je v ňom dusíka a kyslíka, v menšom množstve aj ďalších plynov a vodnej pary.",
"[ch-u6-035 vzduch] Ktorý plyn tvorí najväčšiu časť vzduchu?|dusík|kyslík|oxid uhličitý|vodná para#Najväčšiu časť vzduchu tvorí dusík, približne 78 %. Kyslíka je približne 21 %, oxidu uhličitého a vodnej pary je oveľa menej.",
"[ch-u6-036 vzduch] Ktorý plyn patrí medzi skleníkové plyny a pribúda spaľovaním uhlia, ropy a zemného plynu?|oxid uhličitý|kyslík|dusík|hélium#Oxid uhličitý je skleníkový plyn. Vo vzduchu ho je málo, ale jeho množstvo rastie najmä spaľovaním fosílnych palív.",
"[ch-u6-037 vzduch] Načo je dôležitá ozónová vrstva vysoko v atmosfére?|zachytáva časť škodlivého ultrafialového žiarenia zo Slnka|vyrába pitnú vodu|bráni dýchaniu na Zemi|spôsobuje zemetrasenia#Ozónová vrstva v stratosfére chráni živé organizmy pred nadmerným ultrafialovým žiarením zo Slnka.",
"[ch-u6-038 reakcie] Ktorý dej je fyzikálnou zmenou, nie chemickou premenou?|vyparovanie vody z mokrého prádla|horenie sviečky|hrdzavenie bicykla|reakcia octu so sódou bikarbónou#Pri vyparovaní ostáva voda vodou, mení sa len skupenstvo. Pri horení, hrdzavení aj pri reakcii octu so sódou vznikajú nové látky.",
"[ch-u6-039 reakcie] Čo je typickým znakom, že prebehla chemická premena?|vznikne nová látka s inými vlastnosťami|zmení sa len tvar telesa|látka sa len zohreje a ostane rovnaká|zmes sa len preleje do inej nádoby#Pri chemickej premene vznikajú nové látky. Často to sprevádza zmena farby, únik plynu, vznik zrazeniny alebo uvoľnenie tepla.",
"[ch-u6-040 reakcie] Čo je potrebné na horenie sviečky okrem horľavej látky a zapálenia?|kyslík (prístup vzduchu)|tma v miestnosti|magnet vedľa sviečky|destilovaná voda namiesto vzduchu#Horenie je chemická premena, na ktorú treba kyslík. Preto oheň bez prístupu vzduchu zhasne."
],
zaklad: [
"[ch-zaklad-001 voda] V akom skupenstve je ľad?|pevnom|kvapalnom|plynnom",
"[ch-zaklad-002 voda] V akom skupenstve je vodná para?|plynnom|pevnom|kvapalnom",
"[ch-zaklad-003 latky] V akom skupenstve je mlieko?|kvapalnom|plynnom|pevnom",
"[ch-zaklad-004 latky] Ktorá látka je plyn?|vzduch|piesok|olej|soľ",
"[ch-zaklad-005 zmesi] Čo sa stane s cukrom vo vode, keď ho zamiešaš?|rozpustí sa|zhorí|zmení sa na kameň",
"[ch-zaklad-006 oddelovanie] Ako oddelíme piesok od vody?|prefiltrujeme cez papierový filter|zamrazíme ich|pridáme cukor",
"[ch-zaklad-007 oddelovanie] Ako dostaneme soľ späť zo slanej vody?|necháme vodu odpariť|vodu zamiešame|pridáme ľad",
"[ch-zaklad-008 zmesi] Čo je zmes?|látka zložená z viacerých látok|iba čistá voda|iba jeden kov",
"[ch-zaklad-009 zmesi] Ktorá látka je zmes?|morská voda|destilovaná voda|zlato",
"[ch-zaklad-010 vzduch] Čím uhasíme malý plamienok sviečky?|prikryjeme ho pohárom|pridáme papier|prilejeme olej#Bez vzduchu oheň zhasne.",
"[ch-zaklad-011 reakcie] Čo zostane po horení dreva?|popol|cukor|železo#Popol je pevný zvyšok s minerálnymi látkami z dreva.",
"[ch-zaklad-012 vzduch] Ktorý plyn potrebujeme na dýchanie?|kyslík|oxid uhličitý|hélium#Bunky využívajú kyslík pri získavaní energie zo živín.",
"[ch-zaklad-013 vzduch] Ktorý plyn vydychujeme viac, ako ho vdychujeme?|oxid uhličitý|kyslík|vodík#Pri získavaní energie v bunkách vzniká oxid uhličitý. Krv ho prenesie do pľúc a vydýchneme ho.",
"[ch-zaklad-014 reakcie] Čo spôsobuje hrdzavenie železa?|vlhkosť a vzduch|tma|teplo zo Slnka#Železo v prítomnosti vody a kyslíka postupne vytvára hrdzu.",
"[ch-zaklad-015 latky] Ktorá látka je kov?|železo|drevo|sklo|papier#Železo patrí medzi kovy. Dá sa tvarovať a vedie elektrický prúd.",
"[ch-zaklad-016 latky] Ktorý kov je pri izbovej teplote kvapalný?|ortuť|železo|zlato|meď#Ortuť má teplotu topenia nižšiu než izbová teplota, preto je pri nej kvapalná.",
"[ch-zaklad-017 latky] Prečo dávame jedlo do chladničky?|aby sa pomalšie kazilo|aby bolo ťažšie|aby zmenilo farbu#Chlad spomaľuje množenie mnohých mikroorganizmov, ktoré spôsobujú kazenie jedla.",
"[ch-zaklad-018 latky] Čo sa stane s maslom na horúcej panvici?|roztopí sa|zamrzne|zmení sa na kov#Maslo zohriatím zmäkne a prejde z pevného do kvapalného stavu.",
"[ch-zaklad-019 voda] Ako sa volá zmena vody na ľad?|tuhnutie (mrznutie)|topenie|vyparovanie#Keď sa kvapalná voda zmení na pevný ľad, hovoríme o tuhnutí alebo mrznutí.",
"[ch-zaklad-020 voda] Ako sa volá zmena ľadu na vodu?|topenie|tuhnutie|kondenzácia#Keď ľad získava teplo a mení sa na kvapalnú vodu, topí sa.",
"[ch-zaklad-021 latky] Čo sa objaví na studenom okne, keď varíme vodu?|kvapôčky vody|piesok|soľ#Vodná para zo vzduchu sa na studenom skle ochladí a skondenzuje na kvapky.",
"[ch-zaklad-022 latky] Akú chuť má citrón?|kyslú|sladkú|slanú#Citrónovej šťave dáva kyslú chuť najmä kyselina citrónová.",
"[ch-zaklad-023 kyseliny] Ktorá látka je kyslá?|ocot|cukor|voda#Ocot je vodný roztok, ktorý obsahuje kyselinu octovú.",
"[ch-zaklad-024 latky] Kam patrí plastová fľaša?|do žltého kontajnera|do zeleného kontajnera|do modrého kontajnera",
"[ch-zaklad-025 latky] Kam patrí papier?|do modrého kontajnera|do zeleného kontajnera|do žltého kontajnera",
"[ch-zaklad-026 latky] Kam patrí sklo?|do zeleného kontajnera|do modrého kontajnera|do žltého kontajnera",
"[ch-zaklad-027 latky] Z čoho sa vyrába sklo?|z piesku|z dreva|z mlieka#Kremičitý piesok je hlavnou surovinou pri výrobe bežného skla.",
"[ch-zaklad-028 latky] Z čoho sa vyrába papier?|z dreva|zo skla|zo železa#Bežný papier tvorí spleť rastlinných vláken. Často pochádzajú z dreva alebo zo zberového papiera.",
"[ch-zaklad-029 zmesi] Ktorá látka sa vo vode nerozpustí?|olej|soľ|cukor#Olej sa s vodou nemieša do jedného roztoku. Po odstátí vytvorí samostatnú vrstvu.",
"[ch-zaklad-030 voda] Čo je para?|voda v plynnom skupenstve|voda v pevnom skupenstve|dym z ohňa#Vodná para je plynná voda. Biely obláčik nad šálkou už tvoria drobné kvapky.",
"[ch-zaklad-031 voda] T:Koľko skupenstiev vody poznáš (ľad, voda, para)?|3;tri#Ľad je pevný, kvapalná voda tečie a vodná para je plyn.",
"Na stole je kocka ľadu a pohár tekutej vody. Čo majú spoločné?|je to tá istá látka|majú rovnaký tvar|obe sa dajú prelievať#Ľad a kvapalná voda sú dve skupenstvá tej istej látky.",
"V džbáne limonády sú viditeľné jadierka. Čím ich pri nalievaní zachytíš?|sitkom|teplomerom|lyžičkou cukru#Tekutina pretečie cez otvory sitka. Väčšie jadierka sa cez ne nezmestia.",
"Otvoríš fľašu a vodu preleješ do širšieho pohára. Nič sa nevyleje. Čo zostane rovnaké?|množstvo vody|tvar hladiny musí byť rovnaký|výška hladiny musí byť rovnaká#Preliatím sa zmení tvar vody, ale žiadna nepribudla ani neubudla.",
"Ktorý opis jablka sa dá overiť váhami?|má hmotnosť 150 g|je červené|má hladkú šupku#Váhy merajú hmotnosť. Na farbu a povrch sa používajú iné pozorovania.",
"V dvoch miskách je rovnaké množstvo vody. Do jednej pridáš lyžičku soli a úplne ju rozpustíš. Čo je navyše v tejto miske?|rozpustená soľ|zrnká piesku|nový druh vody#Aj keď zrnká prestaneš vidieť, soľ zostane rozptýlená vo vode.",
"Čo máš zapísať ako pozorovanie pri schnutí mláky?|mláka je po hodine menšia|voda určite vsiakla do zeme|všetku vodu určite vypili vtáky#Menšiu veľkosť mláky možno vidieť alebo zmerať. Pozorovanie opisuje, čo si skutočne zistil.",
"Na stole je prázdny pohár bez viečka. Čo vypĺňa jeho vnútro?|vzduch|iba svetlo|nič, ani plyn#Aj keď vzduch nevidno, ako plyn zaberá priestor v pohári.",
"Pri krájaní sa jablko rozdelí na štyri kúsky. Čo sa zmenilo hneď pri rozdelení?|veľkosť a tvar kúskov|skupenstvo dužiny|celková hmotnosť všetkých kúskov musela vzrásť#Krájanie mení tvar a veľkosť. Kúsky stále tvorí tá istá jablková dužina."
],
g7: [
"[ch-g7-001 vzorce] Aká je chemická značka kyslíka?|O|K|Ky|C",
"[ch-g7-002 vzorce] Aká je chemická značka vodíka?|H|V|He|O",
"[ch-g7-003 vzorce] Aká je chemická značka uhlíka?|C|U|Ca|Co",
"[ch-g7-004 vzorce] Aká je chemická značka železa?|Fe|Ž|Ir|F",
"[ch-g7-005 vzorce] Aká je chemická značka sodíka?|Na|S|So|Sd",
"[ch-g7-006 vzorce] Aká je chemická značka zlata?|Au|Zl|Ag|Go",
"[ch-g7-007 vzorce] Aká je chemická značka striebra?|Ag|St|Au|S",
"[ch-g7-008 vzorce] Aká je chemická značka medi?|Cu|Me|Md|C",
"[ch-g7-009 vzorce] Aká je chemická značka dusíka?|N|D|Du|Ni",
"[ch-g7-010 vzorce] Ktorý prvok má značku Ca?|vápnik|uhlík|kadmium|kobalt",
"[ch-g7-011 vzorce] Ktorý prvok má značku S?|síra|sodík|striebro|kremík",
"[ch-g7-012 vzorce] Ktorý prvok má značku Cl?|chlór|uhlík|vápnik|chróm#Chlór má dvojpísmenovú značku Cl. Prvé písmeno je veľké C a druhé malé l.",
"[ch-g7-013 vzorce] Ktorý prvok má značku He?|hélium|vodík|ortuť#Prvé dve písmená názvu hélium tvoria značku He. Samotné H patrí vodíku.",
"[ch-g7-014 atom] Ktorá látka je chemický prvok?|kyslík|voda|soľ|vzduch#Chemický prvok obsahuje jediný druh atómov. Aj molekula O₂ obsahuje iba atómy kyslíka.",
"[ch-g7-015 atom] Ktorá látka je chemická zlúčenina?|voda (H₂O)|kyslík (O₂)|železo (Fe)|vzduch#Voda obsahuje chemicky viazané atómy dvoch prvkov, vodíka a kyslíka.",
"[ch-g7-016 zmesi] Ktorá zmes je rôznorodá?|piesok vo vode|slaná voda|vzduch#Zrnká piesku a okolitú vodu možno od seba rozlíšiť. Zmes nemá všade rovnaké zloženie.",
"[ch-g7-017 zmesi] Ktorá zmes je roztok (rovnorodá zmes)?|cukor rozpustený vo vode|piesok vo vode|olej vo vode#Po úplnom rozpustení je cukor rozptýlený v celej vode a nevidno oddelené vrstvy.",
"[ch-g7-018 oddelovanie] Ako oddelíme piesok od vody?|filtráciou|kryštalizáciou|magnetom#Cez vhodný filter pretečie voda, ale zrnká piesku na ňom zostanú.",
"[ch-g7-019 oddelovanie] Ako oddelíme železné piliny od piesku?|magnetom|filtráciou|destiláciou#Magnet priťahuje železné piliny. Bežný kremenný piesok po nich zostane.",
"[ch-g7-020 oddelovanie] Ako získame čistú vodu zo slanej vody?|destiláciou|filtráciou|usadzovaním#Pri destilácii sa voda mení na paru a potom znova na kvapalinu. Rozpustená soľ zostane v pôvodnej nádobe.",
"[ch-g7-021 oddelovanie] Ako oddelíme olej od vody?|v oddeľovacom lieviku|filtráciou|magnetom#Olej s vodou vytvoria dve vrstvy. V lieviku sa spodná vrstva dá oddeliť od hornej.",
"[ch-g7-022 voda] Pri akej teplote vrie čistá voda pri normálnom tlaku?|100 °C|0 °C|50 °C#Bod varu závisí od tlaku. Pri normálnom atmosférickom tlaku je bod varu čistej vody 100 °C.",
"[ch-g7-023 latky] Ako sa volá priama zmena pevnej látky na plyn?|sublimácia|topenie|vyparovanie#Pri sublimácii sa pevná látka mení priamo na plyn bez prechodu kvapalným skupenstvom.",
"[ch-g7-024 zmesi] Čo je nasýtený roztok?|roztok, v ktorom sa pri danej teplote už viac látky nerozpustí|roztok bez vody|veľmi zriedený roztok#Pri nasýtení je pri danej teplote rozpustené maximálne množstvo danej látky v danom množstve rozpúšťadla.",
"[ch-g7-025 atom] Z čoho sa skladá atóm?|z jadra a elektrónového obalu|iba z vody|z molekúl#V strede atómu je jadro. Elektróny tvoria obal v priestore okolo neho.",
"[ch-g7-026 atom] Aký náboj má protón?|kladný|záporný|žiadny#Protón nesie jeden kladný elementárny náboj. Nachádza sa v jadre atómu.",
"[ch-g7-027 atom] Aký náboj má elektrón?|záporný|kladný|žiadny#Elektrón má rovnako veľký náboj ako protón, ale s opačným znamienkom.",
"[ch-g7-028 atom] Aký náboj má neutrón?|žiadny (je neutrálny)|kladný|záporný#Neutrón v jadre je elektricky neutrálny, takže k náboju jadra neprispieva.",
"[ch-g7-029 vzduch] Ktoré dva plyny tvoria väčšinu vzduchu?|dusík a kyslík|vodík a hélium|oxid uhličitý a vodná para#V suchom vzduchu je objemovo asi 78 % dusíka a 21 % kyslíka. Spolu tvoria takmer celý jeho objem.",
"[ch-g7-030 vzorce] T:Napíš chemickú značku kyslíka.|O#Veľké O označuje prvok kyslík. O₂ označuje molekulu z dvoch jeho atómov.",
"[ch-g7-031 vzorce] T:Napíš chemickú značku vodíka.|H#Veľké H označuje prvok vodík. Číslica vo vzorci H₂ hovorí, že molekula má dva atómy.",
"[ch-g7-032 vzorce] T:Koľko atómov vodíka je v molekule vody H₂O?|2;dva#Dolný index 2 za H vo vzorci H₂O patrí vodíku.",
"[ch-g7-033 vzduch] T:Koľko percent kyslíka je približne vo vzduchu?|21;20;21 %;20 %#Vzduch obsahuje asi 21 % kyslíka a 78 % dusíka.",
"V 90 g vody sa rozpustí 10 g soli. Koľko váži celý roztok, ak sa nič nestratí?|100 g|90 g|80 g#Hmotnosti rozpúšťadla a rozpustenej látky sa sčítajú: 90 + 10 = 100 g.",
"Zmiešame 5 g cukru a 95 g vody. Aký je hmotnostný podiel cukru v percentách?|5 %|95 %|50 %#Zo 100 g roztoku tvorí cukor 5 g. To je päť stotín, čiže 5 %.",
"Jedno vrecko obsahuje čistú soľ a druhé suchú zmes soli a čierneho korenia. Čo môžeš pozorovať vo vrecku so zmesou?|dva odlišné druhy zrniek|iba rovnaké biele kryštály|na dne uvidíš vrstvu kvapaliny#Voľným okom možno rozlíšiť bielu soľ a tmavé kúsky korenia. Ide o rôznorodú zmes.",
"V tabuľke pokusu je stĺpec „čas do rozpustenia“. Ktorá jednotka sa hodí do jeho hlavičky?|sekundy|gramy|mililitre#Meranou veličinou je čas. Gramy patria hmotnosti a mililitre objemu.",
"V jednom pohári je 10 g soli v 100 g roztoku, v druhom 10 g soli v 200 g roztoku. Ktorý roztok má vyšší podiel soli?|prvý|druhý|oba rovnaký#V prvom tvorí soľ desať stotín hmotnosti, v druhom päť stotín.",
"Do čistej vody padol kúsok korku a pláva na hladine. Ako ho najľahšie oddelíš celý?|vyberieš ho sitkom|rozpustíš ho miešaním|čakáš na jeho roztopenie#Korok je samostatný pevný kúsok, ktorý sitko zachytí a vodu prepustí.",
"V uzavretej nádobe sa pri chemickej reakcii dva reaktanty hmotnosti 12 g a 8 g úplne premenia na produkty. Aká je celková hmotnosť produktov?|20 g|4 g|96 g#Keď nič neunikne ani nepribudne, celková hmotnosť sa zachová: 12 + 8 = 20 g.",
"Pri porovnaní rýchlosti rozpúšťania cukru chceš meniť iba teplotu vody. Ktorá dvojica meraní je vhodná?|rovnaký cukor, množstvá a miešanie, rôzna teplota|rôzne množstvá cukru aj vody, rovnaká teplota|v jednom pohári cukor a v druhom piesok#Ak sa ostatné podmienky zhodujú, rozdiel v nameranom čase možno skúmať vo vzťahu k teplote."
],
g89: [
"[ch-g89-001 reakcie] Čo je chemická reakcia?|dej, pri ktorom z látok vznikajú nové látky|zmena skupenstva|rozpúšťanie cukru vo vode",
"[ch-g89-002 reakcie] Ktorý dej je chemická reakcia?|horenie dreva|topenie ľadu|lámanie skla|rozpúšťanie soli",
"[ch-g89-003 reakcie] Ako sa volajú látky, ktoré do reakcie vstupujú?|reaktanty|produkty|indikátory",
"[ch-g89-004 reakcie] Ako sa volajú látky, ktoré pri reakcii vznikajú?|produkty|reaktanty|indikátory",
"[ch-g89-005 reakcie] Čo vznikne reakciou vodíka s kyslíkom?|voda|soľ|oxid uhličitý",
"[ch-g89-006 kyseliny] Aké pH má neutrálny roztok?|7|0|14|1",
"[ch-g89-007 kyseliny] Aký je roztok s pH 2?|kyslý|zásaditý|neutrálny",
"[ch-g89-008 kyseliny] Aký je roztok s pH 12?|zásaditý|kyslý|neutrálny",
"[ch-g89-009 kyseliny] Ktorá látka je kyselina?|kyselina chlorovodíková (HCl)|hydroxid sodný (NaOH)|chlorid sodný (NaCl)#Vodný roztok chlorovodíka sa volá kyselina chlorovodíková. Je príkladom kyseliny bez kyslíka.",
"[ch-g89-010 kyseliny] Ktorá látka je hydroxid?|hydroxid sodný (NaOH)|kyselina sírová (H₂SO₄)|voda (H₂O)#Vo vzorci NaOH patrí Na sodíku a OH označuje hydroxidový ión.",
"[ch-g89-011 kyseliny] Čo vzniká pri neutralizácii kyseliny a hydroxidu?|soľ a voda|kyslík a vodík|oxid a kov#Pri neutralizácii vzniká voda reakciou kyseliny s hydroxidovými iónmi. Ďalšie ióny tvoria soľ.",
"[ch-g89-012 vzorce] Aký je chemický vzorec kuchynskej soli?|NaCl|KCl|NaOH|HCl#Kuchynská soľ je chlorid sodný. Na a Cl sú v ňom v pomere jedna ku jednej.",
"[ch-g89-013 vzorce] Aký je chemický vzorec oxidu uhličitého?|CO₂|CO|C₂O|O₂#Molekula oxidu uhličitého má jeden atóm uhlíka C a dva atómy kyslíka O.",
"[ch-g89-014 vzorce] Aký je chemický vzorec vody?|H₂O|HO₂|H₂O₂|OH#Molekulu vody skladajú dva atómy vodíka a jeden kyslíka. Dvojka preto patrí za H.",
"[ch-g89-015 atom] Čo je oxid?|dvojprvková zlúčenina kyslíka s iným prvkom|zlúčenina prvku s vodíkom|zmes plynov#Napríklad oxid uhličitý obsahuje iba uhlík a kyslík. Oxidy sú dvojprvkové zlúčeniny s kyslíkom.",
"[ch-g89-016 reakcie] Aký plyn vzniká pri dokonalom horení uhlíka?|oxid uhličitý|oxid uhoľnatý|vodík#Pri dokonalom horení uhlík reaguje s kyslíkom za vzniku CO₂.",
"[ch-g89-017 bezpecnost] Ako bezpečne riedime koncentrovanú kyselinu?|lejeme kyselinu do vody|lejeme vodu do kyseliny|zmiešame ich naraz",
"[ch-g89-018 kyseliny] Čím zistíme, či je roztok kyslý alebo zásaditý?|indikátorom (napr. univerzálnym papierikom)|teplomerom|magnetom#Farba vhodného indikátora závisí od pH. Porovnanie so stupnicou ukáže, či je roztok kyslý alebo zásaditý.",
"[ch-g89-019 organicke] Ktorý prvok tvorí základ organických látok?|uhlík|železo|sodík|hélium#Atómy uhlíka sa dokážu spájať do reťazcov a kruhov, ktoré tvoria kostru mnohých organických látok.",
"[ch-g89-020 organicke] Ktorý uhľovodík je najjednoduchší?|metán (CH₄)|etanol|benzén|propán#Metán má jediný atóm uhlíka spojený so štyrmi atómami vodíka. Jednoduchší uhľovodík nie je.",
"[ch-g89-021 kyseliny] Akú farbu má fenolftaleín v zásaditom roztoku?|ružovofialovú|bezfarebnú|zelenú",
"[ch-g89-022 atom] Ktorý kov je v zemskej kôre najrozšírenejší?|hliník|železo|zlato|meď#Hliník sa v zemskej kôre hojne vyskytuje viazaný v mineráloch. Spomedzi kovov má najväčší hmotnostný podiel.",
"[ch-g89-023 atom] Ako sa volá vodorovný riadok periodickej tabuľky?|perióda|skupina|blok#Periódu čítame po riadku zľava doprava. Stĺpce tabuľky sa nazývajú skupiny.",
"[ch-g89-024 atom] Ako sa volá zvislý stĺpec periodickej tabuľky?|skupina|perióda|riadok#Skupina vedie v tabuľke zhora nadol. Prvky v nej často majú podobné vlastnosti.",
"[ch-g89-025 atom] Ktoré prvky patria medzi vzácne plyny?|hélium, neón, argón|kyslík, dusík|sodík, draslík#Hélium, neón a argón sú v poslednom stĺpci periodickej tabuľky, v skupine vzácnych plynov.",
"[ch-g89-026 reakcie] Čo sa deje pri fotosyntéze?|z oxidu uhličitého a vody vzniká glukóza a kyslík|z kyslíka vzniká uhlie|rastlina spaľuje cukor na oxid uhličitý#Pri fotosyntéze rastlina využíva energiu svetla na tvorbu cukrov z vody a oxidu uhličitého, pričom uvoľňuje kyslík.",
"[ch-g89-027 organicke] Ktorá látka patrí medzi sacharidy?|glukóza|metán|kyselina octová|soľ#Glukóza je jednoduchý cukor. Cukry patria medzi sacharidy.",
"[ch-g89-028 organicke] Čo je etanol?|alkohol|kyselina|kov|oxid#Etanol má na uhlíkový reťazec viazanú skupinu –OH, ktorá je typická pre alkoholy.",
"[ch-g89-029 kyseliny] Aká kyselina je v octe?|kyselina octová|kyselina sírová|kyselina dusičná#Ocot je zriedený vodný roztok kyseliny octovej. Tá mu dáva typickú kyslú chuť.",
"[ch-g89-030 atom] Ktorý kov reaguje s vodou veľmi prudko?|sodík|zlato|meď|striebro",
"[ch-g89-031 kyseliny] T:Aké pH má čistá voda pri 25 °C?|7;sedem#Približne pri 25 °C je čistá voda neutrálna a má pH 7.",
"[ch-g89-032 vzorce] T:Napíš vzorec vody.|H2O;H₂O#Značky vo vzorci sú H pre vodík a O pre kyslík. Dvojka patrí k vodíku.",
"[ch-g89-033 vzorce] T:Koľko atómov kyslíka je v molekule CO₂?|2;dva#Dolná dvojka za O počíta atómy kyslíka v jednej molekule.",
"Dva atómy majú rovnaký počet protónov, ale rôzny počet neutrónov. Čo o nich platí?|patria tomu istému prvku|musia patriť rôznym prvkom|majú nutne rovnakú hmotnosť#Prvok určuje počet protónov. Atómy s rôznym počtom neutrónov sú jeho izotopy.",
"Neutrálny atóm má 11 protónov a stratí jeden elektrón. Aký náboj bude mať vzniknutý ión?|+1|−1|0#Po strate elektrónu zostane 11 kladných protónov a 10 záporných elektrónov.",
"Koľko atómov celkovo obsahuje jedna molekula metánu CH₄?|5|4|2#C bez indexu znamená jeden uhlík a H₄ štyri vodíky. Spolu je to päť atómov.",
"Dve vzorky pri 25 °C majú pH 3 a pH 5. Ktorá je kyslejšia?|vzorka s pH 3|vzorka s pH 5|sú rovnako kyslé#Obe hodnoty sú pod 7. Nižšie pH označuje kyslejší roztok.",
"Na etikete vzorky je napísané CaCO₃. Koľko rôznych prvkov obsahuje vzorec?|3|5|2#Značky Ca, C a O označujú vápnik, uhlík a kyslík. Dolná trojka patrí počtu atómov kyslíka.",
"Ktorá dvojica vzorcov ukazuje, že tie isté prvky môžu tvoriť rôzne zlúčeniny?|CO a CO₂|Na a Fe|O₂ a N₂#Oba vzorce obsahujú uhlík a kyslík, ale v inom pomere.",
"Reťazec veľkej molekuly vznikol spojením mnohých malých opakujúcich sa jednotiek. Ako nazývame takú látku?|polymér|samostatný atóm|vzácny plyn#Slovo polymér označuje látku s veľkými molekulami, v ktorých sa opakujú stavebné jednotky.",
"Vzorec glukózy je C₆H₁₂O₆. Aký je pomer počtu atómov vodíka k počtu atómov kyslíka?|2 ku 1|1 ku 2|1 ku 1#Na dvanásť atómov vodíka pripadá šesť atómov kyslíka. Pomer 12 ku 6 skrátime na 2 ku 1."
]
}
};

window.OTAZKY_TIPY={
"an-u1-001": {
"sk": "Každé ráno sa pozdravte: Hello! Ahoj!",
"en": "Say Hello to each other every morning."
},
"an-u1-002": {
"sk": "Pri odchode z detského ihriska skúste: Bye! Dovidenia!",
"en": "When you leave the playground, say Bye together."
},
"an-u1-003": {
"sk": "Keď dieťa požiada o vodu, pridajte: Please.",
"en": "When your child asks for a drink, add the word please together."
},
"an-u1-004": {
"sk": "Cvičte dvojicu: Thank you. – You're welcome.",
"en": "Practise the pair together: Thank you. – You're welcome."
},
"an-u1-005": {
"sk": "Hrajte sa: kývanie hlavou je Yes, krútenie je No.",
"en": "Play a game: nodding means yes and shaking your head means no."
},
"an-u1-006": {
"sk": "Striedajte otázky: Chceš jablko? Yes. / No.",
"en": "Ask simple questions such as Would you like an apple? and answer with yes or no."
},
"an-u1-007": {
"sk": "Ráno pri raňajkách povedzte spolu: Good morning!",
"en": "Say Good morning together at breakfast."
},
"an-u1-008": {
"sk": "Pri narodeninách zaspievajte aj Happy birthday.",
"en": "At a birthday party, sing Happy Birthday together."
},
"an-u1-009": {
"sk": "Hľadajte v izbe oranžové veci a hovorte: orange.",
"en": "Look for orange things in the room and say: orange."
},
"an-u1-010": {
"sk": "Pri červenom svetle alebo tričku povedzte: red.",
"en": "When you see a red light or a red T-shirt, say: red."
},
"an-u1-011": {
"sk": "Pri slnku alebo žltom tričku povedzte: yellow.",
"en": "When you see the sun or a yellow T-shirt, say: yellow."
},
"an-u1-012": {
"sk": "Zbierajte listy a opakujte: green.",
"en": "Collect leaves together and say: green."
},
"an-u1-013": {
"sk": "Počítajte po anglicky do desiatich pri chôdzi po schodoch.",
"en": "Count to ten together as you walk up the stairs."
},
"an-u1-014": {
"sk": "Ukážte šesť prstov a povedzte: six.",
"en": "Hold up six fingers and say: six."
},
"an-u1-015": {
"sk": "Kockou alebo kartou ukážte číslo 7: seven.",
"en": "Show the number 7 on a card and say: seven."
},
"an-u1-016": {
"sk": "Spočítajte osem kociek a povedzte: eight.",
"en": "Count eight bricks together and say: eight."
},
"an-u1-017": {
"sk": "Od desiatich odpočítajte jeden prst: nine.",
"en": "Count down from ten on your fingers: ten, nine, eight."
},
"an-u1-018": {
"sk": "Ukážte prázdnu misku: zero. Nič tam nie je.",
"en": "Show an empty bowl and say: zero. There is nothing in it."
},
"an-u1-019": {
"sk": "Na kartičkách priraďte číslicu k anglickému slovu.",
"en": "Match number cards to the number words."
},
"an-u1-020": {
"sk": "Pri obrázkoch zvierat opakujte anglické názvy.",
"en": "Look at pictures of animals and make their sounds together."
},
"an-u1-021": {
"sk": "Zahrajte sa na farmu a pomenujte zvieratá po anglicky.",
"en": "Play farms and name the animals together."
},
"an-u1-022": {
"sk": "Ukážte plyšového králika: rabbit.",
"en": "Show a toy rabbit and hop like a rabbit together."
},
"an-u1-023": {
"sk": "Pri obrázku myšky povedzte: mouse.",
"en": "Look at a picture of a mouse and say: mouse, squeak."
},
"an-u1-024": {
"sk": "Pri plyšovom medvedíkovi povedzte: bear.",
"en": "With a teddy, talk about real bears sleeping in winter."
},
"an-u1-025": {
"sk": "Pri rozprávke o žabe opakujte: frog.",
"en": "When you read a story about a frog, jump and say ribbit together."
},
"an-u1-026": {
"sk": "Pri bielej plyšovej ovci povedzte: sheep.",
"en": "Feel something woolly together and say: sheep, baa."
},
"an-u1-027": {
"sk": "Pri kačici v knihe povedzte: duck.",
"en": "When you see a duck in a book or at a pond, say: duck, quack."
},
"an-u1-028": {
"sk": "Ukážte fotku rodiny a pomenujte: mum, dad, sister, brother.",
"en": "Look at a family photo and name everyone: mum, dad, sister, brother."
},
"an-u1-029": {
"sk": "Pri súrodencoch hovorte: This is my brother / sister.",
"en": "Talk about brothers and sisters: This is my brother. This is my sister."
},
"an-u1-030": {
"sk": "Pri návšteve babičky povedzte: grandma.",
"en": "When you visit Grandma, say: grandma."
},
"an-u1-031": {
"sk": "Pri fotke dedka povedzte: grandpa.",
"en": "Look at a photo of Grandpa and say: grandpa."
},
"an-u1-032": {
"sk": "Pri obrázku bábätka povedzte: baby.",
"en": "Look at a picture of a baby and say: baby."
},
"an-u1-033": {
"sk": "Keď prídete k domu, ukážte naň a povedzte: house.",
"en": "When you walk past a house, point to it and say: house."
},
"an-u1-034": {
"sk": "Na rodinnej fotke povedzte: This is my family.",
"en": "Look at a family photo and say: This is my family."
},
"an-u1-035": {
"sk": "Pri chystaní tašky pomenujte veci po anglicky: pencil, bag, book.",
"en": "When you pack the school bag, name the things: pencil, bag, book."
},
"an-u1-036": {
"sk": "Ráno pri taške povedzte: bag.",
"en": "In the morning, point to the school bag and say: bag."
},
"an-u1-037": {
"sk": "Ukážte gumu: rubber (v britskej angličtine v škole).",
"en": "Show a rubber and rub out a pencil line together."
},
"an-u1-038": {
"sk": "Pri hračkách povedzte: doll, teddy, ball.",
"en": "When you tidy up toys, name them: doll, teddy, ball."
},
"an-u1-039": {
"sk": "Pri plyšákovi povedzte: teddy.",
"en": "Point to a soft toy bear and say: teddy."
},
"an-u1-040": {
"sk": "Cestou do školy povedzte: We go to school.",
"en": "On the way to school, say together: We go to school."
},
"an-u1-041": {
"sk": "O učiteľke povedzte: She is a teacher.",
"en": "Talk about the teacher: She is a teacher. He is a teacher."
},
"an-u1-042": {
"sk": "Pri ovocí na tanieri pomenujte: banana, apple.",
"en": "Name the fruit on a plate together: banana, apple."
},
"an-u1-043": {
"sk": "Pri pohári mlieka povedzte: milk.",
"en": "When you pour a glass of milk, say: milk."
},
"an-u1-044": {
"sk": "Pri raňajkách povedzte: bread.",
"en": "At breakfast, point to the bread and say: bread."
},
"an-u1-045": {
"sk": "Keď dieťa pije vodu, povedzte: water.",
"en": "When your child drinks water, say: water."
},
"an-u1-046": {
"sk": "Pri oslave povedzte: cake.",
"en": "At a birthday party, point to the cake and say: cake."
},
"an-u1-047": {
"sk": "Pri vajíčku na tanieri povedzte: egg.",
"en": "When there is an egg on the plate, say: egg."
},
"an-u1-048": {
"sk": "Pri kúsku syra povedzte: cheese.",
"en": "When you eat a piece of cheese, say: cheese."
},
"an-u1-049": {
"sk": "Ukazujte na časti tela a hovorte: head, hand, leg.",
"en": "Point to parts of the body and name them: head, hand, leg."
},
"an-u1-050": {
"sk": "Hrajte: Touch your eyes. Dotkni sa očí.",
"en": "Play a game: Touch your eyes. Touch your nose."
},
"an-u1-051": {
"sk": "Dotknite sa nosa a povedzte: nose.",
"en": "Touch your nose together and say: nose."
},
"an-u1-052": {
"sk": "Pri umývaní zubov povedzte: mouth.",
"en": "When brushing teeth, point to your mouth and say: mouth."
},
"an-u1-053": {
"sk": "Doma skúšajte krátke pokyny: Sit down. Stand up.",
"en": "Practise short instructions at home: Sit down. Stand up."
},
"an-u1-054": {
"sk": "Striedajte Sit down a Stand up ako hru.",
"en": "Play a game of Sit down and Stand up."
},
"an-u1-055": {
"sk": "Pred rozprávkou povedzte: Listen! Počúvaj.",
"en": "Before a story, say: Listen! and wait until it is quiet."
},
"fy-u1-001": {
"sk": "Pri okne chvíľu ticho pozorujte strom alebo vtáka a povedzte, čo ste si všimli.",
"en": "Look quietly at a tree or a bird through the window for a while, then say what you noticed."
},
"fy-u1-002": {
"sk": "Trieďte ponožky alebo kocky podľa farby.",
"en": "Sort socks or bricks by colour together."
},
"fy-u1-003": {
"sk": "Hľadajte v izbe veci, ktoré sú okrúhle ako lopta.",
"en": "Look for things in the room that are round like a ball."
},
"fy-u1-004": {
"sk": "Vezmite do rúk kameň a pero a porovnajte, čo ťahá ruku viac.",
"en": "Hold a stone and a pen and compare which one pulls your hand down more."
},
"fy-u1-005": {
"sk": "Porovnajte pohár studenej a vlažnej vody dotykom prsta zvonka pohára. Do vody nesiahajte, mohla by byť horúca.",
"en": "Compare a glass of cold water and a glass of lukewarm water by touching the outside. Do not put fingers in the water, as it could be hot."
},
"fy-u1-006": {
"sk": "Keď si dieťa nie je isté, povedzte: Poďme sa pozrieť znova.",
"en": "When your child is not sure, say: Let's look again."
},
"fy-u1-007": {
"sk": "So zaviazanými očami voňajte chlieb a kvet a hádajte, čo to je.",
"en": "With eyes closed, smell bread and a flower and guess which is which."
},
"fy-u1-008": {
"sk": "Ochutnajte kúsok jablka a kúsok citróna. Aký je rozdiel?",
"en": "Taste a piece of apple and a piece of lemon. What is the difference?"
},
"fy-u1-009": {
"sk": "Vložte do vrecka predmet a nechajte dieťa uhádnuť ho hmatom.",
"en": "Put an object in a bag and let your child guess what it is by touch."
},
"fy-u1-010": {
"sk": "Pomenujte farby vecí v izbe. Na to potrebujeme oči, teda zrak.",
"en": "Name the colours of things in the room. We need our eyes, our sense of sight, for this."
},
"fy-u1-011": {
"sk": "Spolu ich vymenujte: zrak, sluch, čuch, chuť a hmat. Ukážte príslušnú časť tela.",
"en": "Name the five senses together: sight, hearing, smell, taste and touch. Point to the part of the body for each one."
},
"fy-u1-012": {
"sk": "Ukážte, ako sa správne umývajú zuby ráno a večer.",
"en": "Show how to brush teeth properly in the morning and in the evening."
},
"fy-u1-013": {
"sk": "Pri umývaní rúk spievajte krátku umývaciu pesničku.",
"en": "Sing a short song while washing hands together."
},
"fy-u1-014": {
"sk": "Rozprávajte, čo dnes dieťa jedlo, kedy spalo a kedy sa hýbalo.",
"en": "Talk about what your child ate today, when they slept and when they were active."
},
"fy-u1-015": {
"sk": "V miske s vodou skúste, čo klesne a čo ostane hore. Pozorujte spolu.",
"en": "In a bowl of water, test together what sinks and what floats."
},
"fy-u1-016": {
"sk": "Do misky s vodou vložte korkovú zátku a kľúč. Čo ostane hore?",
"en": "Put a cork and a key in a bowl of water. Which one floats?"
},
"fy-u1-017": {
"sk": "Porovnajte vankúš a kameň: čo je mäkké, čo je tvrdé?",
"en": "Compare a pillow and a stone: which is soft and which is hard?"
},
"fy-u1-018": {
"sk": "V kuchyni hľadajte tvrdé a mäkké veci a pomenujte ich.",
"en": "Look for hard and soft things in the kitchen and name them."
},
"fy-u1-019": {
"sk": "Skúste do rovnakej krabice vložiť loptu a potom gombík. Čo potrebuje viac miesta?",
"en": "Put a ball and then a button in the same box. Which needs more space?"
},
"fy-u1-020": {
"sk": "Do dvoch pohárov dajte cukor a piesok, zamiešajte a pozorujte rozdiel.",
"en": "Put sugar in one glass of water and sand in another, stir and watch the difference."
},
"fy-u1-021": {
"sk": "Pri čaji ukážte, ako sa cukor stratí z dohľadu, ale čaj zosladne.",
"en": "When making tea, show how the sugar disappears but the tea tastes sweet."
},
"fy-u1-022": {
"sk": "Na slnku alebo pri lampičke stavajte tieň rúk na stenu.",
"en": "Make hand shadows on a wall in the sunshine or with a lamp."
},
"fy-u1-023": {
"sk": "Na dvore ráno a napoludnie porovnajte dĺžku tieňa. Nakreslite ho kriedou.",
"en": "Outside, compare the length of a shadow in the morning and at midday. Draw round it with chalk."
},
"fy-u1-024": {
"sk": "Pozrite sa cez pohár a cez knižku. Cez čo vidíte?",
"en": "Look through a glass and through a book together. Which can you see through?"
},
"fy-u1-025": {
"sk": "Opatrne sa po chvíli dotknite lyžičky v teplom čaji. Pozor, nech nie je príliš horúca.",
"en": "After a while, carefully touch a spoon in warm tea. Make sure it is not too hot."
},
"fy-u1-026": {
"sk": "Opatrne porovnajte teplo radiátora a chlad okna. Nedotýkajte sa horúcich platní.",
"en": "Carefully compare the warmth of a radiator and the coolness of a window. Do not touch a hot cooker."
},
"fy-u1-027": {
"sk": "Na chvíľu zhasnite a znova zasvieťte. Rozprávajte, prečo potrebujeme svetlo.",
"en": "Turn the light off for a moment and then on again. Talk about why we need light."
},
"fy-u1-028": {
"sk": "Cez deň ukážte slnko (nepozerajte priamo do neho) a povedzte, že nám svieti a hreje.",
"en": "During the day, point to where the Sun is (never look straight at it) and say that it gives us light and warmth."
},
"fy-u1-029": {
"sk": "Večer sa pozrite z okna na oblohu a hľadajte mesiac.",
"en": "In the evening, look out of the window at the sky and look for the Moon."
},
"fy-u1-030": {
"sk": "Zalejte kvet a napite sa spolu vody. Povedzte, že vodu potrebujeme všetci.",
"en": "Water a plant and have a drink of water together. Say that we all need water."
},
"fy-u1-031": {
"sk": "Na prechádzke hľadajte vodu: mláka, potok, dážď, rosa.",
"en": "On a walk, look for water: puddles, streams, rain, dew."
},
"fy-u1-032": {
"sk": "V kvetináči opatrne pozrite pôdu: kamienky, korienky, možno dážďovku. Potom všetko vráťte.",
"en": "Carefully look at the soil in a flowerpot: small stones, roots, maybe a worm. Then put everything back."
},
"fy-u1-033": {
"sk": "Vysvetlite: pijeme vodu z kohútika alebo balenú, nie z mláky ani z potoka.",
"en": "Explain that we drink tap water or bottled water, not water from puddles or streams."
},
"fy-u1-034": {
"sk": "Povedzte jednoducho: Slnko je hviezda. Iné hviezdy vidíme v noci, lebo sú ďalej.",
"en": "Explain simply: the Sun is a star. We see other stars at night because they are much further away."
},
"fy-u1-035": {
"sk": "Pri presádzaní kvetu ukážte korene. S pôdou zaobchádzajte opatrne.",
"en": "When repotting a plant, show your child the roots. Handle the soil carefully."
},
"fy-u1-036": {
"sk": "Na kvetine vo váze ukážte stonku, list a kvet.",
"en": "On a flower in a vase, point to the stem, a leaf and the flower."
},
"fy-u1-037": {
"sk": "Pozbierajte niekoľko listov a porovnajte ich tvar.",
"en": "Collect a few leaves and compare their shapes."
},
"fy-u1-038": {
"sk": "Na prechádzke ovoňajte kvet, ale netrhajte ho bez dovolenia.",
"en": "On a walk, smell a flower, but do not pick it without permission."
},
"fy-u1-039": {
"sk": "Ukážte jablko a povedzte, že je to plod, vnútri sú semená.",
"en": "Show an apple and say that it is a fruit with seeds inside."
},
"fy-u1-040": {
"sk": "Ukážte mrkvu s vňaťou: oranžová časť rástla v zemi, je to koreň.",
"en": "Show a carrot with its leaves: the orange part grew in the ground, so it is the root."
},
"fy-u1-041": {
"sk": "Rozkrojte jablko a nájdite semená. Do zeme ich dávajte len s dospelým.",
"en": "Cut an apple in half and find the seeds. Plant them only with an adult."
},
"fy-u1-042": {
"sk": "Pri ovocí na tanieri povedzte, že pochádza z rastlín. Vonku sa nadýchnite čerstvého vzduchu.",
"en": "With fruit on a plate, say that it comes from plants. Outside, take a deep breath of fresh air."
},
"fy-u1-043": {
"sk": "Pomenujte zvieratá, ktoré poznáte z domu, z farmy a z lesa.",
"en": "Name animals you know from home, from a farm and from the woods."
},
"fy-u1-044": {
"sk": "Pri knihe o farme pomenujte kravu, ošípanú, sliepku a koňa.",
"en": "With a farm book, name the cow, the pig, the hen and the horse."
},
"fy-u1-045": {
"sk": "Na prechádzke v lese hľadajte stopy, zvieratá nelovte. Pozorujte z diaľky.",
"en": "On a walk in the woods, look for animal tracks and watch animals from a distance."
},
"fy-u1-046": {
"sk": "Priraďujte kartičky: krava – teľa, sliepka – kuriatko, ošípaná – prasiatko.",
"en": "Match cards together: cow – calf, hen – chick, pig – piglet."
},
"fy-u1-047": {
"sk": "Zahrajte si pexeso mláďat a rodičov.",
"en": "Play a matching game with baby animals and their parents."
},
"fy-u1-048": {
"sk": "Porovnajte fotku šteňaťa a dospelého psa. Sú si podobní.",
"en": "Compare a photo of a puppy and a grown-up dog. They look alike."
},
"fy-u1-049": {
"sk": "Pozorujte vtáka na oblohe. Povedzte, že má krídla a lieta.",
"en": "Watch a bird in the sky together. Say that it has wings and flies."
},
"fy-u1-050": {
"sk": "Pri akváriu alebo v knihe ukážte, že ryba žije vo vode.",
"en": "At an aquarium or in a book, show that a fish lives in water."
},
"fy-u1-051": {
"sk": "Ukážte, ako jemne pohladíme mačku, ak to chce, a kedy ju treba nechať na pokoji.",
"en": "Show how to stroke a cat gently if it wants, and when to leave it alone."
},
"fy-u1-052": {
"sk": "Pri zimnom oblečení povedzte: Je zima, padá sneh.",
"en": "When putting on winter clothes, say: It is cold, it is snowing."
},
"fy-u1-053": {
"sk": "Pozrite letné fotky: slnko, kúpanie, tenké oblečenie.",
"en": "Look at summer photos together: sunshine, swimming, light clothes."
},
"fy-u1-054": {
"sk": "Na jar hľadajte prvé púčiky a snežienky.",
"en": "In spring, look for the first buds and snowdrops."
},
"fy-u1-055": {
"sk": "Na jeseň zbierajte farebné listy a pomenujte farby.",
"en": "In autumn, collect colourful leaves and name their colours."
},
"fy-u1-056": {
"sk": "Pred vychádzkou spoločne vyberte oblečenie podľa počasia.",
"en": "Before going out, choose clothes for the weather together."
},
"fy-u1-057": {
"sk": "V parku alebo v škole hľadajte kôš či kontajner na papier (často je modrý). Ak nie je, papier si odneste domov.",
"en": "In the park or at school, look for a bin for paper. If there is none, take the paper home."
},
"fy-u1-058": {
"sk": "Stromu necháme konáre. Padnuté konáriky na zemi môžeme zbierať na hru, ak to treba.",
"en": "Leave branches on the tree. Fallen twigs on the ground can be collected for play."
},
"fy-u1-059": {
"sk": "Na prechádzke povedzte jednu vec, ktorou ste dnes prírode pomohli, napríklad že ste nič neodhodili.",
"en": "On a walk, say one thing you did to help nature today, for example not dropping litter."
},
"sl-u1-001": {
"sk": "Hľadajte na prechádzke veci, ktoré sa začínajú na m: mama, maslo.",
"en": "On a walk, look for things that start with m, such as mum and milk."
},
"sl-u1-002": {
"sk": "Pomenujte obrázok nahlas a počúvajte prvú hlásku.",
"en": "Name the picture out loud together and listen for the first sound."
},
"sl-u1-003": {
"sk": "Hrajte hru: prines niečo, čo sa začína na l.",
"en": "Play a game: ask your child to bring you something that starts with b."
},
"sl-u1-004": {
"sk": "Povedzte slovo les pomaly a počúvajte poslednú hlásku.",
"en": "Say the word forest slowly together and listen for the last sound."
},
"sl-u1-005": {
"sk": "Ukážte prvé písmeno v slove auto: a.",
"en": "Point to the first letter in the word car: c."
},
"sl-u1-006": {
"sk": "Spievajte samohlásky: a, ä, e, i, o, u, y. Spoluhlásky sa spievajú ťažšie.",
"en": "Sing the vowels together: a, e, i, o, u."
},
"sl-u1-007": {
"sk": "Samohlásky a, ä, e, i, o, u, y vieme spievať a predĺžiť.",
"en": "Say short words slowly and listen for the vowel in the middle: s-i-t, c-a-t."
},
"sl-u1-008": {
"sk": "Pri spoluhláske ucítite, že vzduch v ústach niečo zastaví.",
"en": "Sort letter cards into two piles: vowels (a, e, i, o, u) and consonants."
},
"sl-u1-009": {
"sk": "Samohlásky sú a, ä, e, i, o, u, y (aj s dĺžňom). N je spoluhláska.",
"en": "Remind your child that the vowels are a, e, i, o and u. N is a consonant."
},
"sl-u1-010": {
"sk": "Prstom ťahajte riadok v knihe zľava doprava.",
"en": "Run your finger along a line in a book from left to right while you read."
},
"sl-u1-011": {
"sk": "Povedzte slovo po hláskach: n-o-s. Každá hláska je jeden zvuk.",
"en": "Say the word sound by sound: s-u-n. Each sound is one part of the word."
},
"sl-u1-012": {
"sk": "Vyslovte slovo mak po hláskach a pri každej tlesknite: m-a-k.",
"en": "Clap once for each sound: m-a-p."
},
"sl-u1-013": {
"sk": "Tlieskajte pri každej slabike: ko-lo.",
"en": "Clap for each syllable together: ted-dy."
},
"sl-u1-014": {
"sk": "Tlieskajte: au-to. Dve tliesknutia znamenajú dve slabiky.",
"en": "Clap together: rab-bit. Two claps mean two syllables."
},
"sl-u1-015": {
"sk": "Tlieskajte: mä-so.",
"en": "Clap together: ap-ple."
},
"sl-u1-016": {
"sk": "Slovo dom sa nedá rozdeliť. Je to jedna slabika.",
"en": "The word cat cannot be split up. It is one clap, so one syllable."
},
"sl-u1-017": {
"sk": "Tlieskajte: ba-nán.",
"en": "Clap together: ba-na-na."
},
"sl-u1-018": {
"sk": "Pri každom slove položte jednu kocku: Pes. Beží.",
"en": "Put down one brick for each word: Dogs. Run."
},
"sl-u1-019": {
"sk": "Oddeľujte slová tlesknutím: Mama – má – mak.",
"en": "Clap once for each word: Sam – has – jam."
},
"sl-u1-020": {
"sk": "Písmeno je jeden znak. Slovo je zložené z písmen a niečo znamená.",
"en": "A letter is one sign. A word is made of letters and means something."
},
"sl-u1-021": {
"sk": "Ukážte v knihe jedno písmeno a celé slovo.",
"en": "Point to one letter and then to a whole word in a book."
},
"sl-u1-022": {
"sk": "Hľadajte v izbe veci na rovnakú prvú hlásku.",
"en": "Look around the room for things that start with the same letter."
},
"sl-u1-023": {
"sk": "V knižke hľadajte veľké písmeno na začiatku každej vety.",
"en": "In a book, look for the capital letter at the start of each sentence."
},
"sl-u1-024": {
"sk": "Ukážte: prvé písmeno je veľké, na konci je bodka.",
"en": "Show your child: the first letter is a capital letter and there is a full stop at the end."
},
"sl-u1-025": {
"sk": "Keď niečo oznamujeme, na konci je bodka.",
"en": "When a sentence tells us something, it ends with a full stop."
},
"sl-u1-026": {
"sk": "Keď sa pýtame, na konci je otáznik.",
"en": "When we ask something, the sentence ends with a question mark."
},
"sl-u1-027": {
"sk": "Keď niekoho voláme alebo rozkazujeme, často dáme výkričník.",
"en": "When someone shouts or is surprised, we often use an exclamation mark."
},
"sl-u1-028": {
"sk": "Povedzte vetu nahlas. Oznámenie znie pokojne, nie ako otázka.",
"en": "Say the sentence out loud. A statement sounds calm, not like a question."
},
"sl-u1-029": {
"sk": "Hľadajte vety s otáznikom a skúste na ne odpovedať.",
"en": "Look for sentences with a question mark and try to answer them."
},
"sl-u1-030": {
"sk": "Zahrajte si: povedzte výzvu (Poď sem!) a potom otázku (Ideš?).",
"en": "Play a game: give a command (Come here!) and then ask a question (Are you coming?)."
},
"sl-u1-031": {
"sk": "Pridajte k obrázkom kartičky so slovami a priraďujte ich.",
"en": "Make word cards for pictures and match them together."
},
"sl-u1-032": {
"sk": "Prečítajte slovo po slabikách a ukážte na obrázok.",
"en": "Read the word sound by sound and point to the picture."
},
"sl-u1-033": {
"sk": "Čítajte krátke slová na kartičkách a hľadajte ich v okolí.",
"en": "Read short words on cards and look for those things around you."
},
"sl-u1-034": {
"sk": "Hovorte prvé hlásky a spoločne ukážte na správne slovo.",
"en": "Say the first sounds together and point to the right word."
},
"sl-u1-035": {
"sk": "Prečítajte krátku vetu a pýtajte sa, kto a čo robí.",
"en": "Read a short sentence together and ask who is doing what."
},
"sl-u1-036": {
"sk": "Po prečítaní vety nechajte dieťa ukázať na správny obrázok.",
"en": "After reading the sentence, let your child point to the right picture."
},
"sl-u1-037": {
"sk": "Ukážte tri kartičky a nechajte dieťa prečítať ich nahlas.",
"en": "Show three word cards and let your child read them out loud."
},
"sl-u1-038": {
"sk": "Čítajte krátke nápisy pod obrázkami v knižke.",
"en": "Read the short labels under the pictures in a book together."
},
"sl-u1-039": {
"sk": "Dĺžeň je čiarka nad písmenom. Hľadajte ju v mene dieťaťa alebo v knihe.",
"en": "Stretch the sound together: beeee. In bed and hen the e is short."
},
"sl-u1-040": {
"sk": "Povedzte slová nahlas: bá-bi-ka. Počujete dlhé á.",
"en": "Say the words slowly: sp-oo-n. Listen for the long oo."
},
"sl-u1-041": {
"sk": "Natiahnite dlhú hlásku: sýýý-ty. V slovách pes a les sú samohlásky krátke.",
"en": "Say the words together and stretch the long sound: gaaate. Compare it with cat."
},
"sl-u1-042": {
"sk": "Mäkčeň je značka nad písmenom, napríklad na ň, š, č.",
"en": "Look for things at home that start with sh: shoe, sheep, shell."
},
"sl-u1-043": {
"sk": "Ukážte slovo žaba a prstom ukážte na písmeno ž s mäkčeňom.",
"en": "Show your child the word chip and point to the two letters c and h that make ch."
},
"sl-u1-044": {
"sk": "Slovo mám píšeme s dĺžňom nad á. Povedzte ho natiahnuto.",
"en": "Write the word said and read it together several times. It does not sound the way it looks."
},
"sl-u1-045": {
"sk": "Hrajte: ja poviem slovo, ty povedz opak. Horúci – studený.",
"en": "Play a game: you say a word and your child says the opposite. Hot – cold."
},
"sl-u1-046": {
"sk": "Otvárajte a zatvárajte skrinku a pomenujte to.",
"en": "Open and close a cupboard together and say the words."
},
"sl-u1-047": {
"sk": "Porovnajte čistý a špinavý tanier.",
"en": "Compare a clean plate and a dirty plate."
},
"sl-u1-048": {
"sk": "Vymýšľajte veselé rýmy: dom – strom, pes – les.",
"en": "Make up silly rhymes together: dog – log, cat – hat."
},
"sl-u1-049": {
"sk": "Spievajte krátku riekanku a hľadajte slová, ktoré znejú na konci rovnako: kvet – svet.",
"en": "Sing a short nursery rhyme and look for words that sound the same at the end."
},
"sl-u1-050": {
"sk": "Trieďte obrázky: čo nosíme, čo jeme, kto je z rodiny.",
"en": "Sort pictures together: things we wear, things we eat, people in the family."
},
"sl-u1-051": {
"sk": "Pomenujte mláďatá: pes – šteňa, krava – teľa, sliepka – kuriatko.",
"en": "Name baby animals together: dog – puppy, cow – calf, hen – chick."
},
"sl-u1-052": {
"sk": "Hrajte sa so slovami: pes – psík, kvet – kvietok.",
"en": "Play with words: happy – unhappy, kind – unkind, lock – unlock."
},
"sl-u1-053": {
"sk": "Cvičte poďakovanie pri každom podaní hračky alebo jedla.",
"en": "Practise saying thank you whenever you pass your child a toy or some food."
},
"sl-u1-054": {
"sk": "Cvičte ospravedlnenie v krátkych scénkach.",
"en": "Practise saying sorry in short role-plays."
},
"sl-u1-055": {
"sk": "Ráno sa zdravia: Dobré ráno. Večer: Dobrú noc.",
"en": "In the morning say Good morning to each other, and in the evening Good night."
},
"sl-u1-056": {
"sk": "Keď dieťa o niečo požiada, pridajte spolu slovo prosím.",
"en": "When your child asks for something, add the word please together."
},
"sl-u1-057": {
"sk": "Pri čítaní knižky sa pýtajte: čo vidíme na obrázku k tejto vete?",
"en": "When you read a book together, ask: what can we see in the picture for this sentence?"
},
"sl-u1-058": {
"sk": "Pred čítaním si podľa obrázka tipnite, o čom bude príbeh.",
"en": "Before reading, guess together from the picture what the story will be about."
},
"sl-u1-059": {
"sk": "V knižke ukazujte: tu je text, tu je obrázok.",
"en": "In a book, point out together: here is the text, here is the picture."
},
"sl-u1-060": {
"sk": "Dočítajte krátku vetu a nechajte dieťa doplniť slovo podľa obrázka.",
"en": "Read a short sentence and let your child finish it with a word that fits the picture."
},
"an-u2-001": {
"sk": "Večer pri ukladaní do postele povedzte Good night. Dobré ráno ostáva Good morning.",
"en": "At bedtime, say Good night to each other, and Good morning when you wake up."
},
"an-u2-002": {
"sk": "Excuse me použite, keď chcete prejsť alebo niekoho osloviť. Sorry je skôr ospravedlnenie za chybu.",
"en": "Practise saying Excuse me when you need to get past someone in a shop or on a bus."
},
"an-u2-003": {
"sk": "Keď niekomu nechtiac vkročíte do cesty, povedzte spolu Sorry.",
"en": "Talk about when we say sorry, for example after bumping into someone."
},
"an-u2-004": {
"sk": "Po otázke How are you? odpovedzte: I’m fine, thank you. Ukážte palec hore.",
"en": "Practise a short conversation: 'How are you?' 'I’m fine, thank you.'"
},
"an-u2-005": {
"sk": "Pri odchode z ihriska povedzte See you! Je to priateľské rozlúčenie, podobné ako Goodbye.",
"en": "When you leave the playground, say 'See you!' to friends. It is a friendly way to say goodbye."
},
"an-u2-006": {
"sk": "Nacvičte krátky dialóg: How are you? – I’m fine, thank you.",
"en": "Take turns asking each other 'How are you?' and answering in different ways."
},
"an-u2-007": {
"sk": "Počítajte spoločne od 11 do 20 po anglicky. Eleven je prvé číslo po ten.",
"en": "Count from 11 to 20 together. Eleven is the first number after ten."
},
"an-u2-008": {
"sk": "Pozor na zámenu twelve a twenty. Twelve je 12, twenty je 20.",
"en": "Twelve and twenty are easy to mix up. Twelve is 12 and twenty is 20."
},
"an-u2-009": {
"sk": "Čísla 13 až 19 často končia na -teen. Fifteen je päť + ten, teda 15.",
"en": "Many numbers from 13 to 19 end in -teen. Fifteen is five and ten."
},
"an-u2-010": {
"sk": "Twenty znie inak ako twelve. Zopakujte: twelve – 12, twenty – 20.",
"en": "Say twelve and twenty and listen to how different they sound: twelve is 12, twenty is 20."
},
"an-u2-011": {
"sk": "Doplňte čísla 6 až 9, ktoré sa v 1. ročníku ešte málo precvičovali: six, seven, eight, nine.",
"en": "Count small objects together and say the number words aloud: six, seven, eight, nine."
},
"an-u2-012": {
"sk": "Nezameňte six (6) a sixteen (16). Ukážte šesť prstov a povedzte six.",
"en": "Six and sixteen are easy to mix up. Hold up six fingers and say six."
},
"an-u2-013": {
"sk": "Hľadajte doma ružové veci a pomenujte ich: a pink T-shirt, a pink bag.",
"en": "Mix a little red and white paint together and name the colour."
},
"an-u2-014": {
"sk": "Ukážte hnedý predmet, napríklad medvedíka alebo topánku, a povedzte brown.",
"en": "Look for brown things at home, such as a teddy bear or a shoe, and say brown."
},
"an-u2-015": {
"sk": "Slovo orange je farba aj ovocie. Ukážte pomaranč a povedzte: The orange is orange.",
"en": "Show an orange and say: The orange is orange."
},
"an-u2-016": {
"sk": "V učebniciach býva British English: grey. Ukážte sivý kameň alebo oblak.",
"en": "Look at the sky together and name the colour of the clouds."
},
"an-u2-017": {
"sk": "Pri obúvaní povedzte: Put on your shoes. Ponožky sú socks.",
"en": "When getting dressed, say: Put on your shoes."
},
"an-u2-018": {
"sk": "Hat je klobúk. Pletená čiapka je woolly hat, šiltovka je cap.",
"en": "A woolly hat keeps you warm in winter and a cap has a peak at the front. Both go on your head."
},
"an-u2-019": {
"sk": "Ukážte kabát v predsieni a povedzte coat. Šaty sú dress, nohavice trousers.",
"en": "Point to the coat by the door and say coat. Name other clothes too: dress, trousers."
},
"an-u2-020": {
"sk": "Pri obliekaní najprv socks, potom shoes. Spočítajte páry ponožiek po anglicky.",
"en": "When getting dressed, socks go on first, then shoes. Count pairs of socks together."
},
"an-u2-021": {
"sk": "Nakreslite rodokmeň a pod každý obrázok napíšte anglické slovo: mum, dad, sister, brother.",
"en": "Draw a family tree and write a word under each picture: mum, dad, sister, brother."
},
"an-u2-022": {
"sk": "Brother je brat, boy je chlapec. Nie každý chlapec je brat.",
"en": "Talk about the brothers and sisters of people your child knows."
},
"an-u2-023": {
"sk": "Grandmother sa dá skrátiť na grandma. Dedko je grandfather alebo grandpa.",
"en": "Grandmother can be shortened to grandma or granny. Look at family photos together."
},
"an-u2-024": {
"sk": "Povedzte spolu: This is my grandfather. Môžete ukázať fotografiu.",
"en": "Say together: This is my grandfather. You can show a photo."
},
"an-u2-025": {
"sk": "Ukážte fotku kamaráta a povedzte: This is my friend.",
"en": "Show a photo of a friend and say: This is my friend."
},
"an-u2-026": {
"sk": "Spoločne povedzte: This is my family a ukážte na všetkých členov domácnosti.",
"en": "Say together: This is my family, and point to everyone at home."
},
"an-u2-027": {
"sk": "Pri kreslení pomenujte: pencil je ceruzka, pen je pero. Guma je rubber.",
"en": "When drawing, name the things you use: pencil, pen and rubber."
},
"an-u2-028": {
"sk": "Položte vedľa seba pero a ceruzku a striedajte slová pen a pencil.",
"en": "Put a pen and a pencil side by side and take turns naming them."
},
"an-u2-029": {
"sk": "Ukážte školskú tašku a povedzte school bag.",
"en": "Show your child’s school bag and say school bag."
},
"an-u2-030": {
"sk": "Žiak je pupil alebo student. Učiteľ je teacher. Precvičte: This is my teacher.",
"en": "Talk about your child’s teacher: This is my teacher."
},
"an-u2-031": {
"sk": "V mnohých slovenských učebniciach sa používa pupil. Student príde neskôr v širšom význame.",
"en": "A pupil learns and a teacher teaches. Practise: I am a pupil."
},
"an-u2-032": {
"sk": "Desk je školská lavica alebo pracovný stôl. Table je stôl, napríklad v kuchyni.",
"en": "A desk is a table for working at. Point to a desk or table at home."
},
"an-u2-033": {
"sk": "V triede povedzte: Look at the board. Dvere sú door, okno window.",
"en": "Play classroom at home: Look at the board!"
},
"an-u2-034": {
"sk": "Trieda je classroom, škola je school. Povedzte: I go to school.",
"en": "Say together: I go to school. Name other places, such as shop and park."
},
"an-u2-035": {
"sk": "Pri raňajkách pomenujte: bread, milk, butter. Stačia krátke slová, vety ešte netreba.",
"en": "At breakfast, name the food: bread, milk, butter."
},
"an-u2-036": {
"sk": "Ukážte pohár mlieka a povedzte milk. Voda je water, džús je juice.",
"en": "Show a glass of milk and say milk. Name other drinks: water, juice."
},
"an-u2-037": {
"sk": "Ovocie pomenujte pri nákupnom zozname: banana, orange, pear. Jablko apple už dieťa pozná.",
"en": "Name fruits on a shopping list: banana, orange, pear, apple."
},
"an-u2-038": {
"sk": "Pri pití povedzte: I drink water. Je to jedno z najčastejších slov v 2. ročníku.",
"en": "When drinking, say: I drink water."
},
"an-u2-039": {
"sk": "Pri večeri pomenujte cheese. Vajíčko je egg, mäso je meat.",
"en": "At dinner, name the food: cheese, egg, meat."
},
"an-u2-040": {
"sk": "Ukážte obrázok vajíčka a zopakujte egg. Množné číslo eggs zatiaľ stačí len počuť.",
"en": "Show a picture of an egg and say egg. Then say eggs for more than one."
},
"an-u2-041": {
"sk": "Zeleninu pomenujte v kuchyni: carrot, potato, tomato. Apple je jablko, nie zelenina.",
"en": "Name vegetables in the kitchen: carrot, potato, tomato. An apple is a fruit, not a vegetable."
},
"an-u2-042": {
"sk": "Pri oslave povedzte birthday cake, teda torta. Slovo cake môže znamenať aj koláč; v tejto otázke je správna odpoveď torta a koláč medzi možnosťami nie je.",
"en": "At a party, say birthday cake together and count the candles."
},
"an-u2-043": {
"sk": "Spievajte pieseň o tele a ukazujte: head, shoulders, knees and toes.",
"en": "Sing Head, Shoulders, Knees and Toes and point to each part."
},
"an-u2-044": {
"sk": "Ukážte na oko a povedzte eye. Pozor, píše sa inak, ako znie.",
"en": "Point to your eye and say eye. It is spelt differently from how it sounds."
},
"an-u2-045": {
"sk": "Leg je noha od bedra po členok. Foot je chodidlo. Ukážte obe časti na sebe.",
"en": "Point to your leg and your foot and name both parts."
},
"an-u2-046": {
"sk": "Ukážte na nos, ústa a uši a pomenujte: nose, mouth, ear.",
"en": "Point to your nose, mouth and ears and name them: nose, mouth, ear."
},
"an-u2-047": {
"sk": "Tooth je zub, mouth sú ústa. Precvičte pred zrkadlom.",
"en": "A tooth is in your mouth. Practise the words in front of a mirror."
},
"an-u2-048": {
"sk": "Ear a eye sa ľahko pomýlia. Ukážte ucho a oko naraz a slová vystriedajte.",
"en": "Ear and eye are easy to mix up. Point to an ear and an eye and take turns saying the words."
},
"an-u2-049": {
"sk": "V učebniciach 2. ročníka je rabbit králik, v súlade s 1. ročníkom. Poľný zajac je hare, to sa zvyčajne učí neskôr.",
"en": "Talk about pet rabbits. A wild animal like a big rabbit is a hare, but that word usually comes later."
},
"an-u2-050": {
"sk": "Na farme pomenujte nové zvieratá: pig, sheep, duck. Pes a mačka už boli v 1. ročníku.",
"en": "Name farm animals and make their sounds: pig, sheep, duck."
},
"an-u2-051": {
"sk": "Sheep je rovnaké v jednotnom aj množnom čísle. Koza je goat, krava cow.",
"en": "The word sheep is the same for one or more: one sheep, two sheep."
},
"an-u2-052": {
"sk": "Ukážte obrázok žaby a zopakujte frog. Myš je mouse, ryba fish.",
"en": "Show a picture of a frog and say frog. A mouse and a fish are different animals."
},
"an-u2-053": {
"sk": "Duck je kačica, hen je sliepka, goose je hus. Bird je vták všeobecne.",
"en": "Name birds you see: duck, hen, goose. Bird is the word for all of them."
},
"an-u2-054": {
"sk": "Mouse je myš. Nezameňte so slovom mouth (ústa), znejú podobne.",
"en": "Mouse and mouth sound similar. Say both words slowly together."
},
"an-u2-055": {
"sk": "Prejdite izby v byte a pomenujte ich: kitchen, bedroom, bathroom, garden.",
"en": "Walk round your home and name the rooms: kitchen, bedroom, bathroom, garden."
},
"an-u2-056": {
"sk": "Bed je posteľ, bedroom je izba na spanie. Bathroom je kúpeľňa.",
"en": "A bed is for sleeping, and a bedroom is a room for sleeping. A bathroom is for washing."
},
"an-u2-057": {
"sk": "Bike je krátke slovo pre bicycle. Bus je autobus, train vlak, boat loď.",
"en": "Bike is a short word for bicycle. Name other ways to travel: bus, train, boat."
},
"an-u2-058": {
"sk": "Pri upratovaní hračiek pomenujte: doll, ball, teddy. Lopta ball už bola v starších otázkach, tu je iné slovo.",
"en": "When tidying up toys, name them: doll, ball, teddy."
},
"an-u2-059": {
"sk": "Zahrajte hru Šimon hovorí: Jump! Run! Swim! Sing! Dieťa predvádza pohyb.",
"en": "Play Simon Says: Jump! Run! Swim! Sing! Your child acts out each word."
},
"an-u2-060": {
"sk": "Pri kúpani alebo v bazéne povedzte: I can swim. Bežať je run, spievať sing.",
"en": "At the swimming pool or in the bath, say: I can swim."
},
"fy-u2-001": {
"sk": "Spoločne si ráno pozrite teplomer za oknom a povedzte, či je teplejšie, alebo chladnejšie ako včera.",
"en": "In the morning, look at the thermometer outside the window together and say whether it is warmer or colder than yesterday."
},
"fy-u2-002": {
"sk": "Vyjdite von a pozorujte, ako vietor hýbe listami. Vzduch nevidíme, ale jeho pohyb cítime.",
"en": "Go outside and watch the wind move the leaves. We cannot see air, but we can feel it moving."
},
"fy-u2-003": {
"sk": "Sneh aj dážď padajú z oblakov. V zime je v oblakoch voda v tuhej podobe.",
"en": "Snow and rain both fall from clouds. In winter, the water in the clouds is frozen."
},
"fy-u2-004": {
"sk": "Veďte si jednoduchý týždenný záznam počasia: prší, sneží, je oblačno, svieti slnko.",
"en": "Keep a simple weather diary for a week: rain, snow, cloud, sun."
},
"fy-u2-005": {
"sk": "Ak uvidíte dúhu, všimnite si slnko aj dážď. Netreba ešte vysvetľovať rozklad svetla do detailov.",
"en": "If you see a rainbow, notice both the sun and the rain. There is no need to explain how light splits yet."
},
"fy-u2-006": {
"sk": "Pred odchodom sa opýtajte: Aké je dnes počasie? Čo si máme obliecť?",
"en": "Before going out, ask: What is the weather like today? What should we wear?"
},
"fy-u2-007": {
"sk": "Mávnite prázdnym vreckom alebo igelitovou taškou: naplnia sa vzduchom, hoci vyzerajú prázdne.",
"en": "Wave an empty paper or plastic bag about: it fills with air, even though it looked empty."
},
"fy-u2-008": {
"sk": "Pripomeňte, že čistý vzduch je dôležitý pre zdravie. V zadymenej miestnosti sa dýcha ťažšie.",
"en": "Remind your child that clean air is important for health. It is harder to breathe in a smoky room."
},
"fy-u2-009": {
"sk": "Pozorujte oblohu pred dažďom. Tmavé nízke oblaky často znamenajú, že bude pršať.",
"en": "Watch the sky before rain. Dark, low clouds often mean that rain is coming."
},
"fy-u2-010": {
"sk": "Pri búrke ideme do domu a nestojíme pod vysokým stromom. O bezpečnosti hovorte pokojne, bez strašenia.",
"en": "In a thunderstorm, we go indoors and do not shelter under tall trees. Talk about safety calmly, without frightening your child."
},
"fy-u2-011": {
"sk": "Nechajte v miske roztopiť ľadovú kocku a pozorujte, že vznikne obyčajná voda.",
"en": "Let an ice cube melt in a bowl and see that it turns into ordinary water."
},
"fy-u2-012": {
"sk": "Nalejte trochu vody na tanier a nechajte ho na teplom mieste. Po čase voda ubudne – vyparí sa.",
"en": "Pour a little water onto a plate and leave it somewhere warm. After a while there is less water: it has evaporated."
},
"fy-u2-013": {
"sk": "Skúste do dvoch pohárov dať cukor a piesok. Cukor zmizne, piesok ostane na dne.",
"en": "Put sugar in one glass of water and sand in another. The sugar disappears, but the sand stays at the bottom."
},
"fy-u2-014": {
"sk": "Špinavú vodu nie vždy spoznáme zrakom, čuchom ani chuťou. Pijeme len vodu z overeného zdroja.",
"en": "We cannot always spot dirty water by looking, smelling or tasting. We only drink water from a safe source."
},
"fy-u2-015": {
"sk": "Vysvetlite, že v potoku môžu byť pre oko neviditeľné nečistoty. Na výlete pite vodu, ktorú ste si doniesli.",
"en": "Explain that a stream can contain dirt too small to see. On a day out, drink the water you brought with you."
},
"fy-u2-016": {
"sk": "Pozorujte, ako zvädne kvet bez vody a ako sa zotaví, keď ho zalejete.",
"en": "Watch a flower wilt without water and recover when you water it."
},
"fy-u2-017": {
"sk": "Pri varení opatrne ukážte paru nad hrncom. Para je voda v plynnom skupenstve, nie dym.",
"en": "When cooking, carefully show your child the steam above the pan. Steam comes from water, it is not smoke."
},
"fy-u2-018": {
"sk": "Ukážte kohútik alebo balenú vodu a povedzte, že ide o pitnú vodu, ktorú overili dospelí.",
"en": "Show the tap or bottled water and explain that it is drinking water that adults have checked."
},
"fy-u2-019": {
"sk": "Cez kávový filter alebo hrubú látku preceďte vodu s hlinou. Na filtri ostane hlina.",
"en": "Pour muddy water through a coffee filter or a thick cloth. The soil stays on the filter."
},
"fy-u2-020": {
"sk": "Filter zachytí väčšie čiastočky. Nie všetko sa však filtrom dá oddeliť, napríklad rozpustenú soľ nie.",
"en": "A filter catches bigger bits. Not everything can be filtered out, though: dissolved salt cannot."
},
"fy-u2-021": {
"sk": "Ukážte na obrázku niekoľko kostí: lebku, rebrá, kosti rúk a nôh. Netreba učiť všetky názvy.",
"en": "Show a few bones in a picture: the skull, the ribs and the bones of the arms and legs. There is no need to learn all the names."
},
"fy-u2-022": {
"sk": "Nechajte dieťa zatnúť päsť alebo zdvihnúť ruku a nahmatať, ako sa sval stiahne.",
"en": "Let your child make a fist or lift an arm and feel the muscle tighten."
},
"fy-u2-023": {
"sk": "Položte ruku na hruď a skúste v pokoji a po krátkom pohybe vnímať tlkot srdca.",
"en": "Put a hand on the chest and feel the heartbeat while resting and after a short run around."
},
"fy-u2-024": {
"sk": "Položte ruku na hruď a nadýchnite sa: hruď sa zdvihne, lebo sa naplnia pľúca.",
"en": "Put a hand on the chest and breathe in: the chest rises because the lungs fill with air."
},
"fy-u2-025": {
"sk": "Pred olúpaním jablka ho spoločne umyte a povedzte, prečo to robíte.",
"en": "Wash an apple together before peeling it and talk about why you are doing it."
},
"fy-u2-026": {
"sk": "Čistite zuby ráno a večer dve minúty. Môžete použiť presýpacie hodiny.",
"en": "Brush teeth for two minutes in the morning and at night. You can use a sand timer."
},
"fy-u2-027": {
"sk": "Choďte spoločne na prechádzku alebo si zahrajte vonku. Pohyb posilňuje svaly aj kosti.",
"en": "Go for a walk together or play outside. Exercise makes muscles and bones stronger."
},
"fy-u2-028": {
"sk": "Urobte z umývania rúk krátku rutinu pred každým jedlom a po príchode zvonku.",
"en": "Make handwashing a short routine before every meal and after coming in from outside."
},
"fy-u2-029": {
"sk": "Pri úraze voláme dospelého a lekára. Dieťa nemá kosti napravovať samo.",
"en": "After an accident, we call an adult and a doctor. A child should never try to fix a bone on their own."
},
"fy-u2-030": {
"sk": "Ak meriate teplotu pri nádche, ukážte, že zdravé telo má približne 36 až 37 stupňov.",
"en": "If you take your child’s temperature during a cold, show that a healthy body is about 36 to 37 degrees."
},
"fy-u2-031": {
"sk": "Ovoňajte kvet, mydlo a kôru chleba. Pomenujte, čo cítite, ale neochutnávajte neznáme veci.",
"en": "Smell a flower, some soap and a bread crust. Name what you can smell, but never taste unknown things."
},
"fy-u2-032": {
"sk": "Chuťou rozoznáme sladké, slané, kyslé a horké. Skúste jablko a kúsok citróna.",
"en": "With taste we can tell sweet, salty, sour and bitter. Try an apple and a piece of lemon."
},
"fy-u2-033": {
"sk": "So zaviazanými očami nechajte dieťa uhádnuť predmet podľa hmatu: kameň, šatka, lyžica.",
"en": "Blindfold your child and let them guess objects by touch: a stone, a scarf, a spoon."
},
"fy-u2-034": {
"sk": "Vymenujte ich spolu: zrak, sluch, čuch, chuť a hmat. Ku každému ukážte orgán.",
"en": "Name them together: sight, hearing, smell, taste and touch. Point to the body part for each one."
},
"fy-u2-035": {
"sk": "V tme si opatrne pomáhame hmatom. Zrak bez svetla nestačí. Nikdy neochutnávame neznáme veci.",
"en": "In the dark, we feel our way carefully. Our eyes cannot help without light. We never taste unknown things."
},
"fy-u2-036": {
"sk": "Pri hlučnej práci alebo ohňostroji si zakryjeme uši. Sluch treba chrániť.",
"en": "During noisy work or fireworks, cover your ears. Our hearing needs protecting."
},
"fy-u2-037": {
"sk": "Na izbovej rastline alebo na kvete zo záhrady ukážte jednotlivé časti a pomenujte ich.",
"en": "On a houseplant or a garden flower, point to each part and name it together."
},
"fy-u2-038": {
"sk": "Ak presádzate kvet, opatrne ukážte korene. Bez koreňa sa rastlina v pôde neudrží.",
"en": "When repotting a plant, carefully show the roots. Without roots, a plant cannot stay in the soil."
},
"fy-u2-039": {
"sk": "Ukážte jablko a kvet jablone na obrázku. Nie z každého kvetu plod vznikne, treba aj peľ.",
"en": "Show a picture of an apple and of apple blossom. Not every flower makes a fruit: it needs pollen too."
},
"fy-u2-040": {
"sk": "Dajte fazuľu na vlhkú vatu do tepla. Svetlo pri klíčení ešte nie je nutné; pribudne po vyklíčení.",
"en": "Put a bean on damp cotton wool somewhere warm. Seeds do not need light to start growing; they need it once they have sprouted."
},
"fy-u2-041": {
"sk": "Porovnajte dva klíčky: jeden na svetle, druhý v tme. Na svetle bude zelenší a pevnejší.",
"en": "Compare two seedlings, one in the light and one in the dark. The one in the light will be greener and stronger."
},
"fy-u2-042": {
"sk": "Rozkrojte jablko a ukážte semienka vo vnútri. Plod semienka chráni.",
"en": "Cut an apple open and show the seeds inside. The fruit protects the seeds."
},
"fy-u2-043": {
"sk": "Ukážte celú mrkvu s vňaťou: oranžová časť rastie v zemi a je to koreň.",
"en": "Show a whole carrot with its leaves: the orange part grows in the soil and it is the root."
},
"fy-u2-044": {
"sk": "Pri večeri pomenujte, ktorú časť rastliny jeme: list, koreň, plod alebo semeno.",
"en": "At dinner, name the part of the plant you are eating: leaf, root, fruit or seed."
},
"fy-u2-045": {
"sk": "Pripomeňte, že bez rastlín by sme nemali čím dýchať ani čo jesť. Preto o ne starostlivo dbáme.",
"en": "Remind your child that without plants we would have nothing to breathe or eat. That is why we look after them."
},
"fy-u2-046": {
"sk": "Zo semena vyrastie vždy rastlina toho istého druhu. Z fazule nebude strom.",
"en": "A seed always grows into the same kind of plant. A bean will not become a tree."
},
"fy-u2-047": {
"sk": "Pozrite si hrudu zeme: sú v nej korienky, kamienky, vlhkosť aj drobné živočíchy.",
"en": "Look at a lump of soil together: it has tiny roots, small stones, moisture and little creatures in it."
},
"fy-u2-048": {
"sk": "V komposte ostávajú zvyšky rastlín, z ktorých vzniká humus. Do pôdy nepatrí odpad ani batérie.",
"en": "In a compost heap, plant scraps rot down and turn into humus. Rubbish and batteries do not belong in soil."
},
"fy-u2-049": {
"sk": "Ak vidíte výkop alebo skalný zárez, ukážte, že pod hlinou je kameň a hornina.",
"en": "If you see a building site or a rocky cutting, show that there is rock under the soil."
},
"fy-u2-050": {
"sk": "Na prechádzke odpad odneste do koša. Pôda je živé prostredie, nie smetisko.",
"en": "On a walk, take your rubbish to a bin. Soil is a living home for many creatures, not a rubbish tip."
},
"fy-u2-051": {
"sk": "Po daždi môžete na chodníku vidieť dážďovky. Vracajte ich opatrne do trávy, pôde pomáhajú.",
"en": "After rain you may see earthworms on the pavement. Gently put them back on the grass: they help the soil."
},
"fy-u2-052": {
"sk": "Korene aj dážďovky potrebujú vodu a vzduch. Preto pôdu zbytočne nestláčame do tvrdej kôry.",
"en": "Roots and earthworms need water and air. That is why we avoid pressing soil down into a hard crust."
},
"fy-u2-053": {
"sk": "Porovnajte kameň a mačku: mačka sa hýbe, dýcha, rastie a prijíma potravu, kameň nie.",
"en": "Compare a stone and a cat: a cat moves, breathes, grows and eats, but a stone does not."
},
"fy-u2-054": {
"sk": "Trieďte predmety na živé a neživé. Rastliny sú živé, aj keď sa neprechádzajú ako živočíchy.",
"en": "Sort objects into living and non-living things. Plants are alive, even though they do not walk about like animals."
},
"fy-u2-055": {
"sk": "Na lúke pozorujte, ako včela usedá na kvety. Peľ, ktorý prenáša, pomáha vzniku plodov.",
"en": "In a meadow, watch a bee land on flowers. The pollen it carries helps fruits to grow."
},
"fy-u2-056": {
"sk": "Pri mravenisku sa prizrite z bezpečnej vzdialenosti. Mravce pracujú spolu, hniezdo nerušíme.",
"en": "Watch an anthill from a safe distance. Ants work together, and we do not disturb their nest."
},
"fy-u2-057": {
"sk": "Úľ je príbytok, ktorý včelám pripraví človek. Voľne žijúce včely majú hniezdo, napríklad v dutine stromu. Brloh patrí napríklad medveďovi, mravenisko mravcom.",
"en": "A hive is a home that people make for bees. Wild bees have nests, for example in a hollow tree. A den is a bear’s home and an anthill is the ants’ home."
},
"fy-u2-058": {
"sk": "Huby zbierajú len skúsení dospelí. Dieťa ich samo netrhá a neochutnáva.",
"en": "Only experienced adults should pick mushrooms. Children should never pick or taste them on their own."
},
"fy-u2-059": {
"sk": "Zopakujte prejavy života na ďalších príkladoch: strom, ryba, človek oproti stolu či autu.",
"en": "Talk about more examples of living things, such as a tree, a fish and a person, and compare them with a table or a car."
},
"fy-u2-060": {
"sk": "Na prechádzke si všímajte, čo všetko nám príroda dáva: vzduch, vodu, potravu aj krásu. Odpad odnášame so sebou.",
"en": "On a walk, notice everything nature gives us: air, water, food and beauty. We take our rubbish home with us."
},
"sl-u2-001": {
"sk": "Spievajte alebo vymenúvajte abecedu nahlas. Po c nasleduje č, až potom d.",
"en": "Sing or say the alphabet aloud together and stop at c. Which letter comes next?"
},
"sl-u2-002": {
"sk": "Pripomeňte, že ch je jedno písmeno slovenskej abecedy a stojí hneď po h.",
"en": "Write the letters g to k on cards, mix them up and put them back in order together."
},
"sl-u2-003": {
"sk": "Po ch v abecede nasleduje i. Spoločne ukážte tieto písmená v abecednom prehľade.",
"en": "Point to the letters m, n, o and p on an alphabet chart and say them aloud together."
},
"sl-u2-004": {
"sk": "Po s ide š, až potom t. Hľadajte v slovníku alebo v zozname mená začínajúce na s a š.",
"en": "Look for names starting with s and t in a list or a book and say which comes first."
},
"sl-u2-005": {
"sk": "Ž je posledné písmeno slovenskej abecedy a stojí hneď po z.",
"en": "Say the end of the alphabet together: w, x, y, z. Z is the last letter."
},
"sl-u2-006": {
"sk": "Zoraďujte tri kartičky so slovami podľa prvého písmena. A je pred d, d je pred š.",
"en": "Put three word cards in order by their first letters. A comes before d, and d comes before s."
},
"sl-u2-007": {
"sk": "Pozerajte na prvé písmeno: č je v abecede pred h a h je pred j.",
"en": "Look at the first letter of each word. If two words start with the same letter, look at the second letter."
},
"sl-u2-008": {
"sk": "Abecedu začínajte vždy od a. Dlhé á v abecede stojí až za krátkym a.",
"en": "Always start the alphabet from a. Ask your child which letter is last."
},
"sl-u2-009": {
"sk": "Samohlásky sa dajú spievať samy. Pridajte aj ich dlhé dvojice á, é, í, ó, ú, ý.",
"en": "Say the five vowels aloud together and look for them in your child’s name."
},
"sl-u2-010": {
"sk": "Krátka samohláska nemá dĺžeň. Ukážte rozdiel medzi e a é na kartičkách.",
"en": "Say pairs of words aloud, such as hot and boat, and listen for the short and the long o sound."
},
"sl-u2-011": {
"sk": "Dlhá samohláska má dĺžeň. Hľadajte v izbe nápisy s á, é, í, ó, ú, ý.",
"en": "Say cat and cake slowly together. Which one has the long a sound?"
},
"sl-u2-012": {
"sk": "Vyslovujte slová predĺžene a krátko. V slove múka počuť dlhé ú.",
"en": "Stretch the vowel sound in words such as moon, tree and cake, then say short words such as pen and cat."
},
"sl-u2-013": {
"sk": "Tlieskajte prvú slabiku a všímajte si, či je krátka, alebo dlhá.",
"en": "Clap each word and listen: is the vowel sound short or long?"
},
"sl-u2-014": {
"sk": "Vytvorte páry a–á, e–é, i–í, o–ó, u–ú, y–ý a povedzte ich nahlas.",
"en": "Write boat, coat and road and underline oa together."
},
"sl-u2-015": {
"sk": "Vysvetlite: vila je typ domu, víla je rozprávková bytosť. Dĺžeň vie zmeniť význam slova.",
"en": "Write hop, cap and kit, then add e: hope, cape, kite. Read each pair aloud together."
},
"sl-u2-016": {
"sk": "V slove pes je jedna samohláska e. Spoluhlásky p a s nie sú samohlásky.",
"en": "Write short words such as dog, cat and sun and ask your child to circle the vowel."
},
"sl-u2-017": {
"sk": "Dvojhlásky sú ia, ie, iu a ô. Vyslovujú sa v jednej slabike.",
"en": "Look for sh, ch and th in a book and say the sound each one makes."
},
"sl-u2-018": {
"sk": "V slove chlieb počuť ie v jednej slabike. Hľadajte ďalšie slová: dieťa, piesok, vietor.",
"en": "Find more ee words together: see, feet, green."
},
"sl-u2-019": {
"sk": "Dvojhlásku ô hľadajte aj v slovách nôž, kôň, vôňa, môj. Nad o je vokáň, nie dĺžeň.",
"en": "Find more oo words together: spoon, food, zoo."
},
"sl-u2-020": {
"sk": "V slove piatok je ia jedna slabika. Ďalšie slová: sviatok, riad, priateľ.",
"en": "Find more ai words together: train, snail, paint."
},
"sl-u2-021": {
"sk": "Naučte sa štyri dvojhlásky naspamäť a hľadajte ich v čítanke.",
"en": "Write a few digraphs on cards and look for them in a picture book."
},
"sl-u2-022": {
"sk": "Dvojhláska ie sa neráta ako dve slabiky. Slovo chlieb sa vysloví v jednom dychu.",
"en": "Clap the word rain together. One clap means one syllable."
},
"sl-u2-023": {
"sk": "Mäkké spoluhlásky sú c, dz, j, ď, ť, ň, ľ, š, č, ž, dž. Po nich píšeme i alebo í.",
"en": "Sort letter cards into vowels and consonants together."
},
"sl-u2-024": {
"sk": "Porovnajte t a ť. Mäkčeň robí spoluhlásku mäkkou. Podobne d–ď, n–ň, l–ľ.",
"en": "Say the vowels a, e, i, o, u, then find them in a short word."
},
"sl-u2-025": {
"sk": "Tvrdé spoluhlásky sú k, g, h, ch, d, t, n, l. Po týchto spoluhláskach sa v domácich slovách spravidla píše y alebo ý.",
"en": "Explain that c often says s before e, i or y, as in city, ice and face."
},
"sl-u2-026": {
"sk": "Ch je tvrdá spoluhláska a zároveň jedno písmeno. Po ch píšeme y alebo ý, napríklad chyža.",
"en": "Sort words with c into two groups: c that says k and c that says s."
},
"sl-u2-027": {
"sk": "Vymenujte mäkké spoluhlásky nahlas a ukážte ich na abecednom prehľade.",
"en": "Say a group of letters aloud and ask your child to clap for every vowel."
},
"sl-u2-028": {
"sk": "Tvrdé spoluhlásky sú h, ch, k, g, d, t, n, l. Po nich píšeme y alebo ý.",
"en": "Explain that g often says j before e, i or y, as in giant and gem."
},
"sl-u2-029": {
"sk": "Obojaké spoluhlásky sú b, f, m, p, r, s, v, z. V 2. ročníku ich stačí vedieť pomenovať. Vybrané slová prídu neskôr.",
"en": "Read yes, yellow, my and fly together and listen to the sound of y."
},
"sl-u2-030": {
"sk": "Porovnajte slová „šípka“ a „kývať“. Po mäkkej spoluhláske š je v prvom slove í a po tvrdej spoluhláske k je v druhom slove ý.",
"en": "Write duck, back and sock and underline ck together."
},
"sl-u2-031": {
"sk": "Po tvrdej spoluhláske ch píšeme y. Vymýšľajte ďalšie slová s chy: chyža, chytať.",
"en": "Write a few qu words together: queen, quiet, quick."
},
"sl-u2-032": {
"sk": "Po tvrdej spoluhláske k píšeme y alebo ý. Tu je dlhé ý, lebo slabika je dlhá.",
"en": "Wave to each other, then write the word together."
},
"sl-u2-033": {
"sk": "Po tvrdej spoluhláske h píšeme y. Slovo hydina si dieťa môže spojiť s obrázkom sliepok.",
"en": "Write chicken on a card and look at it together, then try it from memory."
},
"sl-u2-034": {
"sk": "Po mäkkej spoluhláske č píšeme i alebo í. V slove číslo je dlhé í.",
"en": "Practise the words two, too and to in short sentences, for example: I have two cats, too."
},
"sl-u2-035": {
"sk": "Po mäkkej spoluhláske š píšeme i. Hľadajte šišky na prechádzke a slovo si zapíšte.",
"en": "Look for pine cones on a walk and write the word together at home."
},
"sl-u2-036": {
"sk": "Po mäkkej spoluhláske ž píšeme i. Pozor, prvá slabika je krátka: ži-had-lo.",
"en": "Find more words ending in ng together: king, ring, song."
},
"sl-u2-037": {
"sk": "Po mäkkej spoluhláske c píšeme i alebo í. V slove cítiť je prvá slabika dlhá.",
"en": "Explain that a short word often doubles l after a short vowel: bell, hill, smell."
},
"sl-u2-038": {
"sk": "Chyža je izba alebo chalúpka. Po ch píšeme y a prvá slabika je krátka.",
"en": "Write house and mouse together and notice that they end in the same way."
},
"sl-u2-039": {
"sk": "Po č píšeme i. Slovo čistý má krátku slabiku či, preto nie je dĺžeň.",
"en": "Find more ea words together: eat, sea, read."
},
"sl-u2-040": {
"sk": "Vždy sa pýtajte: aká spoluhláska stojí pred i/y? Ak je to k, g, h alebo ch, píšeme y alebo ý.",
"en": "Write bell, puff and kiss together and ask: Which sound comes just before the double letter?"
},
"sl-u2-041": {
"sk": "Tlieskajte slovo: ško-la. Koľko tliesknutí počujete, toľko má slovo slabík.",
"en": "Clap the word together: pen-cil. The number of claps tells you the number of syllables."
},
"sl-u2-042": {
"sk": "Tlieskajte: ja-ho-da. Môžete dať aj ruku pod bradu: koľkokrát klesne brada, toľko je slabík.",
"en": "Clap together: ba-na-na. You can also put a hand under your chin and count how many times it drops."
},
"sl-u2-043": {
"sk": "Slovo strom sa povie v jednom dychu. Má len jednu samohlásku, teda jednu slabiku.",
"en": "Say tree in one beat. It has one vowel sound, so it has one syllable."
},
"sl-u2-044": {
"sk": "Delíme: u-či-teľ. Pozor na mäkké ľ na konci, nie je to samostatná slabika.",
"en": "Clap together: el-e-phant. Try more animal names, such as tiger and kangaroo."
},
"sl-u2-045": {
"sk": "Vyslovte slovo jahoda po slabikách: ja-ho-da. V každej z jeho troch slabík počuť jednu samohlásku.",
"en": "Every syllable has a vowel sound. Banana has three vowel sounds, so it has three syllables."
},
"sl-u2-046": {
"sk": "Pero má dve slabiky: pe-ro. Strom má jednu, jahoda tri a učiteľka štyri.",
"en": "Rabbit has two syllables, tree has one, and banana and elephant have three."
},
"sl-u2-047": {
"sk": "Ukážte v knihe slovo rozdelené na konci riadka a spoločne ho prečítajte po slabikách.",
"en": "Show a word split at the end of a line in a book and read it together syllable by syllable."
},
"sl-u2-048": {
"sk": "Dvojhláska ô je v jednej slabike. Slovo stôl má teda len jednu slabiku, podobne ako chlieb.",
"en": "The letters oo make one sound, so moon has one syllable, like rain."
},
"sl-u2-049": {
"sk": "Oznamovacia veta niečo oznamuje a na konci má bodku. Hľadajte také vety v čítanke.",
"en": "A statement tells us something and ends with a full stop. Look for statements in a reading book."
},
"sl-u2-050": {
"sk": "Opytovacia veta sa pýta a na konci má otáznik. Skúste vymyslieť tri otázky o dni.",
"en": "A question asks something and ends with a question mark. Make up three questions about your day."
},
"sl-u2-051": {
"sk": "Rozkazovacia veta niekomu hovorí, čo má urobiť. Na konci má často výkričník.",
"en": "A command tells someone what to do. It often starts with a bossy verb, such as wash or sit."
},
"sl-u2-052": {
"sk": "Napíšte tri krátke oznamovacie vety a na koniec dajte bodku.",
"en": "Write three short statements together and put a full stop at the end of each one."
},
"sl-u2-053": {
"sk": "Pri jasnom rozkaze píšeme výkričník: „Počkaj!“ Môžete zahrať divadlo s rozkazmi.",
"en": "Play a game of giving urgent commands, such as 'Stop!' and 'Wait!', and write them with an exclamation mark."
},
"sl-u2-054": {
"sk": "Opytovacia veta sa dá spýtať nahlas so stúpajúcou melódiou. Všímajte si otáznik.",
"en": "Read questions aloud with your voice going up at the end. Point out the question mark."
},
"sl-u2-055": {
"sk": "Rozkaz alebo výzva niečo urobiť. Porovnajte ju s otázkou a s oznámením.",
"en": "Compare a command with a question and a statement about the same thing."
},
"sl-u2-056": {
"sk": "Oznamovacia veta hovorí, ako veci sú. Na konci je bodka, nie otáznik ani výkričník.",
"en": "A statement says how things are. It ends with a full stop, not a question mark or an exclamation mark."
},
"sl-u2-057": {
"sk": "Vlastné mená miest píšeme s veľkým písmenom. Hľadajte na mape ďalšie mestá Slovenska.",
"en": "Names of places start with a capital letter. Look for more town and city names on a map."
},
"sl-u2-058": {
"sk": "Hľadajte v izbe protiklady: horúci čaj a studená voda, veľký a malý tanier.",
"en": "Look for opposites at home: a hot drink and cold water, a big plate and a small plate."
},
"sl-u2-059": {
"sk": "Rýmujúce sa slová znejú na konci podobne. Vymýšľajte ďalšie dvojice, napríklad les – pes.",
"en": "Rhyming words sound the same at the end. Make up more pairs, such as sun and fun."
},
"sl-u2-060": {
"sk": "Pri čítaní rozprávky sa pýtajte, ktoré slová opisujú opačné pocity.",
"en": "When reading a story, ask which words describe opposite feelings."
}
};

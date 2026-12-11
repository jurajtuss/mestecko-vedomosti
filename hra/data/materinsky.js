"use strict";

// One linguistic task in two languages. Native spelling exercises in the
// older SK/EN collections are independent curricula, not translations.
const MestoMaterinsky = (() => {
  const people=['Mira','Luna','Tina','Nina','Oliver','Adam','Samuel','Daniel','Nora','Laura','Emma','Peter'];
  const rows=[
    ['číta','reads','knihu','a book','novú','new','potichu','quietly'],
    ['kreslí','draws','mapu','a map','veľkú','large','pozorne','carefully'],
    ['nesie','carries','tašku','a bag','ľahkú','light','pomaly','slowly'],
    ['zatvára','closes','bránu','a gate','zelenú','green','opatrne','carefully'],
    ['otvára','opens','okno','a window','malé','small','potichu','quietly'],
    ['hľadá','looks for','ceruzku','a pencil','modrú','blue','trpezlivo','patiently'],
    ['stavia','builds','vežu','a tower','vysokú','tall','usilovne','diligently'],
    ['zdobí','decorates','tortu','a cake','okrúhlu','round','šikovne','skilfully'],
    ['skladá','folds','papier','paper','biely','white','úhľadne','neatly'],
    ['čistí','cleans','tabuľu','a board','špinavú','dirty','dôkladne','thoroughly'],
    ['drží','holds','lano','a rope','pevné','strong','pevne','firmly'],
    ['balí','wraps','darček','a gift','malý','small','starostlivo','carefully']
  ];
  const clauses=[
    ['Keď zazvoní zvonček','When the bell rings','hodina sa začne','the lesson starts','čas','time'],
    ['Ak bude pršať','If it rains','zostaneme doma','we will stay home','podmienku','condition'],
    ['Keď sa zotmie','When it gets dark','rozsvietime lampu','we turn on the lamp','čas','time'],
    ['Ak nájdeš kľúč','If you find the key','otvoríme bránu','we can open the gate','podmienku','condition'],
    ['Keď voda zovrie','When the water boils','kanvica zapíska','the kettle whistles','čas','time'],
    ['Ak budeme mať čas','If we have time','navštívime múzeum','we will visit the museum','podmienku','condition'],
    ['Keď vyjde slnko','When the sun rises','vtáky sa zobudia','the birds wake up','čas','time'],
    ['Ak autobus mešká','If the bus is late','pôjdeme pešo','we will walk','podmienku','condition'],
    ['Keď sa skončí hra','When the game ends','spočítame body','we count the points','čas','time'],
    ['Ak sa dvere zaseknú','If the door sticks','použijeme iný vchod','we will use another entrance','podmienku','condition'],
    ['Keď napadne sneh','When snow falls','stopy zmiznú','the tracks disappear','čas','time'],
    ['Ak si vezmeš mapu','If you take a map','nájdeš cestu','you will find the way','podmienku','condition']
  ];
  function view(level,i,lang){
    const sk=lang==='sk', t=(a,b)=>sk?a:b, name=people[i], [v,w,obj,enObj,adj,enAdj,adv,enAdv]=rows[i];
    const word=t(obj,enObj.replace(/^(a|an) /,''));
    function q(prompt,answer,why,wrong=[]){ return {prompt,answers:[answer],why,options:wrong.length?[answer,...wrong]:[]}; }
    if(level===1 || level===2) {
      const first=level===1;
      const answer=(first?name[0]:name[name.length-1]).toLowerCase();
      return q(t('Vyber '+(first?'prvé':'posledné')+' písmeno v mene ','Choose the '+(first?'first':'last')+' letter of the name ')+name+'.',answer,
        t('Prečítaj meno po písmenách: ','Read the name letter by letter: ')+[...name].join(' · ')+'.', [...new Set((name.toLowerCase()+'abekmnor').split(''))].filter(c=>c!==answer).slice(0,3));
    }
    const sentence=t(name+' '+adv+' '+v+' '+adj+' '+obj+'.',name+' '+w+' '+(/^(a|an) /.test(enObj)?(/^[aeiou]/.test(enAdj)?'an ':'a '):'')+enAdj+' '+word+' '+enAdv+'.');
    const lead=t('Vo vete „','In the sentence “')+sentence+t('“ ','” ');
    if(level===3)return q(lead+t('nájdi všeobecné podstatné meno.','find the common noun.'),word,
      t('Slovo pomenúva vec. '+name+' je vlastné meno.','This word names a thing. '+name+' is a proper noun.'),[t(adj,enAdj),t(adv,enAdv),name]);
    if(level===4)return q(lead+t('nájdi sloveso.','find the verb.'),t(v,w),t('Sloveso pomenúva činnosť.','The verb tells us the action.'),[word,t(adv,enAdv),name]);
    if(level===5)return q(lead+t('urči podmet.','identify the subject.'),name,t('Spýtaj sa, kto vykonáva činnosť.','Ask who performs the action.'),[word,t(adj,enAdj),t(v,w)]);
    if(level===6)return q(lead+t('nájdi prídavné meno.','find the adjective.'),t(adj,enAdj),t('Prídavné meno označuje vlastnosť veci.','The adjective describes the thing.'),[word,t(adv,enAdv),name]);
    if(level===7)return q(lead+t('nájdi príslovku spôsobu.','find the adverb of manner.'),t(adv,enAdv),t('Spýtaj sa, ako činnosť prebieha.','Ask how the action is performed.'),[t(adj,enAdj),word,t(v,w)]);
    const [skPart,enPart,skMain,enMain,skType,enType]=clauses[i], part=t(skPart,enPart),main=t(skMain,enMain);
    const context='„'+part+', '+main+'“. ';
    if(level===8) return q(context+t('Vyber vedľajšiu vetu.','Choose the subordinate clause.'),part,
      t('Vedľajšiu vetu uvádza spojka '+skPart.split(' ')[0].toLowerCase()+'.','The subordinate clause begins with '+enPart.split(' ')[0].toLowerCase()+'.'),[main,part.split(' ')[0],main.split(' ').slice(-1)[0]]);
    return q(context+t('Čo vyjadruje vedľajšia veta v tomto súvetí?','What does the first clause express?'),t(skType,enType),
      skType==='čas'?t('Spojka keď určuje, kedy sa druhý dej stane.','When indicates the time of the second event.'):t('Spojka ak určuje, za akej podmienky nastane druhý dej.','If states a condition for the second event.'),
      [skType==='čas'?t('podmienku','condition'):t('čas','time'),t('príčinu','cause'),t('účel','purpose')]);
  }
  function pool(level){return people.map((_,i)=>({idOtazky:'slovencina/common'+level+'/'+i,uroven:level,narocnost:level<3?2:1}));}
  return {pool,view};
})();

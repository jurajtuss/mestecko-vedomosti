import {coach,portrait} from './trener.mjs';
import {stock,roster,SHAPES,ROLES,PRICES,slots,validPlan,pickPlan,changeSlot} from './hraci-v3.mjs';
import {NATIVE_UI} from './mince-texty.mjs?v=stadion-utes-1';
const STR={
 sk:['Hráči',null,null,'Pozícia','Cena','Všetky ceny','Brankár','Obranca','Záložník','Útočník','Výdrž','Prihrávka','Strela','Reflexy','Kúpiť','Potvrdiť nákup','Zrušiť','V kádri',null,null,'Späť','Rozostavenie','Obrana','Rovnováha','Útok','Lavička','S hráčmi, ktorých máš, túto zostavu neposkladáš.','Tomuto výberu nezodpovedá žiadny hráč.',null],
 en:['Players',null,null,'Position','Price','All prices','Goalkeeper','Defender','Midfielder','Attacker','Stamina','Passing','Shooting','Reflexes','Buy','Confirm purchase','Cancel','In squad',null,null,'Back','Formation','Defense','Balance','Attack','Bench','Not enough owned players for this line-up.','No players match this filter.',null],
 de:['Spieler',null,null,'Position','Preis','Alle Preise','Torwart','Verteidigung','Mittelfeld','Angriff','Ausdauer','Pässe','Schuss','Reflexe','Kaufen','Kauf bestätigen','Abbrechen','Im Kader',null,null,'Zurück','Aufstellung','Abwehr','Balance','Angriff','Bank','Nicht genug Spieler für diese Aufstellung.','Keine Spieler in diesem Filter.',null],
 ru:['Игроки',null,null,'Позиция','Цена','Все цены','Вратарь','Защитник','Полузащитник','Нападающий','Выносливость','Пасы','Удар','Рефлексы','Купить','Подтвердить покупку','Отмена','В составе',null,null,'Назад','Расстановка','Защита','Баланс','Атака','Запас','Для этой расстановки не хватает игроков.','Нет игроков с такими параметрами.',null],
 'zh-Hans':['球员',null,null,'位置','价格','全部价格','守门员','后卫','中场','前锋','耐力','传球','射门','反应','购买','确认购买','取消','已入队',null,null,'返回','阵型','防守','均衡','进攻','替补','现有球员不足以组成此阵型。','没有符合筛选条件的球员。',null],
 ja:['選手',null,null,'ポジション','価格','すべての価格','ゴールキーパー','守備','中盤','攻撃','持久力','パス','シュート','反応','購入','購入を確定','キャンセル','所属済み',null,null,'戻る','フォーメーション','守備型','バランス型','攻撃型','控え','この陣形に必要な選手が足りません。','条件に合う選手はいません。',null],
 hi:['खिलाड़ी',null,null,'स्थान','कीमत','सभी कीमतें','गोलकीपर','रक्षक','मध्य खिलाड़ी','हमलावर','सहनशक्ति','पास','शॉट','प्रतिक्रिया','खरीदें','खरीद की पुष्टि','रद्द करें','टीम में',null,null,'वापस','टीम की रचना','रक्षा','संतुलन','आक्रमण','स्थानापन्न','इस रचना के लिए पर्याप्त खिलाड़ी नहीं हैं।','इस फ़िल्टर में कोई खिलाड़ी नहीं है।',null]
};
const SHAPE_KEYS=Object.keys(SHAPES);
const STAT_SHORT={
 sk:['Výd','Pri','Str','Ref'],
 en:['Sta','Pas','Sht','Ref'],
 de:['Aus','Päs','Sch','Ref'],
 ru:['Вын','Пас','Удр','Реф'],
 'zh-Hans':['耐','传','射','反'],
 ja:['持','パ','シ','反'],
 hi:['सह','पा','शॉ','प्र']
};
export function mountClubUI(locale,club){
 const C=coach(locale), L=STR[locale], S=STAT_SHORT[locale], $=id=>document.getElementById(id), moneyText=NATIVE_UI[locale];
 const button=$('team-players'), dialog=$('players-shop'), deck=$('players-cards'), msg=$('players-status');
 const byRole=$('players-position'), byPrice=$('players-price'), confirmBox=$('players-confirm'), lineup=$('team-lineup');
 const f=$('team-formation'), format=new Intl.NumberFormat(locale);
 const role=key=>L[6+ROLES.indexOf(key)];
 const optionLabel=p=>p.role==='keeper'
  ? `${p.name} · ${S[3]} ${p.reflex} · ${S[0]} ${p.stamina} · ${S[1]} ${p.passing} · ${S[2]} ${p.shot}`
  : `${p.name} · ${S[0]} ${p.stamina} · ${S[1]} ${p.passing} · ${S[2]} ${p.shot}`;
 const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const opt=(value,text)=>{const n=el('option',text);n.value=value;return n;};
 const btn=(text,action)=>{const b=el('button',text);b.type='button';b.onclick=action;return b;};
 let formation='2-1-1', plan=null, pool=[], pending=null, saving=false;
 button.textContent=L[0];$('players-title').textContent=L[0];$('players-desc').textContent=moneyText[1];
 $('players-position-label').textContent=L[3];$('players-price-label').textContent=L[4];$('players-close').textContent=L[20];
 $('team-formation-label').textContent=L[21];
 const shapeNodes=SHAPE_KEYS.map((shape,i)=>{
  const b=btn('',()=>{const chosen=pickPlan(pool,shape,plan??[]);if(chosen){formation=shape;plan=chosen;}redrawLineup();});
  b.dataset.formation=shape;
  const pitch=el('span');pitch.className='formation-pitch';pitch.setAttribute('aria-hidden','true');
  const [d,m,a]=SHAPES[shape];
  for(const n of [a,m,d,1]){const row=el('span');for(let j=0;j<n;j++)row.append(el('i'));pitch.append(row);}
  b.append(pitch,el('span',L[22+i]),el('small',shape.replaceAll('-','–')));return b;
 });
 f.append(...shapeNodes);
 byRole.append(...ROLES.map(r=>opt(r,role(r))));
 byPrice.append(opt('',L[5]),...PRICES.map(p=>opt(String(p),format.format(p))));
 function redrawLineup(){
  lineup.replaceChildren();
  for(const entry of shapeNodes){
   const shape=entry.dataset.formation;
   entry.disabled=!pickPlan(pool,shape,plan??[]);
   entry.setAttribute('aria-pressed',String(!!plan&&shape===formation));
   entry.querySelector('.missing')?.remove();
   if(entry.disabled){
    const reason=el('span',shape==='1-2-1'?C.mid:shape==='1-1-2'?C.forward:L[26]);
    reason.className='missing';entry.append(reason);
   }
  }
  if(!plan){lineup.append(el('p',L[26]));return;}
  slots(formation).forEach(({role:r,bench},i)=>{
   const label=el('label'),select=el('select');
   const text=el('span',(bench?L[25]+' · ':'')+role(r));
   select.append(...pool.filter(p=>p.role===r).map(p=>opt(p.id,optionLabel(p))));select.value=plan[i];
   select.addEventListener('change',()=>{const p=changeSlot(pool,formation,plan,i,select.value);if(p)plan=p;redrawLineup();},{once:true});
   label.append(text,portrait(document,plan[i],r),select);
   const chosen=pool.find(p=>p.id===plan[i]);
   if(chosen){
    const stats=el('dl');stats.className='slot-stats';
    const order=r==='keeper'?[['reflex',13],['stamina',10],['passing',11],['shot',12]]:[['stamina',10],['passing',11],['shot',12]];
    for(const [key,labelIdx] of order){
     const value=el('dd',chosen[key]+' / 5'),bar=el('i');
     bar.setAttribute('aria-hidden','true');bar.style.setProperty('--value',(100*chosen[key]/5)+'%');
     value.prepend(bar);stats.append(el('dt',L[labelIdx]),value);
    }
    label.append(stats);
   }
   lineup.append(label);
  });
 }
 function prefill(prefs=null){
  try{pool=roster(club.view().owned);}catch{pool=[];plan=null;redrawLineup();return false;}
  if(prefs&&Object.hasOwn(SHAPES,prefs.formation)&&Array.isArray(prefs.ids)){
    formation=prefs.formation;plan=pickPlan(pool,formation,prefs.ids);
  }else if(prefs?.a&&prefs?.b&&prefs?.att){formation='2-1-1';plan=pickPlan(pool,formation,['Mia',prefs.a,prefs.b,'Nina',prefs.att]);}
  else plan=pickPlan(pool,formation,plan??[]);
  if(!plan){formation='2-1-1';plan=pickPlan(pool,formation);}
  redrawLineup();return !!plan;
 }
 function draft(){return validPlan(pool,formation,plan)?{formation,ids:[...plan]}:null;}
 function render(note=''){
  deck.replaceChildren();confirmBox.replaceChildren();msg.textContent=note;
  let data;try{data=club.view();}catch{$('players-money').textContent=moneyText[0];msg.textContent=moneyText[6];return;}
  $('players-money').textContent=moneyText[0]+': '+format.format(data.coins);
  const filtered=stock().filter(p=>p.role===byRole.value&&(!byPrice.value||p.price===Number(byPrice.value)));
  if(!filtered.length){deck.append(el('p',L[27]));return;}
  if(pending){
    const p=stock().find(p=>p.id===pending.id);
    if(p){confirmBox.append(el('strong',p.name+' · '+format.format(p.price)),btn(L[15],buy),btn(L[16],()=>{pending=null;render();}));}
  }
  for(const p of filtered){
   const card=el('article'),h=el('h3',p.name),pprice=el('b',format.format(p.price));card.dataset.role=p.role;
   const head=el('div');head.className='card-head';head.append(portrait(document,p.id,p.role),h,pprice);card.append(head);
   const rows=el('dl');['stamina','passing','shot',...(p.role==='keeper'?['reflex']:[])].forEach((key,i)=>{
    const value=el('dd',p[key]+' / 5'), bar=el('i');
    bar.setAttribute('aria-hidden','true');bar.style.setProperty('--value',(100*p[key]/5)+'%');
    value.prepend(bar);rows.append(el('dt',L[10+i]),value);
   });
   card.append(rows);
   if(data.owned.includes(p.id))card.append(el('small',L[17]));
   else if(data.coins<p.price)card.append(el('small',moneyText[2]));
   else card.append(btn(L[14],()=>{if(saving)return;try{pending=club.quote(p.id);render(pending?'':moneyText[6]);}catch{render(moneyText[6]);}}));
   deck.append(card);
  }
  if(pending){
   confirmBox.scrollIntoView({block:'nearest'});
   confirmBox.querySelector('button')?.focus({preventScroll:true});
  }
 }
 async function buy(){
  if(saving||!pending)return;
  const order=pending;pending=null;saving=true;render();
  const done=await club.buy(order);saving=false;
  render(done.ok?L[17]:moneyText[6]);
  if(done.ok&&!dialog.open){const ok=prefill();if(!$('team-form').hidden)$('team-start').disabled=!ok;}
 }
 button.onclick=()=>{pending=null;render();dialog.showModal();};
 $('players-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{pending=null;const ok=prefill();if(!$('team-form').hidden)$('team-start').disabled=!ok;});
 for(const field of [byRole,byPrice])field.onchange=()=>{pending=null;render();};
 return {prefill,draft,setAvailable:yes=>{button.hidden=!yes;},unavailable:L[26]};
}

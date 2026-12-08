// Localized stadium-only fireworks unlock; no fallback profile, coins or entitlement.
const COPY=Object.freeze({
 sk:['Ohňostroj','{n} mincí','Odomknutý','Odomknúť ohňostroj za {n} mincí? Po výhre sa potom spustí automaticky. Platíš iba raz.','Odomknúť','Zrušiť','Na odomknutie ešte nemáš dosť mincí.','Nákup sa nepodarilo potvrdiť. Skontroluj zostatok a skús znova.'],
 en:['Fireworks','{n} coins','Unlocked','Unlock fireworks for {n} coins? They will play automatically after wins. You only pay once.','Unlock','Cancel','You do not have enough coins to unlock fireworks yet.','The purchase could not be confirmed. Check your balance and try again.'],
 de:['Feuerwerk','{n} Münzen','Freigeschaltet','Feuerwerk für {n} Münzen freischalten? Nach Siegen startet es automatisch. Du zahlst nur einmal.','Freischalten','Abbrechen','Du hast noch nicht genug Münzen.','Der Kauf konnte nicht bestätigt werden. Prüfe deinen Münzstand und versuche es erneut.'],
 ru:['Фейерверк','{n} монет','Открыт','Открыть фейерверк за {n} монет? После побед он будет запускаться автоматически. Платить нужно только один раз.','Открыть','Отмена','Пока не хватает монет, чтобы открыть фейерверк.','Не удалось подтвердить покупку. Проверь баланс и попробуй снова.'],
 'zh-Hans':['烟花','{n} 枚金币','已解锁','花费 {n} 枚金币解锁烟花吗？以后获胜时会自动播放，只需付费一次。','解锁','取消','金币还不够，暂时无法解锁烟花。','未能确认购买。请查看金币余额并重试。'],
 ja:['花火','{n} コイン','解放済み','{n} コインで花火を解放しますか？ 勝利後に自動で打ち上がります。支払いは一度だけです。','解放する','キャンセル','花火を解放するにはコインが足りません。','購入を確認できませんでした。コインの残高を確認して、もう一度お試しください。'],
 hi:['आतिशबाज़ी','{n} सिक्के','अनलॉक हो गई','क्या {n} सिक्कों में आतिशबाज़ी अनलॉक करें? इसके बाद हर जीत पर आतिशबाज़ी अपने आप चलेगी। भुगतान सिर्फ़ एक बार करना है।','अनलॉक करें','रद्द करें','आतिशबाज़ी अनलॉक करने के लिए अभी पर्याप्त सिक्के नहीं हैं।','खरीद की पुष्टि नहीं हो सकी। अपने सिक्के जाँचकर फिर कोशिश करें।'],
});
export function mountFireworksUI(locale,native,cost){
 const t=COPY[locale],fmt=new Intl.NumberFormat(locale);
 const $=id=>document.getElementById(id);
 const open=$('team-fireworks'),label=$('team-fireworks-label'),dialog=$('fireworks-shop');
 const title=$('fireworks-title'),desc=$('fireworks-desc'),note=$('fireworks-note');
 const confirm=$('fireworks-confirm'),cancel=$('fireworks-cancel');
 const amount=text=>text.replace('{n}',fmt.format(cost));
 let offered=null,busy=false;
 title.textContent=t[0];desc.textContent=amount(t[3]);confirm.textContent=t[4];cancel.textContent=t[5];
 function paint(v){
  open.hidden=v?.fireworksAvailable!==true;
  open.disabled=v?.fireworksUnlocked===true;
  label.textContent=t[0]+' · '+(v?.fireworksUnlocked?t[2]:amount(t[1]));
  if(open.hidden&&dialog.open&&!busy)dialog.close();
 }
 function read(){try{return native.view();}catch{return null;}}
 function arm(v){
  offered=null;
  try{offered=native.quoteFireworks();}catch{}
  confirm.disabled=!offered;
  note.textContent=offered?'':(v&&v.data.coins<cost?t[6]:t[7]);
 }
 open.onclick=()=>{
  const v=read();paint(v);
  if(open.hidden||open.disabled)return;
  arm(v);if(!dialog.open)dialog.showModal();
 };
 cancel.onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 dialog.addEventListener('close',()=>{offered=null;note.textContent='';});
 confirm.onclick=async()=>{
  if(busy||!offered)return;
  const order=offered;offered=null;busy=true;confirm.disabled=true;cancel.disabled=true;
  let ack;try{ack=await native.unlockFireworks(order);}catch{}
  finally{busy=false;cancel.disabled=false;}
  const v=read();paint(v);
  if(ack?.ok===true||v?.fireworksUnlocked){
   if(dialog.open)dialog.close();
   $('team-title').focus({preventScroll:true});
  }else if(dialog.open){
   arm(v);if(offered)note.textContent=t[7];
  }
 };
 return Object.freeze({paint});
}

"use strict";

// The cup and the town use the same price, progress and purchase checks.
const MestoDraha = (() => {
  const labels = {
    sk:["Vylepšiť dráhu","Kroky","Správne odpovede","Kúpiť za {cost} mincí","Máš {coins} z {cost} mincí","Späť na preteky","Dráha má úroveň L{level}.","Dnes máš všetky kroky. Pokračuj zajtra.","Kúpa sa nepodarila. Skontroluj postup a mince."],
    en:["Upgrade track","Steps","Correct answers","Buy for {cost} coins","You have {coins} of {cost} coins","Back to race","Your track is now L{level}.","You’ve earned all your steps for today. Come back tomorrow.","Purchase failed. Check your progress and coins."],
    de:["Strecke ausbauen","Schritte","Richtige Antworten","Für {cost} Münzen kaufen","Du hast {coins} von {cost} Münzen","Zurück zum Rennen","Deine Strecke ist jetzt auf L{level}.","Du hast alle Schritte für heute geschafft. Mach morgen weiter.","Kauf fehlgeschlagen. Prüfe deinen Fortschritt und deine Münzen."],
    ru:["Улучшить трассу","Шаги","Верные ответы","Купить за {cost} монет","У тебя {coins} из {cost} монет","К гонке","Трасса улучшена до L{level}.","На сегодня все шаги пройдены. Продолжи завтра.","Покупка не удалась. Проверь шаги и монеты."],
    "zh-Hans":["升级赛道","步数","答对题数","花 {cost} 枚金币购买","已有 {coins} 枚金币，需要 {cost} 枚","返回比赛","赛道已升至 L{level}。","今天的步数已达上限，明天再来吧。","购买失败，请检查进度和金币。"],
    ja:["コースを改良","ステップ","正解数","コイン{cost}枚で購入","コインは{cost}枚のうち{coins}枚あるよ","レースに戻る","コースがL{level}になったよ。","今日のステップはすべて達成したよ。また明日ね。","購入できませんでした。進み具合とコインを確認してください。"],
    hi:["ट्रैक सुधारो","कदम","सही जवाब","{cost} सिक्कों में खरीदो","तुम्हारे पास {cost} में से {coins} सिक्के हैं","रेस में लौटो","ट्रैक अब L{level} पर है।","आज के सभी कदम पूरे हो गए। कल फिर आना।","खरीद नहीं हो सकी। अपने कदम और सिक्के देखो।"]
  };
  function text(lang){
    const [title,steps,answers,buy,balance,back,success,limit,error]=labels[lang] || labels.en;
    return {title,steps,answers,back,limit,error,
      success:level=>success.replace("{level}",level),
      price:q=>(q.affordable?buy:balance).replace("{cost}",q.cost).replace("{coins}",q.coins)};
  }
  function quote(state){
    if(!K8Pohar.canEnter(state))return null;
    const town=MestoStavba.city(state.priebeh),up=MestoStavba.upgrade(town,"TR");
    if(!up)return null;
    const coins=state.priebeh.mince??0;
    return {...up,done:Math.min(town.steps.draha,up.steps),coins,affordable:coins>=up.cost};
  }
  function buy(state,offer){
    const fresh=quote(state);
    if(!offer?.ready || !offer.affordable || !fresh?.ready || !fresh.affordable ||
       fresh.level!==offer.level || fresh.cost!==offer.cost)return null;
    return MestoStavba.buy(state.priebeh,{type:"upgrade",id:"TR",method:"coins",
      expected:offer.level,price:offer.cost});
  }
  return {quote,buy,text};
})();

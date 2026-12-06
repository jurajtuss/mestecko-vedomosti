"use strict";

const MestoGarazShopUI=(() => {
  const make=(tag,cls)=>Object.assign(document.createElement(tag),cls?{className:cls}:{});
  function mount(host,{onSelect,onToggle,onClaim}){
    const toggle=make("button","g-shop-toggle"),select=make("select","g-car-select");
    const selection=make("div","g-my-cars"),who=make("label"),notice=make("p","g-car-info");
    const panel=make("section","g-shop"),money=make("b","g-shop-money"),intro=make("p","g-shop-intro");
    const status=make("p","g-shop-status"),question=make("div","g-shop-check"),desc=make("p"),confirm=make("button","g-shop-confirm"),cancel=make("button","g-shop-cancel");
    const listing=make("div","g-catalogue"),limit=make("p","g-shop-limit");
    toggle.type=confirm.type=cancel.type="button";select.dataset.gSelect="";
    toggle.setAttribute("aria-controls","g-shop-panel");panel.id="g-shop-panel";status.setAttribute("role","status");notice.setAttribute("role","status");
    question.append(desc,confirm,cancel); selection.append(who,select,notice); panel.append(money,intro,limit,question,status,listing);
    host.append(toggle,selection,panel);
    // Appends into the explicit slot; no per-update layout replacement or focus loss.
    const cards=MestoGarazObchodAuta.ids.map(id=>{
      const el=make("article","g-car-card"),head=make("strong"),img=make("img"),line=make("small"),act=make("button");
      img.alt="";img.width=240;img.height=120;img.loading="lazy";img.dataset.src="garaz-l1/katalog-aut/"+id+".jpg";
      act.type="button";act.dataset.carId=id;el.append(img,head,line,act);listing.append(el);
      return {id,head,img,line,act};
    });
    let args=null,purchase=null,result=null,busy=false,selectKey="",lastOpen=false;
    const t=()=>MestoGarazObchodText.row(args.lang);
    const model=id=>MestoGarazObchodText.name(args.lang,id);
    const coin=n=>new Intl.NumberFormat(args.lang).format(n)+" "+t()[14];
    const current=id=>args.shop.owned.find(o=>o.id===id);
    const invalid=()=>!args.shop.available||!args.writeable||busy;
    function put(res){result=res;draw()}
    function openCheck(id){
      if(invalid())return;
      const isOwned=current(id);
      purchase={kind:isOwned?"sell":id==="roadster"?"reclaim":"buy",id,rev:args.shop.rev,amount:isOwned?isOwned.sale:MestoGarazObchodAuta.prices[id]};
      result=null;draw();question.scrollIntoView({block:"nearest"});confirm.focus({preventScroll:true});
    }
    function draw(){
      if(!args)return;
      const w=t();
      toggle.hidden=!args.shop.visible;
      toggle.textContent=args.open?w[1]:w[0];toggle.setAttribute("aria-expanded",String(args.open));
      selection.hidden=args.open||!args.shop.complete;
      select.hidden=args.shop.owned.length===0;
      select.disabled=args.editBusy||busy;
      who.textContent=args.shop.owned.length?w[2]+" · "+args.shop.owned.length+"/"+args.shop.capacity:w[4];
      select.setAttribute("aria-label",w[3]);
      notice.textContent=args.carStatus==="loading"?w[26]:args.carStatus==="error"?w[27]:args.shop.owned.length>args.visibleSlots?w[30]:"";
      notice.hidden=!notice.textContent;
      const listKey=args.lang+":"+args.shop.owned.map(x=>x.id).join();
      if(selectKey!==listKey){
        selectKey=listKey;select.replaceChildren(...args.shop.owned.map(o=>new Option(model(o.id),o.id)));
      }
      if(args.selected)select.value=args.selected;
      panel.hidden=!args.open;
      if(!args.open)return;
      if(!lastOpen){for(const {img} of cards)if(!img.getAttribute("src"))img.src=img.dataset.src;}
      lastOpen=true;
      money.textContent=w[15]+": "+coin(args.coins)+" · "+w[16]+" "+args.shop.owned.length+"/"+args.shop.capacity;
      intro.textContent=args.shop.complete?w[23]:w[5];limit.textContent=args.shop.owned.length>=args.shop.capacity?w[6]:""; limit.hidden=!limit.textContent;
      if(purchase&&purchase.rev!==args.shop.rev&&!busy){purchase=null;result="obchodMedzicasom"}
      const statuses={obchodKupene:w[17],obchodPredane:w[18],obchodVratene:w[19],obchodMedzicasom:w[20],obchodUzMas:w[20],obchodNieJeTvoje:w[20],obchodMaloMinci:w[21],obchodPlny:w[6],obchodZamknuty:w[5],obchodNeplatny:w[22],neulozene:w[22]};
      status.textContent=result?(statuses[result]??w[22]):"";
      status.hidden=!status.textContent;
      question.hidden=!purchase;
      if(purchase){
        const {id,amount,kind}=purchase,ii=kind==="sell"?11:kind==="reclaim"?12:10;
        desc.textContent=model(id)+" · "+coin(amount)+(kind==="sell"?" · "+w[24]:"");
        confirm.textContent=w[ii];cancel.textContent=w[13];
        confirm.disabled=invalid();cancel.disabled=busy;
      }
      for(const {id,head,line,act} of cards){
        const own=current(id),kind=own?"sell":id==="roadster"?"reclaim":"buy";
        head.textContent=model(id);line.textContent=own?w[16]+" · S"+(args.getStage(id)??0):"S0";
        act.textContent=(kind==="sell"?w[8]:kind==="reclaim"?w[9]:w[7])+" · "+coin(own?own.sale:MestoGarazObchodAuta.prices[id]);
        act.dataset.gAction=kind;
        act.hidden=id==="roadster"&&!args.shop.complete;
        act.disabled=invalid()||!!purchase||(!own&&(args.shop.owned.length>=args.shop.capacity||args.coins<MestoGarazObchodAuta.prices[id]));
      }
    }
    toggle.onclick=()=>{if(!busy){purchase=null;result=null;onToggle();}};
    select.onchange=()=>{if(!select.disabled)onSelect(select.value);};
    for(const {id,act} of cards)act.onclick=()=>openCheck(id);
    cancel.onclick=()=>{if(!busy&&purchase){const id=purchase.id;purchase=null;result=null;draw();cards.find(c=>c.id===id)?.act.focus();}};
    confirm.onclick=async()=>{
      if(invalid()||!purchase)return;
      const chosen=purchase;busy=true;draw();
      let res="neulozene";
      try{res=await onClaim({id:chosen.id,kind:chosen.kind,rev:chosen.rev});}
      catch(e){console.error(e);}
      finally{purchase=null;busy=false;put(res);}
    };
    return {set(v){args=v;draw();},reset(){purchase=null;result=null;},busy:()=>busy};
  }
  return {mount};
})();

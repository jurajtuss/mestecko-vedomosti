"use strict";

const MestoGarazShopUI=(() => {
  const make=(tag,cls)=>Object.assign(document.createElement(tag),cls?{className:cls}:{});
  function mount(host,{onClaim}){
    const panel=make("section","g-shop"),money=make("b","g-shop-money"),intro=make("p","g-shop-intro");
    const status=make("p","g-shop-status"),question=make("div","g-shop-check"),desc=make("p"),confirm=make("button","g-shop-confirm"),cancel=make("button","g-shop-cancel");
    const listing=make("div","g-catalogue"),limit=make("p","g-shop-limit");
    confirm.type=cancel.type="button";confirm.dataset.key="obchod-auto-potvrdit";cancel.dataset.key="obchod-auto-zrusit";
    panel.id="g-shop-panel";status.setAttribute("role","status");
    question.append(desc,confirm,cancel);panel.append(money,intro,limit,question,status,listing);
    host.append(panel);
    // Appends into the explicit slot; no per-update layout replacement or focus loss.
    const cards=MestoGarazObchodAuta.ids.map(id=>{
      const el=make("article","g-car-card"),head=make("strong"),img=make("img"),line=make("small"),act=make("button");
      img.alt="";img.width=240;img.height=120;img.loading="lazy";img.dataset.src="garaz-l1/katalog-aut/"+id+".jpg";
      act.type="button";act.dataset.carId=id;act.dataset.key="obchod-auto-karta-"+id;el.append(img,head,line,act);listing.append(el);
      return {id,head,img,line,act};
    });
    let args=null,purchase=null,result=null,busy=false,lastOpen=false;
    const t=()=>MestoGarazObchodText.row(args.lang);
    const model=id=>MestoGarazObchodText.name(args.lang,id);
    const coin=n=>args.lang==="sk" ? pocetMinci(n,"sk") : new Intl.NumberFormat(args.lang).format(n)+" "+t()[14];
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
    return {set(v){args=v;draw();},reset(){if(!busy){purchase=null;result=null;draw();}}};
  }
  return {mount};
})();

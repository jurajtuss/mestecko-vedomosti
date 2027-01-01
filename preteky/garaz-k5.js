"use strict";
const K5Garage=(()=>{
  function button(host,onCurrent) {
    const section=document.createElement("section");section.className="k5-garage-start";
    const t=k=>K7Text.t(k,{},K5Save.uiLocale());
    const title=document.createElement("b");title.textContent=t("garageRace");
    const action=document.createElement("button");action.type="button";action.id="k5-choose-roadster";
    action.textContent=t("selectForStart");
    const msg=document.createElement("p");msg.setAttribute("role","status");
    msg.textContent=t("prepareHint");
    action.onclick=async()=>{
      const {id,lot}=onCurrent()??{};if(!id||!Number.isInteger(lot)||action.disabled||!K8Pohar.canEnter(K5Save.raw()))return;
      action.disabled=true;action.setAttribute("aria-busy","true");msg.textContent="";
      try{
        const res=await K5Save.pick(id,lot);
        if(!res.ok){
          if(res.reason==="profile-changed"){
            msg.textContent=t("profile-changed");
            host.closest("dialog")?.close();
            document.dispatchEvent(new Event("mesto:skontroluj-profil"));
            return;
          }
          msg.textContent=t("retrySelect");
          return;
        }
        if(typeof MestoMinihraOffline!=="undefined" && !(await MestoMinihraOffline.ensure("../preteky/index.html?v=audit-v52-balik1-20270101-1",MestoMinihraOffline.PRETEKY_ASSETS,K5Save.uiLocale()))){
          msg.textContent=MestoMinihraOffline.message(K5Save.uiLocale());
          return;
        }
        if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
          msg.textContent=t("profile-changed");
          host.closest("dialog")?.close();
          document.dispatchEvent(new Event("mesto:skontroluj-profil"));
          return;
        }
        location.assign("../preteky/index.html?v=audit-v52-balik1-20270101-1");
      }catch(_){msg.textContent=t("retrySelect");}
      finally{action.removeAttribute("aria-busy");action.disabled=false;}
    };
    section.append(title,action,msg);host.append(section);
    return {set(info){section.hidden=!info||!K8Pohar.canEnter(K5Save.raw());title.textContent=t("garageRace");action.textContent=t("selectForStart");}};
  }
  let opened=false;
  document.addEventListener("mestecko:stav",e=>{
    if(opened||new URLSearchParams(location.search).get("garaz")!=="preteky"||e.detail?.obrazovka!=="hra")return;
    if(typeof MestoGarazL1==="undefined"||!MestoGarazL1.accepts(e.detail))return;
    opened=true;queueMicrotask(()=>MestoGarazL1.open(e.detail));
  });
  return {button};
})();

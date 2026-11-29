"use strict";

const MestoPrijem = (() => {
  const minute=60000;
  function update(p, now, event, tab) {
    const previous=p.prijemBudov,place=p.rodic?.miesto || null;
    const state=previous ? {...previous,tabs:{...previous.tabs}} :
      {time:now,lastAnswer:0,day:MestoCas.day(new Date(now),place),earned:0,fraction:0,tabs:{}};
    now=Math.max(now,state.time);
    const rate=Math.min(0.03,0.002*Object.values(MestoStavba.city(p).steps).reduce((a,b)=>a+b,0));
    // A foreground heartbeat keeps the town open. A new visit after a silent crash
    // uses the last heartbeat as its departure time.
    const alive=Object.values(state.tabs).some(t=>now-t<=75000);
    const offline=Object.keys(state.tabs).length===0 || (event==='enter' && !alive);
    const end=offline ? Math.min(now,state.time+8*3600000) : Math.min(now,state.lastAnswer+minute);
    let allowance=offline?10:Infinity, paid=0;
    function rollover(date) {
      if(date>state.day) {state.day=date;state.earned=0;}
    }
    for(let from=state.time;from<end && allowance>0;) {
      const d=new Date(from), midnight=MestoCas.boundary(from,end,place);
      const to=Math.min(midnight,end), gross=Math.min(allowance,(to-from)/1000*rate*(offline?0.5:1));
      rollover(MestoCas.day(d,place));
      allowance-=gross;
      const total=Math.min(100-state.earned,state.fraction+gross);
      const whole=Math.floor(total+1e-9);
      state.earned+=whole;paid+=whole;state.fraction=Math.max(0,total-whole);from=to;
    }
    rollover(MestoCas.day(new Date(now),place));
    for(const [key,time] of Object.entries(state.tabs)) if(now-time>75000) delete state.tabs[key];
    if(tab && event==='leave') delete state.tabs[tab];
    else if(tab) state.tabs[tab]=now;
    if(event==='answer') state.lastAnswer=now;
    state.time=now;p.prijemBudov=state;p.mince=(p.mince || 0)+paid;
    return paid;
  }
  return {update};
})();

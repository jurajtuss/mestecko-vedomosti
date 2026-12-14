"use strict";

const FactoryRules = (() => {
  const width = 8, height = 5, count = width * height;
  const ids = ["F1", "F2", "F3", "F4"];
  const recipes = {
    F1: [["mix","pour"], ["cool"], ["wrap"]],
    F2: [["cut","sew"], ["fill","check"], ["finish","bow"]],
    F3: [["frame","paint"], ["wheel","pump"], ["joinBike"], ["rollers"]],
    F4: [["body","wire"], ["chip"], ["joinBot"], ["charge","track"]]
  };
  const endpoints = {
    F1: {16:"source",23:"exit"}, F2: {16:"source",23:"exit"},
    F3: {8:"source",24:"sourceB",15:"exit"},
    F4: {8:"source",24:"sourceB",15:"exit",39:"power"}
  };
  const colors = ["#d04f57","#238570","#6871bf","#e38b28"];
  const hour = 3600000, unit = 4 * hour;
  function fresh() {
    return {rev:0, groups:0, cells:{}, wires:[], color:0, failures:0, active:null, stock:0, time:0};
  }
  function state(p,id) { return p.tovarne3d?.[id] || fresh(); }
  function level(p,id) { return MestoStavba.city(p).levels[id] || 1; }
  function available(p,id) {
    return ids.includes(id) && p.prvyDom == null && MestoStavba.progress(MestoStavba.city(p),id) === 3;
  }
  function rate(id,level) {return (id==="F1" || id==="F2" ? 1 : 2) * (level+3);}
  // Stock is measured in quarter-rate milliseconds. Repeated reads never round it up or down.
  function stockAt(f,id,level,now) {
    if (!f.active) return 0;
    const elapsed = Math.min(24*hour, Math.max(0, now - f.time)), speed = rate(id,level);
    return Math.min(24*hour*speed, f.stock + elapsed*speed);
  }
  function settle(f,id,level,now) {
    f.stock = stockAt(f,id,level,now);
    f.time = Math.max(f.time,now);
  }
  function coins(p,id,now) {return Math.floor(stockAt(state(p,id),id,level(p,id),now)/unit);}
  function collect(p,now) {
    let total=0;
    for (const id of ids) {
      const n=coins(p,id,now);
      if (!n) continue;
      const f=state(p,id);
      settle(f,id,level(p,id),now);
      f.stock -= n*unit;
      total += n;
    }
    if (!total) return null;
    p.mince=(p.mince || 0)+total;
    return p;
  }
  function step(pos,dir) {
    const x=pos%width+[1,0,-1,0][dir], y=Math.floor(pos/width)+[0,1,0,-1][dir];
    return x>=0 && x<width && y>=0 && y<height ? y*width+x : -1;
  }
  function allowed(id,groups) {return ["belt",...recipes[id].slice(0,groups+1).flat()];}
  function direction(from,to) {
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=count||to>=count)return -1;
    return [0,1,2,3].findIndex(d=>step(from,d)===to);
  }
  function beltEntry(f,id,at) {
    const incoming=[0,1,2,3].filter(dir=>{
      const prev=step(at,(dir+2)%4),fixed=endpoints[id][prev],part=f.cells[prev];
      return part?.dir===dir || (id==="F2" && part?.kind==="check" && (part.dir+1)%4===dir) || (dir===0 && (fixed==="source"||fixed==="sourceB"));
    });
    return incoming.length===1?incoming[0]:null;
  }
  // Only the inspector's side outlet may feed the filler from the side.
  // Follow the actual belts, including those pending in the current stroke.
  function bearInlet(cells,tip=null) {
    const find=kind=>Number(Object.keys(cells).find(at=>cells[at].kind===kind));
    const check=find("check"),fill=find("fill");
    if(!cells[check] || !cells[fill])return null;
    let dir=(cells[check].dir+1)%4,pos=step(check,dir);
    const seen=new Set();
    while(pos>=0 && !seen.has(pos)){
      const part=cells[pos];
      if(pos!==tip && part?.kind!=="belt")break;
      const turn=direction(pos,fill);
      if((tip===null || tip===pos) && turn>=0 && turn%2!==cells[fill].dir%2 && turn!==(dir+2)%4)
        return {pos,dir:turn};
      if(pos===tip || part.dir===(dir+2)%4)break;
      seen.add(pos);dir=part.dir;pos=step(pos,dir);
    }
    return null;
  }
  // Validate the entire stroke before editing. A route may start or end at a machine.
  function layBelt(f,id,path) {
    if(!Array.isArray(path)||!path.length||path.length>count||new Set(path).size!==path.length)return false;
    const edits={};
    for(let i=0;i<path.length;i++){
      const at=path[i];
      if(!Number.isInteger(at)||at<0||at>=count)return false;
      const incoming=i?direction(path[i-1],at):null;
      if(incoming===-1)return false;
      const first=i===0,last=i===path.length-1,part=f.cells[at],fixed=endpoints[id][at];
      if(fixed || (part&&part.kind!=="belt")){
        if((!first&&!last)||path.length===1||fixed==="power"||(first&&fixed==="exit")||(last&&fixed?.startsWith("source")))return false;
        continue;
      }
      if(part && !first){
        if(!last||part.dir===(incoming+2)%4)return false;
        continue;
      }
      const entry=incoming??part?.entry??beltEntry(f,id,at);
      let dir=last?(incoming??entry??0):direction(at,path[i+1]);
      if(dir<0)return false;
      if(last){
        // Point the loose end at an adjacent receiving machine or dispatch pallet.
        const targets=[0,1,2,3].filter(d=>{
          const next=step(at,d),target=f.cells[next];
          return next>=0&&next!==path[i-1]&&(endpoints[id][next]==="exit" || (target && target.kind!=="belt" && target.dir===d));
        });
        const inlet=id==="F2" && bearInlet({...f.cells,...edits},at);
        if(inlet)dir=inlet.dir;
        else if(targets.length===1)dir=targets[0];
      }
      edits[at]={kind:"belt",dir,...(entry!=null?{entry}:{})};
    }
    if(!Object.keys(edits).length)return false;
    Object.assign(f.cells,edits);return true;
  }
  function edit(f,id,op) {
    if(op.type==="beltPath")return layBelt(f,id,op.path);
    const {at,to,type}=op;
    if (!Number.isInteger(at) || at<0 || at>=count) return false;
    const part=f.cells[at];
    if (type==="wire") {
      if (id!=="F4" || endpoints[id][at]==="power") return false;
      f.wires = f.wires.includes(at) ? f.wires.filter(i=>i!==at) : [...f.wires,at];
      return true;
    }
    if (endpoints[id][at]) return false;
    if (type==="rotate" && part) {part.dir=(part.dir+1)%4;delete part.entry;}
    else if (type==="remove" && part) delete f.cells[at];
    else if (type==="move" && part && Number.isInteger(to) && to>=0 && to<count && !endpoints[id][to] && !f.cells[to]) {
      f.cells[to]=part;delete part.entry;delete f.cells[at];
    } else if (type==="place" && !part && op.kind!=="wire" && allowed(id,f.groups).includes(op.kind)) {
      if (op.kind!=="belt" && Object.values(f.cells).some(cell=>cell.kind===op.kind)) return false;
      f.cells[at]={kind:op.kind,dir:0};
    } else return false;
    return true;
  }
  function energized(f) {
    const live=new Set([39]), queue=[39], wires=new Set(f.wires);
    for(let i=0;i<queue.length;i++) {
      for(let d=0;d<4;d++) {
        const pos=step(queue[i],d);
        if(wires.has(pos) && !live.has(pos)){live.add(pos);queue.push(pos);}
      }
    }
    // A socket touches the wire on its own tile or on one edge. Machines never relay power.
    const sockets=Object.entries(f.cells).filter(([at,cell])=>
      (cell.kind==="chip" || cell.kind==="charge") && [0,1,2,3].some(d=>live.has(step(Number(at),d))));
    for(const [at] of sockets)live.add(Number(at));
    return live;
  }
  // Each test follows actual occupied cells, respecting input faces and the direction of every belt.
  function simulate(id,f) {
    const trace=[], live=energized(f);
    let error=null;
    const fail=(key,pos,needed)=>{error={key,pos,needed};return null;};
    function follow(start, operations, product, {join=false,side=false,returned=false}={}) {
      let pos=start,dir=f.cells[pos]?.dir ?? 0,index=0;
      const seen=new Set();
      trace.push({pos,product});
      for (;;) {
        const next=step(pos,dir);
        if(next<0)return fail("blocked",pos,"belt");
        const guard=next+"/"+index+"/"+dir;
        if(seen.has(guard))return fail("loop",next,"belt");
        seen.add(guard);
        pos=next;
        trace.push({pos,product});
        if(endpoints[id][pos]==="exit"){
          if(index===operations.length && !join) return {pos,product};
          return fail("wrong",pos,operations[index] || "exit");
        }
        const cell=f.cells[pos];
        if(!cell){
          const needed=operations[index];
          if(returned && needed==="fill")return fail("returnBear",pos,"fill");
          if(needed && !Object.values(f.cells).some(part=>part.kind===needed))return fail("needMachine",pos,needed);
          return fail("blocked",pos,"belt");
        }
        if(cell.kind==="belt"){
          if((dir+2)%4===cell.dir)return fail("blocked",pos,"rotate");
          dir=cell.dir;
          continue;
        }
        const expected=operations[index], joining=cell.kind==="joinBot" || cell.kind==="joinBike";
        if(cell.kind!==expected){
          const key=cell.kind==="wrap" && expected==="cool" ? "soft" :
            returned && expected==="fill" ? "returnBear" : "wrong";
          return fail(key,pos,expected || "exit");
        }
        const sideEntry=(dir%2)!==(cell.dir%2);
        if(joining && side ? !sideEntry : dir!==cell.dir && !(cell.kind==="fill" && returned && sideEntry))
          return fail("blocked",pos,"rotate");
        if((cell.kind==="chip" || cell.kind==="charge") && !live.has(pos))
          return fail("noPower",pos,cell.kind);
        dir=cell.dir;
        product=cell.kind;
        if(id==="F2" && !returned && operations.slice(index+1).includes("fill") && ["fill","check"].includes(cell.kind))product="underfilled";
        trace[trace.length-1].product=product;
        index++;
        if(join && index===operations.length) return {pos,product};
        if(cell.kind==="check" && operations[index]==="fill") {dir=(dir+1)%4;returned=true;}
      }
    }
    if(id==="F1") follow(16,["mix","pour","cool","wrap"],"source");
    if(id==="F2"){
      for(let i=0;i<3 && !error;i++){
        const middle=i===1 ? ["fill","check","fill","check"] : ["fill","check"];
        const start=trace.length;
        follow(16,["cut","sew",...middle,"finish","bow"],"source");
        for(let j=start;j<trace.length;j++)trace[j].piece=i+1;
      }
      // Old saves may point past the filler. Mark the belt the player can
      // turn, leaving the saved layout and the last working line untouched.
      if(error && trace.at(-1)?.product==="underfilled"){
        const inlet=bearInlet(f.cells);
        if(inlet && f.cells[inlet.pos].dir!==inlet.dir)error={key:"turnBear",...inlet};
      }
    }
    if(id==="F3" || id==="F4"){
      const bike=id==="F3",join=bike?"joinBike":"joinBot";
      const first=follow(8,bike?["frame","paint",join]:["body",join],"source",{join:true});
      if(first){
        trace[trace.length-1].product=bike?"frameWaiting":"body";
        const branches=bike?Math.min(2,Math.max(0,f.wheelBatch??2)):1;
        for(let n=0;n<branches && !error;n++){
          const traceStart=trace.length;
          const second=follow(24,bike?["wheel","pump",join]:["chip",join],"sourceB",{join:true,side:true});
          for(const event of trace.slice(traceStart)){
            if(event.pos===first.pos)continue;
            event.waitingAt=first.pos;
            event.waitingProduct=bike?(n===0?"frameWaiting":"oneWheel"):"body";
          }
          if(bike && second && n===0)trace[trace.length-1].product="oneWheel";
          if(!second && !f.cells[error.pos]){
            const needed=error.needed==="belt"?(bike?"wheel":"chip"):error.needed;
            error={key:"missingPart",pos:error.pos,needed};
          }
        }
        if(bike && !error && branches<2)fail("missingWheel",first.pos,"wheel");
        if(!error)follow(first.pos,bike?["rollers"]:["charge","track"],join);
      }
    }
    return {ok:!error,trace,error};
  }
  function test(f,id,now) {
    const result=simulate(id,f);
    if(result.ok && f.groups!==recipes[id].length-1){
      result.ok=false; result.error={key:"needGroups",pos:-1};
    }
    if(result.ok){
      if(!f.active)f.time=now;
      f.active={cells:structuredClone(f.cells),wires:[...f.wires],...(id==="F3"?{wheelBatch:f.wheelBatch??2}:{})};
      f.failures=0;
    }else f.failures=Math.min(2,f.failures+1);
    return result;
  }
  return {ids,width,height,count,recipes,endpoints,colors,unit,state,level,available,rate,stockAt,coins,settle,collect,step,direction,beltEntry,allowed,edit,energized,simulate,test};
})();

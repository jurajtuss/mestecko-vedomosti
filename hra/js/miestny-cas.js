"use strict";
// Local calendar and zone metadata stay on the device.
const MestoCas = (() => {
  const seasons=["zima","jar","leto","jesen"];
  const rad=Math.PI/180;
  function nightFraction(height) {
    const t=Math.min(1,Math.max(0,(6-height)/12));
    return t*t*(3-2*t);
  }
  // NOAA General Solar Position Calculations, evaluated at the town centre, or the zone reference until a town is chosen.
  function sunlight(date,coords) {
    if(!coords){
      const h=date.getHours()+date.getMinutes()/60;
      const height=(Math.min(h-6,18-h))*8;
      return {night:nightFraction(height),rising:h<12};
    }
    const [lat,lon]=coords,year=date.getUTCFullYear();
    const jan=Date.UTC(year,0,1),length=(Date.UTC(year+1,0,1)-jan)/86400000;
    const minutes=date.getUTCHours()*60+date.getUTCMinutes();
    const day=Math.floor((date.getTime()-jan)/86400000);
    const g=2*Math.PI/length*(day+minutes/1440-.5);
    const c=Math.cos,s=Math.sin;
    const eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
    const dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
    const hour=((minutes+eq+4*lon+1440)%1440)/4-180;
    const altitude=Math.asin(Math.min(1,Math.max(-1,s(lat*rad)*s(dec)+c(lat*rad)*c(dec)*c(hour*rad))))/rad;
    const midnightSun=s(lat*rad)*s(dec)-c(lat*rad)*c(dec)>=0;
    return {night:nightFraction(altitude),rising:hour<0,midnightSun};
  }
  const formatters=new Map(),zoneNames=new Map();
  let location=null,locationKey="";
  // A browser with an older time-zone database may recognise a former spelling.
  function supportedZone(zone){
    if(zoneNames.has(zone))return zoneNames.get(zone);
    for(const candidate of [zone,...(CAS_PREDOSLE_NAZVY[zone] || [])]){
      if(!candidate)continue;
      try{
        new Intl.DateTimeFormat("en",{timeZone:candidate});
        zoneNames.set(zone,candidate);return candidate;
      }catch{}
    }
    zoneNames.set(zone,null);return null;
  }
  function zoneFor(place){
    return (place && supportedZone(place.zone)) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  function day(date=new Date(),place=location){
    const zone=zoneFor(place);
    if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}));
    const parts=formatters.get(zone).formatToParts(date);
    const get=type=>parts.find(part=>part.type===type).value;
    return get("year")+"-"+get("month")+"-"+get("day");
  }
  function at(date,place=location) {
    const zone=zoneFor(place);
    const coords=place?[place.lat,place.lon]:CASOVE_PASMA[zone];
    const month=Number(day(date,place).slice(5,7));
    const quarter=Math.floor((month%12)/3);
    const season=seasons[(quarter+(coords && coords[0]<0?2:0))%4];
    const {night,rising,midnightSun}=sunlight(date,coords);
    const phase=night===1?"noc":(night===0 || midnightSun)?"den":rising?"svitanie":"sumrak";
    return {night,phase,season,zone,regional:Boolean(coords),place};
  }
  function here(){return at(new Date());}
  // Only called for an income interval that already straddles a civil-date change.
  function boundary(start,end,place){
    const fromDay=day(new Date(start),place);
    if(fromDay===day(new Date(end),place))return end;
    let low=start,high=end;
    while(high-low>1){
      const mid=Math.floor((low+high)/2);
      if(day(new Date(mid),place)===fromDay)low=mid;else high=mid;
    }
    return high;
  }
  function setPlace(place){
    const key=JSON.stringify(place || null);
    if(key===locationKey)return;
    locationKey=key;
    location=place && typeof place.name==="string" && Number.isFinite(place.lat) && Math.abs(place.lat)<=90 &&
      Number.isFinite(place.lon) && Math.abs(place.lon)<=180 && supportedZone(place.zone)?place:null;
    refresh();
  }
  function theme(items,season) {
    return season!=="leto" && Object.hasOwn(items || {},season)?season:null;
  }
  function appearance(items,season) {
    const out={...items};
    // Older profiles retain the summer purchase for badge credit only.
    delete out.leto;
    for(const id of seasons)if(Object.hasOwn(out,id))out[id]=id===season;
    return out;
  }
  const labels={den:["Deň","Day"],noc:["Noc","Night"],svitanie:["Svitanie","Dawn"],sumrak:["Súmrak","Dusk"]};
  let timer,language=jazykZariadenia(),clockFormat,dateFormat,formatKey;
  function refresh() {
    clearTimeout(timer);
    const date=new Date();
    const zone=zoneFor(location);
    if(formatKey!==language+"/"+zone){
      formatKey=language+"/"+zone;
      const locale=language==="en"?"en-GB":language;
      clockFormat=new Intl.DateTimeFormat(locale,{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
      dateFormat=new Intl.DateTimeFormat(locale,{timeZone:zone,day:"numeric",month:"numeric",year:"numeric"});
    }
    for(const node of document.querySelectorAll(".miestny-cas")){
      node.lang=language; node.dateTime=date.toISOString();
      node.children[0].textContent=clockFormat.format(date);
      node.children[1].textContent=dateFormat.format(date);
      const source=location?location.name:MestoJazyky[language].zdrojCasu;
      node.children[2].textContent=source;
      node.title=MestoJazyky[language].cas+" · "+source;
      node.setAttribute("aria-label",source+" · "+clockFormat.format(date)+" · "+dateFormat.format(date));
    }
    document.dispatchEvent(new Event("mesto:cas"));
    if(!document.hidden)timer=setTimeout(refresh,60000-date.getSeconds()*1000-date.getMilliseconds()+40);
  }
  document.addEventListener("mestecko:stav",e=>{
    const lang=e.detail.jazykRozhrania || e.detail.jazyk;
    if(language!==lang){language=lang;refresh();}
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(timer);else refresh();});
  window.addEventListener("pageshow",refresh);
  window.addEventListener("focus",refresh);
  refresh();
  return {at,here,day,boundary,setPlace,supportedZone,theme,appearance,labels};
})();

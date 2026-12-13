// Short in-game labels for the score strip, tactics and formation requirements.
const keys=['us','first','second','short','long','build','tired','mid','forward','goal','saved','start','wing','safe'];
const labels={
 sk:['My','1. polčas','2. polčas','Krátka prihrávka','Dlhá rozohrávka','Ako rozohráš z vlastnej polovice?','Únava','Chýba záložník','Chýba útočník','Gól!','Zákrok brankára','Výkop','Priestor na krídle','Priestor na strelu'],
 en:['Us','1st half','2nd half','Short pass','Long ball','How will you play out of your half?','Fatigue','Need a midfielder','Need a forward','Goal!','Save!','Kick-off','Space on the wing','Room to shoot'],
 de:['Wir','1. Hälfte','2. Hälfte','Kurzpass','Langer Pass','Wie spielst du aus der eigenen Hälfte?','Erschöpfung','Mittelfeldspieler fehlt','Stürmer fehlt','Tor!','Gehalten!','Anstoß','Platz am Flügel','Freie Schussbahn'],
 ru:['Мы','1-й тайм','2-й тайм','Короткий пас','Длинный пас','Как разыграть мяч на своей половине?','Усталость','Нужен полузащитник','Нужен нападающий','Гол!','Вратарь спас!','Начало игры','Свободный фланг','Можно бить'],
 'zh-Hans':['我方','上半场','下半场','短传','长传','如何从己方半场发起进攻？','疲劳度','还缺一名中场','还缺一名前锋','进球！','扑救成功！','开球','边路有空当','有射门机会'],
 ja:['味方','前半','後半','ショートパス','ロングパス','自陣からどう攻める？','疲労度','MFがあと1人必要','FWがあと1人必要','ゴール！','セーブ！','キックオフ','サイドが空いている','シュートのチャンス'],
 hi:['हम','पहला हाफ़','दूसरा हाफ़','छोटा पास','लंबा पास','अपने हाफ़ से गेंद कैसे बढ़ाओगे?','थकान','एक मिडफ़ील्डर चाहिए','एक फ़ॉरवर्ड चाहिए','गोल!','गोल बचा लिया!','किकऑफ़','किनारे पर जगह है','शॉट का मौका']
};
export function coach(locale) {
 const values=labels[locale];
 if(values?.length!==keys.length)throw Error('Missing coach labels');
 return Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
}

export function shirt(doc,fill,trim){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');
 for(const [d,back,stroke,width] of [
  ['M11 4Q16 10 21 4L30 9L27 16L24 15L24 28L8 28L8 15L5 16L2 9Z',fill,'#213d36',1.2],
  ['M3 11l4 2m18 0 4-2M9 25h14M11 5q5 8 10 0','none',trim,2.4]]){
  const p=doc.createElementNS(svg.namespaceURI,'path');
  p.setAttribute('d',d);p.setAttribute('fill',back);p.setAttribute('stroke',stroke);
  p.setAttribute('stroke-width',width);p.setAttribute('stroke-linejoin','round');svg.append(p);
 }
 return svg;
}

// A stable portrait for a catalogue ID, also used for its bench and substitution cards.
export function portrait(doc,id,role){
 const el=doc.createElement('canvas');el.width=el.height=112;el.className='portrait';
 el.setAttribute('aria-hidden','true');
 const c=el.getContext('2d');
 if(!c)return el;
 let h=7;
 for(const ch of id)h=(Math.imul(h,31)+ch.codePointAt(0))>>>0;
 const choose=a=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return a[(h>>>12)%a.length];};
 const color=({keeper:'#d37429',defense:'#2b7093',midfield:'#197568',attack:'#bd4934'})[role];
 const skin=choose(['#af6641','#ebaa77','#8b513d','#e49764','#fdc691']);
 const hair=choose(['#412726','#271d25','#96542e','#bb7139','#392421','#653f32']);
 function oval(x,y,w,d,k){c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,d,0,0,Math.PI*2);c.fill();}
 function path(s,col){c.fillStyle=col;c.fill(new Path2D(s));}
 oval(56,56,56,56,'#ede6ce');c.clip();
 c.fillStyle=color;c.globalAlpha=.16;c.fillRect(0,0,112,112);c.globalAlpha=1;
 const cut=choose([0,1,2,3]);
 if(cut===1)oval(56,60,37,41,hair);
 oval(56,110,50,28,color);oval(56,84,17,13,'#fff6dd');
 oval(56,82,12,10,skin);oval(26,52,7,9,skin);oval(86,52,7,9,skin);
 oval(56,50,31,34,skin);
 oval(56,26,32,14,hair);
 if(cut===2)for(let i=0;i<6;i++)oval(29+i*10.6,26+Math.abs(i-2.5)*3,10,12,hair);
 else if(cut===0)path('M24 50Q10 19 43 12L75 5L68 16Q96 17 86 48L78 31Q51 40 29 36Z',hair);
 else path('M23 51Q13 7 55 12Q96 8 88 51Q71 46 62 28Q46 41 23 51Z',hair);
 for(const x of [44,68]){oval(x,54,3.8,5,'#352423');oval(x+1,52,1.3,1.5,'white');}
 c.strokeStyle='#723628';c.lineWidth=2.8;c.lineCap='round';c.stroke(new Path2D('M47 68 Q56 76 65 68'));
 for(const x of [23,83]){c.fillStyle='#ffe2a1';c.fillRect(x,92,6,20)}
 return el;
}

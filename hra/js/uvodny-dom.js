"use strict";

const MestoUvodnyDom = (() => {
  // One short burst on the already running map clock. Never modify the save.
  function celebrate(c,t,x,y){
    const f=t/1.85;
    if(f<0 || f>=1)return;
    c.save();c.translate(x,y);
    for(let i=0;i<44;i++){
      const a=i*2.4,speed=19+i%7*4,dt=f-(i%5)*.032;
      if(dt<=0)continue;
      c.save();c.globalAlpha=Math.min(1,dt*11,(1-f)*4);
      c.translate(Math.sin(a)*(22+speed*dt),-25-(55+speed)*dt+92*dt*dt+Math.cos(a)*7);
      c.rotate(a+dt*(6+i%9));c.scale(.7+.3*Math.cos(a+dt*13),1);
      const color=["#f3a229","#2ca794","#f06d4d","#ffdf60","#fdfff1"][i%5];
      if(i%4){
        c.fillStyle=color;c.fillRect(-.85,-1.85,1.7,3.7);
      }else{
        c.beginPath();
        for(let j=0;j<10;j++){const r=j%2?1.35:3.1;c.lineTo(r*Math.cos(.628*j),r*Math.sin(.628*j));}
        c.closePath();c.fillStyle=color;c.fill();c.strokeStyle="#fff6c1";c.lineWidth=.5;c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  return {celebrate};
})();

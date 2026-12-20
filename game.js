(()=>{
'use strict';
const C={tile:260,road:82,cols:12,rows:9,save:'neon-vice-v2'};
C.w=C.tile*C.cols;C.h=C.tile*C.rows;
const canvas=document.querySelector('#game'),g=canvas.getContext('2d');
const map=document.querySelector('#minimap'),mg=map.getContext('2d');
let W=innerWidth,H=innerHeight,D=1,now=0,last=0;
function resize(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*D;canvas.height=H*D;g.setTransform(D,0,0,D,0,0)}addEventListener('resize',resize);resize();
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const keys={};let toastTimer;
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='e'&&!e.repeat)interact()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointercancel','pointerleave'].forEach(v=>b.addEventListener(v,()=>keys[k]=false))});
const player={x:C.w*.49,y:C.h*.55,vx:0,vy:0,angle:-Math.PI/2,car:null};
let cash=250,rep=0,heat=0,wanted=0,clock=17.4,weather='ЯСНО',missionStage=0,mission={x:C.w*.5+600,y:C.h*.42},target={x:C.w*.5-400,y:C.h*.25};
let cam={x:player.x,y:player.y},cars=[],buildings=[],parks=[],palms=[],umbrellas=[],patrols=[],particles=[];
const palette=['#d9c6a5','#c6d0ca','#b9c3c6','#d6b7a3','#b7c8bb','#d8d1bc','#9eafb5','#d2c2a8'];
// Procedural city blocks, green courtyards and waterfront.
for(let x=0;x<C.cols;x++)for(let y=0;y<C.rows;y++){
 const bx=x*C.tile+C.road/2+12,by=y*C.tile+C.road/2+12,bw=C.tile-C.road-24,bh=C.tile-C.road-24;
 if(y>=7){parks.push({x:bx,y:by,w:bw,h:bh});continue}
 if((x===2&&y===2)||(x===7&&y===4)||(x===9&&y===1)){parks.push({x:bx,y:by,w:bw,h:bh});continue}
 const count=(x+y)%4===0?2:1;
 for(let n=0;n<count;n++){let inset=n===0?0:bw*.51;let w=count===1?bw:bw*.44;let h=count===1?bh:bh*.92;
 buildings.push({x:bx+inset,y:by+(n?bh*.04:0),w,h,color:palette[(x*3+y*7+n)%palette.length],height:26+((x*13+y*9+n*17)%90),seed:x*31+y*11+n})}
}
for(const p of parks){for(let i=0;i<9;i++)palms.push({x:rnd(p.x+15,p.x+p.w-15),y:rnd(p.y+15,p.y+p.h-15),scale:rnd(.75,1.25)})}
for(let i=0;i<34;i++)palms.push({x:rnd(40,C.w-40),y:rnd(C.h-530,C.h-360),scale:rnd(.9,1.3)});
for(let i=0;i<22;i++)umbrellas.push({x:rnd(30,C.w-30),y:rnd(C.h-330,C.h-90),c:['#ef7f72','#e9d47a','#6eb5bd','#f2eee0'][i%4]});
const carPaint=['#e9e3d5','#d94f52','#edb94e','#293f53','#6f9c9b','#9b83b9','#d5d9d5','#202a32','#d17b50'];
function addCar(x,y,a,speed,color,kind='sedan',police=false){cars.push({x,y,a,speed,color,kind,police,occupied:false,steer:0})}
for(let i=0;i<65;i++){let horizontal=Math.random()<.5;let lane=(Math.floor(rnd(0,C.rows))+0.5)*C.tile+(horizontal?(Math.random()<.5?-18:18):0);let col=(Math.floor(rnd(0,C.cols))+0.5)*C.tile+(horizontal?0:(Math.random()<.5?-18:18));addCar(horizontal?rnd(0,C.w):col,horizontal?lane:rnd(0,C.h-560),horizontal? (Math.random()<.5?0:Math.PI): (Math.random()<.5?Math.PI/2:-Math.PI/2),rnd(58,100),carPaint[i%carPaint.length],i%7===0?'sport':'sedan')}
function save(){try{localStorage.setItem(C.save,JSON.stringify({cash,rep,x:player.x,y:player.y}))}catch{}}
try{const s=JSON.parse(localStorage.getItem(C.save)||'null');if(s){cash=Math.max(0,s.cash||250);rep=s.rep||0;player.x=clamp(s.x||player.x,30,C.w-30);player.y=clamp(s.y||player.y,30,C.h-30)}}catch{}
function interact(){if(player.car){let c=player.car;player.x=c.x+Math.cos(c.a+Math.PI/2)*34;player.y=c.y+Math.sin(c.a+Math.PI/2)*34;c.occupied=false;player.car=null;toast('Вы вышли из машины');return}
 let near=null,bd=64;for(const c of cars){let d=hyp(player,c);if(d<bd&&!c.occupied&&!c.police){near=c;bd=d}}if(near){player.car=near;near.occupied=true;toast('Автомобиль открыт. Поехали!')}else toast('Подойдите к автомобилю ближе')}
function newMission(){missionStage=0;mission={x:clamp(player.x+rnd(-1100,1100),120,C.w-120),y:clamp(player.y+rnd(-900,700),120,C.h-650)};target={x:clamp(mission.x+rnd(-950,950),120,C.w-120),y:clamp(mission.y+rnd(-850,850),120,C.h-650)};document.querySelector('#mission-title').textContent='Курьерский контракт';document.querySelector('#mission-text').textContent='Забери посылку у золотой отметки.';document.querySelector('#mission-progress').style.width='0%'}
function update(dt){
 now+=dt;clock=(clock+dt*.035)%24;
 const up=keys.w||keys.arrowup,down=keys.s||keys.arrowdown,L=keys.a||keys.arrowleft,R=keys.d||keys.arrowright,boost=keys.shift,brake=keys[' '];
 if(player.car){let c=player.car,acc=(up?1:0)-(down?.72:0);c.speed=clamp(c.speed+acc*(boost?270:190)*dt,-130,boost?360:260);if(brake)c.speed*=Math.pow(.06,dt);let steer=(R?1:0)-(L?1:0);c.a+=steer*2.35*dt*Math.sign(c.speed||1)*Math.min(1,Math.abs(c.speed)/65);c.x=clamp(c.x+Math.cos(c.a)*c.speed*dt,18,C.w-18);c.y=clamp(c.y+Math.sin(c.a)*c.speed*dt,18,C.h-18);player.x=c.x;player.y=c.y;player.angle=c.a;
 }else{let ax=(R?1:0)-(L?1:0),ay=(down?1:0)-(up?1:0);if(ax||ay){let n=Math.hypot(ax,ay);ax/=n;ay/=n;player.vx+=ax*(boost?270:190)*dt;player.vy+=ay*(boost?270:190)*dt;player.angle=Math.atan2(ay,ax)}player.vx*=Math.pow(.025,dt);player.vy*=Math.pow(.025,dt);let m=Math.hypot(player.vx,player.vy),max=boost?235:165;if(m>max){player.vx*=max/m;player.vy*=max/m}player.x=clamp(player.x+player.vx*dt,12,C.w-12);player.y=clamp(player.y+player.vy*dt,12,C.h-12)}
 for(const c of cars){if(c===player.car||c.occupied)continue;c.x+=Math.cos(c.a)*c.speed*dt;c.y+=Math.sin(c.a)*c.speed*dt;if(c.x<-30)c.x=C.w+30;if(c.x>C.w+30)c.x=-30;if(c.y<-30)c.y=C.h-580;if(c.y>C.h-550)c.y=0}
 const speed=player.car?Math.abs(player.car.speed):Math.hypot(player.vx,player.vy);
 if(player.car&&speed>300)heat=Math.min(100,heat+dt*5);else heat=Math.max(0,heat-dt*2.3);wanted=heat>70?2:heat>30?1:0;
 if(wanted){if(!patrols.length)for(let i=0;i<2;i++)patrols.push({x:clamp(player.x+rnd(-500,500),20,C.w-20),y:clamp(player.y+rnd(-500,500),20,C.h-20),a:0});for(const p of patrols){p.a=Math.atan2(player.y-p.y,player.x-p.x);p.x+=Math.cos(p.a)*125*dt;p.y+=Math.sin(p.a)*125*dt;if(hyp(p,player)<90){heat=Math.max(0,heat-25);p.x=clamp(player.x+rnd(-750,750),30,C.w-30);p.y=clamp(player.y+rnd(-750,750),30,C.h-30);toast('Патруль потерял вас!')}}}else patrols.length=0;
 if(missionStage===0&&hyp(player,mission)<52){missionStage=1;toast('Посылка получена. Доставь её в точку назначения!');document.querySelector('#mission-title').textContent='Доставка';document.querySelector('#mission-text').textContent='Теперь доберись до синей отметки.';document.querySelector('#mission-progress').style.width='50%'}
 if(missionStage===1&&hyp(player,target)<55){missionStage=2;cash+=750;rep++;toast('Контракт выполнен: +$750');document.querySelector('#mission-title').textContent='Контракт выполнен';document.querySelector('#mission-text').textContent='Отличная поездка. Новый заказ скоро появится.';document.querySelector('#mission-progress').style.width='100%';save();setTimeout(newMission,1700)}
 cam.x+=(player.x-cam.x)*Math.min(1,dt*5);cam.y+=(player.y-cam.y)*Math.min(1,dt*5);
 document.querySelector('#cash').textContent='$'+cash.toLocaleString('en-US');document.querySelector('#rep').textContent=rep<3?'НОВИЧОК':rep<8?'ГОРОДСКОЙ ПРОФИ':'ЛЕГЕНДА';document.querySelector('#wanted').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);
 const mph=Math.round(speed*0.62);document.querySelector('#speed-value').textContent=String(mph).padStart(3,'0');document.querySelector('#clock').textContent=String(Math.floor(clock)).padStart(2,'0')+':'+String(Math.floor((clock%1)*60)).padStart(2,'0');
}
function palm(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#594634';g.beginPath();g.ellipse(0,0,5,12,0,0,7);g.fill();g.strokeStyle='#276c4c';g.lineWidth=5;for(let i=0;i<7;i++){let a=i*Math.PI*2/7-.5;g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(Math.cos(a)*20,Math.sin(a)*16-20,Math.cos(a)*34,Math.sin(a)*28-22);g.stroke()}g.fillStyle='#e7b45b';g.beginPath();g.arc(0,-8,5,0,7);g.fill();g.restore()}
function carDraw(c){g.save();g.translate(c.x,c.y);g.rotate(c.a);g.fillStyle='#111a20';g.beginPath();g.roundRect(-24,-14,48,28,7);g.fill();g.fillStyle=c.color;g.beginPath();g.roundRect(-21,-12,42,24,6);g.fill();g.fillStyle='#243b48';g.beginPath();g.roundRect(-8,-10,19,20,4);g.fill();g.fillStyle='#d9eff0';g.fillRect(15,-9,4,6);g.fillRect(15,3,4,6);g.fillStyle='#10171c';g.fillRect(-15,-15,9,4);g.fillRect(8,-15,9,4);g.fillRect(-15,11,9,4);g.fillRect(8,11,9,4);if(c.police){g.fillStyle='#ed5862';g.fillRect(-5,-14,6,4);g.fillStyle='#53a9ef';g.fillRect(2,-14,6,4)}g.restore()}
function draw(){
 const cx=cam.x-W/2,cy=cam.y-H/2;
 let day=Math.max(0,Math.sin((clock-6)/12*Math.PI));g.fillStyle='#87b8bd';g.fillRect(0,0,W,H);
 g.save();g.translate(-cx,-cy);
 // land and ocean
 g.fillStyle='#d7bd91';g.fillRect(0,0,C.w,C.h);g.fillStyle='#1c8291';g.fillRect(0,C.h-410,C.w,410);
 // subtle ocean wave bands
 for(let i=0;i<25;i++){let y=C.h-390+i*15;g.strokeStyle='rgba(220,247,237,.17)';g.lineWidth=2;g.beginPath();for(let x=0;x<C.w;x+=35){g.moveTo(x,y+Math.sin(x*.012+i)*4);g.lineTo(x+20,y+Math.sin((x+20)*.012+i)*4)}g.stroke()}
 g.fillStyle='#e8d2a7';g.fillRect(0,C.h-490,C.w,95);
 // road grid
 for(let x=0;x<=C.cols;x++){let p=x*C.tile;g.fillStyle='#4b5053';g.fillRect(p-C.road/2,0,C.road,C.h-480);g.fillStyle='#d9c79a';g.fillRect(p-C.road/2-5,0,5,C.h-480);g.fillRect(p+C.road/2,0,5,C.h-480);g.strokeStyle='#d7c78c';g.lineWidth=2;g.setLineDash([22,22]);g.beginPath();g.moveTo(p,0);g.lineTo(p,C.h-480);g.stroke();g.setLineDash([])}
 for(let y=0;y<=7;y++){let p=y*C.tile;g.fillStyle='#4b5053';g.fillRect(0,p-C.road/2,C.w,C.road);g.strokeStyle='#d7c78c';g.lineWidth=2;g.setLineDash([22,22]);g.beginPath();g.moveTo(0,p);g.lineTo(C.w,p);g.stroke();g.setLineDash([])}
 // promenade and beach details
 g.fillStyle='#b9a17c';g.fillRect(0,C.h-495,C.w,12);g.fillStyle='#eee0bf';g.fillRect(0,C.h-515,C.w,9);
 for(const u of umbrellas){g.fillStyle=u.c;g.beginPath();g.arc(u.x,u.y,12,0,Math.PI*2);g.fill();g.fillStyle='#7d6044';g.fillRect(u.x-1,u.y,2,14)}
 for(const p of parks){g.fillStyle='#7eaa76';g.fillRect(p.x,p.y,p.w,p.h);g.fillStyle='rgba(245,231,191,.45)';g.fillRect(p.x+12,p.y+p.h*.48,p.w-24,8)}
 // building shadows and architecture
 for(const b of buildings){g.fillStyle='rgba(18,34,38,.27)';g.fillRect(b.x+12,b.y+18,b.w,b.h);g.fillStyle='#e0d4bd';g.fillRect(b.x-5,b.y-5,b.w+10,b.h+10);g.fillStyle=b.color;g.fillRect(b.x,b.y-b.height*.13,b.w,b.h);g.fillStyle='rgba(255,255,255,.32)';g.fillRect(b.x+4,b.y-b.height*.13+4,b.w-8,5);g.fillStyle='#748b8b';for(let xx=b.x+12;xx<b.x+b.w-8;xx+=25)for(let yy=b.y+12;yy<b.y+b.h-8;yy+=24){g.fillStyle='rgba(67,117,127,.65)';g.fillRect(xx,yy,12,8);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(xx,yy,12,2)}g.fillStyle='#8c9791';g.fillRect(b.x+b.w*.18,b.y+b.h*.18,20,15);g.fillRect(b.x+b.w*.68,b.y+b.h*.7,24,16)}
 for(const p of palms)palm(p.x,p.y,p.scale);
 for(const c of cars)carDraw(c);
 for(const p of patrols){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle='#f1f0e9';g.fillRect(-22,-12,44,24);g.fillStyle='#e95c67';g.fillRect(-4,-13,7,5);g.fillStyle='#54a9eb';g.fillRect(4,-13,7,5);g.restore()}
 if(missionStage===0||missionStage===1){const m=missionStage===0?mission:target;g.strokeStyle=missionStage===0?'#ffd36e':'#64e5f4';g.lineWidth=5;g.beginPath();g.arc(m.x,m.y,26+Math.sin(now*4)*5,0,Math.PI*2);g.stroke();g.fillStyle=missionStage===0?'#ffd36e':'#64e5f4';g.beginPath();g.arc(m.x,m.y,7,0,7);g.fill()}
 if(!player.car){g.save();g.translate(player.x,player.y);g.rotate(player.angle);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(2,7,13,8,0,0,7);g.fill();g.fillStyle='#f5c96b';g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#24333a';g.fillRect(3,-4,12,8);g.restore()}
 g.restore();
 // warm cinematic grade, evening tint
 const night=1-day;g.fillStyle='rgba(15,27,48,'+(night*.27)+')';g.fillRect(0,0,W,H);const glow=g.createRadialGradient(W*.5,H*.32,20,W*.5,H*.32,Math.max(W,H)*.8);glow.addColorStop(0,'rgba(255,196,125,.09)');glow.addColorStop(1,'rgba(8,18,35,.18)');g.fillStyle=glow;g.fillRect(0,0,W,H);
 drawMap();
}
function drawMap(){let w=map.width,h=map.height;mg.fillStyle='#143e46';mg.fillRect(0,0,w,h);mg.fillStyle='#d6c49c';mg.fillRect(0,0,w,h*0.84);mg.fillStyle='#1c8291';mg.fillRect(0,h*.84,w,h*.16);mg.fillStyle='#465257';for(let x=0;x<=C.cols;x++){let p=x/C.cols*w;mg.fillRect(p-1,0,3,h*.84)}for(let y=0;y<8;y++){let p=y/9*h;mg.fillRect(0,p-1,w,3)}mg.fillStyle='#ffd36e';let m=missionStage===0?mission:target;if(missionStage<2){mg.beginPath();mg.arc(m.x/C.w*w,m.y/C.h*h,4,0,7);mg.fill()}mg.fillStyle='#fff';mg.beginPath();mg.arc(player.x/C.w*w,player.y/C.h*h,4,0,7);mg.fill();mg.strokeStyle='#62eee1';mg.strokeRect(.5,.5,w-1,h-1)}
function loop(t){let dt=Math.min(.04,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
setInterval(save,10000);addEventListener('beforeunload',save);
toast('Добро пожаловать в Sun Coast — город у океана.');
})();
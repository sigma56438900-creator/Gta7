(()=>{
'use strict';
const cfg={world:2880,tile:240,road:82,saveKey:'neon-vice-save-v1'};
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mini=document.getElementById('minimap'),mctx=mini.getContext('2d');
let vw=innerWidth,vh=innerHeight,dpr=1;
function resize(){dpr=Math.min(devicePixelRatio||1,2);vw=innerWidth;vh=innerHeight;canvas.width=Math.floor(vw*dpr);canvas.height=Math.floor(vh*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const keys=Object.create(null);let toastTimer=0;
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='e'&&!e.repeat)toggleVehicle()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});
const player={x:cfg.world/2,y:cfg.world/2,vx:0,vy:0,angle:0,car:null};
let cash=250,rep=0,wanted=0,heat=0,lastTime=0,elapsed=0;
let mission={x:cfg.world/2+cfg.tile*2,y:cfg.world/2-cfg.tile*2,stage:0};
const buildings=[],traffic=[],patrols=[];
const colors=['#394b50','#3b444e','#344c4b','#4a4b51','#34434a','#4a5554'];
for(let gx=0;gx<12;gx++)for(let gy=0;gy<12;gy++){const x=gx*cfg.tile+cfg.road/2+13,y=gy*cfg.tile+cfg.road/2+13;buildings.push({x,y,w:cfg.tile-cfg.road-26,h:cfg.tile-cfg.road-26,c:colors[(gx*7+gy*3)%colors.length],height:rand(22,70),seed:gx*19+gy*31})}
const carColors=['#e65d63','#e8bd59','#4ca8a3','#d8e0df','#9b83d5','#e68e54'];
for(let i=0;i<42;i++){const horizontal=Math.random()<.5;traffic.push({x:rand(0,cfg.world),y:rand(0,cfg.world),angle:horizontal?0:Math.PI/2,speed:rand(45,78),color:carColors[i%carColors.length],occupied:false,kind:i%6===0?'sport':'sedan'})}
function save(){try{localStorage.setItem(cfg.saveKey,JSON.stringify({cash,rep,x:player.x,y:player.y}))}catch{}}
function load(){try{const s=JSON.parse(localStorage.getItem(cfg.saveKey)||'null');if(s){cash=Math.max(0,s.cash||250);rep=s.rep||0;player.x=clamp(s.x||player.x,30,cfg.world-30);player.y=clamp(s.y||player.y,30,cfg.world-30)}}catch{}}
load();
function toggleVehicle(){if(player.car){const c=player.car;player.x=c.x+Math.cos(c.angle+Math.PI/2)*30;player.y=c.y+Math.sin(c.angle+Math.PI/2)*30;c.occupied=false;player.car=null;toast('Вы вышли из автомобиля');return}
let nearest=null,best=58;for(const c of traffic){const d=dist(player,c);if(d<best&&!c.occupied){nearest=c;best=d}}if(nearest){player.car=nearest;nearest.occupied=true;toast('Вы за рулём. Осторожно на поворотах!')}else toast('Подойдите ближе к автомобилю')}
function nextMission(){mission={x:clamp(player.x+rand(-2.8,2.8)*cfg.tile,110,cfg.world-110),y:clamp(player.y+rand(-2.8,2.8)*cfg.tile,110,cfg.world-110),stage:0};document.getElementById('mission-title').textContent='Новая доставка';document.getElementById('mission-text').textContent='Доберись до золотого маркера.';document.getElementById('mission-progress').style.width='0%'}
function update(dt){
 elapsed+=dt;const up=keys.w||keys.arrowup,down=keys.s||keys.arrowdown,left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright,boost=keys.shift,brake=keys[' '];
 if(player.car){const c=player.car;const accel=(up?1:0)-(down?0.68:0);c.speed=(c.speed||0)+accel*(boost?270:180)*dt;c.speed=clamp(c.speed,-145,boost?340:245);if(brake)c.speed*=Math.pow(.08,dt);const steer=(right?1:0)-(left?1:0);c.angle+=steer*2.15*dt*Math.sign(c.speed||1)*Math.min(1,Math.abs(c.speed)/70);c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;c.x=clamp(c.x,20,cfg.world-20);c.y=clamp(c.y,20,cfg.world-20);player.x=c.x;player.y=c.y;
 }else{let ax=(right?1:0)-(left?1:0),ay=(down?1:0)-(up?1:0);if(ax||ay){const n=Math.hypot(ax,ay);ax/=n;ay/=n;player.vx+=ax*(boost?250:175)*dt;player.vy+=ay*(boost?250:175)*dt;player.angle=Math.atan2(ay,ax)}player.vx*=Math.pow(.035,dt);player.vy*=Math.pow(.035,dt);const max=boost?235:155;const speed=Math.hypot(player.vx,player.vy);if(speed>max){player.vx*=max/speed;player.vy*=max/speed}player.x=clamp(player.x+player.vx*dt,12,cfg.world-12);player.y=clamp(player.y+player.vy*dt,12,cfg.world-12)}
 for(const c of traffic){if(c===player.car)continue;if(!c.occupied){c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;if(c.x<0)c.x=cfg.world;if(c.x>cfg.world)c.x=0;if(c.y<0)c.y=cfg.world;if(c.y>cfg.world)c.y=0}}
 // Delivery marker and rewards.
 if(dist(player,mission)<44){cash+=350;rep+=1;mission.stage=1;toast('Доставка выполнена: +$350');document.getElementById('mission-title').textContent='Заказ выполнен';document.getElementById('mission-text').textContent='Отличная работа. Следующий заказ уже готовится…';document.getElementById('mission-progress').style.width='100%';save();setTimeout(nextMission,1500);mission.x=-9999}
 // Gentle non-combat pursuit: patrols follow briefly, then lose the player.
 if(player.car&&Math.abs(player.car.speed)>280)heat=Math.min(100,heat+dt*4);else heat=Math.max(0,heat-dt*1.6);
 wanted=heat>75?2:heat>35?1:0;
 if(wanted){if(!patrols.length)for(let i=0;i<2;i++)patrols.push({x:clamp(player.x+rand(-380,380),30,cfg.world-30),y:clamp(player.y+rand(-380,380),30,cfg.world-30),angle:0});for(const p of patrols){const a=Math.atan2(player.y-p.y,player.x-p.x);p.angle=a;p.x+=Math.cos(a)*95*dt;p.y+=Math.sin(a)*95*dt;if(dist(p,player)<115){heat=Math.max(0,heat-20);toast('Патруль остановил погоню — спокойно продолжай путь');p.x=clamp(player.x+rand(-600,600),30,cfg.world-30);p.y=clamp(player.y+rand(-600,600),30,cfg.world-30)}}}else patrols.length=0;
 document.getElementById('cash').textContent='$'+cash.toLocaleString('en-US');document.getElementById('rep').textContent=rep<3?'Новичок':rep<8?'Городской профи':'Легенда города';document.getElementById('wanted').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function drawWorld(){
 const camX=player.x-vw/2,camY=player.y-vh/2;
 ctx.fillStyle='#244b40';ctx.fillRect(0,0,vw,vh);ctx.save();ctx.translate(-camX,-camY);
 ctx.fillStyle='#294c40';ctx.fillRect(0,0,cfg.world,cfg.world);
 for(let i=0;i<=12;i++){const p=i*cfg.tile;ctx.fillStyle='#303940';ctx.fillRect(p-cfg.road/2,0,cfg.road,cfg.world);ctx.fillRect(0,p-cfg.road/2,cfg.world,cfg.road);ctx.strokeStyle='#c9b96a';ctx.lineWidth=2;ctx.setLineDash([19,19]);ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,cfg.world);ctx.moveTo(0,p);ctx.lineTo(cfg.world,p);ctx.stroke();ctx.setLineDash([])}
 // sidewalks, parks, buildings
 for(const b of buildings){ctx.fillStyle='#182a2b';ctx.fillRect(b.x+7,b.y+11,b.w,b.h);ctx.fillStyle='#8c9a8b';ctx.fillRect(b.x-5,b.y-5,b.w+10,b.h+10);ctx.fillStyle=b.c;ctx.fillRect(b.x,b.y-b.height*.15,b.w,b.h);ctx.fillStyle='#617b78';for(let x=b.x+15;x<b.x+b.w-8;x+=27)for(let y=b.y+14;y<b.y+b.h-8;y+=27){ctx.globalAlpha=.5;ctx.fillStyle='#a5d6c7';ctx.fillRect(x,y,10,7)}ctx.globalAlpha=1;ctx.fillStyle='#d5b875';ctx.fillRect(b.x+b.w/2-9,b.y+b.h-18,18,18)}
 // Decorative trees in the verge.
 for(let x=cfg.road/2+5;x<cfg.world;x+=cfg.tile)for(let y=cfg.road+8;y<cfg.world;y+=cfg.tile){ctx.fillStyle='#17362d';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4b8c62';ctx.beginPath();ctx.arc(x-2,y-3,8,0,Math.PI*2);ctx.fill()}
 for(const c of traffic)drawCar(c);
 for(const p of patrols){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle='#e8ecec';roundRect(-20,-11,40,22,5);ctx.fillStyle='#e85c69';ctx.fillRect(-3,-10,7,5);ctx.fillStyle='#4c9be6';ctx.fillRect(5,-10,7,5);ctx.restore()}
 if(mission.x>0){const pulse=23+Math.sin(elapsed*4)*5;ctx.strokeStyle='#ffd36e';ctx.lineWidth=4;ctx.beginPath();ctx.arc(mission.x,mission.y,pulse,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffd36e';ctx.beginPath();ctx.arc(mission.x,mission.y,6,0,Math.PI*2);ctx.fill()}
 if(!player.car){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.fillStyle='#f6d36d';ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#25333a';ctx.fillRect(5,-4,12,8);ctx.restore()}
 ctx.restore();
}
function drawCar(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);ctx.fillStyle='#101b20';roundRect(-21,-13,42,26,6);ctx.fillStyle=c.color;roundRect(-19,-11,38,22,5);ctx.fillStyle='#1b333b';roundRect(-7,-9,16,18,3);ctx.fillStyle='#f3e7c0';ctx.fillRect(15,-8,3,5);ctx.fillRect(15,3,3,5);ctx.fillStyle='#141b20';ctx.fillRect(-13,-14,8,4);ctx.fillRect(7,-14,8,4);ctx.fillRect(-13,10,8,4);ctx.fillRect(7,10,8,4);ctx.restore()}
function drawMini(){const w=mini.width,h=mini.height;mctx.fillStyle='#13242a';mctx.fillRect(0,0,w,h);mctx.fillStyle='#3c484b';for(let i=0;i<=12;i++){const p=i/12*w;mctx.fillRect(p-2,0,4,h);mctx.fillRect(0,p-2,w,4)}mctx.fillStyle='#ffd36e';if(mission.x>0){mctx.beginPath();mctx.arc(mission.x/cfg.world*w,mission.y/cfg.world*h,4,0,7);mctx.fill()}mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(player.x/cfg.world*w,player.y/cfg.world*h,4,0,7);mctx.fill();mctx.strokeStyle='#62eee1';mctx.strokeRect(.5,.5,w-1,h-1)}
function frame(t){const dt=Math.min(.04,(t-lastTime)/1000||0);lastTime=t;update(dt);drawWorld();drawMini();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
setInterval(save,12000);
addEventListener('beforeunload',save);
toast('Добро пожаловать в Sun Coast. Найди золотой маркер!');
})();
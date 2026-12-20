import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
(()=>{
'use strict';
const root=document.querySelector('#game'),scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd2dc);scene.fog=new THREE.Fog(0x9bd2dc,170,760);
const camera=new THREE.PerspectiveCamera( sixty(),innerWidth/innerHeight,.1,1400);function sixty(){return 62}
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdaf8ff,0x59705c,2));const sun=new THREE.DirectionalLight(0xffe0b0,3.2);sun.position.set(-120,190,90);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-260;sun.shadow.camera.right=260;sun.shadow.camera.top=260;sun.shadow.camera.bottom=-260;scene.add(sun);
const mat=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={grass:mat(0x70a878),sand:mat(0xe4c99b),road:mat(0x303b43),side:mat(0xb9b8a9),line:mat(0xf5df9b),water:mat(0x2698b5,.28,.18),glass:mat(0x6da9b6,.22,.35),white:mat(0xf2eee1),dark:mat(0x27343b),leaf:mat(0x287a53),trunk:mat(0x8c6441),gold:mat(0xffc64d,.35,.15)};
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(x,y,z,w,h,d,material,shadow=true){const o=new THREE.Mesh(boxGeo,material);o.position.set(x,y+h/2,z);o.scale.set(w,h,d);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o}
const WORLD=900,roadW=22,step=100;box(0,-2,0,WORLD,1,WORLD,M.grass,false);
box(0,-1.2,410,WORLD,.5,180,M.sand,false);box(0,-1.4,520,WORLD,1,80,M.water,false);
// grid road network
for(let p=-400;p<=400;p+=step){box(p,-.75,0,roadW,.25,800,M.road,false);box(0,-.75,p,800,.25,roadW,M.road,false);for(let t=-380;t<390;t+=24){box(p,-.60,t,0.35,.04,9,M.line,false);box(t,-.60,p,9,.04,.35,M.line,false)}}
for(let x=-400;x<=400;x+=step)for(let z=-400;z<=300;z+=step){if(Math.abs(x)<60&&Math.abs(z)<60)continue;const cx=x+50,cz=z+50;
if(Math.random()<.14){box(cx,-.4,cz,72,.5,72,mat(0x579567),false);for(let i=0;i<7;i++)palm(cx+(Math.random()-.5)*60,cz+(Math.random()-.5)*60);continue}
const count=Math.random()<.35?3:1;
for(let i=0;i<count;i++){const w=count===1?65:26+Math.random()*12,d=count===1?65:25+Math.random()*13,xx=cx+(count===1?0:(i-1)*23),zz=cz+(count===1?0:(Math.random()-.5)*25),h=12+Math.random()*75;
const colors=[0xd9cbb4,0xb7c9c6,0xc8b6a4,0xaabdc2,0xe2d9c6,0x9daeb4];const body=box(xx,-.35,zz,w,h,d,mat(colors[Math.floor(Math.random()*colors.length)]));
box(xx,-.35+h,zz,w*1.015,.6,d*1.015,mat(0x52636a));
for(let fy=5;fy<h-2;fy+=5){for(let fx=-w/2+4;fx<w/2-2;fx+=6){const win=box(xx+fx,fy,zz+d/2+.12,2.4,2.2,.12,M.glass,false);win.castShadow=false}}
if(h>42&&Math.random()<.5)box(xx,-.35+h+1,zz, w*.45,2,d*.45,mat(0x6f858b));
}}
function palm(x,z){box(x,-.3,z,1.3,7,1.3,M.trunk);const top=new THREE.Group();top.position.set(x,6.5,z);scene.add(top);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=new THREE.Mesh(new THREE.ConeGeometry(1.25,8,5),M.leaf);leaf.rotation.z=-Math.PI/2;leaf.rotation.y=a;leaf.position.set(Math.cos(a)*2,0,Math.sin(a)*2);leaf.scale.set(.55,.35,1);top.add(leaf)}}
for(let i=0;i<90;i++)palm(-430+Math.random()*860,330+Math.random()*100);
function makeCar(color=0xe6e1d7){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(4.5,1.25,8),mat(color,.35,.3));body.position.y=1.05;body.castShadow=true;g.add(body);const cabin=new THREE.Mesh(new THREE.BoxGeometry(3.35,1.15,3.8),M.glass);cabin.position.set(0,2.05,-.4);g.add(cabin);for(const x of [-2.2,2.2])for(const z of [-2.5,2.5]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,.38,16),M.dark);wh.rotation.z=Math.PI/2;wh.position.set(x,.65,z);g.add(wh)}scene.add(g);return g}
const player=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.65,1.2,4,8),mat(0x253c50));torso.position.y=1.5;torso.castShadow=true;player.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),mat(0xb77c5c));head.position.y=2.65;player.add(head);scene.add(player);player.position.set(0,0,0);
let driving=false,car=null,velocity=0,yaw=0,cash=250,completed=0,heat=0;
const traffic=[];for(let i=0;i<24;i++){const c=makeCar([0xe5e1d8,0xc44e48,0x3d6478,0xd7ae54,0x657d6d][i%5]);c.position.set(-390+Math.random()*780,0,-390+Math.random()*650);c.rotation.y=Math.random()<.5?0:Math.PI/2;traffic.push({mesh:c,speed:8+Math.random()*10,axis:Math.random()<.5?'x':'z'})}
let marker=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(5,.5,8,32),M.gold);ring.rotation.x=Math.PI/2;ring.position.y=.2;marker.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,13,12),new THREE.MeshBasicMaterial({color:0xffc64d,transparent:true,opacity:.35}));beam.position.y=6.5;marker.add(beam);scene.add(marker);
let missionPos=new THREE.Vector3(110,0,100);marker.position.copy(missionPos);
function newMission(){missionPos.set(Math.round((Math.random()*6-3))*100+50,0,Math.round((Math.random()*5-3))*100+50);marker.position.copy(missionPos);document.querySelector('#mission-title').textContent=['Первый заказ','Доставка на пляж','Городской экспресс','Ночной контракт','Финальный маршрут'][Math.min(completed,4)];document.querySelector('#mission-text').textContent='Доберись до золотого маркера на карте.';document.querySelector('#progress').style.width='0%'}
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e'&&!e.repeat)interact();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();keys[k]=true};['pointerup','pointercancel','pointerleave'].forEach(v=>b.addEventListener(v,()=>keys[k]=false))});
let dragging=false,lastX=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX});addEventListener('pointerup',()=>dragging=false);addEventListener('pointermove',e=>{if(dragging&&e.pointerType==='mouse'){yaw-=(e.clientX-lastX)*.004;lastX=e.clientX}});
function interact(){if(driving){driving=false;player.visible=true;player.position.copy(car.position).add(new THREE.Vector3(4,0,0));car=null;notify('Вы вышли из автомобиля');return}let nearest=null,dist=12;for(const t of traffic){const d=t.mesh.position.distanceTo(player.position);if(d<dist){dist=d;nearest=t.mesh}}if(nearest){car=nearest;driving=true;player.visible=false;notify('Вы за рулём. Поехали!')}else notify('Подойди ближе к автомобилю')}
let toastTimer;function notify(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function updateMini(){const c=document.querySelector('#minimap').getContext('2d');c.fillStyle='#15313a';c.fillRect(0,0,160,160);c.fillStyle='#667b7c';for(let i=0;i<9;i++){c.fillRect(i*20,0,3,160);c.fillRect(0,i*20,160,3)}c.fillStyle='#299bb4';c.fillRect(0,137,160,23);c.fillStyle='#ffcb59';c.beginPath();c.arc(80+(missionPos.x-player.position.x)*.13,80+(missionPos.z-player.position.z)*.13,4,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(80,80,3,0,7);c.fill()}
let last=0,elapsed=0;function frame(t){requestAnimationFrame(frame);const dt=Math.min((t-last)/1000||0,.04);last=t;elapsed+=dt;
const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),turn=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),boost=keys.shift;
if(driving&&car){velocity=THREE.MathUtils.clamp(velocity+forward*(boost?42:27)*dt,-13,boost?45:31);if(keys[' '])velocity*=Math.pow(.025,dt);car.rotation.y-=turn*1.7*dt*Math.sign(velocity||1);car.position.x+=Math.sin(car.rotation.y)*velocity*dt;car.position.z+=Math.cos(car.rotation.y)*velocity*dt;player.position.copy(car.position)}
else{velocity=THREE.MathUtils.damp(velocity,forward*(boost?21:13),5,dt);yaw+=turn*2.2*dt;player.rotation.y=yaw;player.position.x+=Math.sin(yaw)*velocity*dt;player.position.z+=Math.cos(yaw)*velocity*dt}
const active=driving&&car?car:player;
for(const t of traffic){const o=t.mesh;if(t.axis==='x'){o.position.x+=t.speed*dt;if(o.position.x>420)o.position.x=-420}else{o.position.z+=t.speed*dt;if(o.position.z>420)o.position.z=-420}}
if(active.position.distanceTo(missionPos)<11){completed++;cash+=500;document.querySelector('#cash').textContent='$'+cash;document.querySelector('#rep').textContent=completed+' / 5';document.querySelector('#progress').style.width='100%';notify('Задание выполнено! +$500');newMission()}
marker.rotation.y+=dt*.7;marker.position.y=1+Math.sin(elapsed*2)*.5;
const desired=new THREE.Vector3(active.position.x-Math.sin(driving&&car?car.rotation.y:yaw)*18,12,active.position.z-Math.cos(driving&&car?car.rotation.y:yaw)*18);camera.position.lerp(desired,.09);camera.lookAt(active.position.x,2,active.position.z);
document.querySelector('#speed').textContent=Math.round(Math.abs(velocity)*3.6)+' KM/H';updateMini();renderer.render(scene,camera)}
newMission();updateMini();requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
})();
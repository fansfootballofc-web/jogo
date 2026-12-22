import * as THREE from 'three';

const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aaab4);
scene.fog = new THREE.FogExp2(0x9aaab4, 0.0028);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .1, 520);
camera.position.set(0, 1.7, 24);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce8f2, 0x343b3c, 1.65));
const sun = new THREE.DirectionalLight(0xffe4c2, 3.0);
sun.position.set(-35, 65, 30); sun.castShadow = true;
sun.shadow.mapSize.set(3072,3072); sun.shadow.camera.left=-190; sun.shadow.camera.right=190; sun.shadow.camera.top=190; sun.shadow.camera.bottom=-190;
sun.shadow.bias=-0.00018; sun.shadow.normalBias=0.025;
scene.add(sun);

const mat = (color, roughness=.9) => new THREE.MeshStandardMaterial({color,roughness});
// Texturas procedurais geradas no navegador: concreto, asfalto e calçada com relevo sutil.
function noiseTexture(base, speckle, density=180){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
 for(let i=0;i<density*18;i++){
  const x=Math.random()*512,y=Math.random()*512,r=Math.random()*1.8+.25;
  ctx.globalAlpha=Math.random()*.16;ctx.fillStyle=speckle;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
const concreteTex=noiseTexture('#777a78','#d5d0c5',90);
const asphaltTex=noiseTexture('#25292c','#858585',170);
const pavementTex=noiseTexture('#777b78','#d9d6ce',120);
const concreteMat=new THREE.MeshStandardMaterial({map:concreteTex,color:0xffffff,roughness:1});
const asphaltMat=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xffffff,roughness:.96});
const pavementMat=new THREE.MeshStandardMaterial({map:pavementTex,color:0xffffff,roughness:1});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(360,360),new THREE.MeshStandardMaterial({map:noiseTexture('#626762','#a1a08e',100),roughness:1}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(18,360),asphaltMat);
road.rotation.x=-Math.PI/2; road.position.y=.012; road.receiveShadow=true; scene.add(road);
const road2 = new THREE.Mesh(new THREE.PlaneGeometry(360,18),asphaltMat);
road2.rotation.x=-Math.PI/2; road2.position.y=.014; road2.receiveShadow=true; scene.add(road2);
for(let i=-172;i<=172;i+=8){
 const dash=new THREE.Mesh(new THREE.PlaneGeometry(3,.16),mat(0xc5b879));dash.rotation.x=-Math.PI/2;dash.position.set(0,.03,i);scene.add(dash);
 const dash2=new THREE.Mesh(new THREE.PlaneGeometry(.16,3),mat(0xc5b879));dash2.rotation.x=-Math.PI/2;dash2.position.set(i,.03,0);scene.add(dash2);
}
const buildingMats=[0x777c7b,0x9a8e7b,0x59666a,0x8a7770,0x777b88].map((c,i)=>new THREE.MeshStandardMaterial({map:concreteTex,color:c,roughness:.94}));
const buildings=[];
function building(x,z,w,d,h,index){
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[index%buildingMats.length]);
 body.position.set(x,h/2,z);body.castShadow=true;body.receiveShadow=true;scene.add(body);buildings.push({x,z,w,d});
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.28,d+.3),mat(0x343b40));roof.position.set(x,h+.12,z);roof.castShadow=true;scene.add(roof);
 for(let y=2.2;y<h-1;y+=2.8) for(let side=-1;side<=1;side+=2){
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.05,.07),new THREE.MeshStandardMaterial({color:index%4===0?0x526d7a:0x263b48,metalness:.32,roughness:.2,envMapIntensity:.7}));
  win.position.set(x+side*(w/2+.04),y,z+d/2+.04);scene.add(win);
 }
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.3,.12),mat(0x292d2e));door.position.set(x,h>5?1.15:1.1,z+d/2+.09);scene.add(door);
 // Molduras, peitoris e janelas também na fachada frontal
 for(let y=2.2;y<h-1;y+=2.8) for(let col=-1;col<=1;col++){
  const wx=x+col*Math.min(3,w/4);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.05,.09),new THREE.MeshStandardMaterial({color:index%4===0?0x79919a:0x385464,metalness:.28,roughness:.16}));
  glass.position.set(wx,y,z+d/2+.09);scene.add(glass);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(1.55,.12,.22),mat(0xb2aaa0));sill.position.set(wx,y-.58,z+d/2+.12);scene.add(sill);
  if(index%3===0){
   const balcony=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,.8),mat(0x555d60));balcony.position.set(wx,y-.72,z+d/2+.48);scene.add(balcony);
   for(let bx=-.8;bx<=.81;bx+=.4){const rail=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.65,6),mat(0x343b40));rail.position.set(wx+bx,y-.4,z+d/2+.82);scene.add(rail);}
  }
 }
 // Ar-condicionado, tubulações e letreiro da fachada
 for(let side=-1;side<=1;side+=2){
  const ac=new THREE.Mesh(new THREE.BoxGeometry(.8,.55,.45),mat(0xd0d0c7));ac.position.set(x+side*(w/2+.28),2.5,z);scene.add(ac);
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.2,6),mat(0x777d7d));pipe.position.set(x+side*(w/2+.12),h/2,z+d/2+.16);scene.add(pipe);
 }
 const sign=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w-2,6),.55,.16),mat(index%2?0x344b50:0x4b4438));
 sign.position.set(x,3.35,z+d/2+.15);scene.add(sign);
 // Equipamentos no telhado
 const tank=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,1.5,12),mat(0x68777a));tank.position.set(x-w*.22,h+.95,z-d*.18);tank.castShadow=true;scene.add(tank);
 const rooftopBox=new THREE.Mesh(new THREE.BoxGeometry(1.7,.9,1.3),mat(0x555e60));rooftopBox.position.set(x+w*.22,h+.55,z+d*.18);scene.add(rooftopBox);
 // Escada de incêndio simples na lateral
 if(index%2===0){
  const fireX=x+w/2+.18;
  for(let fy=2;fy<h-1;fy+=2.5){
   const landing=new THREE.Mesh(new THREE.BoxGeometry(1.2,.12,1.1),mat(0x454d50));landing.position.set(fireX,fy,z);scene.add(landing);
   for(const dz of [-.48,.48]){const rail=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1,6),mat(0x343b40));rail.position.set(fireX,fy+.5,z+dz);scene.add(rail);}
  }
  const ladder=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,h,6),mat(0x343b40));ladder.position.set(fireX+0.65,h/2,z);scene.add(ladder);
 }
}
const placements=[[-25,-25,15,13,13],[-25,0,14,13,18],[-25,26,16,15,11],[25,-25,16,14,19],[25,1,14,13,12],[25,27,17,15,17],[-52,-28,17,17,22],[-52,16,15,18,14],[52,-20,17,16,15],[52,22,18,16,22],[-2,-48,19,15,15],[4,49,19,15,18]];
placements.forEach((p,i)=>building(...p,i));
// Expansão do distrito: quatro novos setores com ruas e quarteirões adicionais.
const outerPlacements=[
 [-105,-108,17,16,18],[-145,-108,18,16,13],[-105,-145,16,18,15],[-145,-145,18,17,22],
 [105,-108,18,16,16],[145,-108,17,18,20],[105,-145,18,17,12],[145,-145,19,18,17],
 [-105,108,18,17,14],[-145,108,17,18,21],[-105,145,19,17,19],[-145,145,17,18,13],
 [105,108,17,18,22],[145,108,19,17,15],[105,145,18,17,16],[145,145,17,19,20]
];
outerPlacements.forEach((p,i)=>building(...p,placements.length+i));
for(const axis of [-80,80]){
 const vertical=new THREE.Mesh(new THREE.PlaneGeometry(14,360),asphaltMat);
 vertical.rotation.x=-Math.PI/2;vertical.position.set(axis,.018,0);vertical.receiveShadow=true;scene.add(vertical);
 const horizontal=new THREE.Mesh(new THREE.PlaneGeometry(360,14),asphaltMat);
 horizontal.rotation.x=-Math.PI/2;horizontal.position.set(0,.019,axis);horizontal.receiveShadow=true;scene.add(horizontal);
 for(let v=-172;v<=172;v+=12){
  const a=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.13),mat(0xb9ad83));a.rotation.x=-Math.PI/2;a.position.set(axis,.035,v);scene.add(a);
  const b=new THREE.Mesh(new THREE.PlaneGeometry(.13,2.8),mat(0xb9ad83));b.rotation.x=-Math.PI/2;b.position.set(v,.036,axis);scene.add(b);
 }
}
// Detalhes de rua: calçadas contínuas, faixas de pedestre, tampas, bueiros e rachaduras.
for(const z of [-88,88,-72,72]){
 const sidewalk=new THREE.Mesh(new THREE.BoxGeometry(360,.22,3.2),pavementMat);sidewalk.position.set(0,.11,z);sidewalk.receiveShadow=true;scene.add(sidewalk);
}
for(const x of [-10.7,10.7,-72,72]){
 const sidewalk=new THREE.Mesh(new THREE.BoxGeometry(3.2,.22,360),pavementMat);sidewalk.position.set(x,.11,0);sidewalk.receiveShadow=true;scene.add(sidewalk);
}
for(const z of [-10.5,10.5]) for(let k=-8;k<=8;k++){
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.72,.025,1.1),mat(0xd7d8d1));stripe.position.set(k*1.05,.045,z);scene.add(stripe);
}
for(let z=-164;z<=164;z+=24){
 const manhole=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.045,20),mat(0x414747));manhole.position.set(6,.055,z+5);scene.add(manhole);
 const inner=new THREE.Mesh(new THREE.CircleGeometry(.48,20),mat(0x292f31));inner.rotation.x=-Math.PI/2;inner.position.set(6,.081,z+5);scene.add(inner);
}
// Carros estacionados com carroceria, vidros, rodas, faróis e lanternas.
function parkedCar(x,z,color,rot=0){
 const g=new THREE.Group();g.position.set(x,.08,z);g.rotation.y=rot;
 const paint=new THREE.MeshStandardMaterial({color,metalness:.62,roughness:.28});
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.72,4.3),paint);body.position.y=.72;body.castShadow=true;g.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.72,.72,2.15),new THREE.MeshStandardMaterial({color:0x273943,metalness:.35,roughness:.18}));cabin.position.set(0,1.35,-.15);cabin.castShadow=true;g.add(cabin);
 for(const side of [-1,1]) for(const zz of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.22,16),mat(0x171a1c));wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.08,.42,zz);g.add(wheel);
 }
 for(const side of [-1,1]){
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(.38,.2,.06),new THREE.MeshStandardMaterial({color:0xf5e4b4,emissive:0x554020}));lamp.position.set(side*.68,.83,-2.18);g.add(lamp);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(.35,.22,.06),new THREE.MeshStandardMaterial({color:0xa32922,emissive:0x3a0805}));tail.position.set(side*.72,.8,2.18);g.add(tail);
 }
 scene.add(g);
}
parkedCar(-7,-24,0x344c5d,Math.PI/2);parkedCar(7,24,0x77736a,Math.PI/2);
parkedCar(-36,11,0x6d3029);parkedCar(36,-10,0x273b32);
// Árvores urbanas com troncos e copas em camadas.
function tree(x,z,scale=1){
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*scale,.27*scale,2.4*scale,8),mat(0x55402e));trunk.position.set(x,1.2*scale,z);trunk.castShadow=true;scene.add(trunk);
 for(let n=0;n<3;n++){
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((1.15-n*.12)*scale,1),new THREE.MeshStandardMaterial({color:[0x405b43,0x4e6848,0x354e3a][n],roughness:1}));crown.position.set(x+(n-1)*.2*scale,(2.7+n*.55)*scale,z+(n%2-.5)*.2*scale);crown.castShadow=true;scene.add(crown);
 }
}
for(const p of [[-15,-42],[15,-42],[-15,42],[15,42],[-42,-8],[42,8],[-70,0],[70,0],[-120,-70],[120,-70],[-120,70],[120,70],[-165,0],[165,0]])tree(p[0],p[1],.9);
function streetLight(x,z){
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6,8),mat(0x343a3c));pole.position.set(x,3,z);pole.castShadow=true;scene.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.12),mat(0x343a3c));arm.position.set(x+.65,5.8,z);scene.add(arm);
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.6,.18,.45),new THREE.MeshStandardMaterial({color:0xffedc4,emissive:0x8b6b32,emissiveIntensity:.45}));lamp.position.set(x+1.2,5.7,z);scene.add(lamp);
}
for(let z=-170;z<=170;z+=22){streetLight(-11,z);streetLight(11,z)}
// Cobertura de calçadas e elementos urbanos
for(let z=-170;z<=170;z+=12) for(const x of [-15,15]){
 const curb=new THREE.Mesh(new THREE.BoxGeometry(.35,.25,7),mat(0x969b98));curb.position.set(x,.12,z);scene.add(curb);
}
// Personagens humanos low-poly para treino de mira
const people=[];
const personMaterials={
 skin:mat(0xb98262),shirt:mat(0x344b55),pants:mat(0x252d32),
 vest:mat(0x4c5550),boots:mat(0x171b1d),police:mat(0x263b50),
 helmet:mat(0x202a31),band:mat(0xc5f36b)
};
function makePerson(x,z,index){
 const group=new THREE.Group();group.position.set(x,0,z);
 const uniform=index%2?personMaterials.police:personMaterials.shirt;
 const torso=new THREE.Mesh(new THREE.BoxGeometry(.58,.78,.32),uniform);torso.position.y=1.25;torso.castShadow=true;group.add(torso);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.62,.52,.35),index%2?personMaterials.helmet:personMaterials.vest);vest.position.set(0,1.3,0);group.add(vest);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),personMaterials.skin);head.position.y=1.83;head.castShadow=true;group.add(head);
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(.205,12,8,0,Math.PI*2,0,Math.PI/2),personMaterials.helmet);helmet.position.y=1.91;group.add(helmet);
 const legs=[];
 for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.22,.68,.25),personMaterials.pants);leg.position.set(side*.17,.55,0);leg.castShadow=true;group.add(leg);legs.push(leg);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.24,.16,.38),personMaterials.boots);boot.position.set(side*.17,.16,-.055);group.add(boot);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.19,.62,.2),uniform);arm.position.set(side*.39,1.27,0);arm.rotation.z=side*-.12;arm.castShadow=true;group.add(arm);
 }
 const badge=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,.025),personMaterials.band);badge.position.set(.18,1.48,.18);group.add(badge);
 scene.add(group);
 people.push({group,legs,phase:index*.8,hitboxes:[torso,head,vest]});
}
[[-7,-16],[7,-34],[-8,39],[8,58],[0,-70],[-15,12],[15,-4],[-2,73],[-112,-122],[118,-132],[-132,122],[132,132]].forEach((p,i)=>makePerson(p[0],p[1],i));
const gun=new THREE.Group();
const gunBody=new THREE.Mesh(new THREE.BoxGeometry(.18,.18,.7),mat(0x20272a));gun.add(gunBody);
const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.55,8),mat(0x111619));barrel.rotation.x=Math.PI/2;barrel.position.z=-.55;gun.add(barrel);
gun.position.set(.32,-.28,-.58);camera.add(gun);scene.add(camera);

const keys={};let locked=false,ammo=30,health=100,elapsed=120,lastShot=0;
const miniCanvas=document.querySelector('#minimap');
const miniCtx=miniCanvas.getContext('2d');
function drawMinimap(){
 const ctx=miniCtx,w=miniCanvas.width,h=miniCanvas.height,scale=w/360;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#343b3d';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#68716d';
 for(const b of buildings){
  const x=(b.x-b.w/2+180)*scale,y=(b.z-b.d/2+180)*scale;
  ctx.fillRect(x,y,b.w*scale,b.d*scale);
  ctx.strokeStyle='#a8ada5';ctx.lineWidth=.7;ctx.strokeRect(x,y,b.w*scale,b.d*scale);
 }
 ctx.strokeStyle='#b9ad83';ctx.lineWidth=1.2;
 for(const p of [-80,0,80]){
  const q=(p+180)*scale;ctx.beginPath();ctx.moveTo(q,0);ctx.lineTo(q,h);ctx.stroke();ctx.beginPath();ctx.moveTo(0,q);ctx.lineTo(w,q);ctx.stroke();
 }
 for(const p of people){const x=(p.group.position.x+180)*scale,y=(p.group.position.z+180)*scale;ctx.fillStyle='#e5b45b';ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();}
 const px=(camera.position.x+180)*scale,py=(camera.position.z+180)*scale;
 ctx.save();ctx.translate(px,py);ctx.rotate(-camera.rotation.y);
 ctx.fillStyle='#c5f36b';ctx.strokeStyle='#10170a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}

const start=document.querySelector('#start-screen'),toast=document.querySelector('#toast');
function notify(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove('show'),1900)}
document.querySelector('#start').addEventListener('click',()=>renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;start.style.display=locked?'none':'grid';});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'&&ammo<30){ammo=30;document.querySelector('#ammo').textContent=ammo+' / 90';notify('CARREGADOR RECARREGADO')}});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(!locked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x-=e.movementY*.0022;camera.rotation.x=Math.max(-1.48,Math.min(1.48,camera.rotation.x));});
document.addEventListener('mousedown',e=>{if(!locked||e.button!==0)return;const now=performance.now();if(now-lastShot<170)return;lastShot=now;if(ammo<=0){notify('SEM MUNIÇÃO · PRESSIONE R');return}ammo--;document.querySelector('#ammo').textContent=ammo+' / 90';const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(people.flatMap(p=>p.hitboxes),false)[0];if(hit){const person=people.find(p=>p.hitboxes.includes(hit.object));if(person){scene.remove(person.group);people.splice(people.indexOf(person),1);notify('ALVO NEUTRALIZADO')}}else notify('DISPARO');gun.position.z=-.48;setTimeout(()=>gun.position.z=-.58,65);});
const clock=new THREE.Clock();
function collides(pos){return buildings.some(b=>Math.abs(pos.x-b.x)<b.w/2+1.1&&Math.abs(pos.z-b.z)<b.d/2+1.1)}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 people.forEach(p=>{p.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(clock.elapsedTime*1.8+p.phase+i*Math.PI)*.025;});});
 if(locked){
  const speed=(keys.ShiftLeft||keys.ShiftRight?10:6)*dt;
  const forward=new THREE.Vector3(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));
  const right=new THREE.Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
  if(move.lengthSq()){move.normalize().multiplyScalar(speed);const next=camera.position.clone().add(move);if(!collides(next))camera.position.copy(next);else{const nx=camera.position.clone().add(new THREE.Vector3(move.x,0,0));const nz=camera.position.clone().add(new THREE.Vector3(0,0,move.z));if(!collides(nx))camera.position.x=nx.x;if(!collides(nz))camera.position.z=nz.z;}}
  camera.position.y=1.7;
  elapsed=Math.max(0,elapsed-dt);const mm=String(Math.floor(elapsed/60)).padStart(2,'0'),ss=String(Math.floor(elapsed%60)).padStart(2,'0');document.querySelector('#timer').textContent=mm+':'+ss;
  if(elapsed===0)document.querySelector('#status').textContent='TEMPO DE TREINO ENCERRADO';
 }
 drawMinimap();renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

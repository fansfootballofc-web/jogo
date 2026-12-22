import * as THREE from 'three';

const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8998a0);
scene.fog = new THREE.Fog(0x8998a0, 45, 190);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .1, 260);
camera.position.set(0, 1.7, 24);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce8f2, 0x343b3c, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 2.3);
sun.position.set(-35, 65, 30); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-90; sun.shadow.camera.right=90; sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
scene.add(sun);

const mat = (color, roughness=.9) => new THREE.MeshStandardMaterial({color,roughness});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat(0x555d5b));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(18,220),mat(0x252b30));
road.rotation.x=-Math.PI/2; road.position.y=.012; road.receiveShadow=true; scene.add(road);
const road2 = new THREE.Mesh(new THREE.PlaneGeometry(220,18),mat(0x252b30));
road2.rotation.x=-Math.PI/2; road2.position.y=.014; road2.receiveShadow=true; scene.add(road2);
for(let i=-100;i<=100;i+=8){
 const dash=new THREE.Mesh(new THREE.PlaneGeometry(3,.16),mat(0xc5b879));dash.rotation.x=-Math.PI/2;dash.position.set(0,.03,i);scene.add(dash);
 const dash2=new THREE.Mesh(new THREE.PlaneGeometry(.16,3),mat(0xc5b879));dash2.rotation.x=-Math.PI/2;dash2.position.set(i,.03,0);scene.add(dash2);
}
const buildingMats=[0x777c7b,0x9a8e7b,0x59666a,0x8a7770,0x777b88].map(c=>mat(c));
const buildings=[];
function building(x,z,w,d,h,index){
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[index%buildingMats.length]);
 body.position.set(x,h/2,z);body.castShadow=true;body.receiveShadow=true;scene.add(body);buildings.push({x,z,w,d});
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.28,d+.3),mat(0x343b40));roof.position.set(x,h+.12,z);roof.castShadow=true;scene.add(roof);
 for(let y=2.2;y<h-1;y+=2.8) for(let side=-1;side<=1;side+=2){
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.05,.07),new THREE.MeshStandardMaterial({color:0x263b48,metalness:.25,roughness:.3}));
  win.position.set(x+side*(w/2+.04),y,z+d/2+.04);scene.add(win);
 }
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.3,.12),mat(0x292d2e));door.position.set(x,h>5?1.15:1.1,z+d/2+.09);scene.add(door);
 // Molduras, peitoris e janelas também na fachada frontal
 for(let y=2.2;y<h-1;y+=2.8) for(let col=-1;col<=1;col++){
  const wx=x+col*Math.min(3,w/4);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.05,.09),new THREE.MeshStandardMaterial({color:0x385464,metalness:.18,roughness:.24}));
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
function streetLight(x,z){
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6,8),mat(0x343a3c));pole.position.set(x,3,z);pole.castShadow=true;scene.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.12),mat(0x343a3c));arm.position.set(x+.65,5.8,z);scene.add(arm);
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.6,.18,.45),mat(0xc8d0c7));lamp.position.set(x+1.2,5.7,z);scene.add(lamp);
}
for(let z=-90;z<=90;z+=22){streetLight(-11,z);streetLight(11,z)}
// Cobertura de calçadas e elementos urbanos
for(let z=-90;z<=90;z+=12) for(const x of [-15,15]){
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
[[-7,-16],[7,-34],[-8,39],[8,58],[0,-70],[-15,12],[15,-4],[-2,73]].forEach((p,i)=>makePerson(p[0],p[1],i));
const gun=new THREE.Group();
const gunBody=new THREE.Mesh(new THREE.BoxGeometry(.18,.18,.7),mat(0x20272a));gun.add(gunBody);
const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.55,8),mat(0x111619));barrel.rotation.x=Math.PI/2;barrel.position.z=-.55;gun.add(barrel);
gun.position.set(.32,-.28,-.58);camera.add(gun);scene.add(camera);

const keys={};let locked=false,ammo=30,health=100,elapsed=120,lastShot=0;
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
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

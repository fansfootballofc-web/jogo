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
const targetMat=mat(0x9d302b);
const targets=[];
for(const [x,z] of [[-7,-16],[7,-34],[-8,39],[8,58],[0,-70]]){
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,1.5,8),mat(0x33383a));post.position.set(x,.75,z);scene.add(post);
 const target=new THREE.Mesh(new THREE.BoxGeometry(.85,1.1,.16),targetMat);target.position.set(x,1.65,z);target.castShadow=true;scene.add(target);targets.push(target);
}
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
document.addEventListener('mousedown',e=>{if(!locked||e.button!==0)return;const now=performance.now();if(now-lastShot<170)return;lastShot=now;if(ammo<=0){notify('SEM MUNIÇÃO · PRESSIONE R');return}ammo--;document.querySelector('#ammo').textContent=ammo+' / 90';const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(targets)[0];if(hit){scene.remove(hit.object);targets.splice(targets.indexOf(hit.object),1);notify('ALVO NEUTRALIZADO')}else notify('DISPARO');gun.position.z=-.48;setTimeout(()=>gun.position.z=-.58,65);});
const clock=new THREE.Clock();
function collides(pos){return buildings.some(b=>Math.abs(pos.x-b.x)<b.w/2+1.1&&Math.abs(pos.z-b.z)<b.d/2+1.1)}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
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

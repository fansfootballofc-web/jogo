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
/* Six detailed tactical operators */
const operatorRoster=[{name:'VARGAS',role:'ASSALTO',primary:0x394b45,secondary:0x202b2a,accent:0xc5a66a,gear:'rifle'},{name:'MAYA',role:'MÉDICA',primary:0x53665b,secondary:0x273b36,accent:0xd6ddd0,gear:'medic'},{name:'GHOST',role:'RECONHECIMENTO',primary:0x4b555e,secondary:0x242c33,accent:0x8aa3a1,gear:'recon'},{name:'ROCHA',role:'ENGENHEIRO',primary:0x665b49,secondary:0x292d2b,accent:0xd0a65c,gear:'tech'},{name:'NOVA',role:'CONTENÇÃO',primary:0x354b61,secondary:0x1e2934,accent:0x9bb7c5,gear:'shield'},{name:'ATLAS',role:'BREACHER',primary:0x5b5147,secondary:0x252729,accent:0xb6a17a,gear:'heavy'}];
const operatorModels=[];
function createOperator(def,x,z,index){
 const group=new THREE.Group();group.position.set(x,0,z);
 const fabric=new THREE.MeshStandardMaterial({color:def.primary,roughness:.88}),dark=new THREE.MeshStandardMaterial({color:def.secondary,roughness:.82}),armor=new THREE.MeshStandardMaterial({color:0x30383a,metalness:.24,roughness:.62}),accent=new THREE.MeshStandardMaterial({color:def.accent,metalness:.18,roughness:.55}),skin=new THREE.MeshStandardMaterial({color:index===1?0x9b694f:0xb98262,roughness:.9}),glass=new THREE.MeshStandardMaterial({color:0x182a32,metalness:.35,roughness:.2});
 function part(geo,material,xp,yp,zp,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,material);m.position.set(xp,yp,zp);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 for(const side of [-1,1]){part(new THREE.BoxGeometry(.25,.72,.29),dark,side*.19,.56,0);part(new THREE.BoxGeometry(.29,.18,.4),armor,side*.19,.16,-.055);part(new THREE.BoxGeometry(.29,.22,.13),accent,side*.19,.68,.16);part(new THREE.BoxGeometry(.31,.28,.34),armor,side*.19,.91,0);part(new THREE.BoxGeometry(.12,.3,.3),fabric,side*.19,1.13,0);}
 part(new THREE.BoxGeometry(.72,.78,.37),fabric,0,1.43,0);part(new THREE.BoxGeometry(.78,.57,.42),armor,0,1.48,-.015);part(new THREE.BoxGeometry(.46,.48,.045),dark,0,1.5,.225);
 for(let row=0;row<2;row++)for(let col=-1;col<=1;col++)part(new THREE.BoxGeometry(.17,.16,.09),accent,col*.22,1.27+row*.2,.255);
 part(new THREE.BoxGeometry(.19,.2,.1),accent,-.29,1.53,.02);
 for(const side of [-1,1]){part(new THREE.SphereGeometry(.2,10,8),armor,side*.48,1.76,0,1,.78,1);const arm=part(new THREE.CylinderGeometry(.105,.14,.58,9),fabric,side*.49,1.38,0);arm.rotation.z=side*-.12;part(new THREE.BoxGeometry(.2,.2,.22),dark,side*.5,1.08,-.015);part(new THREE.BoxGeometry(.22,.12,.24),accent,side*.49,1.79,.015);}
 part(new THREE.CylinderGeometry(.105,.12,.16,10),skin,0,1.89,0);part(new THREE.SphereGeometry(.205,14,12),skin,0,2.12,0,1,.98,.9);part(new THREE.SphereGeometry(.235,14,9,0,Math.PI*2,0,Math.PI/2),dark,0,2.22,0,1.08,.78,1.05);part(new THREE.BoxGeometry(.32,.075,.12),accent,0,2.27,.16);part(new THREE.BoxGeometry(.32,.095,.12),glass,0,2.12,.177,1,.72,1);
 for(const side of [-1,1]){part(new THREE.CylinderGeometry(.065,.065,.09,10),armor,side*.205,2.1,0).rotation.z=Math.PI/2;part(new THREE.BoxGeometry(.09,.18,.08),dark,side*.21,1.98,0);}
 part(new THREE.BoxGeometry(.48,.62,.22),dark,0,1.48,-.29);part(new THREE.BoxGeometry(.16,.3,.12),accent,.22,1.53,-.31);part(new THREE.CylinderGeometry(.025,.025,.55,6),armor,-.3,1.85,-.28);
 if(def.gear==='medic'){part(new THREE.BoxGeometry(.22,.22,.035),new THREE.MeshStandardMaterial({color:0xe7e9df}),-.01,1.5,.28);part(new THREE.BoxGeometry(.055,.16,.04),new THREE.MeshStandardMaterial({color:0xb83b35}),-.01,1.5,.31);part(new THREE.BoxGeometry(.16,.055,.04),new THREE.MeshStandardMaterial({color:0xb83b35}),-.01,1.5,.31);part(new THREE.BoxGeometry(.28,.35,.2),new THREE.MeshStandardMaterial({color:0xb9c8bd}),-.43,1.25,-.05);}else if(def.gear==='recon'){part(new THREE.CylinderGeometry(.035,.035,.75,8),armor,.39,1.35,-.12);part(new THREE.BoxGeometry(.22,.12,.16),glass,.39,1.68,.02);}else if(def.gear==='tech'){part(new THREE.BoxGeometry(.27,.28,.2),accent,.42,1.35,-.08);part(new THREE.CylinderGeometry(.08,.08,.12,12),armor,.42,1.52,.02);}else if(def.gear==='shield'){part(new THREE.BoxGeometry(.2,.52,.1),new THREE.MeshStandardMaterial({color:0x263f50,metalness:.45,roughness:.3}),-.48,1.35,.18);part(new THREE.BoxGeometry(.1,.35,.04),accent,-.48,1.35,.24);}else if(def.gear==='heavy'){part(new THREE.BoxGeometry(.82,.22,.48),dark,0,1.94,-.04);part(new THREE.BoxGeometry(.35,.24,.24),accent,.43,1.3,-.1);}else{part(new THREE.BoxGeometry(.42,.1,.12),accent,.28,1.7,-.02);}
 const weapon=part(new THREE.BoxGeometry(.12,.12,.78),dark,.34,1.22,.22);weapon.rotation.x=-.2;weapon.rotation.z=-.18;part(new THREE.CylinderGeometry(.025,.025,.32,8),armor,.34,1.23,.62).rotation.x=Math.PI/2;
 part(new THREE.CylinderGeometry(.48,.52,.045,20),new THREE.MeshStandardMaterial({color:0x151b1d,roughness:1}),0,.025,0);
 group.rotation.y=Math.PI+index*.16;scene.add(group);operatorModels.push({group,def});
}
[[-4,-7],[4,-7],[-7,7],[7,7],[-12,-1],[12,1]].forEach((p,i)=>createOperator(operatorRoster[i],p[0],p[1],i));

// Arma em primeira pessoa: modelo visual separado da geometria dos operadores.
const gun=new THREE.Group();gun.position.set(.32,-.28,-.58);camera.add(gun);
const weaponTypes={
 pistol:{name:'PISTOLA',mag:15,reserve:60,damage:34,rate:260,kind:'pistol'},
 rifle:{name:'FUZIL',mag:30,reserve:90,damage:28,rate:125,kind:'rifle'},
 smg:{name:'SUBMETRALHADORA',mag:35,reserve:105,damage:21,rate:85,kind:'smg'},
 shotgun:{name:'ESCOPETA',mag:8,reserve:32,damage:14,rate:650,kind:'shotgun'},
 sniper:{name:'PRECISÃO',mag:5,reserve:20,damage:100,rate:900,kind:'sniper'}
};
let currentWeapon='pistol',ammo=15,reserveAmmo=60;
function buildWeaponModel(group,type,color=0x30383c){
 while(group.children.length){const child=group.children.pop();child.geometry?.dispose?.();}
 const dark=mat(color,.48),metal=mat(0x171d20,.34),accent=mat(0x59645f,.55);
 const part=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o;};
 const def=weaponTypes[type];
 if(type==='pistol'){
  part(new THREE.BoxGeometry(.15,.17,.43),dark,0,0,0);
  part(new THREE.BoxGeometry(.11,.27,.14),accent,0,-.19,.08);
  part(new THREE.CylinderGeometry(.025,.025,.28,8),metal,0,.015,-.31).rotation.x=Math.PI/2;
 }else if(type==='shotgun'){
  part(new THREE.BoxGeometry(.17,.16,.85),dark,0,0,0);
  part(new THREE.CylinderGeometry(.035,.035,.82,10),metal,0,.045,-.55).rotation.x=Math.PI/2;
  part(new THREE.BoxGeometry(.18,.14,.3),accent,0,-.12,.42);
 }else{
  const length=type==='sniper'?1.12:.78;
  part(new THREE.BoxGeometry(.18,.17,length),dark,0,0,0);
  part(new THREE.CylinderGeometry(.035,.035,type==='sniper'?.72:.48,10),metal,0,.025,-length*.68).rotation.x=Math.PI/2;
  part(new THREE.BoxGeometry(.12,.28,.2),accent,0,-.19,.13);
  part(new THREE.BoxGeometry(type==='sniper'?.28:.22,.12,.18),metal,0,.15,-.05);
  if(type==='sniper')part(new THREE.CylinderGeometry(.065,.065,.28,10),accent,0,.14,-.04).rotation.x=Math.PI/2;
 }
 group.userData.weaponType=type;group.userData.skinColor=color;
}
buildWeaponModel(gun,currentWeapon);
const arms=new THREE.Group();camera.add(arms);
const sleeveMat=mat(0x303b37,.92),gloveMat=mat(0x202725,.85);
for(const side of [-1,1]){
 const forearm=new THREE.Mesh(new THREE.BoxGeometry(.17,.19,.52),sleeveMat);
 forearm.position.set(.32+side*.17,-.48,-.34);forearm.rotation.x=-.18;forearm.rotation.z=side*.16;arms.add(forearm);
 const glove=new THREE.Mesh(new THREE.BoxGeometry(.16,.13,.18),gloveMat);
 glove.position.set(.32+side*.12,-.39,-.55);arms.add(glove);
}
scene.add(camera);
function updateAmmoHud(){const d=weaponTypes[currentWeapon];document.querySelector('#ammo').textContent=ammo+' / '+reserveAmmo;let label=document.querySelector('#weapon-name');if(!label){label=document.createElement('div');label.id='weapon-name';label.style.cssText='position:fixed;right:24px;bottom:68px;color:#c5f36b;font:800 13px sans-serif;letter-spacing:1.5px;text-shadow:0 2px 5px #000;z-index:8';root.appendChild(label);}label.textContent=d.name;}
const pickupHint=document.createElement('div');pickupHint.id='pickup-hint';pickupHint.style.cssText='position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:10px 16px;background:#101a1ddd;border:1px solid #c5f36b;color:#fff;font:700 13px sans-serif;letter-spacing:1px;display:none;z-index:12;pointer-events:none';root.appendChild(pickupHint);
const worldPickups=[];
function createWorldWeapon(type,x,z){
 const g=new THREE.Group();g.position.set(x,.34,z);g.rotation.x=-Math.PI/2;g.rotation.z=Math.PI/2;
 buildWeaponModel(g,type);g.scale.setScalar(1.05);scene.add(g);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.035,6,24),new THREE.MeshBasicMaterial({color:0xc5f36b}));ring.rotation.x=Math.PI/2;ring.position.y=-.25;g.add(ring);
 worldPickups.push({group:g,type,ring});
}
createWorldWeapon('rifle',-3,18);createWorldWeapon('smg',4,17);createWorldWeapon('shotgun',-5,30);createWorldWeapon('sniper',6,31);
function nearestPickup(){
 let best=null,dist=2.8;
 for(const p of worldPickups){const d=Math.hypot(camera.position.x-p.group.position.x,camera.position.z-p.group.position.z);if(d<dist){dist=d;best=p;}}
 return best;
}
function pickupWeapon(){
 const p=nearestPickup();if(!p){notify('NENHUMA ARMA AO ALCANCE');return;}
 const old=currentWeapon;currentWeapon=p.type;ammo=weaponTypes[currentWeapon].mag;reserveAmmo=weaponTypes[currentWeapon].reserve;
 scene.remove(p.group);worldPickups.splice(worldPickups.indexOf(p),1);
 buildWeaponModel(gun,currentWeapon,inventoryWeaponSkinColor());updateAmmoHud();
 // A arma anterior fica no chão para permitir troca física.
 if(old!==currentWeapon)createWorldWeapon(old,camera.position.x-Math.sin(camera.rotation.y)*1.5,camera.position.z-Math.cos(camera.rotation.y)*1.5);
 notify('ARMA RECOLHIDA · '+weaponTypes[currentWeapon].name);
}
function inventoryWeaponSkinColor(){const skin=typeof cosmeticCatalog!=='undefined'?cosmeticCatalog.find(s=>s.id===inventory?.equipped?.weapon):null;return skin?.color||0x30383c;}
const keys={};let locked=false,health=100,elapsed=120,lastShot=0;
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

let selectedOperator=0;const operatorCards=[...document.querySelectorAll('.operator-card')];const operatorDescriptions=[['VARGAS · ASSALTO','Operador de entrada com colete modular e equipamento de combate.'],['MAYA · MÉDICA','Especialista de suporte com bolsa médica e identificação de socorro.'],['GHOST · RECONHECIMENTO','Observador equipado para reconhecimento e vigilância de longa distância.'],['ROCHA · ENGENHEIRO','Especialista técnico com ferramentas e dispositivos de campo.'],['NOVA · CONTENÇÃO','Operadora de resposta especial com proteção e equipamento de controle.'],['ATLAS · BREACHER','Especialista de entrada pesada com proteção reforçada.']];operatorCards.forEach(card=>card.addEventListener('click',()=>{selectedOperator=Number(card.dataset.operator);operatorCards.forEach((c,i)=>c.classList.toggle('active',i===selectedOperator));const d=operatorDescriptions[selectedOperator];document.querySelector('#operator-detail').innerHTML='<b>'+d[0]+'</b><span>'+d[1]+'</span>';notify('OPERADOR SELECIONADO · '+operatorRoster[selectedOperator].name);}));
const start=document.querySelector('#start-screen'),toast=document.querySelector('#toast');
function notify(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove('show'),1900)}
document.querySelector('#start').addEventListener('click',()=>renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;start.style.display=locked?'none':'grid';});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyE'&&locked)pickupWeapon();
 if(e.code==='KeyR'&&ammo<weaponTypes[currentWeapon].mag){const need=weaponTypes[currentWeapon].mag-ammo,take=Math.min(need,reserveAmmo);ammo+=take;reserveAmmo-=take;updateAmmoHud();notify(take?'RECARREGANDO':'SEM RESERVA');}
});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(!locked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x-=e.movementY*.0022;camera.rotation.x=Math.max(-1.48,Math.min(1.48,camera.rotation.x));});
document.addEventListener('mousedown',e=>{if(!locked||e.button!==0)return;const now=performance.now(),def=weaponTypes[currentWeapon];if(now-lastShot<def.rate)return;lastShot=now;if(ammo<=0){notify('SEM MUNIÇÃO · PRESSIONE R');return}ammo--;updateAmmoHud();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(people.flatMap(p=>p.hitboxes),false)[0];if(hit){const person=people.find(p=>p.hitboxes.includes(hit.object));if(person){scene.remove(person.group);people.splice(people.indexOf(person),1);notify('ALVO NEUTRALIZADO · '+def.name)}}else notify('DISPARO');gun.position.z=-.48;setTimeout(()=>gun.position.z=-.58,65);});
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
 const nearby=locked?nearestPickup():null;pickupHint.style.display=nearby?'block':'none';if(nearby)pickupHint.textContent='[ E ] PEGAR '+weaponTypes[nearby.type].name;
 worldPickups.forEach((p,i)=>{p.group.position.y=.34+Math.sin(clock.elapsedTime*2+i)*.08;p.group.rotation.y=Math.sin(clock.elapsedTime*.7+i)*.12;});
 drawMinimap();renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

/* Sistema local de skins, inventário persistente e caixas cosméticas */
const cosmeticCatalog=[
 {id:'op_urban',name:'Urbano Grafite',kind:'operator',rarity:'COMUM',color:0x58615e,desc:'Camuflagem urbana cinza.'},
 {id:'op_woodland',name:'Mata Fechada',kind:'operator',rarity:'RARO',color:0x526b45,desc:'Tons verdes para ambientes externos.'},
 {id:'op_desert',name:'Areia Tática',kind:'operator',rarity:'ÉPICO',color:0xb69a68,desc:'Acabamento desértico.'},
 {id:'op_arctic',name:'Frente Ártica',kind:'operator',rarity:'LENDÁRIO',color:0xa9c2c5,desc:'Visual claro de edição especial.'},
 {id:'wp_black',name:'Carbono',kind:'weapon',rarity:'COMUM',color:0x30383c,desc:'Acabamento preto fosco.'},
 {id:'wp_copper',name:'Cobre Escovado',kind:'weapon',rarity:'RARO',color:0x986345,desc:'Metal acobreado.'},
 {id:'wp_neon',name:'Pulso Elétrico',kind:'weapon',rarity:'ÉPICO',color:0x397d79,desc:'Detalhes verde-azulados.'},
 {id:'wp_gold',name:'Ouro de Operação',kind:'weapon',rarity:'LENDÁRIO',color:0xb99b45,desc:'Acabamento dourado.'}
];
const defaultInventory={owned:['op_urban','wp_black'],equipped:{operator:'op_urban',weapon:'wp_black'},crates:1};
let inventory;try{inventory=JSON.parse(localStorage.getItem('lastblock_inventory'))||defaultInventory;}catch{inventory={...defaultInventory,owned:[...defaultInventory.owned],equipped:{...defaultInventory.equipped}};}
function saveInventory(){localStorage.setItem('lastblock_inventory',JSON.stringify(inventory));document.querySelector('#crate-count').textContent=inventory.crates;}
let arsenalTab='operator',highlightedSkin=null;
const arsenalContent=document.querySelector('#arsenal-content'),crateContent=document.querySelector('#crate-content');
function applyCosmetics(){
 const opSkin=cosmeticCatalog.find(s=>s.id===inventory.equipped.operator);
 const wpSkin=cosmeticCatalog.find(s=>s.id===inventory.equipped.weapon);
 const selectedModel=operatorModels[selectedOperator];
 if(selectedModel&&opSkin){selectedModel.group.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){const n=o.material.clone();if(o.position.y>1.05&&o.position.y<1.85)n.color.setHex(opSkin.color);o.material=n;}});}
 if(wpSkin){gun.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.setHex(wpSkin.color);}});}
}
function renderArsenal(){
 const owned=cosmeticCatalog.filter(s=>s.kind===arsenalTab&&inventory.owned.includes(s.id));
 const equipped=inventory.equipped[arsenalTab];
 if(!highlightedSkin||!owned.some(s=>s.id===highlightedSkin))highlightedSkin=equipped;
 const current=cosmeticCatalog.find(s=>s.id===highlightedSkin)||owned[0];
 const figure=document.querySelector('#skin-preview-figure');figure.classList.toggle('weapon-preview',arsenalTab==='weapon');
 figure.style.background=current?(arsenalTab==='weapon'?'linear-gradient(90deg,#252a2c,'+new THREE.Color(current.color).getStyle()+',#252a2c)':new THREE.Color(current.color).getStyle()):'#30383a';
 document.querySelector('#skin-preview-name').textContent=current?current.name:'SEM SKIN';
 document.querySelector('#skin-preview-desc').textContent=current?current.rarity+' · '+current.desc:'Abra caixas para obter itens.';
 document.querySelector('#skin-list').innerHTML=owned.map(s=>'<button class="skin-item '+(s.id===highlightedSkin?'selected':'')+'" data-skin="'+s.id+'">'+s.name+'<small>'+s.rarity+(s.id===equipped?' · EQUIPADA':'')+'</small></button>').join('')||'<small>Nenhuma skin nesta categoria.</small>';
 document.querySelectorAll('.skin-item').forEach(b=>b.addEventListener('click',()=>{highlightedSkin=b.dataset.skin;renderArsenal();}));
 document.querySelector('#equip-skin').textContent=highlightedSkin===equipped?'SKIN JÁ EQUIPADA':'EQUIPAR SKIN';
}
document.querySelectorAll('.arsenal-tab').forEach(b=>b.addEventListener('click',()=>{arsenalTab=b.dataset.tab;document.querySelectorAll('.arsenal-tab').forEach(x=>x.classList.toggle('active',x===b));const crates=arsenalTab==='crates';arsenalContent.hidden=crates;crateContent.hidden=!crates;if(!crates)renderArsenal();}));
document.querySelector('#equip-skin').addEventListener('click',()=>{if(!highlightedSkin)return;inventory.equipped[arsenalTab]=highlightedSkin;saveInventory();applyCosmetics();renderArsenal();notify('SKIN EQUIPADA');});
document.querySelector('#open-crate').addEventListener('click',()=>{if(inventory.crates<=0){document.querySelector('#crate-result').textContent='Você não tem caixas disponíveis.';return;}inventory.crates--;const pool=cosmeticCatalog.filter(s=>!inventory.owned.includes(s.id));const item=(pool.length?pool:cosmeticCatalog)[Math.floor(Math.random()*(pool.length?pool.length:cosmeticCatalog.length))];if(!inventory.owned.includes(item.id)){inventory.owned.push(item.id);document.querySelector('#crate-result').textContent='ITEM RECEBIDO: '+item.name+' · '+item.rarity;}else{document.querySelector('#crate-result').textContent='REPETIDA: '+item.name+' · convertida em crédito demonstrativo.';}saveInventory();});
saveInventory();renderArsenal();updateAmmoHud();

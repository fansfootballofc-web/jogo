let THREE;
const importWithTimeout=(url,ms)=>Promise.race([
 import(url),
 new Promise((_,reject)=>setTimeout(()=>reject(new Error('Tempo esgotado ao baixar '+url)),ms))
]);
try {
 THREE = await importWithTimeout('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',8000);
} catch (primaryError) {
 console.warn('CDN principal indisponível; tentando servidor alternativo.',primaryError);
 try {
  THREE = await importWithTimeout('https://unpkg.com/three@0.160.0/build/three.module.js',12000);
 } catch (fallbackError) {
  window.__LAST_BLOCK_BOOT_ERROR__='Não foi possível baixar Three.js. Principal: '+(primaryError.message||primaryError)+' | Alternativo: '+(fallbackError.message||fallbackError);
  throw fallbackError;
 }
}
const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x293d50);
scene.fog = new THREE.FogExp2(0x89959a, 0.00185);
const skyGeometry=new THREE.SphereGeometry(520,32,20);
const skyPositions=skyGeometry.attributes.position,skyColors=[];
for(let i=0;i<skyPositions.count;i++){const h=THREE.MathUtils.clamp((skyPositions.getY(i)/520+1)*.5,0,1);const c=new THREE.Color(0x899a9d).lerp(new THREE.Color(0x293d50),Math.pow(h,.72));skyColors.push(c.r,c.g,c.b);}
skyGeometry.setAttribute('color',new THREE.Float32BufferAttribute(skyColors,3));
const sky=new THREE.Mesh(skyGeometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false}));scene.add(sky);
const camera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, .08, 620);
camera.position.set(0, 1.7, 24);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.info.autoReset = true;
renderer.domElement.id='game-canvas';
root.prepend(renderer.domElement);

// Iluminação cinematográfica tática: luz solar quente, preenchimento frio e sombras suaves.
scene.add(new THREE.HemisphereLight(0xdce8f2, 0x30383b, 1.15));
scene.add(new THREE.AmbientLight(0x87949a, .28));
const sun = new THREE.DirectionalLight(0xffe4c2, 2.9);
sun.position.set(-35, 65, 30); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-190; sun.shadow.camera.right=190; sun.shadow.camera.top=190; sun.shadow.camera.bottom=-190;
sun.shadow.bias=-0.00018; sun.shadow.normalBias=0.025;
scene.add(sun);
const coolFill = new THREE.DirectionalLight(0x9ebbd0, .42);
coolFill.position.set(38, 24, -42); scene.add(coolFill);

// Iluminação baseada em imagem procedural (IBL): reflexos suaves em metal, vidro,
// polímero e pintura, sem baixar arquivos externos nem depender de HDR remoto.
const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
const envCtx=envCanvas.getContext('2d');
const envGradient=envCtx.createLinearGradient(0,0,0,512);
envGradient.addColorStop(0,'#344d63');envGradient.addColorStop(.42,'#9aabb0');
envGradient.addColorStop(.68,'#d0c7b1');envGradient.addColorStop(1,'#4c5554');
envCtx.fillStyle=envGradient;envCtx.fillRect(0,0,1024,512);
for(let i=0;i<95;i++){
 const x=Math.random()*1024,y=70+Math.random()*205,rx=18+Math.random()*70,ry=5+Math.random()*19;
 const cloud=envCtx.createRadialGradient(x,y,1,x,y,rx);
 cloud.addColorStop(0,'rgba(238,241,232,.22)');cloud.addColorStop(1,'rgba(238,241,232,0)');
 envCtx.fillStyle=cloud;envCtx.save();envCtx.translate(x,y);envCtx.scale(1,ry/rx);envCtx.beginPath();envCtx.arc(0,0,rx,0,Math.PI*2);envCtx.fill();envCtx.restore();
}
const envTexture=new THREE.CanvasTexture(envCanvas);
envTexture.mapping=THREE.EquirectangularReflectionMapping;
envTexture.colorSpace=THREE.SRGBColorSpace;
scene.environment=envTexture;

// Nuvens altas e leves para dar escala e profundidade ao horizonte da cidade.
const cloudMaterial=new THREE.MeshStandardMaterial({color:0xd6ddda,roughness:1,metalness:0,transparent:true,opacity:.16,depthWrite:false});
for(let i=0;i<13;i++){
 const cloud=new THREE.Group();
 const cx=(Math.random()-.5)*330,cz=(Math.random()-.5)*330,cy=68+Math.random()*32;
 for(let j=0;j<4;j++){
  const puff=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),cloudMaterial);
  puff.position.set((j-1.5)*5,Math.random()*1.8,(Math.random()-.5)*5);
  puff.scale.set(5+Math.random()*5,1.1+Math.random()*1.1,2.8+Math.random()*2.4);
  cloud.add(puff);
 }
 cloud.position.set(cx,cy,cz);scene.add(cloud);
}

const graphicsDefaults={resolution:'1280x960',mode:'stretched',shadows:'high',textures:'high',lighting:'high',effects:'medium',renderScale:'0.9'};
let graphicsSettings={...graphicsDefaults};
try{graphicsSettings={...graphicsDefaults,...JSON.parse(localStorage.getItem('lastblock_graphics')||'{}')};}catch{}
const graphicsIds=['resolution','mode','shadows','textures','lighting','effects','renderScale'];
const graphicsControls=Object.fromEntries(graphicsIds.map(id=>[id,document.querySelector('#graphics-'+id)]));
const graphicsInfo=document.querySelector('#graphics-info');
const graphicsPanel=document.querySelector('#graphics-panel');
function applyGraphicsSettings(save=true){
 const parts=String(graphicsSettings.resolution||'1280x960').split('x').map(Number);
 const width=parts[0]||1280,height=parts[1]||960,mode=graphicsSettings.mode||'stretched';
 const scale=THREE.MathUtils.clamp(Number(graphicsSettings.renderScale)||1,.65,1.25);
 renderer.setPixelRatio(Math.min((window.devicePixelRatio||1)*scale,1.75));
 renderer.setSize(width,height,false);
 const canvas=renderer.domElement;
 canvas.style.position='fixed';canvas.style.zIndex='0';canvas.style.display='block';
 if(mode==='stretched'){canvas.style.width='100vw';canvas.style.height='100vh';canvas.style.left='0';canvas.style.top='0';}
 else{
  const fitRatio=mode==='bars'?4/3:16/9;let cssWidth=innerWidth,cssHeight=cssWidth/fitRatio;
  if(cssHeight>innerHeight){cssHeight=innerHeight;cssWidth=cssHeight*fitRatio;}
  canvas.style.width=cssWidth+'px';canvas.style.height=cssHeight+'px';
  canvas.style.left=((innerWidth-cssWidth)/2)+'px';canvas.style.top=((innerHeight-cssHeight)/2)+'px';
 }
 camera.aspect=width/height;camera.updateProjectionMatrix();
 const shadow=graphicsSettings.shadows||'high';
 renderer.shadowMap.enabled=shadow!=='off';sun.castShadow=shadow!=='off';
 if(shadow!=='off'){
  const size=shadow==='low'?512:shadow==='medium'?1024:2048;
  if(sun.shadow.mapSize.width!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);}
  sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
 }
 const textureLevel=graphicsSettings.textures||'high';
 const anisotropy=textureLevel==='low'?1:textureLevel==='medium'?4:Math.min(12,renderer.capabilities.getMaxAnisotropy());
 scene.traverse(obj=>{
  if(!obj.isMesh||!obj.material)return;
  const materials=Array.isArray(obj.material)?obj.material:[obj.material];
  materials.forEach(material=>{
   ['map','normalMap','bumpMap','roughnessMap','metalnessMap','aoMap'].forEach(key=>{
    const texture=material[key];if(texture&&texture.isTexture)texture.anisotropy=anisotropy;
   });
   if(material.bumpMap)material.bumpScale=textureLevel==='low'?.025:textureLevel==='medium'?.05:.075;
  });
 });
 const light=graphicsSettings.lighting||'high';
 const lightFactor=light==='low'?.78:light==='medium'?1:1.18;
 sun.intensity=2.9*lightFactor;coolFill.intensity=.42*lightFactor;
 scene.children.filter(o=>o.isHemisphereLight).forEach(o=>o.intensity=1.15*lightFactor);
 scene.children.filter(o=>o.isAmbientLight).forEach(o=>o.intensity=.28*lightFactor);
 const effects=graphicsSettings.effects||'medium';
 renderer.toneMapping=effects==='low'?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=effects==='low'?1:effects==='high'?1.16:1.1;
 if(scene.fog&&scene.fog.isFogExp2)scene.fog.density=effects==='low'?.00135:effects==='high'?.0019:.00165;
 graphicsIds.forEach(id=>{if(graphicsControls[id])graphicsControls[id].value=String(graphicsSettings[id]);});
 const pixels=Math.round(width*height*scale*scale);
 if(graphicsInfo)graphicsInfo.textContent=width+' × '+height+' · escala '+Math.round(scale*100)+'% · '+(pixels/1000000).toFixed(2).replace('.',',')+' MP renderizados';
 if(save){try{localStorage.setItem('lastblock_graphics',JSON.stringify(graphicsSettings));}catch{}}
}
const graphicsOpen=document.querySelector('#graphics-open');
graphicsOpen?.addEventListener('click',()=>{graphicsPanel.hidden=false;});
document.querySelector('#graphics-close')?.addEventListener('click',()=>{graphicsPanel.hidden=true;});
graphicsIds.forEach(id=>graphicsControls[id]?.addEventListener('change',e=>{
 graphicsSettings[id]=e.target.value;
 if(id==='resolution'&&e.target.value==='1920x1080'&&graphicsSettings.mode!=='widescreen')graphicsSettings.mode='widescreen';
 if(id==='mode'&&e.target.value==='widescreen')graphicsSettings.resolution='1920x1080';
 applyGraphicsSettings();
}));
document.querySelector('#graphics-reset')?.addEventListener('click',()=>{graphicsSettings={...graphicsDefaults};applyGraphicsSettings();});
document.querySelector('#graphics-auto')?.addEventListener('click',()=>{
 graphicsSettings={...graphicsDefaults,shadows:'medium',textures:'medium',lighting:'medium',effects:'medium',renderScale:'0.8'};
 applyGraphicsSettings();
});
document.querySelector('#graphics-ultra')?.addEventListener('click',()=>{
 graphicsSettings={...graphicsDefaults,resolution:'1920x1080',mode:'widescreen',shadows:'high',textures:'high',lighting:'high',effects:'high',renderScale:'1.15'};
 applyGraphicsSettings();notify('PRESET ULTRA ATIVADO · OBSERVE O FPS');
});
applyGraphicsSettings(false);


const mat = (color, roughness=.9) => new THREE.MeshStandardMaterial({color,roughness});
// Texturas procedurais geradas no navegador: concreto, asfalto e calçada com relevo sutil.
function noiseTexture(base, speckle, density=180){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
 // Grãos em várias escalas, manchas de desgaste e riscos finos de superfície.
 for(let i=0;i<density*18;i++){
  const x=Math.random()*512,y=Math.random()*512,r=Math.random()*2.1+.2;
  ctx.globalAlpha=Math.random()*.2;ctx.fillStyle=speckle;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<Math.max(24,density/2);i++){
  const x=Math.random()*512,y=Math.random()*512,len=3+Math.random()*24;
  ctx.globalAlpha=.025+Math.random()*.055;ctx.strokeStyle=speckle;ctx.lineWidth=.35+Math.random()*.65;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(Math.random()-.5)*len,y+len);ctx.stroke();
 }
 ctx.globalAlpha=1;
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const concreteTex=noiseTexture('#777a78','#d5d0c5',90);
const asphaltTex=noiseTexture('#25292c','#858585',170);
const pavementTex=noiseTexture('#777b78','#d9d6ce',120);
const concreteMat=new THREE.MeshStandardMaterial({map:concreteTex,bumpMap:concreteTex,bumpScale:.075,color:0xffffff,roughness:1});
const asphaltMat=new THREE.MeshStandardMaterial({map:asphaltTex,bumpMap:asphaltTex,bumpScale:.05,color:0xffffff,roughness:.97});
const pavementMat=new THREE.MeshStandardMaterial({map:pavementTex,bumpMap:pavementTex,bumpScale:.06,color:0xffffff,roughness:1});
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
const buildingMats=[0x777c7b,0x9a8e7b,0x59666a,0x8a7770,0x777b88].map((c,i)=>new THREE.MeshStandardMaterial({map:concreteTex,bumpMap:concreteTex,bumpScale:.045,color:c,roughness:.88,metalness:.035}));
const buildings=[];
const buildingMeshes=[];
function building(x,z,w,d,h,index){
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[index%buildingMats.length]);
 body.position.set(x,h/2,z);body.castShadow=true;body.receiveShadow=true;scene.add(body);buildings.push({x,z,w,d});buildingMeshes.push(body);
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

// PASSE DE QUALIDADE VISUAL: arquitetura com relevo, juntas, molduras e desgaste.
// InstancedMesh mantém o custo controlado mesmo com muitos detalhes repetidos.
const facadeTrimMat=new THREE.MeshStandardMaterial({color:0x4b5556,roughness:.78,metalness:.18});
const facadeEdgeMat=new THREE.MeshStandardMaterial({color:0xa5a59a,roughness:.9});
const facadeGrimeMat=new THREE.MeshStandardMaterial({color:0x353b3a,roughness:1,transparent:true,opacity:.22,depthWrite:false});
function makeDetailInstances(geometry,material,items){
 if(!items.length)return;
 const mesh=new THREE.InstancedMesh(geometry,material,items.length);
 const dummy=new THREE.Object3D();
 items.forEach((item,i)=>{
  dummy.position.set(item.x,item.y,item.z);
  dummy.rotation.set(item.rx||0,item.ry||0,item.rz||0);
  dummy.scale.set(item.sx||1,item.sy||1,item.sz||1);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
 });
 mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);
}
const pilasters=[],floorBands=[],roofCaps=[],grimeMarks=[],roofUnits=[];
placements.concat(outerPlacements).forEach((p,i)=>{
 const [x,z,w,d,h]=p;
 // Quinas reforçadas e juntas verticais para quebrar grandes paredes lisas.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  pilasters.push({x:x+sx*(w/2-.13),y:h/2,z:z+sz*(d/2-.13),sx:.22,sy:h,sz:.22});
 }
 // Frisos horizontais entre andares nas quatro fachadas.
 for(let y=3.1;y<h-1;y+=3.05){
  floorBands.push({x,y,z:z+d/2+.035,sx:w-.35,sy:.075,sz:.11});
  floorBands.push({x,y,z:z-d/2-.035,sx:w-.35,sy:.075,sz:.11});
  floorBands.push({x:x+w/2+.035,y,z,sx:.11,sy:.075,sz:d-.35});
  floorBands.push({x:x-w/2-.035,y,z,sx:.11,sy:.075,sz:d-.35});
 }
 // Platibanda de concreto na cobertura, com bordas que capturam luz.
 roofCaps.push({x,y:h+.32,z:z+d/2,sx:w+.25,sy:.22,sz:.22});
 roofCaps.push({x,y:h+.32,z:z-d/2,sx:w+.25,sy:.22,sz:.22});
 roofCaps.push({x:x+w/2,y:h+.32,z,sx:.22,sy:.22,sz:d+.25});
 roofCaps.push({x:x-w/2,y:h+.32,z,sx:.22,sy:.22,sz:d+.25});
 // Marcas verticais discretas de escorrimento abaixo de algumas janelas.
 for(let n=0;n<3;n++){
  const gx=x+(n-1)*Math.min(3,w/4);
  grimeMarks.push({x:gx,y:2.0+(i%3)*.25,z:z+d/2+.061,sx:.055,sy:1.0+(n%2)*.45,sz:.012});
 }
 // Caixas de ventilação e claraboias no telhado.
 roofUnits.push({x:x-w*.2,y:h+.43,z:z-d*.18,sx:1.45,sy:.58,sz:1.05});
 roofUnits.push({x:x+w*.22,y:h+.39,z:z+d*.18,sx:.9,sy:.48,sz:.82});
});
makeDetailInstances(new THREE.BoxGeometry(1,1,1),facadeTrimMat,pilasters);
makeDetailInstances(new THREE.BoxGeometry(1,1,1),facadeEdgeMat,floorBands);
makeDetailInstances(new THREE.BoxGeometry(1,1,1),facadeEdgeMat,roofCaps);
makeDetailInstances(new THREE.BoxGeometry(1,1,1),facadeGrimeMat,grimeMarks);
makeDetailInstances(new THREE.BoxGeometry(1,1,1),facadeTrimMat,roofUnits);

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
// Árvores com galhos e folhagem instanciada: aparência rica com poucas draw calls.
const windTrees=[];
const barkMat=new THREE.MeshStandardMaterial({color:0x59412f,roughness:1});
const branchMat=new THREE.MeshStandardMaterial({color:0x4b382b,roughness:1});
const leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
const leafPalette=[0x36573a,0x496d43,0x5b7949,0x789052,0x2f4e35];
const branchGeometry=new THREE.CylinderGeometry(.045,.095,1,7);
const leafGeometry=new THREE.SphereGeometry(1,10,8);
const windDummy=new THREE.Object3D();
function tree(x,z,scale=1){
 const rootTree=new THREE.Group();rootTree.position.set(x,0,z);rootTree.scale.setScalar(scale);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.25,2.9,10),barkMat);
 trunk.position.y=1.42;trunk.castShadow=true;rootTree.add(trunk);
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5,root=new THREE.Mesh(new THREE.CylinderGeometry(.025,.11,1,6),barkMat);
  root.position.set(Math.cos(a)*.25,.18,Math.sin(a)*.25);
  root.rotation.z=Math.cos(a)*.42;root.rotation.x=Math.sin(a)*.42;rootTree.add(root);
 }
 const canopy=new THREE.Group();canopy.position.y=2.58;rootTree.add(canopy);
 const branchEnds=[[-.95,.82,.05],[.88,.92,.12],[-.34,1.22,.72],[.36,1.08,-.78],[0,1.48,.05],[-.92,.48,-.55],[.92,.55,.58]];
 const branches=new THREE.InstancedMesh(branchGeometry,branchMat,branchEnds.length);
 const leaves=new THREE.InstancedMesh(leafGeometry,leafMat,branchEnds.length*5);
 const leafData=[];
 branchEnds.forEach((end,i)=>{
  const startPoint=new THREE.Vector3(0,-.25+(i%3)*.08,0),finish=new THREE.Vector3(end[0],end[1],end[2]);
  const direction=finish.clone().sub(startPoint);
  windDummy.position.copy(startPoint).add(finish).multiplyScalar(.5);
  windDummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
  windDummy.scale.set(1,direction.length(),1);windDummy.updateMatrix();branches.setMatrixAt(i,windDummy.matrix);
  for(let k=0;k<5;k++){
   const index=i*5+k;
   const pos=new THREE.Vector3(end[0]+(Math.random()-.5)*.72,end[1]+(Math.random()-.5)*.56,end[2]+(Math.random()-.5)*.72);
   const scaleVec=new THREE.Vector3(.33+Math.random()*.18,.27+Math.random()*.16,.32+Math.random()*.2);
   const rot=new THREE.Euler(Math.random()*.55,Math.random()*Math.PI,Math.random()*.55);
   windDummy.position.copy(pos);windDummy.rotation.copy(rot);windDummy.scale.copy(scaleVec);windDummy.updateMatrix();
   leaves.setMatrixAt(index,windDummy.matrix);leaves.setColorAt(index,new THREE.Color(leafPalette[(i+k)%leafPalette.length]));
   leafData.push({position:pos,scale:scaleVec,rotation:rot,phase:Math.random()*Math.PI*2});
  }
 });
 branches.instanceMatrix.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
 branches.castShadow=true;leaves.castShadow=true;leaves.receiveShadow=false;canopy.add(branches,leaves);
 scene.add(rootTree);
 windTrees.push({canopy,leaves,leafData,phase:Math.random()*Math.PI*2,scale});
}for(const p of [[-15,-42],[15,-42],[-15,42],[15,42],[-42,-8],[42,8],[-70,0],[70,0],[-120,-70],[120,-70],[-120,70],[120,70],[-165,0],[165,0]])tree(p[0],p[1],.9);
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

// AMBIENTAÇÃO URBANA AVANÇADA — mobiliário, fachadas, cabos, sinalização e destroços.
// Geometrias e materiais compartilhados para manter o custo de renderização controlado.
const urbanMetal=mat(0x343b3d,.72),rubber=mat(0x171b1d,.96),warningYellow=mat(0xd0a83f,.72),brick=mat(0x66574b,.98),paper=mat(0x9a9688,1);
const boxGeo=new THREE.BoxGeometry(1,1,1),poleGeo=new THREE.CylinderGeometry(.055,.075,1,7);
function urbanBox(x,y,z,sx,sy,sz,material,shadow=false){
 const m=new THREE.Mesh(boxGeo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);return m;
}
function streetBin(x,z,variant=0){
 const g=new THREE.Group();g.position.set(x,0,z);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.8,1.05,.72),mat(variant?0x394d48:0x343b40,.94));body.position.y=.55;body.castShadow=true;g.add(body);
 const lid=new THREE.Mesh(new THREE.BoxGeometry(.88,.12,.78),urbanMetal);lid.position.y=1.12;g.add(lid);
 const slot=new THREE.Mesh(new THREE.BoxGeometry(.42,.12,.025),rubber);slot.position.set(0,.78,.37);g.add(slot);
 for(const side of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.12,8),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.34,.12,-.2);g.add(wheel);}
 scene.add(g);
}
function concreteBarrier(x,z,rot=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
 const base=new THREE.Mesh(new THREE.BoxGeometry(3.1,.7,.72),mat(0x777b78,.98));base.position.y=.38;base.castShadow=true;g.add(base);
 const top=new THREE.Mesh(new THREE.BoxGeometry(2.45,.35,.62),mat(0x898d88,.98));top.position.y=.9;g.add(top);
 for(let i=-1;i<=1;i++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.48,.72,.025),warningYellow);stripe.position.set(i*.86,.42,.38);g.add(stripe);}
 scene.add(g);
}
function trafficSignal(x,z,rot=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
 const pole=new THREE.Mesh(poleGeo,urbanMetal);pole.position.y=3;pole.scale.y=6;g.add(pole);
 const head=new THREE.Mesh(new THREE.BoxGeometry(.42,1.15,.34),rubber);head.position.set(0,4.55,0);g.add(head);
 [0x9c3029,0xc19a36,0x3e8b52].forEach((c,i)=>{const lamp=new THREE.Mesh(new THREE.CircleGeometry(.125,12),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i===2?.45:.08}));lamp.position.set(0,4.9-i*.35,.18);g.add(lamp);});
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.08),urbanMetal);arm.position.set(-.55,5.7,0);g.add(arm);
 scene.add(g);
}
function utilityPole(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,8,8),mat(0x51483d));pole.position.y=4;pole.castShadow=true;g.add(pole);
 const cross=new THREE.Mesh(new THREE.BoxGeometry(2.2,.13,.16),urbanMetal);cross.position.y=7.25;g.add(cross);
 for(const dx of [-.8,0,.8]){const ins=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.35,8),mat(0x242c2f));ins.position.set(dx,7.48,0);g.add(ins);}
 scene.add(g);
}
const windWires=[];
const powerWireMat=new THREE.MeshStandardMaterial({color:0x202729,roughness:.72,metalness:.35});
function cable(a,b,height=7.2){
 const start=new THREE.Vector3(a[0],height,a[1]),end=new THREE.Vector3(b[0],height,b[1]);
 const mid=start.clone().add(end).multiplyScalar(.5);mid.y-=.45;
 const curve=new THREE.QuadraticBezierCurve3(start,mid,end);
 const geometry=new THREE.TubeGeometry(curve,28,.018,5,false);
 const wire=new THREE.Mesh(geometry,powerWireMat);wire.castShadow=false;wire.receiveShadow=false;scene.add(wire);
 const attribute=geometry.attributes.position;
 windWires.push({geometry,base:attribute.array.slice(),start,end,phase:Math.random()*Math.PI*2});
}
function rooftopDetails(x,z,w,d,h,index){
 // Ventilação, dutos, antenas e pequenas estruturas técnicas.
 for(let n=0;n<2;n++){
  const vx=x+(n?1:-1)*w*.27,vz=z+d*.18;
  const vent=urbanBox(vx,h+.48,vz,1.25,.72,.9,urbanMetal,true);
  for(let k=0;k<5;k++)urbanBox(vx-.48+k*.24,h+.86,vz+.47,.035,.28,.08,rubber);
  const duct=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.5,8),urbanMetal);duct.position.set(vx+.9,h+.75,vz);duct.rotation.z=Math.PI/2;scene.add(duct);
 }
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,2.8,6),urbanMetal);mast.position.set(x+w*.34,h+1.4,z-d*.28);scene.add(mast);
 for(let n=0;n<3;n++){const dish=new THREE.Mesh(new THREE.SphereGeometry(.42,12,8,0,Math.PI*2,0,Math.PI/2),mat(0x87908d,.5));dish.scale.set(1,.35,1);dish.position.set(x-w*.32+n*.22,h+.7,z-d*.25);scene.add(dish);}
}
placements.concat(outerPlacements).forEach((p,i)=>rooftopDetails(p[0],p[1],p[2],p[3],p[4],i));
// Janelas laterais, molduras, juntas de dilatação e detalhes de fachada.
placements.concat(outerPlacements).forEach((p,i)=>{
 const [x,z,w,d,h]=p;
 for(const side of [-1,1]){
  for(let y=2.5;y<h-1;y+=3.1)for(let row=-1;row<=1;row++){
   const wx=x+row*Math.min(3,w/4),zz=z+side*(d/2+.045);
   const frame=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.0,.07),mat(0x303b40,.65));frame.position.set(wx,y,zz);scene.add(frame);
   const pane=new THREE.Mesh(new THREE.BoxGeometry(1.02,.8,.035),new THREE.MeshStandardMaterial({color:(i+row)%3===0?0x71858a:0x263d4a,metalness:.3,roughness:.24}));pane.position.set(wx,y,zz+side*.045);scene.add(pane);
   const mullion=new THREE.Mesh(new THREE.BoxGeometry(.045,.8,.045),urbanMetal);mullion.position.set(wx,y,zz+side*.075);scene.add(mullion);
  }
  const downpipe=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,h,7),mat(0x4a5354));downpipe.position.set(x+side*(w/2-.35),h/2,z+d/2+.12);scene.add(downpipe);
 }
 // Placas de identificação e toldos comerciais.
 const awning=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w-2,7),.16,.95),mat(i%2?0x485c5d:0x665043));awning.position.set(x,3.05,z+d/2+.65);scene.add(awning);
 for(let k=-1;k<=1;k++){const bracket=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.55,5),urbanMetal);bracket.position.set(x+k*1.8,2.75,z+d/2+.95);bracket.rotation.x=Math.PI/2;scene.add(bracket);}
});
// PASSE VISUAL 50 — fachadas comerciais, vidros com variação de luz e desgaste viário.
const shopNames=['MERCADO','AUTO PECAS','FARMACIA','OFICINA','CAFE CENTRAL','ELETRICA','BAZAR','LANCHONETE'];
const shopColors=['#b47b43','#527b82','#9b5146','#777b55','#9a7448','#536b91'];
const shopGlassGeometry=new THREE.BoxGeometry(1.06,.78,.035);
const shopGlassMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x8a7657,emissiveIntensity:.24,roughness:.28,metalness:.08});
const litShopWindows=[];
placements.concat(outerPlacements).forEach((p,i)=>{
 const [x,z,w,d,h]=p;
 // Letreiros com textura real, borda metálica e iluminação discreta.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d'),accent=shopColors[i%shopColors.length];
 const grad=ctx.createLinearGradient(0,0,512,128);grad.addColorStop(0,'#172127');grad.addColorStop(1,'#303b3d');
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,128);
 ctx.fillStyle=accent;ctx.fillRect(0,0,12,128);ctx.fillRect(12,112,500,5);
 ctx.fillStyle='#f0eee2';ctx.font='900 43px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(shopNames[i%shopNames.length],266,61,460);
 const signTexture=new THREE.CanvasTexture(canvas);signTexture.colorSpace=THREE.SRGBColorSpace;
 const signWidth=Math.min(w-2,6.4);
 const signFrame=new THREE.Mesh(new THREE.BoxGeometry(signWidth+.16,.92,.16),urbanMetal);
 signFrame.position.set(x,4.05,z+d/2+.19);signFrame.castShadow=true;scene.add(signFrame);
 const signFace=new THREE.Mesh(new THREE.PlaneGeometry(signWidth,.76),new THREE.MeshStandardMaterial({map:signTexture,emissiveMap:signTexture,emissive:0xffffff,emissiveIntensity:.16,roughness:.72,metalness:.08}));
 signFace.position.set(x,4.05,z+d/2+.279);scene.add(signFace);
 // Algumas janelas recebem luz interna quente ou fria, sem iluminar a cidade inteira.
 for(let y=2.2;y<h-1;y+=2.8)for(let col=-1;col<=1;col++){
  if(((i*7+Math.round(y*3)+col*5)%6)!==0)continue;
  const pane=new THREE.Mesh(shopGlassGeometry,shopGlassMaterial);
  pane.position.set(x+col*Math.min(3,w/4),y,z+d/2+.205);
  pane.material=shopGlassMaterial;pane.userData.tint=((i+col)%2===0)?0xffc98a:0x9cc9dc;
  litShopWindows.push(pane);scene.add(pane);
 }
});
// Pequenas variações de cor nos vidros acesos para evitar fachadas repetidas.
litShopWindows.forEach((pane,i)=>{
 pane.material=shopGlassMaterial.clone();
 pane.material.emissive.setHex(i%3===0?0x9dbbd0:0xffc78a);
 pane.material.emissiveIntensity=.18+(i%4)*.035;
});
// Remendos de asfalto e fissuras finas em uma única chamada de desenho por grupo.
const roadPatchMat=new THREE.MeshStandardMaterial({color:0x34383a,roughness:1});
const roadPatchGeo=new THREE.BoxGeometry(1,1,1);
const roadPatches=new THREE.InstancedMesh(roadPatchGeo,roadPatchMat,112);
const crackMat=new THREE.MeshStandardMaterial({color:0x171b1c,roughness:1});
const roadCracks=new THREE.InstancedMesh(roadPatchGeo,crackMat,176);
const patchDummy=new THREE.Object3D();
for(let i=0;i<112;i++){
 const axis=i%4,along=(Math.random()-.5)*330,across=(Math.random()-.5)*10;
 const x=axis===0?across:axis===1?along:axis===2?80+across:-80+across;
 const z=axis===0?along:axis===1?across:axis===2?along:along;
 patchDummy.position.set(x,.028,z);patchDummy.rotation.set(0,Math.random()*.18,0);
 patchDummy.scale.set(1.2+Math.random()*3,.018,.35+Math.random()*.9);patchDummy.updateMatrix();roadPatches.setMatrixAt(i,patchDummy.matrix);
}
for(let i=0;i<176;i++){
 const axis=i%4,along=(Math.random()-.5)*330,across=(Math.random()-.5)*9;
 const x=axis===0?across:axis===1?along:axis===2?80+across:-80+across;
 const z=axis===0?along:axis===1?across:along;
 patchDummy.position.set(x,.041,z);patchDummy.rotation.set(0,(Math.random()-.5)*.16,0);
 patchDummy.scale.set(.45+Math.random()*1.7,.012,.018+Math.random()*.025);patchDummy.updateMatrix();roadCracks.setMatrixAt(i,patchDummy.matrix);
}
roadPatches.instanceMatrix.needsUpdate=true;roadCracks.instanceMatrix.needsUpdate=true;
scene.add(roadPatches,roadCracks);
// Juntas de placas nas calçadas: escala urbana mais convincente, sem criar centenas de meshes.
const sidewalkJointMat=new THREE.MeshStandardMaterial({color:0x555b59,roughness:1});
const sidewalkJoints=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),sidewalkJointMat,240);
for(let i=0;i<240;i++){
 const vertical=i<120,idx=i%120;
 patchDummy.position.set(vertical?-10.7+(idx%2)*21.4:-174+Math.floor(idx/2)*5.8,.226,vertical?-174+Math.floor(idx/2)*5.8:-88+(idx%2)*176);
 patchDummy.rotation.set(0,0,0);patchDummy.scale.set(vertical?.025:3.05,.012,vertical?3.05:.025);
 patchDummy.updateMatrix();sidewalkJoints.setMatrixAt(i,patchDummy.matrix);
}
sidewalkJoints.instanceMatrix.needsUpdate=true;scene.add(sidewalkJoints);

// Lixeiras, caixas elétricas, pallets, sacos, entulho e barreiras de contenção.
[[-13,-31],[13,31],[-39,17],[39,-17],[-92,-82],[92,82],[-152,90],[152,-90],[-118,150],[118,-150]].forEach((p,i)=>streetBin(p[0],p[1],i%2));
[[-17,-13],[17,13],[-42,-18],[42,18],[-90,92],[90,-92]].forEach((p,i)=>concreteBarrier(p[0],p[1],i%2?Math.PI/2:0));
for(const p of [[-18,-29],[18,29],[-44,14],[44,-14],[-92,-96],[92,96],[-150,-82],[150,82]]){
 const g=new THREE.Group();g.position.set(p[0],0,p[1]);
 for(let i=0;i<3;i++){const crate=new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.72),i%2?brick:mat(0x75634e));crate.position.set((i-1)*.48,.38+(i===1?.72:0),0);crate.castShadow=true;g.add(crate);const slat=new THREE.Mesh(new THREE.BoxGeometry(.75,.045,.76),mat(0x423b32));slat.position.set((i-1)*.48,.75+(i===1?.72:0),0);g.add(slat);}
 scene.add(g);
}
for(const p of [[-10,-35],[10,35],[-46,20],[46,-20],[-96,-88],[96,88],[-148,96],[148,-96]]){
 const sack=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),mat(0x77766b));sack.scale.set(1,.7,.8);sack.position.set(p[0],.3,p[1]);sack.castShadow=true;scene.add(sack);
}
// Postes, semáforos e cabos atravessando os quarteirões.
[[-14,-84],[14,84],[-84,14],[84,-14],[-118,-20],[118,20]].forEach(p=>utilityPole(p[0],p[1]));
cable([-14,-84],[14,84],7.2);cable([-84,14],[84,-14],7.5);cable([-118,-20],[118,20],7.8);
trafficSignal(-10.2,-10.2,0);trafficSignal(10.2,10.2,Math.PI);
// Postes baixos de proteção, hidrantes e grelhas de drenagem.
for(let z=-160;z<=160;z+=32)for(const x of [-13.4,13.4]){
 const bollard=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,.85,8),urbanMetal);bollard.position.set(x,.43,z);bollard.castShadow=true;scene.add(bollard);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.08,8),warningYellow);cap.position.set(x,.88,z);scene.add(cap);
}
for(let z=-150;z<=150;z+=30){
 const hydrant=new THREE.Group();hydrant.position.set(9.5,.0,z+8);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.48,10),mat(0x9b3e32));base.position.y=.24;hydrant.add(base);
 const top=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),mat(0xb14b3b));top.position.y=.51;hydrant.add(top);
 for(const side of [-1,1]){const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.22,8),mat(0xb9b9ad));nozzle.rotation.z=Math.PI/2;nozzle.position.set(side*.2,.35,0);hydrant.add(nozzle);}
 scene.add(hydrant);
}
// Faixas de pedestres reforçadas, setas de direção e marcações de estacionamento.
for(const axis of [-80,0,80]){
 for(let k=-5;k<=5;k++){
  const line=new THREE.Mesh(new THREE.PlaneGeometry(.12,5.5),mat(0xb5b6ad));line.rotation.x=-Math.PI/2;line.position.set(axis+ k*1.25,.052,-13.1);scene.add(line);
  const line2=new THREE.Mesh(new THREE.PlaneGeometry(5.5,.12),mat(0xb5b6ad));line2.rotation.x=-Math.PI/2;line2.position.set(-13.1,.053,axis+k*1.25);scene.add(line2);
 }
}
// Rachaduras finas e manchas de reparo no asfalto.
for(let i=0;i<95;i++){
 const x=(Math.sin(i*12.989)*.5+.5)*330-165,z=(Math.sin(i*78.233)*.5+.5)*330-165;
 const crack=new THREE.Mesh(new THREE.PlaneGeometry(.035+(i%4)*.025,1.2+(i%5)*.55),mat(i%3?0x171c1e:0x3b3d3b));
 crack.rotation.x=-Math.PI/2;crack.rotation.z=(i*.73)%Math.PI;crack.position.set(x,.031,z);scene.add(crack);
}

const legacyWorldObjects=scene.children.filter(o=>o!==sky&&!o.isLight);

// CLIMA DINÂMICO: vento, chuva, poças, relâmpagos e tremores sísmicos.
const weatherGroup=new THREE.Group();scene.add(weatherGroup);
const weather={mode:'dynamic',wind:.24,targetWind:.24,rain:.08,targetRain:.08,storm:false,targetStorm:false,nextChange:-1,phaseIndex:0,nextLightning:7,flash:0};
const rainCount=1050,rainPositions=new Float32Array(rainCount*6),rainVelocity=new Float32Array(rainCount);
for(let i=0;i<rainCount;i++){
 const k=i*6;rainPositions[k]=(Math.random()-.5)*90;rainPositions[k+1]=Math.random()*42;rainPositions[k+2]=(Math.random()-.5)*90;rainPositions[k+3]=rainPositions[k]-.06;rainPositions[k+4]=rainPositions[k+1]-.62;rainPositions[k+5]=rainPositions[k+2]-.02;
 rainVelocity[i]=19+Math.random()*12;
}
const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainMaterial=new THREE.LineBasicMaterial({color:0xb8d5e7,transparent:true,opacity:.7,depthWrite:false});
const rainField=new THREE.LineSegments(rainGeometry,rainMaterial);rainField.frustumCulled=false;weatherGroup.add(rainField);
const puddles=[];
const puddleMat=new THREE.MeshStandardMaterial({color:0x617b86,roughness:.2,metalness:.22,transparent:true,opacity:.0,depthWrite:false});
for(let i=0;i<34;i++){
 const puddle=new THREE.Mesh(new THREE.CircleGeometry(.35+Math.random()*.8,16),puddleMat);
 puddle.rotation.x=-Math.PI/2;puddle.position.set((Math.random()-.5)*17,.029,(Math.random()-.5)*340);
 puddle.scale.set(1,.35+Math.random()*.45,1);weatherGroup.add(puddle);puddles.push(puddle);
}
const lightningMaterial=new THREE.LineBasicMaterial({color:0xeaf7ff,transparent:true,opacity:.98});
let lightningBolt=new THREE.Line(new THREE.BufferGeometry(),lightningMaterial);lightningBolt.visible=false;weatherGroup.add(lightningBolt);
const lightningFlash=new THREE.PointLight(0xddeeff,0,230,1.5);scene.add(lightningFlash);
const lightningAmbient=new THREE.AmbientLight(0xb9d8ff,0);scene.add(lightningAmbient);
const weatherSelect=document.querySelector('#graphics-weather');
const weatherProfiles={
 clear:{wind:.12,rain:0,storm:false},
 wind:{wind:.9,rain:0,storm:false},
 rain:{wind:.62,rain:.72,storm:false},
 storm:{wind:1.25,rain:1,storm:true}
};
function setWeatherMode(mode,announce=true){
 weather.mode=mode;weather.phaseIndex=0;weather.nextChange=-1;
 const initial=mode==='dynamic'?{wind:.3,rain:.1,storm:false}:weatherProfiles[mode]||weatherProfiles.clear;
 weather.targetWind=initial.wind;weather.targetRain=initial.rain;weather.targetStorm=initial.storm;
 if(announce)notify('CLIMA · '+({dynamic:'DINÂMICO',clear:'CÉU LIMPO',wind:'VENTANIA',rain:'CHUVA',storm:'TEMPESTADE'}[mode]||mode.toUpperCase()));
}
weatherSelect?.addEventListener('change',e=>setWeatherMode(e.target.value));
function beginLightning(time){
 const x=camera.position.x+(Math.random()-.5)*78,z=camera.position.z+(Math.random()-.5)*78;
 const points=[new THREE.Vector3(x,66,z)];
 for(let i=1;i<8;i++)points.push(new THREE.Vector3(x+(Math.random()-.5)*7,66-i*8,z+(Math.random()-.5)*7));
 points.push(new THREE.Vector3(x+(Math.random()-.5)*4,.2,z+(Math.random()-.5)*4));
 lightningBolt.geometry.dispose();lightningBolt.geometry=new THREE.BufferGeometry().setFromPoints(points);
 lightningBolt.visible=true;weather.flash=.2;lightningFlash.position.set(x,28,z);weather.nextLightning=time+3.5+Math.random()*5.5;
}
const quakeState={remaining:0,duration:0,strength:0,rings:[],dust:null,velocities:[]};
function triggerEarthquake(){
 const origin=new THREE.Vector3(camera.position.x,.075,camera.position.z);
 quakeState.remaining=6.2;quakeState.duration=6.2;quakeState.strength=.3;
 quakeState.rings.forEach(r=>{scene.remove(r);r.geometry.dispose();r.material.dispose();});quakeState.rings=[];
 for(let i=0;i<3;i++){
  const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1.12,56),new THREE.MeshBasicMaterial({color:i===0?0xc8b59a:0x8c887b,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.copy(origin);ring.position.y=.08+i*.012;scene.add(ring);quakeState.rings.push(ring);
 }
 const dustPositions=new Float32Array(180*3);quakeState.velocities=[];
 for(let i=0;i<180;i++){
  const a=Math.random()*Math.PI*2,r=1+Math.random()*5;
  dustPositions[i*3]=origin.x+Math.cos(a)*r;dustPositions[i*3+1]=.2+Math.random()*2;dustPositions[i*3+2]=origin.z+Math.sin(a)*r;
  quakeState.velocities.push(new THREE.Vector3(Math.cos(a)*(.7+Math.random()*2),1+Math.random()*2,Math.sin(a)*(.7+Math.random()*2)));
 }
 const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
 if(quakeState.dust){scene.remove(quakeState.dust);quakeState.dust.geometry.dispose();quakeState.dust.material.dispose();}
 quakeState.dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0x9b9385,size:.14,transparent:true,opacity:.55,depthWrite:false}));scene.add(quakeState.dust);
 notify('ALERTA · ABALO SÍSMICO');
}
document.querySelector('#graphics-quake')?.addEventListener('click',triggerEarthquake);
document.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&locked)triggerEarthquake();});
function updateNaturalWorld(dt,time){
 if(locked&&weather.mode==='dynamic'){
  if(weather.nextChange<0)weather.nextChange=time+27;
  if(time>=weather.nextChange){
   const phases=['wind','rain','storm','clear'];const phase=phases[weather.phaseIndex%phases.length];weather.phaseIndex++;
   const profile=weatherProfiles[phase];weather.targetWind=profile.wind;weather.targetRain=profile.rain;weather.targetStorm=profile.storm;
   weather.nextChange=time+(phase==='storm'?30:phase==='rain'?25:22);
   if(weatherSelect)weatherSelect.value='dynamic';
  }
 }
 weather.wind=THREE.MathUtils.damp(weather.wind,weather.targetWind,1.05,dt);
 weather.rain=THREE.MathUtils.damp(weather.rain,weather.targetRain,1.2,dt);
 const wind=weather.wind,wet=weather.rain;
 windTrees.forEach((tree,i)=>{
  const gust=Math.sin(time*1.45+tree.phase)*wind;
  tree.canopy.rotation.z=gust*.075;tree.canopy.rotation.x=Math.cos(time*1.08+tree.phase)*wind*.045;
  tree.leafData.forEach((leaf,j)=>{
   windDummy.position.copy(leaf.position);windDummy.scale.copy(leaf.scale);
   windDummy.rotation.set(leaf.rotation.x+Math.cos(time*2.1+leaf.phase)*wind*.07,leaf.rotation.y+Math.sin(time*1.7+leaf.phase)*wind*.04,leaf.rotation.z+Math.sin(time*2.5+leaf.phase)*wind*.11);
   windDummy.updateMatrix();tree.leaves.setMatrixAt(j,windDummy.matrix);
  });
  tree.leaves.instanceMatrix.needsUpdate=true;
 });
 windWires.forEach(wire=>{
  const attr=wire.geometry.attributes.position,base=wire.base,dir=wire.end.clone().sub(wire.start),lenSq=dir.lengthSq();
  for(let i=0;i<attr.count;i++){
   const k=i*3,progress=THREE.MathUtils.clamp(((base[k]-wire.start.x)*dir.x+(base[k+2]-wire.start.z)*dir.z)/lenSq,0,1);
   const wave=Math.sin(time*1.55+progress*5.2+wire.phase)*wind*.23*Math.sin(progress*Math.PI);
   attr.setY(i,base[k+1]+wave);
  }
  attr.needsUpdate=true;wire.geometry.computeVertexNormals();
 });
 rainField.visible=wet>.025;
 rainMaterial.opacity=.22+wet*.58;
 const positionAttribute=rainGeometry.attributes.position;
 for(let i=0;i<rainCount;i++){
  const k=i*6;rainPositions[k]+=wind*dt*2.2;rainPositions[k+1]-=rainVelocity[i]*dt*wet;rainPositions[k+2]+=wind*dt*.7;
  if(rainPositions[k+1]<camera.position.y-1||Math.abs(rainPositions[k]-camera.position.x)>52||Math.abs(rainPositions[k+2]-camera.position.z)>52){
   rainPositions[k]=camera.position.x+(Math.random()-.5)*88;rainPositions[k+1]=camera.position.y+12+Math.random()*32;rainPositions[k+2]=camera.position.z+(Math.random()-.5)*88;
  }
  rainPositions[k+3]=rainPositions[k]-.06-wind*.025;rainPositions[k+4]=rainPositions[k+1]-.62;rainPositions[k+5]=rainPositions[k+2]-.02;
 }
 positionAttribute.needsUpdate=true;
 puddleMat.opacity=wet*.22;puddles.forEach((p,i)=>p.visible=wet>.12&&i%3!==1);
 if(locked&&weather.targetStorm&&time>=weather.nextLightning)beginLightning(time);
 if(weather.flash>0){weather.flash=Math.max(0,weather.flash-dt);lightningFlash.intensity=48*(weather.flash/.2);lightningAmbient.intensity=weather.flash>0?weather.flash*5.5:0;lightningBolt.visible=weather.flash>.025;}
 else{lightningFlash.intensity=0;lightningAmbient.intensity=0;lightningBolt.visible=false;}
 weatherGroup.visible=locked&&weather.rain>.015;
 if(quakeState.remaining>0){
  quakeState.remaining=Math.max(0,quakeState.remaining-dt);
  const age=1-quakeState.remaining/quakeState.duration;
  quakeState.rings.forEach((ring,i)=>{ring.scale.setScalar(1+age*(24+i*7));ring.material.opacity=(1-age)*.4;});
  if(quakeState.dust){
   const attr=quakeState.dust.geometry.attributes.position;
   for(let i=0;i<attr.count;i++){
    const v=quakeState.velocities[i],k=i*3;v.y-=5*dt;
    attr.setXYZ(i,attr.getX(i)+v.x*dt,Math.max(.05,attr.getY(i)+v.y*dt),attr.getZ(i)+v.z*dt);
   }
   quakeState.dust.material.opacity=Math.max(0,quakeState.remaining/quakeState.duration*.55);
  }
  if(quakeState.remaining===0){
   quakeState.rings.forEach(r=>{scene.remove(r);r.geometry.dispose();r.material.dispose();});quakeState.rings=[];
   if(quakeState.dust){scene.remove(quakeState.dust);quakeState.dust.geometry.dispose();quakeState.dust.material.dispose();quakeState.dust=null;}
  }
 }
}
const cityBuildingData=buildings.slice();
let activeMapIndex=0,activeMapSize=360;
let lobbyMode=true,lobbyGroup=null;
const arenaGroups=[];
const mapThemes=[
 {name:'LAST BLOCK',sky:0x293d50,fog:0x89959a,density:.00185,ground:0x626762,road:0x25292c,wall:0x777c7b},
 {name:'DUST VALLEY',sky:0xc28b5c,fog:0xd1a77d,density:.0025,ground:0x9d8058,road:0x786044,wall:0xb59a70},
 {name:'FROST BASE',sky:0x7893a8,fog:0xb8cbd5,density:.0022,ground:0xb8c8ce,road:0x687b86,wall:0x82949d},
 {name:'HARBOR STRIKE',sky:0x607d86,fog:0x82969a,density:.0019,ground:0x4e6264,road:0x303b3d,wall:0x687777},
 {name:'NIGHT DISTRICT',sky:0x080f20,fog:0x111b2c,density:.0028,ground:0x202630,road:0x10161e,wall:0x39434e}
];
// PERSONAGENS TÁTICOS 3D — silhueta humana, equipamento modular e membros articulados.
const people=[];
const personMaterials={
 skin:mat(0x9a705a),shirt:mat(0x344b48),pants:mat(0x252e30),
 vest:mat(0x414b47),boots:mat(0x111719),police:mat(0x263b50),
 helmet:mat(0x202a31),band:mat(0xc5f36b)
};
const operatorRoster=[
 {name:'VARGAS',role:'ASSALTO',primary:0x394b45,secondary:0x202b2a,accent:0xc5a66a,gear:'rifle'},
 {name:'MAYA',role:'MÉDICA',primary:0x53665b,secondary:0x273b36,accent:0xd6ddd0,gear:'medic'},
 {name:'GHOST',role:'RECONHECIMENTO',primary:0x4b555e,secondary:0x242c33,accent:0x8aa3a1,gear:'recon'},
 {name:'ROCHA',role:'ENGENHEIRO',primary:0x665b49,secondary:0x292d2b,accent:0xd0a65c,gear:'tech'},
 {name:'NOVA',role:'CONTENÇÃO',primary:0x354b61,secondary:0x1e2934,accent:0x9bb7c5,gear:'shield'},
 {name:'ATLAS',role:'BREACHER',primary:0x5b5147,secondary:0x252729,accent:0xb6a17a,gear:'heavy'}
];
const operatorModels=[];
function createDetailedHuman(def,x,z,index,trainingTarget=false){
 const group=new THREE.Group();group.position.set(x,0,z);
 const fabric=new THREE.MeshStandardMaterial({color:def.primary,roughness:.96});
 const fabricDark=new THREE.MeshStandardMaterial({color:def.secondary,roughness:.94});
 const armor=new THREE.MeshStandardMaterial({color:0x30383a,metalness:.24,roughness:.7});
 const armorEdge=new THREE.MeshStandardMaterial({color:0x596164,metalness:.48,roughness:.52});
 const accent=new THREE.MeshStandardMaterial({color:def.accent,metalness:.18,roughness:.62});
 const skin=new THREE.MeshStandardMaterial({color:[0x986b55,0xb17d62,0x78513f,0xc08d70][index%4],roughness:.9});
 const skinShade=new THREE.MeshStandardMaterial({color:[0x76503f,0x8b604c,0x5b3d31,0x946b55][index%4],roughness:.95});
 const rubber=new THREE.MeshStandardMaterial({color:0x15191b,roughness:1});
 const glass=new THREE.MeshStandardMaterial({color:0x172b35,metalness:.5,roughness:.2});
 const add=(parent,geo,material,pos,scale=[1,1,1],rot=null,cast=true)=>{
  const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.scale.set(...scale);
  if(rot)m.rotation.set(...rot);m.castShadow=cast;m.receiveShadow=cast;parent.add(m);return m;
 };
 const capsule=(parent,r,len,material,pos,rot=null)=>add(parent,new THREE.CapsuleGeometry(r,len,5,10),material,pos,[1,1,1],rot);
 const box=(parent,material,pos,size,rot=null)=>add(parent,new THREE.BoxGeometry(...size),material,pos,[1,1,1],rot);
 const cylinder=(parent,material,pos,r1,r2,len,rot=null)=>add(parent,new THREE.CylinderGeometry(r1,r2,len,10),material,pos,[1,1,1],rot);
 const legs=[],arms=[];
 // Botas de combate com sola, biqueira, ilhós e cadarços.
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.205,1.02,0);group.add(hip);
  capsule(hip,.145,.46,fabric,[0,-.22,0]);
  box(hip,armor,[0,-.43,.035],[.31,.2,.34]);
  const shin=new THREE.Group();shin.position.set(0,-.48,0);hip.add(shin);
  capsule(shin,.112,.36,fabricDark,[0,-.17,0]);
  box(shin,armor,[0,-.15,.085],[.25,.22,.12]);
  box(shin,armorEdge,[0,-.15,.15],[.19,.1,.035]);
  box(shin,rubber,[0,-.43,.11],[.29,.15,.43]);
  box(shin,armor,[0,-.51,.08],[.31,.065,.46]);
  for(let lace=0;lace<4;lace++)box(shin,armorEdge,[0,-.34+lace*.045,.333],[.16,.018,.012]);
  legs.push({hip,shin});
  // Joelheiras flutuantes, tiras e bolsos de perna.
  box(hip,armor,[0,-.47,.145],[.24,.2,.07]);
  box(hip,armorEdge,[0,-.47,.185],[.17,.045,.025]);
  box(hip,fabricDark,[side*.13,-.23,-.015],[.11,.24,.2]);
  box(hip,armor,[side*.14,-.23,.09],[.13,.18,.045]);
  // Braços articulados com cotoveleiras, antebraço e luvas.
  const arm=new THREE.Group();arm.position.set(side*.43,1.68,0);arm.rotation.z=side*-.12;group.add(arm);
  capsule(arm,.115,.36,fabric,[0,-.2,0],[0,0,side*-.07]);
  capsule(arm,.12,.1,armor,[0,-.4,.015]);
  const fore=new THREE.Group();fore.position.set(0,-.46,.015);arm.add(fore);
  capsule(fore,.09,.34,fabricDark,[0,-.16,.01]);
  box(fore,armor,[0,-.31,.07],[.19,.16,.19]);
  box(fore,armorEdge,[0,-.31,.17],[.13,.045,.025]);
  // Luva e dedos discretos para quebrar a silhueta de bloco.
  add(fore,new THREE.SphereGeometry(.095,12,10),rubber,[0,-.405,.105],[1,.78,1]);
  for(let f=0;f<4;f++)capsule(fore,.022,.065,rubber,[(-.06+f*.04),-.465,.17]);
  arms.push({arm,fore});
 }
 // Torso anatômico e pescoço.
 capsule(group,.09,.13,skin,[0,1.91,0]);
 const torso=add(group,new THREE.CapsuleGeometry(.305,.49,7,14),fabric,[0,1.49,0],[1.02,1,.82]);
 // Costuras de ombro e mangas com reforços.
 for(const side of [-1,1]){
  capsule(group,.13,.18,fabric,[side*.39,1.72,0],[0,0,side*-.15]);
  box(group,fabricDark,[side*.43,1.55,.015],[.12,.16,.16],[0,0,side*-.1]);
  box(group,armor,[side*.43,1.47,.095],[.13,.13,.07]);
  box(group,accent,[side*.45,1.69,.09],[.11,.045,.025]);
 }
 // Plate carrier em camadas, placas balísticas, ombreiras e cintas.
 const vest=add(group,new THREE.BoxGeometry(.69,.66,.4),armor,[0,1.5,.025],[1,1,.92]);
 box(group,armorEdge,[0,1.82,.025],[.53,.055,.36]);
 box(group,fabricDark,[0,1.51,.235],[.57,.52,.055]);
 box(group,armor,[0,1.53,.272],[.49,.43,.045]);
 box(group,accent,[0,1.77,.302],[.32,.035,.018]);
 for(const side of [-1,1]){
  box(group,fabricDark,[side*.29,1.55,-.08],[.12,.55,.13],[0,0,side*-.16]);
  box(group,armor,[side*.34,1.69,.015],[.17,.2,.19],[0,0,side*-.2]);
  box(group,armorEdge,[side*.34,1.69,.12],[.12,.11,.025]);
  // Bolsos modulares MOLLE em duas fileiras.
  for(let row=0;row<2;row++){
   box(group,fabricDark,[side*.205,1.34+row*.2,.31],[.17,.16,.1]);
   box(group,armorEdge,[side*.205,1.4+row*.2,.367],[.12,.025,.012]);
   box(group,accent,[side*.205,1.29+row*.2,.37],[.055,.025,.012]);
  }
  box(group,fabricDark,[side*.36,1.28,.08],[.14,.22,.16]);
  box(group,armor,[side*.36,1.28,.17],[.13,.12,.025]);
 }
 // Fivelas, cinto, coldre, rádio, mochila e tiras de retenção.
 box(group,fabricDark,[0,1.08,0],[.68,.13,.4]);
 box(group,armorEdge,[0,1.08,.215],[.15,.12,.035]);
 box(group,accent,[0,1.08,.239],[.07,.07,.018]);
 box(group,fabricDark,[0,1.48,-.255],[.43,.57,.2]);
 box(group,armor,[0,1.72,-.365],[.35,.2,.06]);
 for(const side of [-1,1]){
  box(group,fabricDark,[side*.29,1.12,-.02],[.16,.23,.17]);
  box(group,armor,[side*.43,1.34,-.015],[.16,.3,.19],[0,0,side*-.12]);
  cylinder(group,armor,[side*.46,1.48,.015],.035,.035,.26,[0,0,Math.PI/2]);
 }
 // Cabeça com maxilar, maçãs do rosto, orelhas, nariz, olhos e sobrancelhas.
 const head=add(group,new THREE.SphereGeometry(.178,24,18),skin,[0,2.075,.012],[.94,1.12,.92]);
 add(group,new THREE.SphereGeometry(.125,18,12),skinShade,[0,1.99,.07],[.88,.55,.76]);
 for(const side of [-1,1]){
  add(group,new THREE.SphereGeometry(.052,12,10),skin,[side*.17,2.075,0],[.72,1.1,.7]);
  add(group,new THREE.SphereGeometry(.034,10,8),skinShade,[side*.17,2.075,.035],[.65,.9,.6]);
  add(group,new THREE.SphereGeometry(.027,12,8),glass,[side*.073,2.105,.168],[1,.72,.35]);
  box(group,skinShade,[side*.073,2.143,.164],[.075,.022,.028],[0,0,side*-.12]);
  box(group,skinShade,[side*.073,2.065,.17],[.065,.018,.022]);
 }
 add(group,new THREE.ConeGeometry(.037,.105,8),skin,[0,2.06,.19],[.72,1,.8],[Math.PI/2,0,0]);
 box(group,skinShade,[0,2.015,.171],[.07,.018,.025]);
 // Capacete balístico de perfil baixo, aba, trilhos, headset e suporte frontal.
 add(group,new THREE.SphereGeometry(.205,20,14,0,Math.PI*2,0,Math.PI/2),fabricDark,[0,2.205,-.005],[1.08,.78,1.05]);
 box(group,armor,[0,2.145,.045],[.4,.045,.31]);
 box(group,armorEdge,[0,2.12,.18],[.36,.035,.055]);
 box(group,accent,[0,2.285,.07],[.11,.025,.06]);
 for(const side of [-1,1]){
  cylinder(group,armor,[side*.205,2.1,.005],.065,.065,.07,[0,0,Math.PI/2]);
  box(group,armorEdge,[side*.22,2.1,.015],[.055,.12,.12]);
  box(group,glass,[side*.22,2.1,.085],[.025,.07,.075]);
 }
 box(group,armor,[0,2.04,.205],[.16,.09,.045]);
 box(group,glass,[0,2.04,.232],[.1,.035,.012]);
 // Óculos de proteção levantados no capacete e faixa traseira.
 box(group,glass,[0,2.31,.115],[.28,.055,.045]);
 box(group,fabricDark,[0,2.31,.145],[.32,.018,.025]);
 // Patches de equipe e função.
 box(group,accent,[0,1.71,.307],[.17,.065,.018]);
 box(group,fabricDark,[0,1.7,.321],[.09,.025,.01]);
 if(def.gear==='medic'){
  box(group,new THREE.MeshStandardMaterial({color:0xe5e9df,roughness:.8}),[-.02,1.51,.335],[.2,.2,.025]);
  box(group,new THREE.MeshStandardMaterial({color:0xb53b35}),[-.02,1.51,.353],[.045,.15,.012]);
  box(group,new THREE.MeshStandardMaterial({color:0xb53b35}),[-.02,1.51,.354],[.15,.045,.012]);
  box(group,fabricDark,[-.47,1.29,-.08],[.24,.32,.2]);
 }else if(def.gear==='recon'){
  cylinder(group,armor,[.44,1.4,-.12],.035,.035,.68,[0,0,.1]);
  box(group,glass,[.44,1.75,.03],[.2,.12,.14]);
 }else if(def.gear==='tech'){
  box(group,accent,[.44,1.4,-.08],[.22,.28,.18]);
  cylinder(group,armor,[.44,1.58,.02],.075,.075,.12,[Math.PI/2,0,0]);
 }else if(def.gear==='shield'){
  box(group,new THREE.MeshStandardMaterial({color:0x263f50,metalness:.42,roughness:.38}),[-.51,1.37,.17],[.22,.62,.12]);
  box(group,accent,[-.51,1.37,.24],[.09,.4,.025]);
 }else if(def.gear==='heavy'){
  box(group,fabricDark,[0,1.96,-.04],[.83,.2,.46]);
  box(group,armor,[.43,1.35,-.1],[.34,.27,.24]);
 }
 // Carabina compacta em posição baixa, com mira, carregador, guarda-mão e cano.
 box(group,fabricDark,[.27,1.27,.3],[.14,.13,.62],[.08,-.12,-.12]);
 box(group,armor,[.25,1.11,.37],[.12,.22,.17],[.15,0,-.12]);
 cylinder(group,armor,[.27,1.29,.66],.025,.025,.42,[Math.PI/2,0,0]);
 box(group,armorEdge,[.27,1.38,.34],[.12,.045,.13]);
 box(group,glass,[.27,1.43,.34],[.075,.055,.07]);
 group.rotation.y=Math.PI+index*.13;
 group.scale.setScalar(.79);
 scene.add(group);
 const data={group,def,legs,arms,phase:index*.72,hitboxes:[torso,head,vest],health:100};
 if(trainingTarget)people.push(data);else operatorModels.push(data);
 return data;
}
const targetDefs=[
 {primary:0x384a43,secondary:0x20292a,accent:0xb9a06d,gear:'rifle'},
 {primary:0x263b50,secondary:0x18242c,accent:0x879c9d,gear:'rifle'}
];
[[-7,-16],[7,-34],[-8,39],[8,58],[0,-70],[-15,12],[15,-4],[-2,73],[-112,-122],[118,-132],[-132,122],[132,132]].forEach((p,i)=>createDetailedHuman(targetDefs[i%2],p[0],p[1],i,true));
operatorRoster.forEach((def,i)=>{const p=[[-4,-7],[4,-7],[-7,7],[7,7],[-12,-1],[12,1]][i];createDetailedHuman(def,p[0],p[1],i,false);});
 
// CIVIS DE RUA: personagens sem capacete, com anatomia facial, roupa casual e rotas a pé.
const pedestrianMats={
 skin:[0x9a684f,0xc18b6c,0x704936,0xd0a080,0x875b49].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.92})),
 hair:[0x171513,0x39251c,0x6a4930,0xaaa18e].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1})),
 eyeWhite:new THREE.MeshStandardMaterial({color:0xe5dfd2,roughness:.6}),
 iris:new THREE.MeshStandardMaterial({color:0x514638,roughness:.45}),
 pupil:new THREE.MeshBasicMaterial({color:0x111315}),
 lip:new THREE.MeshStandardMaterial({color:0x754c42,roughness:.9})
};
const pedestrianRoutes=[
 [[-13,-13],[13,-13],[13,13],[-13,13]],
 [[-15,10],[-15,-10],[15,-10],[15,10]],
 [[10,-15],[-10,-15],[-10,15],[10,15]],
 [[-12,14],[12,14],[12,-14],[-12,-14]]
];
const pedestrians=[];
function createPedestrian(index){
 const group=new THREE.Group(),skin=pedestrianMats.skin[index%pedestrianMats.skin.length];
 const shirt=new THREE.MeshStandardMaterial({color:[0x56636a,0x7a5144,0x59634d,0x343d50,0x9a8c70,0x5c6265][index%6],roughness:.96});
 const pants=new THREE.MeshStandardMaterial({color:[0x30363a,0x45413b,0x262f35,0x4a4945][index%4],roughness:1});
 const shoes=new THREE.MeshStandardMaterial({color:0x17191a,roughness:.92});
 const hair=pedestrianMats.hair[index%pedestrianMats.hair.length];
 const make=(parent,geo,material,pos,scale=[1,1,1],rot=null)=>{const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.scale.set(...scale);if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const torso=make(group,new THREE.CapsuleGeometry(.23,.43,5,12),shirt,[0,1.28,0],[1.08,1,.72]);
 make(group,new THREE.CylinderGeometry(.075,.085,.16,10),skin,[0,1.66,0]);
 const head=make(group,new THREE.SphereGeometry(.155,24,20),skin,[0,1.87,.015],[.92,1.12,.9]);
 // Maxilar, orelhas, nariz, lábios e olhos com íris/pupila e pálpebras.
 make(group,new THREE.SphereGeometry(.115,18,12),skin,[0,1.81,.055],[.9,.55,.72]);
 for(const side of [-1,1]){
  make(group,new THREE.SphereGeometry(.032,12,10),skin,[side*.151,1.86,0],[.72,1,.7]);
  make(group,new THREE.SphereGeometry(.027,12,10),pedestrianMats.eyeWhite,[side*.061,1.895,.143],[1,.68,.38]);
  make(group,new THREE.SphereGeometry(.014,10,8),pedestrianMats.iris,[side*.061,1.895,.155],[1,.95,.5]);
  make(group,new THREE.SphereGeometry(.007,8,6),pedestrianMats.pupil,[side*.061,1.895,.161]);
  make(group,new THREE.SphereGeometry(.038,12,8),skin,[side*.061,1.921,.13],[1,.28,.45]);
  make(group,new THREE.BoxGeometry(.07,.012,.018),hair,[side*.061,1.935,.142],[1,1,1],[0,0,side*-.08]);
 }
 make(group,new THREE.ConeGeometry(.027,.085,9),skin,[0,1.86,.17],[.7,1,.7],[Math.PI/2,0,0]);
 make(group,new THREE.BoxGeometry(.075,.018,.018),pedestrianMats.lip,[0,1.785,.139]);
 make(group,new THREE.SphereGeometry(.105,18,10,0,Math.PI*2,0,Math.PI/2),hair,[0,1.99,-.005],[1.08,.8,1.05]);
 if(index%3===1)make(group,new THREE.BoxGeometry(.27,.035,.19),hair,[0,2.015,.005]);
 // Braços e pernas articulados para caminhada com balanço real.
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.12,1.02,0);group.add(hip);
  make(hip,new THREE.CapsuleGeometry(.085,.34,4,9),pants,[0,-.18,0]);
  const shin=new THREE.Group();shin.position.set(0,-.36,0);hip.add(shin);
  make(shin,new THREE.CapsuleGeometry(.065,.29,4,8),pants,[0,-.15,0]);
  make(shin,new THREE.BoxGeometry(.14,.09,.25),shoes,[0,-.34,.055]);
  legs.push({hip,shin});
  const arm=new THREE.Group();arm.position.set(side*.27,1.48,0);group.add(arm);
  make(arm,new THREE.CapsuleGeometry(.065,.28,4,8),shirt,[0,-.15,0],[1,1,1],[0,0,side*.08]);
  const fore=new THREE.Group();fore.position.set(0,-.31,.01);arm.add(fore);
  make(fore,new THREE.CapsuleGeometry(.052,.25,4,8),shirt,[0,-.13,0]);
  make(fore,new THREE.SphereGeometry(.055,10,8),skin,[0,-.29,.015]);
  arms.push({arm,fore});
 }
 const route=pedestrianRoutes[index%pedestrianRoutes.length].map(([x,z])=>new THREE.Vector3(x+(index%2)*2,0,z+(index%3)*1.5));
 const start=route[index%route.length];group.position.set(start.x,0,start.z);
 scene.add(group);
 group.scale.setScalar(.82);
 const data={group,legs,arms,phase:index*.9,health:100,hitboxes:[],npcRoute:route,npcTarget:(index+1)%route.length,npcSpeed:1.05+(index%4)*.16,head};
 const hitMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,colorWrite:false,depthWrite:false});
 const torsoHit=new THREE.Mesh(new THREE.CapsuleGeometry(.23,.48,4,8),hitMat);torsoHit.position.set(0,1.28,0);group.add(torsoHit);
 const headHit=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),hitMat);headHit.position.set(0,1.87,.015);group.add(headHit);
 data.hitboxes=[torsoHit,headHit];people.push(data);pedestrians.push(data);
}
for(let i=0;i<8;i++)createPedestrian(i);

// TRÁFEGO URBANO: carros completos com cabine, vidros, faróis e rodas animadas.
const traffic=[];
const carPaints=[0x343f45,0x8a332b,0x777b79,0x263f50,0x9b865e,0x202326];
const tireMat=new THREE.MeshStandardMaterial({color:0x111416,roughness:.98});
const rimMat=new THREE.MeshStandardMaterial({color:0x929b9b,metalness:.82,roughness:.3});
const carGlass=new THREE.MeshStandardMaterial({color:0x243d4a,metalness:.35,roughness:.2});
const headLampMat=new THREE.MeshStandardMaterial({color:0xffe4ad,emissive:0xffc36a,emissiveIntensity:.8,roughness:.25});
const tailLampMat=new THREE.MeshStandardMaterial({color:0x9c211c,emissive:0x7c100d,emissiveIntensity:.5});
function createTrafficCar(index,axis,lane,position,speed){
 const group=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:carPaints[index%carPaints.length],metalness:.62,roughness:.3});
 const part=(geo,material,pos,scale=[1,1,1])=>{const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;};
 part(new THREE.BoxGeometry(1.85,.48,4.15),paint,[0,.65,0]);
 part(new THREE.BoxGeometry(1.65,.66,2.05),carGlass,[0,1.18,-.18]);
 part(new THREE.BoxGeometry(1.72,.09,1.05),paint,[0,1.54,-.18]);
 part(new THREE.BoxGeometry(1.75,.1,1.2),paint,[0,.98,.94]);
 for(const side of [-1,1]){
  part(new THREE.BoxGeometry(.055,.42,1.7),paint,[side*.84,1.18,-.18]);
  for(const z of [-1.35,1.35]){
   const wheel=part(new THREE.CylinderGeometry(.36,.36,.19,16),tireMat,[side*.91,.42,z]);
   wheel.rotation.z=Math.PI/2;
   const rim=part(new THREE.CylinderGeometry(.19,.19,.205,12),rimMat,[side*1.015,.42,z]);rim.rotation.z=Math.PI/2;
   (group.userData.wheels||= []).push(wheel,rim);
  }
  part(new THREE.BoxGeometry(.08,.17,.36),index%2?headLampMat:tailLampMat,[side*.66,.72,-2.09]);
  part(new THREE.BoxGeometry(.08,.17,.36),tailLampMat,[side*.66,.72,2.09]);
  part(new THREE.BoxGeometry(.07,.08,.22),rimMat,[side*.94,1.04,.72]);
 }
 part(new THREE.BoxGeometry(1.3,.12,.5),rimMat,[0,.42,-2.12]);
 group.position.set(axis==='z'?lane:position,.0,axis==='z'?position:lane);
 if(axis==='x')group.rotation.y=Math.PI/2;
 scene.add(group);
 traffic.push({group,axis,lane,speed,position,wheels:group.userData.wheels||[]});
}
[[-3,-145,5.2],[3,75,-4.2],[-83,-100,4.7],[83,120,-4.8]].forEach((v,i)=>createTrafficCar(i,'z',v[0],v[1],v[2]));
[[-3,-120,4.6],[3,100,-5.1],[-83,65,4.3],[83,-140,-4.5]].forEach((v,i)=>createTrafficCar(v[1]<0?4:5,'x',v[0],v[1],v[2]));


// BIBLIOTECA EXTERNA DE MODELOS 3D CC0 — carregamento assíncrono com fallback procedural.
async function loadLastBlockAssetLibrary(){
 const sources=[
  {kind:'car',name:'City Car',url:'https://cdn.mint.gg/owned-artifacts/b9c7870f933d36b2e8fd5c0351ac04a6ca030cb9376ba1b951a820cf7bc699ac',length:4.05},
  {kind:'car',name:'Crossover SUV',url:'https://cdn.mint.gg/owned-artifacts/13edfba4bdec30ccd528e8439ee9b498bd24375382d8167ec8779f28771359f8',length:4.15},
  {kind:'car',name:'Green Crossover',url:'https://cdn.mint.gg/owned-artifacts/c27462ff81dab839bd081929a7254d01d67a88edfe565ad800e6b299a7328d9d',length:4.2},
  {kind:'car',name:'Electric Hatchback',url:'https://cdn.mint.gg/owned-artifacts/7ae6770e24d862e6a37159c4ad4b15465576bf93240b7e6a865b146fa28751e0',length:4.0},
  {kind:'car',name:'Electric SUV',url:'https://cdn.mint.gg/owned-artifacts/f91a40d94662f6530e63a008253499d4e96a3c87c4b593f506ced419672fa6d8',length:4.2},
  {kind:'truck',name:'Garbage Truck',url:'https://cdn.mint.gg/owned-artifacts/f17921cbf2913f5670e6c7aa612eec6574b6da26b73f2135da3916e35dadc970',length:5.0},
  {kind:'cone',name:'Traffic Cone',url:'https://tevy.dev/models/traffic-cone/v1/lod0.glb'}
 ];
 try{
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();
  const results=await Promise.allSettled(sources.map(a=>loader.loadAsync(a.url)));
  const loaded=[];
  results.forEach((result,i)=>{
   if(result.status==='fulfilled')loaded.push({...sources[i],scene:result.value.scene});
   else console.warn('LAST BLOCK asset indisponível:',sources[i].name,result.reason);
  });
  const vehicles=loaded.filter(a=>a.kind==='car'||a.kind==='truck');
  if(vehicles.length){
   traffic.forEach((car,i)=>{
    const asset=vehicles[i%vehicles.length],model=asset.scene.clone(true);
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
    const longest=Math.max(size.x,size.z)||1,scale=asset.length/longest;
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);
    const scaledBounds=new THREE.Box3().setFromObject(model,true),center=scaledBounds.getCenter(new THREE.Vector3());
    model.position.add(new THREE.Vector3(-center.x,-scaledBounds.min.y,-center.z));
    model.updateMatrixWorld(true);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());});}}});
    car.group.clear();car.group.add(model);car.wheels=[];car.assetName=asset.name;
   });
  }
  const coneAsset=loaded.find(a=>a.kind==='cone');
  if(coneAsset){
   const positions=[[-11.8,-18],[-10.8,-18],[-9.8,-18],[11.8,18],[10.8,18],[9.8,18],[-18,-11.8],[-18,-10.8],[18,11.8],[18,10.8],[-86,-20],[-86,-18],[86,20],[86,18],[-20,86],[-18,86],[20,-86],[18,-86],[-150,-12],[-148,-12],[150,12],[148,12]];
   const sourceBox=new THREE.Box3().setFromObject(coneAsset.scene),sourceSize=sourceBox.getSize(new THREE.Vector3());
   const scale=.75/(sourceSize.y||1);
   positions.forEach((p,i)=>{
    const cone=coneAsset.scene.clone(true);cone.scale.multiplyScalar(scale);
    cone.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(cone,true);
    cone.position.add(new THREE.Vector3(-b.getCenter(new THREE.Vector3()).x,-b.min.y,-b.getCenter(new THREE.Vector3()).z));
    cone.position.x+=p[0];cone.position.z+=p[1];cone.rotation.y=(i%4)*.38;
    cone.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(cone);
   });
  }
  console.info('LAST BLOCK biblioteca 3D carregada:',loaded.map(a=>a.name));
 }catch(error){console.warn('LAST BLOCK: biblioteca 3D externa indisponível; mantendo modelos locais.',error);}
}
loadLastBlockAssetLibrary();

// Normalização física de personagens importados: preserva a escala original do GLB
// e mede novamente depois da transformação. Todo humano fica na faixa humana de altura.
function measureModelBounds(object){
 object.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(object,true);
 const size=box.getSize(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<.05||size.y>100)throw new Error('Dimensões inválidas no modelo 3D: '+size.y);
 return {box,size};
}
function fitHumanoidModel(model,targetHeight,label){
 model.position.set(0,0,0);
 model.updateMatrixWorld(true);
 const before=measureModelBounds(model);
 const factor=targetHeight/before.size.y;
 // multiplyScalar é essencial: setScalar descartava a escala raiz gravada no arquivo GLB.
 model.scale.multiplyScalar(factor);
 model.updateMatrixWorld(true);
 let fitted=measureModelBounds(model);
 const center=fitted.box.getCenter(new THREE.Vector3());
 model.position.x-=center.x;
 model.position.y-=fitted.box.min.y;
 model.position.z-=center.z;
 model.updateMatrixWorld(true);
 fitted=measureModelBounds(model);
 const finalHeight=fitted.size.y;
 if(Math.abs(finalHeight-targetHeight)>.035)throw new Error('Falha ao normalizar '+label+': '+finalHeight.toFixed(3)+' m');
 if(fitted.size.x>1.55||fitted.size.z>1.55)console.warn('LAST BLOCK: modelo largo, verificar mochila/pose',label,fitted.size);
 return fitted;
}
function makeHumanoidHitboxes(person,modelBounds){
 const height=modelBounds.size.y,minY=modelBounds.box.min.y,maxY=modelBounds.box.max.y;
 const torsoY=minY+height*.57,headY=maxY-height*.095;
 const hitMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,colorWrite:false,depthWrite:false});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.48,4,8),hitMat);
 torso.position.set(0,torsoY,0);person.group.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.145,12,10),hitMat);
 head.position.set(0,headY,0);person.group.add(head);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.52,.4,.28),hitMat);
 vest.position.set(0,minY+height*.59,.025);person.group.add(vest);
 person.hitboxes=[torso,head,vest];
}
async function upgradeCharactersWithRiggedModels(){
 try{
  const [{GLTFLoader},{clone:cloneSkinned}]=await Promise.all([
   import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js'),
   import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js')
  ]);
  const loader=new GLTFLoader();
  // Modelos externos Grab3D: soldados realistas, rig humanoide e ciclos walk/run.
  // Os dois arquivos são CC0 e podem ser usados em projetos comerciais.
  const [maleResult,femaleResult]=await Promise.allSettled([
   loader.loadAsync('https://grab3d.com/dl/soldier-rigged/soldier-rigged.glb'),
   loader.loadAsync('https://grab3d.com/dl/female-soldier-rigged/female-soldier-rigged.glb')
  ]);
  const male=maleResult.status==='fulfilled'?maleResult.value:null;
  const female=femaleResult.status==='fulfilled'?femaleResult.value:null;
  if(!male&&!female)throw new Error('Modelos rigados indisponíveis; usando fallback.');
  const applyModel=(person,gltf)=>{
   if(!gltf)return;
   const model=cloneSkinned(gltf.scene);
   person.group.scale.set(1,1,1);
   const fittedBounds=fitHumanoidModel(model,1.86,person.def?.name||'operador');
   model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=true;
    if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(m.map||m.normalMap||m.roughnessMap)m.needsUpdate=true;});}
   });
   person.group.clear();person.group.add(model);person.legs=[];person.arms=[];
   makeHumanoidHitboxes(person,fittedBounds);
   if(gltf.animations&&gltf.animations.length){
    person.mixer=new THREE.AnimationMixer(model);
    const idle=gltf.animations.find(c=>/idle|stand|breath/i.test(c.name))||gltf.animations[0];
    person.mixer.clipAction(idle).play();
   }
   person.group.userData.rigged=true;
  };
  // Não transformar civis em soldados: esta biblioteca substitui somente alvos e operadores táticos.
  const tacticalPeople=people.filter(p=>!pedestrians.includes(p));
  tacticalPeople.forEach((p,i)=>applyModel(p,(i%4===1?female:male)||female||male));
  operatorModels.forEach((p,i)=>applyModel(p,(i%3===1||p.def.name==='MAYA'?female:male)||male||female));
  console.info('LAST BLOCK: soldados 3D externos carregados.',{male:!!male,female:!!female,tacticalNPCs:tacticalPeople.length,operators:operatorModels.length});
 }catch(error){console.warn('LAST BLOCK: fallback procedural ativo.',error);}
}
upgradeCharactersWithRiggedModels();

// CIVIS 3D EXTERNOS — Microsoft Rocketbox: rostos detalhados, olhos e 52 blendshapes ARKit.
async function upgradePedestriansWithExternalModels(){
 try{
  const [{GLTFLoader},{clone:cloneSkinned}]=await Promise.all([
   import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js'),
   import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js')
  ]);
  const base='https://raw.githubusercontent.com/memoriesrohit/avatar-studio/main/models/';
  const assets=[
   {name:'Andre',url:base+'andre_casual.glb'},
   {name:'Carlos',url:base+'carlos_casual.glb'},
   {name:'Emma',url:base+'emma_casual.glb'},
   {name:'Priya',url:base+'priya_casual.glb'},
   {name:'Ethan',url:base+'ethan_casual.glb'},
   {name:'Mei',url:base+'mei_casual.glb'},
   {name:'Hannah',url:base+'hannah_casual.glb'}
  ];
  const loader=new GLTFLoader();
  const results=await Promise.allSettled(assets.map(a=>loader.loadAsync(a.url)));
  const loaded=results.map((r,i)=>r.status==='fulfilled'?{...assets[i],gltf:r.value}:null).filter(Boolean);
  if(!loaded.length)throw new Error('Rocketbox indisponível; mantendo os NPCs atuais.');
  pedestrians.forEach((person,i)=>{
   const entry=loaded[i%loaded.length],gltf=entry.gltf;
   const model=cloneSkinned(gltf.scene);
   person.group.scale.set(1,1,1);
   const targetHeight=1.68+(i%4)*.035;
   const fittedBounds=fitHumanoidModel(model,targetHeight,entry.name);
   const faceMeshes=[];
   model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
    if(o.material){
     const mats=Array.isArray(o.material)?o.material:[o.material];
     mats.forEach(m=>{if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());});
    }
    if(o.morphTargetDictionary&&o.morphTargetDictionary.eyeBlinkLeft!==undefined)faceMeshes.push(o);
   });
   person.group.clear();person.group.add(model);person.legs=[];person.arms=[];
   makeHumanoidHitboxes(person,fittedBounds);
   person.mixer=new THREE.AnimationMixer(model);
   const walk=gltf.animations.find(c=>/^walk$/i.test(c.name))||gltf.animations.find(c=>/walk/i.test(c.name));
   if(walk)person.mixer.clipAction(walk).setEffectiveTimeScale(1).play();
   person.faceMeshes=faceMeshes;
   person.faceSmile=.025+Math.random()*.045;
   person.faceNextBlink=1+Math.random()*3;
   person.faceBlinkStart=-10;
   person.headBone=model.getObjectByName('mixamorigHead')||null;
   person.eyeBones=['mixamorigLeftEye','mixamorigRightEye'].map(n=>model.getObjectByName(n)).filter(Boolean);
   person.eyeRest=person.eyeBones.map(b=>b.quaternion.clone());
   person.group.userData.rigged=true;
   person.group.userData.characterAsset=entry.name;
   person.group.userData.measuredHeight=Number(fittedBounds.size.y.toFixed(3));
  });
  console.info('LAST BLOCK: pedestres Rocketbox normalizados.',{models:loaded.map(a=>a.name),count:pedestrians.length,heights:pedestrians.map(p=>({asset:p.group.userData.characterAsset,height:p.group.userData.measuredHeight})),facialMeshes:pedestrians.reduce((n,p)=>n+(p.faceMeshes?.length||0),0)});
 }catch(error){console.warn('LAST BLOCK: fallback procedural de pedestres ativo.',error);}
}
upgradePedestriansWithExternalModels();

// Arma em primeira pessoa: modelo visual separado da geometria dos operadores.
const gun=new THREE.Group();gun.position.set(.32,-.28,-.58);camera.add(gun);
let weaponKick=0,weaponSideKick=0,weaponSway=0,moveBob=0,reloadAnim=0,swapAnim=0,flashTime=0;
let lookSwayX=0,lookSwayY=0,weaponRoll=0,landImpact=0,lastVerticalVelocity=0;
const gunHome=new THREE.Vector3(.32,-.28,-.58);
const shellCasings=[];
const bulletTracers=[];
const weaponTypes={
 pistol:{name:'PISTOLA',mag:15,reserve:60,damage:34,rate:280,reloadMs:1150,spread:.008,pellets:1,range:75,move:1,mode:'semi',kind:'pistol'},
 rifle:{name:'FUZIL DE ASSALTO',mag:30,reserve:90,damage:28,rate:105,reloadMs:1750,spread:.014,pellets:1,range:115,move:.94,mode:'auto',kind:'rifle'},
 smg:{name:'SUBMETRALHADORA',mag:35,reserve:105,damage:21,rate:72,reloadMs:1450,spread:.022,pellets:1,range:65,move:1.04,mode:'auto',kind:'smg'},
 shotgun:{name:'ESCOPETA',mag:8,reserve:32,damage:11,rate:620,reloadMs:2100,spread:.075,pellets:9,range:28,move:.91,mode:'semi',kind:'shotgun'},
 sniper:{name:'RIFLE DE PRECISÃO',mag:5,reserve:20,damage:100,rate:1050,reloadMs:2300,spread:.002,pellets:1,range:190,move:.78,mode:'semi',kind:'sniper'},
 knife:{name:'FACA TÁTICA',mag:0,reserve:0,damage:75,rate:520,reloadMs:0,spread:0,pellets:1,range:2.6,move:1.08,mode:'melee',kind:'knife'}
};
let currentWeapon='pistol',ammo=15,reserveAmmo=60,reloading=false,reloadToken=0,isFiring=false;
let aiming=false,crouchToggle=false,verticalVelocity=0,grounded=true,eyeHeight=1.7;
function buildWeaponModel(group,type,color=0x30383c){
 while(group.children.length){const child=group.children.pop();child.geometry?.dispose?.();if(Array.isArray(child.material))child.material.forEach(m=>m.dispose?.());else child.material?.dispose?.();}
 const dark=mat(color,.42),metal=new THREE.MeshStandardMaterial({color:0x171d20,metalness:.82,roughness:.28}),steel=new THREE.MeshStandardMaterial({color:0x879398,metalness:.9,roughness:.22}),polymer=mat(0x343d3d,.62),accent=mat(0x65716d,.5),rubber=mat(0x171a1b,.92);
 const part=(geo,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;};
 const cyl=(radius,length,m,x,y,z,axis='z',segments=16)=>part(new THREE.CylinderGeometry(radius,radius,length,segments),m,x,y,z,1,1,1,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
 const capsule=(m,x,y,z,sx,sy,sz,rz=0)=>part(new THREE.CapsuleGeometry(.5,.8,5,10),m,x,y,z,sx,sy,sz,0,0,rz);
 const sight=(x,z,large=false)=>{
  const h=large?.16:.105,w=large?.2:.13;
  part(new THREE.BoxGeometry(w,.035,.13),metal,x,.145,z);
  part(new THREE.BoxGeometry(.035,h,.045),accent,x-w*.42,.145+h*.5,z);
  part(new THREE.BoxGeometry(.035,h,.045),accent,x+w*.42,.145+h*.5,z);
  part(new THREE.BoxGeometry(w,.025,.045),metal,x,.145+h,z);
  if(large){part(new THREE.BoxGeometry(.018,.025,.025),new THREE.MeshBasicMaterial({color:0x8ee7a1}),x,.145+h,z-.005);}
 };
 if(type==='knife'){
  capsule(polymer,0,-.015,.12,.105,.085,.22);
  part(new THREE.BoxGeometry(.18,.035,.045),metal,0,.005,-.015);
  const blade=part(new THREE.ConeGeometry(.105,.55,5),steel,0,.025,-.34,1,.42,1,Math.PI/2);
  blade.rotation.x=Math.PI/2;
  part(new THREE.BoxGeometry(.035,.018,.36),metal,0,.06,-.28);
  for(let i=0;i<3;i++)part(new THREE.CylinderGeometry(.012,.012,.035,8),accent,-.045+i*.045,-.01,.12,'z');
 }else if(type==='pistol'){
  capsule(dark,0,.025,-.13,.105,.09,.33);
  capsule(polymer,0,-.17,.12,.085,.12,.14,-.18);
  cyl(.031,.36,metal,0,.025,-.39,'z',16);
  part(new THREE.BoxGeometry(.13,.035,.19),steel,0,.025,-.45);
  part(new THREE.TorusGeometry(.09,.018,8,16,Math.PI),metal,0,-.075,.015,1,1,1,Math.PI/2);
  capsule(rubber,0,-.17,.16,.092,.12,.1,-.18);
  sight(0,-.2,false);
  part(new THREE.BoxGeometry(.045,.045,.13),accent,0,.125,.03);
 }else{
  const sniper=type==='sniper',shotgun=type==='shotgun',smg=type==='smg';
  const bodyLen=sniper?1.05:shotgun?.88:smg?.68:.78;
  capsule(dark,0,0,-.08,.105,.095,bodyLen*.62);
  // Cano longo, boca metálica e compensador
  cyl(sniper?.035:shotgun?.052:.032,sniper?1.02:shotgun?.9:.72,metal,0,.025,-bodyLen*.72,'z',20);
  cyl(sniper?.045:.043,.09,steel,0,.025,-bodyLen*1.18,'z',20);
  // Guarda-mão arredondado e ranhuras laterais
  capsule(polymer,0,-.005,-.34,.115,.09,shotgun?.28:.25);
  for(let i=0;i<5;i++)part(new THREE.CylinderGeometry(.012,.012,.19,8),metal,-.108,-.035,-.49+i*.075,1,1,1,0,0,Math.PI/2);
  // Empunhadura ergonômica, guarda-mato e gatilho
  capsule(rubber,0,-.17,.12,.085,.13,.13,-.16);
  part(new THREE.TorusGeometry(.085,.014,8,16,Math.PI),metal,0,-.105,.035,1,1,1,Math.PI/2);
  part(new THREE.BoxGeometry(.018,.09,.025),steel,0,-.13,.015,1,1,1,-.22);
  // Carregador curvo ou tubo inferior da escopeta
  if(shotgun)cyl(.045,.68,metal,0,-.12,-.32,'z',16);
  else capsule(dark,0,-.16,.02,.07,.12,.18,-.08);
  // Coronha com borracha arredondada
  if(!smg&&!shotgun){
   capsule(polymer,0,-.025,.48,.09,.105,sniper?.32:.25);
   capsule(rubber,0,-.025,.66,.095,.12,.055);
  }else if(smg){capsule(polymer,0,-.015,.35,.075,.07,.18);}
  // Trilho superior, mira e conjunto óptico
  part(new THREE.BoxGeometry(.09,.035,bodyLen*.82),metal,0,.105,-.12);
  if(sniper){
   cyl(.075,.32,dark,0,.22,-.12,'z',20);
   cyl(.092,.055,steel,0,.22,-.28,'z',20);cyl(.092,.055,steel,0,.22,.04,'z',20);
   cyl(.058,.012,new THREE.MeshBasicMaterial({color:0x5c8790,transparent:true,opacity:.55}),0,.22,-.29,'z',20);
   part(new THREE.BoxGeometry(.12,.035,.2),metal,0,.12,-.12);
  }else{
   part(new THREE.BoxGeometry(.18,.12,.16),dark,0,.205,-.13);
   part(new THREE.BoxGeometry(.13,.018,.12),steel,0,.27,-.13);
   part(new THREE.BoxGeometry(.025,.07,.025),accent,0,.29,-.13);
   part(new THREE.BoxGeometry(.16,.025,.06),metal,0,.145,.2);
   sight(0,-.43,false);
  }
  // Parafusos, pinos e detalhes laterais
  for(const side of [-1,1]){
   cyl(.018,.018,steel,side*.108,.015,-.05,'x',12);
   cyl(.014,.018,accent,side*.108,-.055,.18,'x',10);
  }
 }
 const flash=new THREE.Group();flash.position.set(0,.025,type==='sniper'?-1.18:type==='shotgun'?-.88:type==='pistol'?-.55:type==='knife'?-.58:-.88);flash.visible=false;
 const glow=new THREE.Mesh(new THREE.SphereGeometry(.085,12,10),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.95}));glow.scale.set(.8,.8,1.8);flash.add(glow);
 const flare=new THREE.Mesh(new THREE.ConeGeometry(.1,.4,10),new THREE.MeshBasicMaterial({color:0xff9d3d,transparent:true,opacity:.72}));flare.rotation.x=-Math.PI/2;flare.position.z=-.2;flash.add(flare);
 const flashLight=new THREE.PointLight(0xffa34d,0,4,2);flashLight.position.z=-.1;flash.add(flashLight);group.add(flash);
 group.userData.flash=flash;group.userData.flashLight=flashLight;group.userData.weaponType=type;group.userData.skinColor=color;
}
buildWeaponModel(gun,currentWeapon);
const arms=new THREE.Group();camera.add(arms);
const sleeveMat=mat(operatorRoster[0].primary,.9),gloveMat=mat(operatorRoster[0].secondary,.88),armArmor=mat(0x343d3d,.62);
for(const side of [-1,1]){
 const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.42,4,8),sleeveMat);
 sleeve.position.set(.32+side*.17,-.48,-.34);sleeve.rotation.x=-.18;sleeve.rotation.z=side*.16;sleeve.castShadow=true;arms.add(sleeve);
 const elbow=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),armArmor);
 elbow.position.set(.32+side*.17,-.65,-.27);arms.add(elbow);
 const cuff=new THREE.Mesh(new THREE.BoxGeometry(.2,.13,.2),armArmor);
 cuff.position.set(.32+side*.16,-.36,-.48);cuff.rotation.z=side*.12;arms.add(cuff);
 const glove=new THREE.Mesh(new THREE.SphereGeometry(.105,12,9),gloveMat);
 glove.scale.set(.9,.72,1.3);glove.position.set(.32+side*.12,-.39,-.55);arms.add(glove);
 const knuckle=new THREE.Mesh(new THREE.BoxGeometry(.16,.055,.13),armArmor);
 knuckle.position.set(.32+side*.12,-.34,-.61);arms.add(knuckle);
 for(let finger=0;finger<4;finger++){
  const digit=new THREE.Mesh(new THREE.CapsuleGeometry(.018,.075,2,5),gloveMat);
  digit.position.set(.32+side*.12+(finger-1.5)*.035,-.43,-.63);digit.rotation.x=-.25;arms.add(digit);
 }
 const seam=new THREE.Mesh(new THREE.BoxGeometry(.13,.035,.018),armArmor);
 seam.position.set(.32+side*.17,-.49,-.235);arms.add(seam);
}
scene.add(camera);
function updateAmmoHud(){const d=weaponTypes[currentWeapon];document.querySelector('#ammo').textContent=currentWeapon==='knife'?'CORPO A CORPO':ammo+' / '+reserveAmmo;let label=document.querySelector('#weapon-name');if(!label){label=document.createElement('div');label.id='weapon-name';label.style.cssText='position:fixed;right:24px;bottom:68px;color:#c5f36b;font:800 13px sans-serif;letter-spacing:1.5px;text-shadow:0 2px 5px #000;z-index:8';root.appendChild(label);}label.textContent=d.name+' · '+(d.mode==='auto'?'AUTOMÁTICO':'SEMIAUTOMÁTICO');}
const pickupHint=document.createElement('div');pickupHint.id='pickup-hint';pickupHint.style.cssText='position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:10px 16px;background:#101a1ddd;border:1px solid #c5f36b;color:#fff;font:700 13px sans-serif;letter-spacing:1px;display:none;z-index:12;pointer-events:none';root.appendChild(pickupHint);
const worldPickups=[];
function createWorldWeapon(type,x,z){
 const g=new THREE.Group();g.position.set(x,.34,z);g.rotation.x=-Math.PI/2;g.rotation.z=Math.PI/2;
 buildWeaponModel(g,type);g.scale.setScalar(1.05);scene.add(g);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.035,6,24),new THREE.MeshBasicMaterial({color:0xc5f36b}));ring.rotation.x=Math.PI/2;ring.position.y=-.25;g.add(ring);
 worldPickups.push({group:g,type,ring});
}
createWorldWeapon('rifle',-3,18);createWorldWeapon('smg',4,17);createWorldWeapon('shotgun',-5,30);createWorldWeapon('sniper',6,31);
function createArena(index){
 const t=mapThemes[index],g=new THREE.Group(),blocks=[];
 const matArena=(color,rough=.9,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(220,220),matArena(t.ground,1));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;g.add(floor);
 const roadMat=matArena(t.road,1),wallMat=matArena(t.wall,.92),dark=matArena(0x20272b,.8),colors=[0x9b493b,0x3d6874,0xb18b4b,0x465c50,0x6b647a];
 function block(x,z,w,d,h,color,kind='building'){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),matArena(color,.88,kind==='container'?.2:0));m.position.set(x,h/2,z);m.castShadow=true;m.receiveShadow=true;g.add(m);blocks.push({x,z,w,d});return m;
  if(kind==='building'){
   const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.22,d+.3),dark);roof.position.set(x,h+.1,z);g.add(roof);
   for(let y=2.3;y<h-1;y+=3)for(let side of [-1,1]){const win=new THREE.Mesh(new THREE.BoxGeometry(1.2,.85,.05),matArena(index===4?0x52a9b2:0x354d5a,.2,.2));win.position.set(x+side*(w/2+.03),y,z+d/2+.04);g.add(win);}
  }
  if(kind==='container')for(let q=-Math.floor(w/2)+1;q<w/2;q+=1.1){const rib=new THREE.Mesh(new THREE.BoxGeometry(.05,h*.88,.04),matArena(0x252c30));rib.position.set(x+q,h/2,z+d/2+.03);g.add(rib);}
 }
 function road(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),roadMat);m.rotation.x=-Math.PI/2;m.position.set(x,.012,z);g.add(m);}
 road(0,0,15,220);road(0,0,220,15);
 if(index===1){
  [[-35,-35,25,22,9], [35,-35,24,22,11],[-35,35,24,22,8],[35,35,25,22,12],[-78,0,18,28,7],[78,0,18,28,7],[0,-78,30,16,8],[0,78,30,16,9]].forEach((p,i)=>block(...p,i%2?0xa98d65:0xc1a77b));
  [[-13,-25,12,1,2],[13,25,12,1,2],[-52,0,1,18,2],[52,0,1,18,2]].forEach(p=>block(...p,0x88704f,'wall'));
 }else if(index===2){
  [[-42,-48,34,28,13],[42,-48,34,28,13],[-42,48,34,28,11],[42,48,34,28,11],[0,-82,48,14,8],[0,82,48,14,8]].forEach(p=>block(...p,0x82949d));
  [[-18,0,2,22,2],[18,0,2,22,2],[0,-22,22,2,2],[0,22,22,2,2]].forEach(p=>block(...p,0x879ca5,'wall'));
 }else if(index===3){
  [[-58,-55,40,28,12],[58,55,40,28,12],[-75,0,16,35,9],[75,0,16,35,9]].forEach(p=>block(...p,0x56666a));
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=-48+c*32,z=-30+r*30;block(x,z,12,5,2.6,colors[(r+c)%5],'container');if((r+c)%2===0)block(x,z,12,5,2.6,colors[(r+c+2)%5],'container').position.y=5.2;}
 }else{
  [[-42,-42,25,22,25],[42,-42,25,22,31],[-42,42,25,22,20],[42,42,25,22,28],[-82,-5,17,25,16],[82,5,17,25,19],[0,-84,28,15,23],[0,84,28,15,26]].forEach((p,i)=>block(...p,[0x303b4b,0x42424f,0x283a47][i%3]));
  for(let x of [-70,-35,35,70])for(let z of [-70,70]){const l=new THREE.PointLight(0x52d6c7,1.5,22);l.position.set(x,5,z);g.add(l);}
 }
 for(let i=0;i<10;i++){const x=((i*37)%150)-75,z=((i*53)%150)-75;if(Math.abs(x)<24&&Math.abs(z)<24)continue;block(x,z,4.2,2.1,1.25,index===1?0x8a7657:index===2?0x657a84:index===3?0x59686a:0x48545b,'wall');}
 [[0,-110,220,2],[0,110,220,2],[-110,0,2,220],[110,0,2,220]].forEach(p=>block(...p,5,t.wall,'wall'));
 return {group:g,blocks};
}
for(let i=1;i<5;i++){const a=createArena(i);a.group.visible=false;scene.add(a.group);arenaGroups.push(a);}
function selectMap(index,announce=true){
 activeMapIndex=index;const t=mapThemes[index];activeMapSize=index===0?360:220;
 legacyWorldObjects.forEach(o=>o.visible=index===0);sky.visible=index===0;arenaGroups.forEach((a,i)=>a.group.visible=i===index-1);
 buildings.splice(0,buildings.length,...(index===0?cityBuildingData:arenaGroups[index-1].blocks));
 scene.background.setHex(t.sky);scene.fog.color.setHex(t.fog);scene.fog.density=t.density;
 const spawn=index===0?[[0,24],[-7,-16],[7,-34],[-8,39],[8,58],[0,-70],[-15,12],[15,-4],[-2,73],[-112,-122],[118,-132],[-132,122],[132,132]]:[[0,24],[-12,-12],[12,-12],[-12,12],[12,12],[-38,-38],[38,-38],[-38,38],[38,38],[-72,0],[72,0],[0,-72],[0,72]];
 people.forEach((p,i)=>p.group.position.set(spawn[(i+1)%spawn.length][0],0,spawn[(i+1)%spawn.length][1]));
 operatorModels.forEach((p,i)=>p.group.position.set((i%3-1)*7,0,((i/3)|0)*5-5));
 camera.position.set(0,1.7,24);camera.rotation.set(0,0,0);
 worldPickups.forEach((p,i)=>{const pos=[[-3,18],[4,17],[-5,30],[6,31]][i%4];p.group.position.set(pos[0],.34,pos[1]);});
 document.querySelector('#status').textContent='MAPA · '+t.name;
 document.querySelectorAll('.map-card').forEach((b,i)=>b.classList.toggle('active',i===index));
 if(announce)notify('MAPA SELECIONADO · '+t.name);
 drawMinimap();
}
document.querySelectorAll('.map-card').forEach(b=>b.addEventListener('click',()=>selectMap(Number(b.dataset.map))));


// LOBBY 3D — sala tática de preparação antes da partida.
function buildLobbyRoom(){
 const g=new THREE.Group();lobbyGroup=g;
 const standard=(color,rough=.7,metal=.1,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:emissive?0.8:0});
 const wall=standard(0x202b32,.86,.2),floor=standard(0x141c22,.88,.18),trim=standard(0x65747a,.55,.55),black=standard(0x0b1117,.7,.35),glass=standard(0x172b35,.2,.55),lime=standard(0xc7e879,.3,.2,0x769c36),screen=standard(0x12343b,.25,.3,0x0a3b42);
 function part(geo,material,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
 }
 // Piso industrial modular, paredes blindadas e teto com vigas.
 part(new THREE.BoxGeometry(26,.35,24),floor,0,-.22,0,1,1,1);
 for(let x=-12;x<=12;x+=2)part(new THREE.BoxGeometry(.025,.012,23),trim,x,-.035,0);
 part(new THREE.BoxGeometry(26,10,.5),wall,0,5,-11.8);
 part(new THREE.BoxGeometry(.5,10,24),wall,-13,5,0);
 part(new THREE.BoxGeometry(.5,10,24),wall,13,5,0);
 part(new THREE.BoxGeometry(26,.45,24),black,0,10.1,0);
 // Faixa de vidro blindado no fundo, com montantes metálicos.
 part(new THREE.BoxGeometry(17,4.3,.12),glass,0,5.7,-11.48);
 for(let x=-8;x<=8;x+=2)part(new THREE.BoxGeometry(.09,4.4,.18),trim,x,5.7,-11.35);
 part(new THREE.BoxGeometry(17,.09,.18),trim,0,3.55,-11.35);
 part(new THREE.BoxGeometry(17,.09,.18),trim,0,7.85,-11.35);
 // Painéis laterais, portas e armários de equipamento.
 for(const side of [-1,1]){
  const x=side*12.68;
  part(new THREE.BoxGeometry(.18,7.2,5.2),black,x,4.4,-3.8);
  part(new THREE.BoxGeometry(.22,5.7,3.8),wall,x-side*.12,4.2,-3.8);
  for(let y=2;y<=7;y+=1.7)part(new THREE.BoxGeometry(.16,.035,3.6),trim,x-side*.24,y,-3.8);
  for(let z=-8;z<=8;z+=4)part(new THREE.BoxGeometry(.25,8,.25),trim,x,4.1,z);
 }
 // Plataforma central com iluminação de contorno.
 part(new THREE.BoxGeometry(12,.35,5.8),black,0,.18,-2.4);
 part(new THREE.BoxGeometry(11.6,.12,5.4),trim,0,.4,-2.4);
 part(new THREE.BoxGeometry(10.8,.08,4.8),standard(0x27343a,.5,.3),0,.51,-2.4);
 for(const x of [-5.7,5.7])part(new THREE.BoxGeometry(.08,.08,5.4),lime,x,.48,-2.4);
 // Bancadas de armamento nos dois flancos.
 for(const side of [-1,1]){
  const x=side*9.3;
  part(new THREE.BoxGeometry(3.8,1.2,1.3),black,x,1.05,-1.8);
  part(new THREE.BoxGeometry(3.6,.08,1.18),trim,x,1.68,-1.8);
  for(let i=0;i<3;i++){
   part(new THREE.BoxGeometry(.7,1.9,.18),standard(0x303c41,.6,.65),x-1.15+i*1.15,2.7,-2.8);
   part(new THREE.BoxGeometry(.45,.08,.08),lime,x-1.15+i*1.15,3.5,-2.68);
  }
  part(new THREE.BoxGeometry(3.5,1.35,.12),screen,x,4.5,-10.95);
  for(let i=0;i<5;i++)part(new THREE.BoxGeometry(.28,.08,.03),lime,x-1.2+i*.55,4.25,-10.86);
 }
 // Luzes lineares no teto e colunas de sinalização.
 for(const x of [-9,-4.5,0,4.5,9]){
  part(new THREE.BoxGeometry(.09,.08,17),lime,x,9.78,-1.5);
  part(new THREE.BoxGeometry(.22,8.5,.22),trim,x,4.7,-10.9);
 }
 // Terminais táticos e monitores de parede.
 for(let i=0;i<3;i++){
  const x=-4+i*4;
  part(new THREE.BoxGeometry(2.7,1.7,.18),black,x,6.3,-11.05);
  part(new THREE.BoxGeometry(2.45,1.42,.04),screen,x,6.3,-10.94);
  for(let n=0;n<4;n++)part(new THREE.BoxGeometry(1.9-n*.22,.045,.025),lime,x-.1,6.72-n*.22,-10.89);
 }
 // Bancos, caixas de munição e detalhes no chão.
 for(const side of [-1,1]){
  const x=side*7.1;
  part(new THREE.BoxGeometry(2.3,.55,1.1),standard(0x303b40,.85),x,.32,5.8);
  part(new THREE.BoxGeometry(2.2,.12,1.05),trim,x,.66,5.8);
  for(let n=0;n<2;n++)part(new THREE.BoxGeometry(.8,.65,.65),standard(0x4a554c,.9),x+side*(n?-.5:.5),1.05,7.1);
 }
 // Sinalização no chão e faixas de segurança.
 for(const x of [-5.8,5.8])for(let z=-7;z<8;z+=1.1)part(new THREE.BoxGeometry(.12,.015,.55),lime,x,.0,z);
 const ambient=new THREE.PointLight(0x8ab5c0,1.1,28);ambient.position.set(0,7,0);g.add(ambient);
 for(const x of [-9,0,9]){const l=new THREE.PointLight(0xc7e879,1.25,13);l.position.set(x,7.8,-4);g.add(l);}
 const front=new THREE.PointLight(0xd9e5e8,2.2,18);front.position.set(0,5,7);g.add(front);
 const back=new THREE.PointLight(0x477b8d,1.8,18);back.position.set(0,6,-9);g.add(back);
 return g;
}
function refreshLobbyOperatorStage(){
 if(!operatorModels.length)return;
 const slots=[[-6.2,-3.4],[-4.1,-2.7],[-2.1,-2.3],[2.1,-2.3],[4.1,-2.7],[6.2,-3.4]];
 operatorModels.forEach((p,i)=>{
  const chosen=i===selectedOperator,slot=chosen?[0,-1.45]:slots[i];
  p.group.visible=true;p.group.position.set(slot[0],0,slot[1]);
  p.group.rotation.y=0;p.group.scale.setScalar(chosen?1.38:.76);
 });
}
const isGamePage=document.body.classList.contains('game-page');
function showLobby(){
 if(isGamePage){lobbyMode=false;document.body.classList.remove('lobby-mode');if(lobbyGroup)lobbyGroup.visible=false;return;}
 if(!lobbyGroup)return;
 lobbyMode=true;locked=false;
 legacyWorldObjects.forEach(o=>o.visible=false);sky.visible=false;
 arenaGroups.forEach(a=>a.group.visible=false);
 people.forEach(p=>p.group.visible=false);worldPickups.forEach(p=>p.group.visible=false);
 lobbyGroup.visible=true;scene.background.set(0x080e14);scene.fog=null;
 refreshLobbyOperatorStage();
 camera.position.set(0,2.8,12.8);camera.rotation.set(0,0,0);camera.lookAt(0,1.8,-2.6);camera.fov=48;camera.updateProjectionMatrix();
 document.body.classList.add('lobby-mode');
 document.querySelector('#status').textContent='CENTRO DE OPERAÇÕES · SALA DE PREPARAÇÃO';
 document.querySelector('#lobby-map-name').textContent=mapThemes[activeMapIndex].name;
 document.querySelector('#lobby-selected-name').textContent=operatorRoster[selectedOperator].name;
 document.querySelector('#lobby-selected-role').textContent=operatorRoster[selectedOperator].role;
}
buildLobbyRoom();
lobbyGroup.visible=false;

function nearestPickup(){
 let best=null,dist=2.8;
 for(const p of worldPickups){const d=Math.hypot(camera.position.x-p.group.position.x,camera.position.z-p.group.position.z);if(d<dist){dist=d;best=p;}}
 return best;
}
function pickupWeapon(){
 const p=nearestPickup();if(!p){notify('NENHUMA ARMA AO ALCANCE');return;}
 const old=currentWeapon;currentWeapon=p.type;ammo=weaponTypes[currentWeapon].mag;reserveAmmo=weaponTypes[currentWeapon].reserve;swapAnim=1;weaponKick=0;weaponSideKick=0;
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
 const ctx=miniCtx,w=miniCanvas.width,h=miniCanvas.height,scale=w/activeMapSize,offset=activeMapSize/2;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#343b3d';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#68716d';
 for(const b of buildings){
  const x=(b.x-b.w/2+offset)*scale,y=(b.z-b.d/2+offset)*scale;
  ctx.fillRect(x,y,b.w*scale,b.d*scale);
  ctx.strokeStyle='#a8ada5';ctx.lineWidth=.7;ctx.strokeRect(x,y,b.w*scale,b.d*scale);
 }
 ctx.strokeStyle='#b9ad83';ctx.lineWidth=1.2;
 for(const p of (activeMapIndex===0?[-80,0,80]:[-50,0,50])){
  const q=(p+180)*scale;ctx.beginPath();ctx.moveTo(q,0);ctx.lineTo(q,h);ctx.stroke();ctx.beginPath();ctx.moveTo(0,q);ctx.lineTo(w,q);ctx.stroke();
 }
 for(const p of people){const x=(p.group.position.x+offset)*scale,y=(p.group.position.z+offset)*scale;ctx.fillStyle='#e5b45b';ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();}
 const px=(camera.position.x+offset)*scale,py=(camera.position.z+offset)*scale;
 ctx.save();ctx.translate(px,py);ctx.rotate(-camera.rotation.y);
 ctx.fillStyle='#c5f36b';ctx.strokeStyle='#10170a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}

let selectedOperator=0;const operatorCards=[...document.querySelectorAll('.operator-card')];const operatorDescriptions=[['VARGAS · ASSALTO','Operador de entrada com colete modular e equipamento de combate.'],['MAYA · MÉDICA','Especialista de suporte com bolsa médica e identificação de socorro.'],['GHOST · RECONHECIMENTO','Observador equipado para reconhecimento e vigilância de longa distância.'],['ROCHA · ENGENHEIRO','Especialista técnico com ferramentas e dispositivos de campo.'],['NOVA · CONTENÇÃO','Operadora de resposta especial com proteção e equipamento de controle.'],['ATLAS · BREACHER','Especialista de entrada pesada com proteção reforçada.']];operatorCards.forEach(card=>card.addEventListener('click',()=>{selectedOperator=Number(card.dataset.operator);sleeveMat.color.setHex(operatorRoster[selectedOperator].primary);gloveMat.color.setHex(operatorRoster[selectedOperator].secondary);operatorCards.forEach((c,i)=>c.classList.toggle('active',i===selectedOperator));const d=operatorDescriptions[selectedOperator];document.querySelector('#operator-detail').innerHTML='<b>'+d[0]+'</b><span>'+d[1]+'</span>';document.querySelector('#lobby-selected-name').textContent=operatorRoster[selectedOperator].name;document.querySelector('#lobby-selected-role').textContent=operatorRoster[selectedOperator].role;refreshLobbyOperatorStage();notify('OPERADOR SELECIONADO · '+operatorRoster[selectedOperator].name);}));
const start=document.querySelector('#start-screen'),toast=document.querySelector('#toast');
function notify(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove('show'),1900)}
const startButton=document.querySelector('#start');
if(startButton)startButton.addEventListener('click',()=>{
 if(!isGamePage){location.href='./game.html';return;}
 try{
  const result=renderer.domElement.requestPointerLock();
  if(result&&typeof result.catch==='function')result.catch(error=>notify('NÃO FOI POSSÍVEL ATIVAR O MOUSE: '+error.message));
 }catch(error){notify('ERRO AO INICIAR: '+error.message);}
 });
if(!isGamePage)document.querySelector('#return-lobby').addEventListener('click',()=>{location.href='./index.html';});
const findMatchButton=document.querySelector('#find-match');if(findMatchButton)findMatchButton.addEventListener('click',()=>{const f=document.querySelector('#lobby-feedback');f.textContent='MATCHMAKING ONLINE AINDA NÃO CONECTADO. O modo multijogador será ativado em uma próxima etapa.';notify('SERVIÇO DE PARTIDAS ONLINE INDISPONÍVEL');});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(locked){start.style.display='none';document.body.classList.remove('lobby-mode');}else{start.style.display=isGamePage?'grid':'block';showLobby();}});
function equipWeapon(type){
 if(!weaponTypes[type]||type===currentWeapon)return;
 reloadToken++;reloading=false;isFiring=false;aiming=false;document.body.classList.remove('is-aiming');
 currentWeapon=type;ammo=weaponTypes[type].mag;reserveAmmo=weaponTypes[type].reserve;swapAnim=1;weaponKick=0;weaponSideKick=0;
 buildWeaponModel(gun,currentWeapon,inventoryWeaponSkinColor());updateAmmoHud();notify('EQUIPADO · '+weaponTypes[type].name);
}
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;
 if(e.code==='Digit1'&&locked){equipWeapon('rifle');return;}
 if(e.code==='Digit2'&&locked){equipWeapon('pistol');return;}
 if(e.code==='Digit3'&&locked){equipWeapon('knife');return;}
 if(e.code==='KeyE'&&locked)pickupWeapon();
 if(e.code==='KeyR')reloadWeapon();
 if(e.code==='KeyC'&&locked)crouchToggle=!crouchToggle;
 if(e.code==='Space'&&locked&&grounded){e.preventDefault();verticalVelocity=6.4;grounded=false;}
});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(!locked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x-=e.movementY*.0022;camera.rotation.x=Math.max(-1.48,Math.min(1.48,camera.rotation.x));lookSwayX=THREE.MathUtils.clamp(lookSwayX+e.movementX*.0008,-.07,.07);lookSwayY=THREE.MathUtils.clamp(lookSwayY+e.movementY*.00065,-.055,.055);});
document.addEventListener('contextmenu',e=>{if(locked)e.preventDefault();});
document.addEventListener('mousedown',e=>{if(locked&&e.button===2){aiming=true;document.body.classList.add('is-aiming');}});
document.addEventListener('mouseup',e=>{if(e.button===2){aiming=false;document.body.classList.remove('is-aiming');}});
function reloadWeapon(){
 const def=weaponTypes[currentWeapon];
 if(reloading||ammo>=def.mag||reserveAmmo<=0){if(reserveAmmo<=0)notify('SEM MUNIÇÃO RESERVA');return;}
 reloading=true;reloadAnim=1;const token=++reloadToken;notify('RECARREGANDO · '+def.name);
 setTimeout(()=>{if(token!==reloadToken)return;const need=def.mag-ammo,take=Math.min(need,reserveAmmo);ammo+=take;reserveAmmo-=take;reloading=false;updateAmmoHud();notify('RECARREGADO');},def.reloadMs);
}
// Marcas persistentes de impacto em fachadas, com limite para proteger o desempenho.
const bulletImpacts=[];
const impactHoleMat=new THREE.MeshBasicMaterial({color:0x11100e,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const impactRimMat=new THREE.MeshStandardMaterial({color:0x37332e,roughness:1,side:THREE.DoubleSide,depthWrite:false});
const impactDustMat=new THREE.MeshBasicMaterial({color:0x9a8d78,transparent:true,opacity:.7});
function createWallBulletImpact(hit){
 if(!hit||!hit.face)return;
 const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
 const mark=new THREE.Group();mark.position.copy(hit.point).addScaledVector(normal,.012);mark.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
 const outer=new THREE.Mesh(new THREE.CircleGeometry(.105,16),impactRimMat);outer.position.z=.001;mark.add(outer);
 const hole=new THREE.Mesh(new THREE.CircleGeometry(.067,16),impactHoleMat);hole.position.z=.004;mark.add(hole);
 const nick=new THREE.Mesh(new THREE.RingGeometry(.073,.095,16),new THREE.MeshBasicMaterial({color:0x171613,side:THREE.DoubleSide,transparent:true,opacity:.9}));nick.position.z=.006;mark.add(nick);
 scene.add(mark);bulletImpacts.push({group:mark,life:32,maxLife:32});
 if(bulletImpacts.length>90){const old=bulletImpacts.shift();scene.remove(old.group);old.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
}
function fireWeapon(){
 if(!locked||reloading)return;
 const now=performance.now(),def=weaponTypes[currentWeapon];
 if(now-lastShot<def.rate)return;
 if(currentWeapon==='knife'){
  lastShot=now;weaponKick=.11;swapAnim=.08;
  const targets=people.flatMap(p=>p.hitboxes.map(object=>({object,person:p})));
  const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);ray.far=def.range;
  const hit=ray.intersectObjects(targets.map(t=>t.object),false)[0];
  if(hit){const target=targets.find(t=>t.object===hit.object);if(target&&target.person.health>0){target.person.health-=def.damage;if(target.person.health<=0){scene.remove(target.person.group);people.splice(people.indexOf(target.person),1);const pedestrianIndex=pedestrians.indexOf(target.person);if(pedestrianIndex>=0)pedestrians.splice(pedestrianIndex,1);notify('ALVO NEUTRALIZADO · FACA');}else notify('GOLPE DE FACA');return;}}
  notify('GOLPE NO AR');return;
 }
 if(ammo<=0){if(!fireWeapon.emptyNotice){notify('SEM MUNIÇÃO · PRESSIONE R');fireWeapon.emptyNotice=true;}return;}
 fireWeapon.emptyNotice=false;lastShot=now;ammo--;updateAmmoHud();
 weaponKick=Math.min(.24,weaponKick+(currentWeapon==='sniper'?.19:currentWeapon==='shotgun'?.15:.075));
 weaponSideKick+=(Math.random()-.5)*.035;flashTime=.055;
 if(gun.userData.flash){gun.userData.flash.visible=true;gun.userData.flashLight.intensity=3.8;}
 // Rastreador balístico curto e visível por alguns quadros, partindo da linha da arma.
 const shotDirection=new THREE.Vector3();camera.getWorldDirection(shotDirection);
 const muzzleStart=camera.position.clone().add(shotDirection.clone().multiplyScalar(.72)).add(new THREE.Vector3(.22,-.16,0).applyQuaternion(camera.quaternion));
 const tracerEnd=muzzleStart.clone().add(shotDirection.multiplyScalar(currentWeapon==='sniper'?95:34));
 const tracerGeometry=new THREE.BufferGeometry().setFromPoints([muzzleStart,tracerEnd]);
 const tracer=new THREE.Line(tracerGeometry,new THREE.LineBasicMaterial({color:currentWeapon==='sniper'?0xffd58a:0xffe7b0,transparent:true,opacity:.82}));
 scene.add(tracer);bulletTracers.push({mesh:tracer,life:.075});

 if(currentWeapon!=='sniper'){
  const casing=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.11,8),new THREE.MeshStandardMaterial({color:0xb58a42,metalness:.78,roughness:.28}));
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  casing.position.copy(camera.position).add(right.clone().multiplyScalar(.43)).add(up.clone().multiplyScalar(-.18));casing.quaternion.copy(camera.quaternion);scene.add(casing);
  shellCasings.push({mesh:casing,velocity:right.multiplyScalar(1.25+Math.random()).add(up.multiplyScalar(.9+Math.random()*.5)),life:7.5,bounces:0});
 }
 const targets=people.flatMap(p=>p.hitboxes.map(object=>({object,person:p})));
 // A marca só aparece se a parede estiver antes de qualquer personagem no eixo do disparo.
 const wallRay=new THREE.Raycaster();wallRay.setFromCamera(new THREE.Vector2(0,0),camera);wallRay.far=def.range;
 const wallHit=wallRay.intersectObjects(buildingMeshes,false)[0];
 const centerTargetHit=wallRay.intersectObjects(targets.map(t=>t.object),false)[0];
 if(wallHit&&(!centerTargetHit||wallHit.distance<centerTargetHit.distance))createWallBulletImpact(wallHit);
 const directions=[];
 for(let i=0;i<def.pellets;i++){
  const movingPenalty=(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)?1.35:1;
  const spread=def.spread*(aiming?.38:1)*movingPenalty*((keys.ControlLeft||keys.ControlRight||crouchToggle)?.82:1);
  directions.push(new THREE.Vector2((Math.random()-.5)*spread,(Math.random()-.5)*spread));
 }
 let hitAny=false;
 for(const offset of directions){
  const ray=new THREE.Raycaster();ray.setFromCamera(offset,camera);ray.far=def.range;
  const hit=ray.intersectObjects(targets.map(t=>t.object),false)[0];if(!hit)continue;
  const target=targets.find(t=>t.object===hit.object);if(!target||target.person.health<=0)continue;
  const headshot=hit.object===target.person.hitboxes[1];
  target.person.health-=def.damage*(headshot?2:1);hitAny=true;
  if(target.person.health<=0){
   scene.remove(target.person.group);people.splice(people.indexOf(target.person),1);const pedestrianIndex=pedestrians.indexOf(target.person);if(pedestrianIndex>=0)pedestrians.splice(pedestrianIndex,1);
   notify((headshot?'TIRO NA CABEÇA · ':'ALVO NEUTRALIZADO · ')+def.name);
  }else if(headshot)notify('TIRO NA CABEÇA');
 }

 if(!hitAny)notify('DISPARO · '+def.name);
}
document.addEventListener('mousedown',e=>{if(!locked||e.button!==0)return;isFiring=true;fireWeapon();});
document.addEventListener('mouseup',e=>{if(e.button===0)isFiring=false;});
document.addEventListener('pointerlockchange',()=>{if(!locked){isFiring=false;aiming=false;document.body.classList.remove('is-aiming');}});
function animateNpcFace(person,dt,time){
 if(!person.faceMeshes?.length)return;
 if(time>=person.faceNextBlink){
  person.faceBlinkStart=time;
  person.faceNextBlink=time+2.4+Math.random()*3.6;
 }
 const blinkAge=time-person.faceBlinkStart;
 const blink=blinkAge>=0&&blinkAge<.17?Math.sin(Math.PI*blinkAge/.17):0;
 const glance=Math.sin(time*.37+(person.phase||0))*.035;
 const glanceY=Math.sin(time*.23+(person.phase||0)*1.7)*.018;
 person.faceMeshes.forEach(mesh=>{
  const dict=mesh.morphTargetDictionary,weights=mesh.morphTargetInfluences;
  const set=(name,value)=>{const idx=dict[name];if(idx!==undefined)weights[idx]=value;};
  set('eyeBlinkLeft',blink);set('eyeBlinkRight',blink);
  set('mouthSmileLeft',person.faceSmile);set('mouthSmileRight',person.faceSmile*.92);
  set('cheekSquintLeft',person.faceSmile*.18);set('cheekSquintRight',person.faceSmile*.18);
 });
 if(person.headBone){
  person.headBone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(glanceY,glance*.35,0)));
 }
 person.eyeBones?.forEach((bone,i)=>{
  const rest=person.eyeRest?.[i];if(!rest)return;
  bone.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(glanceY*.35,glance*(i===0?1:.92),0)));
 });
}
const clock=new THREE.Clock();
const baseFov=78;
function collides(pos){return Math.abs(pos.x)>activeMapSize/2-2||Math.abs(pos.z)>activeMapSize/2-2||buildings.some(b=>Math.abs(pos.x-b.x)<b.w/2+1.1&&Math.abs(pos.z-b.z)<b.d/2+1.1)}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 updateNaturalWorld(dt,clock.elapsedTime);
 if(locked&&isFiring&&weaponTypes[currentWeapon].mode==='auto')fireWeapon();
  people.concat(operatorModels).forEach(p=>{if(p.mixer)p.mixer.update(dt);});
  pedestrians.forEach(p=>animateNpcFace(p,dt,clock.elapsedTime));
 const animateHuman=(p)=>{
  const t=clock.elapsedTime*1.65+p.phase;
  p.legs.forEach((leg,i)=>{const stride=Math.sin(t+i*Math.PI);leg.hip.rotation.x=stride*.025;leg.shin.rotation.x=Math.max(0,-stride)*.035;});
  p.arms.forEach((arm,i)=>{arm.arm.rotation.x=Math.sin(t+i*Math.PI)*.018;arm.fore.rotation.x=.08+Math.max(0,Math.sin(t+i*Math.PI))*.025;});
  p.group.position.y=Math.sin(t*1.15)*.008;p.group.rotation.z=Math.sin(t*.55)*.006;
 };

 // Colisão compartilhada: pedestres e veículos respeitam volumes sólidos dos edifícios.
 const blockedByBuilding=(x,z,padding=0)=>buildings.some(b=>Math.abs(x-b.x)<b.w/2+padding&&Math.abs(z-b.z)<b.d/2+padding);
 const insideStreetBounds=(x,z)=>Math.abs(x)<176&&Math.abs(z)<176;
 // Pedestres só avançam quando todo o próximo passo está livre; nunca atravessam paredes.
 pedestrians.forEach(p=>{
  const target=p.npcRoute[p.npcTarget],dx=target.x-p.group.position.x,dz=target.z-p.group.position.z;
  const distance=Math.hypot(dx,dz);
  if(distance<.65){p.npcTarget=(p.npcTarget+1)%p.npcRoute.length;return;}
  const step=Math.min(distance,p.npcSpeed*dt),nx=p.group.position.x+dx/distance*step,nz=p.group.position.z+dz/distance*step;
  if(insideStreetBounds(nx,nz)&&!blockedByBuilding(nx,nz,.48)){
   p.group.position.x=nx;p.group.position.z=nz;p.group.rotation.y=Math.atan2(dx,dz);
  }else{
   // Se um trajeto for obstruído, tenta contornar por um dos lados antes de escolher outro waypoint.
   const sideA={x:p.group.position.x+(-dz/distance)*step,z:p.group.position.z+(dx/distance)*step};
   const sideB={x:p.group.position.x+(dz/distance)*step,z:p.group.position.z+(-dx/distance)*step};
   const detour=[sideA,sideB].find(q=>insideStreetBounds(q.x,q.z)&&!blockedByBuilding(q.x,q.z,.48));
   if(detour){const mx=detour.x-p.group.position.x,mz=detour.z-p.group.position.z;p.group.position.x=detour.x;p.group.position.z=detour.z;p.group.rotation.y=Math.atan2(mx,mz);}
   else p.npcTarget=(p.npcTarget+1)%p.npcRoute.length;
  }
 });
 // Veículos verificam a área ocupada à frente; ao encontrar um prédio, freiam e retornam pela via.
 // Atualiza vida das marcas de tiro; fade suave antes de remover.
 for(let i=bulletImpacts.length-1;i>=0;i--){
  const impact=bulletImpacts[i];impact.life-=dt;
  const opacity=THREE.MathUtils.clamp(impact.life/impact.maxLife,0,1);
  impact.group.children.forEach(mesh=>{if(mesh.material.transparent)mesh.material.opacity=opacity;});
  if(impact.life<=0){scene.remove(impact.group);impact.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});bulletImpacts.splice(i,1);}
 }
 traffic.forEach(car=>{
  const next=car.position+car.speed*dt;
  const nx=car.axis==='z'?car.lane:next,nz=car.axis==='z'?next:car.lane;
  if(blockedByBuilding(nx,nz,2.55)){
   car.speed*=-1;
   car.group.rotation.y=car.axis==='x'?(car.speed>0?Math.PI/2:-Math.PI/2):(car.speed>0?0:Math.PI);
  }else{
   car.position=next;
   if(car.position>168)car.position=-168;if(car.position< -168)car.position=168;
   if(car.axis==='z')car.group.position.z=car.position;else car.group.position.x=car.position;
  }
  car.wheels.forEach(w=>{w.rotation.x+=Math.abs(car.speed)*dt*1.8;});
 });
 people.forEach(animateHuman);operatorModels.forEach(animateHuman);
 pedestrians.forEach(p=>{
  const phase=clock.elapsedTime*5.2+p.phase;
  p.legs.forEach((leg,i)=>{const stride=Math.sin(phase+i*Math.PI);leg.hip.rotation.x=stride*.48;leg.shin.rotation.x=Math.max(0,-stride)*.72;});
  p.arms.forEach((arm,i)=>{arm.arm.rotation.x=Math.sin(phase+i*Math.PI+Math.PI)*.32;arm.fore.rotation.x=.12+Math.max(0,Math.sin(phase+i*Math.PI))*.12;});
  p.group.position.y=Math.abs(Math.sin(phase*2))*.025;
 });

 if(locked){
  const crouching=!!(keys.ControlLeft||keys.ControlRight||crouchToggle);
  const sprinting=!!((keys.ShiftLeft||keys.ShiftRight)&&!crouching&&!aiming);
  const speed=(crouching?3.15:sprinting?10:aiming?4.1:6)*weaponTypes[currentWeapon].move*dt;
  const forward=new THREE.Vector3(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));
  const right=new THREE.Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
  const moving=move.lengthSq()>.0001;
  if(moving){move.normalize().multiplyScalar(speed);const next=camera.position.clone().add(move);if(!collides(next))camera.position.copy(next);else{const nx=camera.position.clone().add(new THREE.Vector3(move.x,0,0));const nz=camera.position.clone().add(new THREE.Vector3(0,0,move.z));if(!collides(nx))camera.position.x=nx.x;if(!collides(nz))camera.position.z=nz.z;}}
  if(moving)moveBob+=dt*(sprinting?13:9);else moveBob*=Math.max(0,1-dt*8);
  const targetEye=crouching?1.12:1.7;eyeHeight=THREE.MathUtils.damp(eyeHeight,targetEye,14,dt);
  verticalVelocity-=18*dt;camera.position.y+=verticalVelocity*dt;
  const floorY=eyeHeight+(moving?Math.abs(Math.sin(moveBob))*(sprinting?.075:.038):0);
  if(camera.position.y<=floorY){if(!grounded&&lastVerticalVelocity< -3)landImpact=Math.min(.22,Math.abs(lastVerticalVelocity)*.018);camera.position.y=floorY;verticalVelocity=0;grounded=true;}else grounded=false;
 lastVerticalVelocity=verticalVelocity;
  const targetFov=aiming?(currentWeapon==='sniper'?25:48):(sprinting&&moving?baseFov+5:baseFov);camera.fov=THREE.MathUtils.damp(camera.fov,targetFov,aiming?15:7,dt);camera.updateProjectionMatrix();
  elapsed=Math.max(0,elapsed-dt);const mm=String(Math.floor(elapsed/60)).padStart(2,'0'),ss=String(Math.floor(elapsed%60)).padStart(2,'0');document.querySelector('#timer').textContent=mm+':'+ss;
  if(elapsed===0)document.querySelector('#status').textContent='TEMPO DE TREINO ENCERRADO';
 }
 const movingNow=locked&&(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
 const crouchingNow=locked&&(keys.ControlLeft||keys.ControlRight||crouchToggle),sprintingNow=locked&&(keys.ShiftLeft||keys.ShiftRight)&&movingNow&&!crouchingNow&&!aiming;
 const walkPhase=moveBob,walkAmount=movingNow?1:0,aimOffset=aiming?1:0;
 const stride=Math.sin(walkPhase),bounce=Math.abs(Math.cos(walkPhase));
 const swayTarget=movingNow?Math.sin(walkPhase*.5)*(sprintingNow?.026:.014):0;weaponSway=THREE.MathUtils.damp(weaponSway,swayTarget,8,dt);
 lookSwayX=THREE.MathUtils.damp(lookSwayX,0,10,dt);lookSwayY=THREE.MathUtils.damp(lookSwayY,0,10,dt);
 weaponKick=THREE.MathUtils.damp(weaponKick,0,13,dt);weaponSideKick=THREE.MathUtils.damp(weaponSideKick,0,11,dt);
 reloadAnim=THREE.MathUtils.damp(reloadAnim,0,2.8,dt);swapAnim=THREE.MathUtils.damp(swapAnim,0,9,dt);landImpact=THREE.MathUtils.damp(landImpact,0,11,dt);
 const desiredGunX=THREE.MathUtils.lerp(gunHome.x,.04,aimOffset),desiredGunY=THREE.MathUtils.lerp(gunHome.y,-.19,aimOffset),desiredGunZ=THREE.MathUtils.lerp(gunHome.z,-.42,aimOffset);
 const runLower=sprintingNow?.105:0,crouchLower=crouchingNow?.045:0;
 const walkX=stride*(sprintingNow?.027:.014)*walkAmount,walkY=bounce*(sprintingNow?.034:.018)*walkAmount;
 gun.position.set(desiredGunX+weaponSway*(1-aimOffset*.85)+weaponSideKick+walkX+lookSwayX*.55,desiredGunY+walkY-runLower-crouchLower-landImpact-reloadAnim*.13+swapAnim*.16+lookSwayY*.45,desiredGunZ+weaponKick+swapAnim*.2+Math.abs(lookSwayX)*.12);
 const targetRoll=-stride*(sprintingNow?.055:.028)*walkAmount-lookSwayX*.65+weaponSideKick*1.8;
 weaponRoll=THREE.MathUtils.damp(weaponRoll,targetRoll,9,dt);
 gun.rotation.set(-weaponKick*.8-reloadAnim*.22+lookSwayY*.55,weaponSideKick*.7+lookSwayX*.25,weaponRoll+reloadAnim*.18);
 arms.position.set(walkX*.72+lookSwayX*.35,-reloadAnim*.12+walkY*.7-runLower*.8-crouchLower*.6-landImpact*.8+Math.sin(clock.elapsedTime*1.8)*.002,0);
 arms.rotation.set(-weaponKick*.28+lookSwayY*.35,lookSwayX*.18,weaponRoll*.72);
 flashTime=Math.max(0,flashTime-dt);if(flashTime===0&&gun.userData.flash){gun.userData.flash.visible=false;gun.userData.flashLight.intensity=0;}

 for(let i=shellCasings.length-1;i>=0;i--){
  const shell=shellCasings[i];shell.life-=dt;
  shell.velocity.y-=9.8*dt;shell.mesh.position.addScaledVector(shell.velocity,dt);
  shell.velocity.x*=Math.max(0,1-dt*.8);shell.velocity.z*=Math.max(0,1-dt*.8);
  if(shell.mesh.position.y<.065){
   shell.mesh.position.y=.065;
   if(shell.velocity.y<-.55&&shell.bounces<3){shell.velocity.y=-shell.velocity.y*.34;shell.velocity.x*=.72;shell.velocity.z*=.72;shell.bounces++;}
   else{shell.velocity.y=0;shell.velocity.x*=.88;shell.velocity.z*=.88;}
  }
  shell.mesh.rotation.x+=dt*(shell.velocity.z*8+3);shell.mesh.rotation.z+=dt*(shell.velocity.x*8+2);
  if(shell.life<=0){scene.remove(shell.mesh);shell.mesh.geometry.dispose();shell.mesh.material.dispose();shellCasings.splice(i,1);}
 }
 for(let i=bulletTracers.length-1;i>=0;i--){
  const tracer=bulletTracers[i];tracer.life-=dt;tracer.mesh.material.opacity=Math.max(0,tracer.life/.075);
  if(tracer.life<=0){scene.remove(tracer.mesh);tracer.mesh.geometry.dispose();tracer.mesh.material.dispose();bulletTracers.splice(i,1);}
 }

 const nearby=locked?nearestPickup():null;pickupHint.style.display=nearby?'block':'none';if(nearby)pickupHint.textContent='[ E ] PEGAR '+weaponTypes[nearby.type].name;
 worldPickups.forEach((p,i)=>{p.group.position.y=.34+Math.sin(clock.elapsedTime*2+i)*.08;p.group.rotation.y=Math.sin(clock.elapsedTime*.7+i)*.12;});
 drawMinimap();
 const shake=quakeState.remaining>0&&locked?(quakeState.remaining/quakeState.duration)*quakeState.strength:0;
 if(shake>0){
  const savedPosition=camera.position.clone(),savedRotation=camera.rotation.clone();
  camera.position.x+=Math.sin(clock.elapsedTime*38)*shake;
  camera.position.y+=Math.cos(clock.elapsedTime*31)*shake*.62;
  camera.rotation.z+=Math.sin(clock.elapsedTime*27)*shake*.09;
  renderer.render(scene,camera);camera.position.copy(savedPosition);camera.rotation.copy(savedRotation);
 }else renderer.render(scene,camera);
}
selectMap(0,false);
showLobby();
animate();
window.__LAST_BLOCK_READY__=true;
window.__LAST_BLOCK_BOOT_ERROR__=null;
addEventListener('resize',()=>{applyGraphicsSettings(false);});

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

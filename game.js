import * as THREE from 'three';

const $=(id)=>document.getElementById(id);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91aaa0);scene.fog=new THREE.FogExp2(0x91aaa0,.0018);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,1800);
const renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;

const hemi=new THREE.HemisphereLight(0xddeeff,0x506846,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1c4,3.4);sun.position.set(-180,260,-120);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-260;sun.shadow.camera.right=260;sun.shadow.camera.top=260;sun.shadow.camera.bottom=-260;sun.shadow.bias=-0.00018;scene.add(sun);

const terrain=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000,70,70),new THREE.MeshStandardMaterial({color:0x6f8b62,roughness:.92}));
terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;scene.add(terrain);

function makeTrack(){
  const center=[[-40,-155],[38,-176],[112,-148],[158,-92],[175,-18],[153,52],[108,112],[48,150],[-28,166],[-96,145],[-148,92],[-172,22],[-154,-52],[-110,-108]];
  const closed=center.map(p=>new THREE.Vector3(p[0],0,p[1]));closed.push(closed[0].clone());
  const curve=new THREE.CatmullRomCurve3(closed,true,'catmullrom',.42);
  const samples=[],cumulative=[0],count=900;
  let prev=curve.getPointAt(0);samples.push(prev.clone());
  for(let i=1;i<=count;i++){const p=curve.getPointAt(i/count);samples.push(p.clone());cumulative.push(cumulative[i-1]+p.distanceTo(prev));prev=p.clone();}
  const length=cumulative[count];
  const trackSamples=samples;
  const positions=[],uvs=[],indices=[];
  const width=17;
  for(let i=0;i<=count;i++){const d=cumulative[i]/length, p=curve.getPointAt(d),t=curve.getTangentAt(d).normalize(),right=new THREE.Vector3(t.z,0,-t.x).normalize();
    for(const side of [-1,1]){positions.push(p.x+right.x*width*side,.035,p.z+right.z*width*side);uvs.push(i/count*18,(side+1)*.5);}
  }
  for(let i=0;i<count;i++){const b=i*2,n=b+2;indices.push(b,b+1,n,n+1,n,b+1);} 
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
  const trackMesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x333936,roughness:.84,metalness:.03}));trackMesh.receiveShadow=true;scene.add(trackMesh);
  // shoulders
  for(const side of [-1,1]){
    const verts=[],idx=[];
    for(let i=0;i<=count;i++){const d=cumulative[i]/length,p=curve.getPointAt(d),t=curve.getTangentAt(d).normalize(),r=new THREE.Vector3(t.z,0,-t.x).normalize();
      verts.push(p.x+r.x*(width*side),.025,p.z+r.z*(width*side));verts.push(p.x+r.x*((width+5)*side),.025,p.z+r.z*((width+5)*side));}
    for(let i=0;i<count;i++){const b=i*2,n=b+2;idx.push(b,n,b+1,b+1,n,n+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:side<0?0xb5b4a0:0xe9e8d8,roughness:.9}));m.receiveShadow=true;scene.add(m);
  }
  // center dashed lines
  for(let i=0;i<count;i+=18){const d=cumulative[i]/length,p=curve.getPointAt(d),t=curve.getTangentAt(d).normalize();const bar=new THREE.Mesh(new THREE.BoxGeometry(.12,.018,2.5),new THREE.MeshStandardMaterial({color:0xdedfd2,roughness:.8}));bar.position.set(p.x,.055,p.z);bar.rotation.y=Math.atan2(t.x,t.z);scene.add(bar);}
  // sea / distant lowlands
  const sea=new THREE.Mesh(new THREE.CircleGeometry(650,64),new THREE.MeshStandardMaterial({color:0x5e8f91,roughness:.25,metalness:.05}));sea.rotation.x=-Math.PI/2;sea.position.y=-.25;scene.add(sea);
  terrain.position.y=-.7;
  for(let i=0;i<150;i++){const a=Math.random()*Math.PI*2,r=210+Math.random()*260;const tree=new THREE.Mesh(new THREE.ConeGeometry(2+Math.random()*3,7+Math.random()*7,7),new THREE.MeshStandardMaterial({color:0x405842,roughness:.95}));tree.position.set(Math.cos(a)*r,3,Math.sin(a)*r);tree.castShadow=true;scene.add(tree);} 
  // ocean horizon panels
  const grid=new THREE.GridHelper(600,30,0x738477,0x738477);grid.position.y=-.24;grid.material.opacity=.08;grid.material.transparent=true;scene.add(grid);
  return {curve,samples,cumulative,length};
}
const track=makeTrack();const trackLength=track.length;

function pointAtDistance(curve,samples,cumulative,length,distance){const wrapped=((distance%length)+length)%length;let lo=0,hi=cumulative.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(cumulative[mid]<wrapped)lo=mid+1;else hi=mid;}const i=Math.max(1,lo),seg=Math.max(.0001,cumulative[i]-cumulative[i-1]),f=(wrapped-cumulative[i-1])/seg;return samples[i-1].clone().lerp(samples[i],THREE.MathUtils.clamp(f,0,1));}
function tangentAtDistance(curve,length,distance){const p=pointAtDistance(curve,track.samples,track.cumulative,length,distance),p2=pointAtDistance(curve,track.samples,track.cumulative,length,distance+1);return p2.sub(p).normalize();}

function makeCar(color,isPlayer=false){
 const car=new THREE.Group();const bodyMat=new THREE.MeshPhysicalMaterial({color,roughness:.28,metalness:.35,clearcoat:.7,clearcoatRoughness:.18});
 const body=new THREE.Mesh(new THREE.BoxGeometry(3.05,0.62,6.1),bodyMat);body.position.y=.78;body.castShadow=true;body.receiveShadow=true;car.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(2.5,.72,2.7),new THREE.MeshPhysicalMaterial({color:isPlayer?0xd8ff3e:0x17201a,roughness:.18,metalness:.25}));cabin.position.set(0,1.42,-.25);cabin.castShadow=true;car.add(cabin);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(2.8,.18,1.7),new THREE.MeshStandardMaterial({color,roughness:.25}));hood.position.set(0,1.15,-2.05);car.add(hood);
 const spoiler=new THREE.Mesh(new THREE.BoxGeometry(3.15,.12,.48),new THREE.MeshStandardMaterial({color:0x141916,roughness:.4}));spoiler.position.set(0,1.55,2.55);car.add(spoiler);
 const wheelMat=new THREE.MeshStandardMaterial({color:0x090b09,roughness:.65});const wheels=[];
 for(const x of [-1.7,1.7])for(const z of [-1.75,1.75]){const g=new THREE.Group();g.position.set(x,.55,z);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.52,18),wheelMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;g.add(tire);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.54,12),new THREE.MeshStandardMaterial({color:0xb4b7af,metalness:.8,roughness:.25}));rim.rotation.z=Math.PI/2;g.add(rim);car.add(g);wheels.push({group:g,front:z<0});}
 car.userData.wheels=wheels;car.userData.lane=0;car.userData.distance=0;car.userData.phase=Math.random()*6;
 scene.add(car);return car;
}
const player=makeCar(0xdbe52c,true);
const aiSpecs=[{start:-12,lane:-4.3,pace:62,phase:.4},{start:-21,lane:4.1,pace:64,phase:1.6},{start:-30,lane:-1.2,pace:60,phase:3.2},{start:-39,lane:2.1,pace:63,phase:4.5}];
const aiColors=[0xff593f,0x35b9bb,0xe7a735,0xb082df];
const cars=[player,...aiColors.map(c=>makeCar(c))];
for(let i=1;i<cars.length;i++){cars[i].userData.distance=aiSpecs[i-1].start;cars[i].userData.lane=aiSpecs[i-1].lane;}

const controls={gas:false,brake:false,left:false,right:false,handbrake:false};
const state={phase:'intro',distance:0,lateral:0,lateralVelocity:0,speed:0,elapsed:0,lastLap:0,raceStart:0,calloutUntil:0,best:parseFloat(localStorage.getItem('apex-best')||'0')||null,sound:true,lastTime:0};
let audioContext=null,engineOsc=null,engineGain=null;
const mini=$('minimap').getContext('2d');

function placeCar(car,distance,lane,steering=0){const p=pointAtDistance(track.curve,track.samples,track.cumulative,trackLength,distance);const t=tangentAtDistance(track.curve,trackLength,distance);const right=new THREE.Vector3(t.z,0,-t.x).normalize();p.addScaledVector(right,lane);car.position.set(p.x,.02,p.z);car.rotation.y=Math.atan2(t.x,t.z)+steering;car.userData.wheels.forEach(w=>{if(w.front)w.group.rotation.y=steering*5;});}
function buildMiniMap(){mini.clearRect(0,0,220,160);mini.lineCap='round';mini.lineJoin='round';const xs=track.samples.map(p=>p.x),zs=track.samples.map(p=>p.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);const scale=Math.min(180/(maxX-minX),124/(maxZ-minZ)),ox=(220-(maxX-minX)*scale)/2-minX*scale,oz=(160-(maxZ-minZ)*scale)/2-minZ*scale;track.map={scale,ox,oz};mini.beginPath();track.samples.forEach((p,i)=>{const x=p.x*scale+ox,y=p.z*scale+oz;i?mini.lineTo(x,y):mini.moveTo(x,y);});mini.closePath();mini.strokeStyle='rgba(255,255,255,.25)';mini.lineWidth=9;mini.stroke();mini.strokeStyle='rgba(216,255,62,.76)';mini.lineWidth=1.5;mini.stroke();mini.fillStyle='rgba(255,255,255,.14)';mini.font='7px monospace';mini.fillText('N',204,12);}
function drawMiniCars(){const {scale,ox,oz}=track.map;mini.clearRect(0,0,220,160);mini.beginPath();track.samples.forEach((p,i)=>{const x=p.x*scale+ox,y=p.z*scale+oz;i?mini.lineTo(x,y):mini.moveTo(x,y);});mini.closePath();mini.strokeStyle='rgba(255,255,255,.2)';mini.lineWidth=9;mini.stroke();mini.strokeStyle='rgba(255,255,255,.56)';mini.lineWidth=1.35;mini.stroke();for(let i=cars.length-1;i>=0;i--){const car=cars[i],d=i===0?state.distance:car.userData.distance,p=pointAtDistance(track.curve,track.samples,track.cumulative,trackLength,d);mini.beginPath();mini.arc(p.x*scale+ox,p.z*scale+oz,i===0?3.7:2.6,0,Math.PI*2);mini.fillStyle=i===0?'#d8ff3e':['#ff593f','#35b9bb','#e7a735','#b082df'][i-1];mini.fill();if(i===0){mini.strokeStyle='#101810';mini.lineWidth=1;mini.stroke();}}}

function startRace(){if(state.phase==='racing'||state.phase==='countdown')return;state.distance=0;state.lateral=0;state.lateralVelocity=0;state.speed=0;state.elapsed=0;state.lastLap=0;for(let i=1;i<cars.length;i++){cars[i].userData.distance=aiSpecs[i-1].start;}$('intro').classList.add('hidden');$('pauseOverlay').classList.add('hidden');$('finishOverlay').classList.add('hidden');$('raceHud').classList.add('active');state.phase='countdown';setControlsOff();initAudio();let count=3;const el=$('countdown');el.classList.remove('hidden');el.textContent=count;const tick=()=>{if(state.phase!=='countdown'){el.classList.add('hidden');return;}count--;if(count>0){el.textContent=count;el.style.animation='none';void el.offsetWidth;el.style.animation='';setTimeout(tick,820);}else{el.textContent='GO';el.style.animation='none';void el.offsetWidth;el.style.animation='';state.phase='racing';state.raceStart=performance.now();state.calloutUntil=performance.now()+1300;showCallout('MAKE IT COUNT');setTimeout(()=>{if(state.phase==='racing')el.classList.add('hidden');},650);}};setTimeout(tick,820);}
function setControlsOff(){for(const k in controls)controls[k]=false;}
function pauseGame(){if(state.phase==='racing'){state.phase='paused';setControlsOff();$('pauseOverlay').classList.remove('hidden');}else if(state.phase==='paused'){state.phase='racing';state.raceStart=performance.now()-state.elapsed*1000;$('pauseOverlay').classList.add('hidden');}}
function finishRace(){state.phase='finished';setControlsOff();$('countdown').classList.add('hidden');const rank=getRank();$('finishPosition').innerHTML=`${String(rank).padStart(2,'0')} <small>/ 05</small>`;$('finishTime').textContent=formatTime(state.elapsed);$('finishTitle').innerHTML=rank===1?'CHECKED<br><em>FLAG.</em>':'RACE<br><em>COMPLETE.</em>';if(rank===1&&(!state.best||state.elapsed<state.best)){state.best=state.elapsed;localStorage.setItem('apex-best',String(state.best));showToast('NEW PERSONAL BEST');}$('finishOverlay').classList.remove('hidden');}
function getRank(){const progress=[state.distance,...cars.slice(1).map(c=>c.userData.distance)];return 1+progress.filter(d=>d>state.distance).length;}
function formatTime(seconds){const m=Math.floor(seconds/60),s=Math.floor(seconds%60),ms=Math.floor((seconds%1)*1000);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(3,'0')}`;}
function showCallout(text){$('calloutText').textContent=text;$('raceCallout').classList.add('show');state.calloutUntil=performance.now()+1100;}
function showToast(text){const el=$('toast');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2100);}

function update(dt,now){if(state.phase==='racing'){const throttle=controls.gas?1:0,brake=controls.brake?1:0,maxSpeed=67;if(throttle)state.speed=Math.min(maxSpeed,state.speed+17.8*dt);else state.speed=Math.max(0,state.speed-(2.1+state.speed*.028)*dt);if(brake)state.speed=Math.max(0,state.speed-30*dt);const steer=(controls.right?1:0)-(controls.left?1:0),steerScale=.48+Math.min(state.speed/44,1)*.52;state.lateralVelocity+=steer*13.4*steerScale*dt;state.lateralVelocity*=Math.pow(controls.handbrake?.91:.84,dt*60);state.lateral+=state.lateralVelocity*dt;state.lateral=THREE.MathUtils.clamp(state.lateral,-9.6,9.6);if(Math.abs(state.lateral)>5.15)state.speed=Math.max(8,state.speed-(10+Math.abs(state.lateral)-5.15)*dt);else if(Math.abs(state.lateral)>4.4)state.speed=Math.max(0,state.speed-3.5*dt);if(controls.handbrake){state.speed=Math.max(0,state.speed-10*dt);state.lateralVelocity+=steer*8*dt;}state.distance+=state.speed*dt;state.elapsed=(now-state.raceStart)/1000;
for(let i=1;i<cars.length;i++){const car=cars[i],spec=aiSpecs[i-1],phase=car.userData.phase,speed=spec.pace+Math.sin(state.elapsed*.34+phase)*1.6+Math.sin(state.elapsed*.12+phase)*.7;car.userData.distance+=speed*dt;const gap=car.userData.distance-state.distance;if(Math.abs(gap)<8&&Math.abs(car.userData.lane-state.lateral)<2.4){if(gap>0)state.speed=Math.max(0,state.speed-8*dt);else car.userData.distance+=3*dt;}const lane=car.userData.lane+Math.sin(state.elapsed*.42+phase)*.28;placeCar(car,car.userData.distance,lane,Math.sin(state.elapsed*.42+phase)*.025);car.userData.wheels.forEach(w=>w.group.children[0].rotation.x=-car.userData.distance*.2);}const lap=Math.floor(state.distance/trackLength);if(lap>state.lastLap){state.lastLap=lap;if(lap<3){$('lapCurrent').textContent=String(lap+1).padStart(2,'0');showCallout(lap===1?'LAP TWO · KEEP PUSHING':'FINAL LAP · LEAVE IT ALL');}}const rank=getRank();$('position').textContent=String(rank).padStart(2,'0');$('raceTime').textContent=formatTime(state.elapsed);$('speed').textContent=String(Math.round(state.speed*3.6)).padStart(3,'0');$('speedFill').style.setProperty('--speed',`${Math.min(100,state.speed/67*100)}%`);$('gear').textContent=String(Math.min(6,Math.max(1,Math.floor(state.speed/11)+1)));if(Math.abs(state.lateral)>5.15&&$('calloutText').textContent.indexOf('TRACK')<0)showCallout('OFF TRACK · GET BACK ON THE TARMAC');if(now>state.calloutUntil)$('raceCallout').classList.remove('show');if(state.distance>=trackLength*3)finishRace();}
 if(state.phase==='intro'||state.phase==='finished'){const time=now*.00012,p=pointAtDistance(track.curve,track.samples,track.cumulative,trackLength,42);camera.position.set(p.x+205+Math.sin(time)*12,98,p.z+180+Math.cos(time)*14);camera.lookAt(0,2,12);for(let i=1;i<cars.length;i++)placeCar(cars[i],cars[i].userData.distance,cars[i].userData.lane);}else{placeCar(player,state.distance,state.lateral,-state.lateralVelocity*.012);player.userData.wheels.forEach(w=>w.group.children[0].rotation.x=-state.distance*.27);const t=tangentAtDistance(track.curve,trackLength,state.distance),p=pointAtDistance(track.curve,track.samples,track.cumulative,trackLength,state.distance),back=t.clone().multiplyScalar(-1);const target=p.clone().addScaledVector(back,15+state.speed*.045).add(new THREE.Vector3(0,6.8+state.speed*.018,0));camera.position.lerp(target,1-Math.pow(.001,dt));const look=p.clone().addScaledVector(t,8+state.speed*.12);look.y+=1.3;camera.lookAt(look);camera.fov=THREE.MathUtils.lerp(camera.fov,62+state.speed*.12,dt*1.5);camera.updateProjectionMatrix();}drawMiniCars();}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,state.lastTime?(now-state.lastTime)/1000:.016);state.lastTime=now;update(dt,now);if(engineOsc&&state.sound){engineOsc.frequency.setTargetAtTime(54+state.speed*3.1,audioContext.currentTime,.08);engineGain.gain.setTargetAtTime(.014+state.speed/67*.026,audioContext.currentTime,.1);}renderer.render(scene,camera);}requestAnimationFrame(animate);
function initAudio(){if(!state.sound||audioContext)return;try{audioContext=new AudioContext();engineOsc=audioContext.createOscillator();engineGain=audioContext.createGain();const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=270;engineOsc.type='sawtooth';engineOsc.frequency.value=54;engineGain.gain.value=.009;engineOsc.connect(filter);filter.connect(engineGain);engineGain.connect(audioContext.destination);engineOsc.start();}catch(e){}}
$('startBtn').addEventListener('click',startRace);$('resumeBtn').addEventListener('click',pauseGame);$('restartBtn').addEventListener('click',()=>{state.phase='intro';$('pauseOverlay').classList.add('hidden');$('raceHud').classList.remove('active');$('intro').classList.remove('hidden');});$('againBtn').addEventListener('click',()=>{state.phase='intro';$('finishOverlay').classList.add('hidden');$('raceHud').classList.remove('active');$('intro').classList.remove('hidden');$('lapCurrent').textContent='01';});
$('soundBtn').addEventListener('click',()=>{state.sound=!state.sound;$('soundBtn').classList.toggle('muted',!state.sound);if(state.sound)initAudio();else if(engineGain)engineGain.gain.setTargetAtTime(0,audioContext.currentTime,.05);});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='enter'&&state.phase==='intro'){startRace();return;}if(k==='escape'){pauseGame();return;}if(k==='w'||k==='arrowup')controls.gas=true;if(k==='s'||k==='arrowdown')controls.brake=true;if(k==='a'||k==='arrowleft')controls.left=true;if(k==='d'||k==='arrowright')controls.right=true;if(k===' ')controls.handbrake=true;});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='w'||k==='arrowup')controls.gas=false;if(k==='s'||k==='arrowdown')controls.brake=false;if(k==='a'||k==='arrowleft')controls.left=false;if(k==='d'||k==='arrowright')controls.right=false;if(k===' ')controls.handbrake=false;});
for(const btn of document.querySelectorAll('[data-control]')){const key=btn.dataset.control;const down=e=>{e.preventDefault();controls[key]=true;btn.setPointerCapture?.(e.pointerId);};const up=e=>{e.preventDefault();controls[key]=false;};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);}
window.addEventListener('blur',setControlsOff);window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});
buildMiniMap();$('loading').classList.add('done');setTimeout(()=>$('loading').remove(),600);

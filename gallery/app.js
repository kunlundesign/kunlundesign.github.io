import * as THREE from './three.module.js';
import {COLLECTION} from './artworks.config.js?v=20261224b';
import {createWalls} from './wall-material.js';
import {FINISHES} from './interiors.js';
const {periods}=COLLECTION;
const prints=periods.flatMap((period,periodId)=>period.works.map(p=>({...p,periodId}))).map((p,index)=>({...p,index}));
const byId=new Map(prints.map(p=>[p.id,p]));
const $=id=>document.getElementById(id), all=(q,root=document)=>[...root.querySelectorAll(q)];
const $q=sel=>document.querySelector(sel);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(max-width:819px),(orientation:portrait) and (max-width:1100px),(orientation:landscape) and (max-height:500px)');
const portrait=()=>innerWidth<=innerHeight&&small.matches;
const wrap=(i,n)=>((i%n)+n)%n;
let view='gallery',current=0,periodIndex=-1;
let focusMesh=null,glide=null,pose=null,target=0;
let toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}

// Keep the visual curvature independent of the catalogue length. One
// physical turn has six arcs, while a full journey visits every period.
// The wall beyond the line of sight is re-used as the viewer passes it.
const room=$('gallery'),TAU=Math.PI*2,ARCS=6,PERIOD_ANGLE=TAU/ARCS;
const JOURNEY=PERIOD_ANGLE*periods.length;
const OPENING=Math.max(0,periods.findIndex(p=>p.finish===COLLECTION.opening));
const outerCount=periods[0].outer.length,innerCount=periods[0].inner.length;
const STEP=PERIOD_ANGLE/outerCount,INNER_STEP=PERIOD_ANGLE/innerCount;
// A short stretch of bare plaster separates the edge paintings of successive periods.
const BAY=STEP*.934;
const R=18,RIN=R-4.425,H=6.2,PY=1.95;
const innerIds=new Set(periods.flatMap(p=>p.inner));
function dimensions(index){
  const p=prints[index],aspect=p.width/p.height;
  // Equalise visual weight, not frame width; never crop a landscape to a portrait.
  const scale=innerIds.has(p.id) ? .78 : 1;
  const ph=scale*Math.min(1.94,2.42/aspect,Math.sqrt(3.83/aspect));
  return {pw:ph*aspect,ph};
}
const walkOffset=()=>portrait()?(innerWidth/innerHeight<.62 ? .13 : .11):.118;
function walkPose(th){
  const phone=portrait()&&innerWidth/innerHeight<.62;
  return {th,r:R-(phone?1.88:portrait()?2.35:1.93),yaw:phone ? .048 : portrait() ? .073 : -.288,y:PY,pitch:portrait()?-.12:-.104,zoom:1};
}
const nearestAngle=(a,b)=>a+Math.round((b-a)/JOURNEY)*JOURNEY;
const positionAt=th=>(walkOffset()-th)/PERIOD_ANGLE;
const periodAt=th=>wrap(Math.floor(positionAt(th)+.43),periods.length);
function focusPose(mesh){
  const outer=mesh.userData.side==='outer',d=3.86,{pw,ph}=dimensions(mesh.userData.index);
  const maxHeight=innerHeight<500 ? .47 : .57;
  const fit=Math.min(maxHeight/(ph+.1),(portrait() ? .86 : .77)*innerWidth/innerHeight/(pw+.1));
  const zoom=2*Math.tan(fov()*Math.PI/360)*(d-.12)*fit;
  return {th:nearestAngle(mesh.userData.th,pose.th),r:outer?R-d:RIN+d,yaw:outer?Math.PI/2:-Math.PI/2,y:PY-(portrait() ? .083 : .06)/fit,pitch:0,zoom};
}
let renderer,floorImage,software=false,softwareHits=[],drawSoftware,dirty=true,started=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(56,1,.05,Math.max(100,R*2));
const meshes=[],walls=[],pictures=new Map(),loads=new Map(),printMats=[];
const sectors=periods.map(()=>new THREE.Group());
let lastArc=null,activePrints=[],hitObjects=[];
function placeSectors(th){
  const here=Math.floor(-th/PERIOD_ANGLE);
  if(here===lastArc)return;
  lastArc=here;
  sectors.forEach((group,i)=>{
    const lap=Math.round((here-i)/periods.length);
    const visible=Math.abs(i+lap*periods.length-here)<=2;
    group.visible=visible;
    if(visible){
      group.rotation.y=lap*JOURNEY;
      group.updateMatrixWorld(true);
    }
  });
  const onStage=o=>sectors[o.userData.periodId].visible;
  activePrints=meshes.filter(onStage);
  hitObjects=activePrints.concat(walls.filter(onStage));
}
function applyPose(){
  placeSectors(pose.th);
  const {th,r,yaw,y,pitch,zoom}=pose,cos=Math.cos(th),sin=Math.sin(th);
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
  camera.position.set(r*cos,y,r*sin);
  camera.lookAt(camera.position.x+Math.cos(yaw)*sin+Math.sin(yaw)*cos,y+pitch,camera.position.z-Math.cos(yaw)*cos+Math.sin(yaw)*sin);
  camera.updateMatrixWorld(true);
}
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const interior=createWalls(periods,H,PY,small.matches);
const railFor=index=>interior.frame(prints[index].periodId);
// Frame widths, timber, bevels and gilding belong to the work's own period.
function woodFrame(pw,ph,frame){
  const positions=[],colors=[];
  const layer=(pad,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[x*(pw/2+pad),y*(ph/2+pad),z]);
  let last=layer(frame.width,.001);
  function ring(fraction,z,tone,facets){
    const next=layer(fraction*frame.width,z);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,c=new THREE.Color(tone).multiplyScalar(facets[i]);
      for(const v of [last[i],last[j],next[j],last[i],next[j],next[i]]){positions.push(...v);colors.push(c.r,c.g,c.b)}
    }
    last=next;
  }
  ring(1,.067,frame.side,[.49,1,1.84,.89]);
  ring(.89,.079,frame.edge,[.72,.94,1.52,1.18]);
  ring(.75,.081,frame.bead,[1,.85,1.04,.87]);
  if(frame.width>.07){ // Deeper carved step on the Baroque gilt frames.
    ring(.62,.061,frame.face,[.95,.8,.46,.62]);
    ring(.48,.078,frame.edge,[.94,1.02,1.32,.78]);
    ring(.38,.08,frame.bead,[.91,.74,1,.85]);
  }
  ring(.17,.074,frame.face,[1.1,.98,.88,.89]);
  ring(0,.077,frame.lip,[1,.85,.57,.92]);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.Mesh(geo,mat({vertexColors:true,side:THREE.DoubleSide}));
}
function plane(w,h,material,x,y,z,parent){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);m.position.set(x,y,z);parent.add(m);return m}
const mat=o=>new THREE.MeshBasicMaterial(o);
// A quiet smoked-oak parquet. Draw one small interlocking repeat and light the
// circular floor once; the grain and pools of light stay fixed as we walk.
function parquet(){
  const tile=document.createElement('canvas'),n=5,unit=28,size=2*n*unit;
  tile.width=tile.height=size;const g=tile.getContext('2d');
  let seed=7643;
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  g.fillStyle='#241e18';g.fillRect(0,0,size,size);
  for(let k=0;k<2*n;k++)for(let v=0;v<2;v++){
    const x=((v*n-k+2*n)%(2*n))*unit,y=k*unit;
    const t=Math.floor(random()*11)-5+(v?2:0),length=n*unit;
    const wood='rgb('+(83+t)+','+(63+t)+','+(46+t)+')';
    const lines=Array.from({length:30},()=>[random()*unit,random()*.56+.24,random()]);
    for(const dx of [-size,0])for(const dy of [-size,0]){
      g.save();g.translate(x+dx+v*unit,y+dy);if(v)g.rotate(Math.PI/2);
      g.fillStyle=wood;g.fillRect(.45,.45,length-.9,unit-.9);
      for(const [offset,width,tone] of lines){
        g.fillStyle=tone<.5?'#ffe6bd0a':'#170e0417';g.fillRect(.5,offset,length-1,width);
      }
      g.restore();
    }
  }
  return tile;
}
function groundMap(){
  const size=2048;
  return canvasTexture(size,size,(c,w)=>{
    const m=w/2,px=m/(R+.1);
    c.save();c.translate(m,m);c.rotate(Math.PI/4);c.scale(.46,.46);
    c.fillStyle=c.createPattern(parquet(),'repeat');c.fillRect(-w*2,-w*2,w*4,w*4);c.restore();
    const shade=c.createRadialGradient(m,m,px*RIN,m,m,px*R);
    for(const [s,tone] of [[0,'#06150ef2'],[.035,'#0a1c157a'],[.2,'#0d1e182a'],[.48,'#0c100b08'],[.8,'#10191230'],[.97,'#08170f99'],[1,'#04130df7']])shade.addColorStop(s,tone);
    c.fillStyle=shade;c.fillRect(0,0,w,w);
    for(const [n,r] of [[outerCount*ARCS,R-.85],[innerCount*ARCS,RIN+.85]])for(let i=0;i<n;i++){
      c.save();c.translate(m,m);c.rotate(i*TAU/n);c.translate(px*r,0);c.scale(px*2.1,px*1.65);
      const light=c.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,'#ffd9942e');light.addColorStop(.53,'#ffd79612');light.addColorStop(1,'#ffde9b00');
      c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
    }
  });
}
function buildRoom(){
  scene.background=interior.ceiling;scene.fog=new THREE.Fog(interior.haze,12,51);
  scene.fog.color=interior.haze;
  const floorTex=groundMap();floorTex.anisotropy=4;floorImage=floorTex.image;
  const floor=new THREE.Mesh(new THREE.CircleGeometry(R+.1,192),mat({map:floorTex}));
  const ceiling=new THREE.Mesh(new THREE.CircleGeometry(R+.1,192),mat({side:THREE.BackSide}));
  ceiling.material.color=interior.ceiling;
  floor.rotation.x=ceiling.rotation.x=-Math.PI/2;ceiling.position.y=H;scene.add(floor,ceiling);
  for(const p of prints){printMats.push(mat({color:'#392e21'}))}
  function addWall(periodId,th,side,angle,pw=0,ph=0,pad=0){
    const outer=side==='outer',radius=outer?R:RIN;
    const arc=new THREE.CylinderGeometry(radius,radius,H,10,1,true,Math.PI/2-th-angle/2,angle);
    const wall=new THREE.Mesh(arc,interior.material(outer,radius*angle,pw,ph,pad));
    wall.userData={th,outer,angle,radius,blank:!pw,periodId};
    wall.position.y=H/2;sectors[periodId].add(wall);walls.push(wall);
  }
  function addPrint(th,i,side){
    const {periodId}=prints[i],{pw,ph}=dimensions(i),rail=railFor(i),group=new THREE.Group();
    const r=side==='outer'?R-.014-(pw/2+rail.width)**2/(2*R):RIN+.018;
    group.position.set(r*Math.cos(th),0,r*Math.sin(th));const t=side==='outer'?0:r*2;
    group.lookAt(t*Math.cos(th),0,t*Math.sin(th));sectors[periodId].add(group);
    addWall(periodId,th,side,side==='outer'?BAY:INNER_STEP,pw,ph,rail.width);
    const frame=woodFrame(pw,ph,rail);frame.position.y=PY;group.add(frame);
    const p=plane(pw,ph,printMats[i],0,PY,.077,group);p.userData={index:i,side,th,periodId};meshes.push(p);
  }
  periods.forEach((period,index)=>{
    scene.add(sectors[index]);
    const start=-index*PERIOD_ANGLE-STEP;
    period.outer.forEach((id,k)=>addPrint(start-k*BAY,byId.get(id).index,'outer'));
    const gap=PERIOD_ANGLE-period.outer.length*BAY;
    addWall(index,start-PERIOD_ANGLE+(BAY+gap)/2,'outer',gap);
    period.inner.forEach((id,k)=>addPrint(-index*PERIOD_ANGLE-(k+.38)*INNER_STEP,byId.get(id).index,'inner'));
  });
  scene.updateMatrixWorld(true);
}
function fov(){
  if(portrait())return innerWidth/innerHeight<.62?360/Math.PI*Math.atan(.275*innerHeight/innerWidth):61;
  const ratio=innerWidth/innerHeight;
  const factor=Math.min(Math.max(.94,2.35/ratio),Math.max(1,1.55/ratio,Math.min(1.14,610/innerHeight)));
  return 360/Math.PI*Math.atan(Math.tan(27.25*Math.PI/180)*factor);
}
// Keep the 3D textures light. The catalogue and enlargement use the full files.
function loadPrint(p){
  if(loads.has(p.index))return loads.get(p.index);
  const promise=(async()=>{
    const img=new Image();img.decoding='async';img.src=p.preview||p.image;
    // A load event supports older WebViews too; the embedded preview never hits the network.
    if(!img.complete||!img.naturalWidth)await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});
    if(img.decode)await img.decode().catch(()=>{});
    if(!img.naturalWidth)throw Error('Image unavailable');
    const scale=Math.min(1,(small.matches?490:650)/Math.max(p.width,p.height),img.naturalWidth/p.width,img.naturalHeight/p.height);
    const raster=document.createElement('canvas');
    raster.width=Math.round(p.width*scale);raster.height=Math.round(p.height*scale);
    const ctx=raster.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,raster.width,raster.height);pictures.set(p.image,raster);
    if(!software){
      const map=new THREE.CanvasTexture(raster);map.colorSpace=THREE.SRGBColorSpace;
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      const m=printMats[p.index];m.map=map;m.color.set('#ffffff');m.needsUpdate=true;
    }
    dirty=true;
  })().catch(()=>{loads.delete(p.index);toast('An image could not load. Please refresh the gallery.')});
  loads.set(p.index,promise);return promise;
}
// Refine the focused canvas without ever replacing the preview with an empty frame.
const sharper=new Map();
function sharpenPrint(p){
  if(sharper.has(p.index))return;
  const full=new Image();full.decoding='async';
  sharper.set(p.index,full);
  full.onload=()=>{
    loadPrint(p).then(()=>{
      const scale=Math.min(1,(small.matches?490:650)/Math.max(p.width,p.height));
      const raster=document.createElement('canvas');
      raster.width=Math.round(p.width*scale);raster.height=Math.round(p.height*scale);
      const ctx=raster.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';
      ctx.drawImage(full,0,0,raster.width,raster.height);pictures.set(p.image,raster);
      if(!software){
        const m=printMats[p.index];
        const old=m.map,map=new THREE.CanvasTexture(raster);map.colorSpace=THREE.SRGBColorSpace;
        map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        m.map=map;m.color.set('#ffffff');m.needsUpdate=true;old?.dispose();
      }
      sharper.set(p.index,true);dirty=true;
    });
  };
  full.onerror=()=>sharper.delete(p.index);
  full.src=p.image;
}
function loadPeriod(i){return Promise.all(prints.filter(p=>p.periodId===i).map(loadPrint))}
function setupScene(){
  target=walkOffset()-OPENING*PERIOD_ANGLE;pose=walkPose(target+.10);pose.r-=.24;
  buildRoom();
  try{
    const canvas=document.createElement('canvas'),opts={antialias:true,alpha:false,powerPreference:'high-performance'};
    const context=new URLSearchParams(location.search).get('renderer')!=='canvas'&&(canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts));
    if(!context)throw Error('No WebGL');
    renderer=new THREE.WebGLRenderer({...opts,canvas,context});
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
    room.prepend(canvas);canvas.addEventListener('webglcontextlost',()=>{if(!software){setupSoftwareGallery();resize()}});
  }catch{setupSoftwareGallery()}
  let offset=walkOffset(),sized=false;
  function resize(){
    target+=walkOffset()-offset;offset=walkOffset();
    if(sized){pose=focusMesh?focusPose(focusMesh):walkPose(target);glide=null}
    if(!software)renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    sized=true;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=fov();camera.updateProjectionMatrix();applyPose();dirty=true;
  }
  resize();window.addEventListener('resize',resize);
  function reveal(){
    if(started)return;
    started=true;room.classList.add('ready');document.body.classList.add('entered');
    if(!focusMesh)startGlide(walkPose(target),1300,'intro');
  }
  const fonts=Promise.allSettled(['370 40px Newsreader','410 24px Newsreader',
    '350 84px "Cormorant Garamond"','italic 350 84px "Cormorant Garamond"','425 17px Jost'
  ].map(f=>document.fonts.load(f)));
  Promise.all([fonts,loadPeriod(OPENING)]).then(async()=>{
    reveal();
    // Start with adjacent periods. Stage the remaining reproductions without blocking the first view.
    const distance=i=>Math.min(wrap(i-OPENING,periods.length),wrap(OPENING-i,periods.length));
    const nearby=periods.map((p,i)=>i).filter(i=>i!==OPENING).sort((a,b)=>distance(a)-distance(b));
    for(const i of nearby){
      await new Promise(r=>setTimeout(r,125));
      for(const id of [...periods[i].outer,...periods[i].inner]){
        if(!pictures.has(byId.get(id).image))await loadPrint(byId.get(id));
      }
      interior.warm(i);
    }
  });
  setTimeout(reveal,3500);
  let last=performance.now();
  function tick(now){
    requestAnimationFrame(tick);const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
    if(view!=='gallery'||!started)return;
    if(glide){
      const t=reduced.matches?1:THREE.MathUtils.clamp((now-glide.start)/glide.ms,0,1),{a,b}=glide;
      for(const key of Object.keys(b)){
        const power=key==='th'?4:key==='yaw'?2:3;
        const e=t===1?1:glide.kind==='intro'?1-Math.pow(2,-10*t):glide.kind==='travel'?t*t*(3-2*t):1-Math.pow(1-t,power);
        pose[key]=a[key]+(b[key]-a[key])*e;
      }
      if(t>=1)glide=null;dirty=true;
    }else if(!focusMesh&&Math.abs(target-pose.th)>1e-7){
      pose.th+=(target-pose.th)*(reduced.matches?1:1-Math.exp(-dt/.24));dirty=true;
    }
    if(!focusMesh&&scrubbing){
      showPeriod(periodAt(pose.th));
      drawYears(reduced.matches?periodIndex:positionAt(pose.th));
    }else{
      if(!focusMesh&&(glide?.kind==='travel'||!glide&&dirty))showPeriod(periodAt(pose.th));
      if(dateMove)tickYears(now);
    }
    if(!dirty)return;dirty=false;
    interior.update(datePosition,dateMove);
    applyPose();
    if(software)drawSoftware();else renderer.render(scene,camera);

  }
  requestAnimationFrame(tick);
}
function startGlide(next,ms=880,kind='focus'){
  glide={a:{...pose},b:next,start:performance.now(),ms,kind};dirty=true;
}
// Keep approximate dates and year ranges together on narrow bylines.
function setByline(el,p){
  el.replaceChildren(node('span',p.artist+','),' ',node('span',p.year,'work-year'));
}
function focus(mesh){
  stopScrub();dateMove=null;
  if(!focusMesh)target=pose.th;
  focusMesh=mesh;current=mesh.userData.index;const p=prints[current];
  rollTo(p.periodId,640);
  loadPrint(p);sharpenPrint(p);$('controls').classList.add('focused');
  $('focusTitle').textContent=p.title;setByline($('focusMeta'),p);
  $('focusOpen').setAttribute('aria-label','View '+p.title+' by '+p.artist);
  startGlide(focusPose(mesh));
}
function stepBack(){
  if(!focusMesh)return;
  focusMesh=null;$('controls').classList.remove('focused');
  showPeriod(periodAt(target));rollTo(periodIndex,640);startGlide(walkPose(target));
}
function goPeriod(index,fromList=false){
  const i=wrap(index,periods.length);
  focusMesh=null;$('controls').classList.remove('focused');
  if(fromList)setView('gallery');
  target=nearestAngle(walkOffset()-PERIOD_ANGLE*i,pose.th);
  const delta=target-pose.th,cut=fromList||Math.abs(delta)>1.35*PERIOD_ANGLE;
  stopScrub();
  if(cut||reduced.matches)showPeriod(i);
  loadPeriod(i);
  if(cut){
    // Skip intervening views when choosing a distant period directly.
    pose=walkPose(target);glide=null;dirty=true;
    rollTo(i,880);
  }else{
    const ms=Math.min(1560,490+Math.abs(delta)*1020);
    rollTo(i,ms);startGlide(walkPose(target),ms,'travel');
  }
}
function snap(dir){
  if(view!=='gallery'||!pose)return;
  if(focusMesh){stepBack();return}
  goPeriod((glide?.kind==='travel'?periodAt(target):periodIndex)+dir);
}
// Trackpad or wheel scrubs both camera and years. Snap at the end of the
// gesture to show the full range for the selected period.
let scrubbing=false,settleTimer,gestureStart=0;
function stopScrub(){clearTimeout(settleTimer);scrubbing=false}
function beginScrub(){
  clearTimeout(settleTimer);
  if(glide?.kind==='intro'||glide?.kind==='travel'){
    if(glide.kind==='travel')target=pose.th;
    pose=walkPose(target);glide=null;dirty=true;
  }
  if(!scrubbing)gestureStart=positionAt(target);
  dateMove=null;scrubbing=true;
}
function settleWalk(){
  if(!scrubbing||view!=='gallery'||focusMesh)return;
  const x=positionAt(target),distance=x-gestureStart;
  let destination=Math.round(x);
  // One modest mouse-wheel notch is enough to reach the next period.
  if(Math.abs(gestureStart-Math.round(gestureStart))<.06&&Math.abs(distance)>.078&&Math.abs(distance)<.5){
    destination=Math.round(gestureStart)+Math.sign(distance);
  }
  goPeriod(destination);
}
function releaseDrag(){
  if(!scrubbing)return;
  // Dragging can stop at any painting, even between two periods.
  stopScrub();const i=periodAt(target);showPeriod(i);rollTo(i,590);
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function hit(x,y){
  if(software){for(let h of softwareHits.slice().reverse()){
    let inside=false;for(let i=0,j=h.points.length-1;i<h.points.length;j=i++){
      let a=h.points[i],b=h.points[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside
    }if(inside)return h.mesh
  }return null}
  pointer.set(x/innerWidth*2-1,-y/innerHeight*2+1);raycaster.setFromCamera(pointer,camera);
  const found=raycaster.intersectObjects(hitObjects,false)[0]?.object;return found?.userData.side?found:null;
}
function focusedBounds(){
  if(!focusMesh)return null;
  const {pw,ph}=dimensions(focusMesh.userData.index);
  const pts=[[-pw/2,ph/2],[pw/2,ph/2],[pw/2,-ph/2],[-pw/2,-ph/2]].map(([x,y])=>{
    const p=new THREE.Vector3(x,y,0).applyMatrix4(focusMesh.matrixWorld).project(camera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}
  });
  const left=Math.max(0,Math.min(...pts.map(p=>p.x))),top=Math.max(0,Math.min(...pts.map(p=>p.y))),right=Math.min(innerWidth,Math.max(...pts.map(p=>p.x))),bottom=Math.min(innerHeight,Math.max(...pts.map(p=>p.y)));
  return {left,top,width:right-left,height:bottom-top};
}
let drag=null;
function setupNavigation(){
  $('focusOpen').onclick=()=>{if(focusMesh)openArtwork(focusMesh.userData.index)};
  $('unfocus').onclick=stepBack;
  $('prev').onclick=()=>snap(-1);$('next').onclick=()=>snap(1);
  room.addEventListener('pointerdown',e=>{
    if(view!=='gallery'||!started||e.button!==0||!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,start:target,active:false,id:e.pointerId};room.setPointerCapture(e.pointerId)
  });
  room.addEventListener('pointermove',e=>{
    if(view!=='gallery'||!started||!e.isPrimary)return;
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(drag.active||Math.hypot(dx,dy)>6){
        if(!drag.active){
          if(focusMesh)stepBack();
          beginScrub();drag.start=target;drag.active=true;
        }
        room.style.cursor='grabbing';
        target=drag.start+(Math.abs(dx)>Math.abs(dy)?dx:dy)*(small.matches ? .0021 : .00165);return;
      }
    }
    room.style.cursor=hit(e.clientX,e.clientY)?'pointer':'grab';
  });
  room.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const moved=drag.active,swipe=e.pointerType==='touch'&&Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x);
    drag=null;room.style.cursor='grab';
    if(moved){if(swipe)settleWalk();else releaseDrag();return}
    const h=hit(e.clientX,e.clientY);
    if(h){if(h===focusMesh&&!glide)openArtwork(h.userData.index);else focus(h)}else if(focusMesh)stepBack();
  });
  room.addEventListener('pointercancel',()=>{if(drag?.active)releaseDrag();drag=null;room.style.cursor='grab'});
  window.addEventListener('wheel',e=>{
    if(view!=='gallery'||e.ctrlKey)return;
    e.preventDefault();if(!started||drag)return;if(focusMesh){stepBack();return}
    const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?24:e.deltaMode===2?innerHeight:1);
    if(!delta)return;
    beginScrub();target-=delta*.0014;
    settleTimer=setTimeout(settleWalk,155);
  },{passive:false});
}

// Perspective software renderer: share the camera and print matrices with WebGL.
function setupSoftwareGallery(){
  software=true;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  room.querySelector('canvas')?.remove();room.prepend(canvas);
  let W,V,DPR,F;
  renderer={domElement:canvas,setSize(w,h){W=w;V=h;DPR=Math.min(devicePixelRatio,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(V*DPR);F=V/2/Math.tan(fov()*Math.PI/360)}};
  if(!ctx){$('gallery-error').hidden=false;drawSoftware=()=>{};return}
  const wallSegments=[],point=(r,a,y)=>new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));
  // Surface strips repeat every physical turn. Only the artwork changes.
  for(const wall of walls){
    if(wall.userData.periodId>=ARCS)continue;
    const {th,outer,angle,radius:r,blank}=wall.userData;
    const n=Math.ceil(r*angle/.18);
    for(let j=0;j<n;j++){
      const a=th+angle*(.5-j/n),b=a-angle/n,m=(a+b)/2;
      wallSegments.push({blank,u:j/n,du:1/n,center:point(r,m,H/2),normal:point(outer?-1:1,m,0),
        corners:[point(r,a,H),point(r,b,H),point(r,b,0),point(r,a,0)]});
    }
  }
  let objects=[],projectedArc=null;
  function projectSector(){
    if(projectedArc===lastArc)return;
    objects=activePrints.map(m=>({...m.userData,m,center:new THREE.Vector3().setFromMatrixPosition(m.matrixWorld),normal:new THREE.Vector3(0,0,1).transformDirection(m.matrixWorld)}));
    projectedArc=lastArc;
  }
  const local=v=>{let p=v.clone().applyMatrix4(camera.matrixWorldInverse);return {x:p.x,y:p.y,z:-p.z}};
  const project=p=>({x:W/2+p.x*F/p.z,y:V/2-p.y*F/p.z});
  function clipped(vectors){const list=vectors.map(local),out=[],near=.12;for(let i=0;i<list.length;i++){
    let a=list[i],b=list[(i+1)%list.length];if(a.z>=near)out.push(a);
    if((a.z>=near)!==(b.z>=near)){let t=(near-a.z)/(b.z-a.z);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:near})}
  }return out.map(project)}
  function path(p){ctx.beginPath();p.forEach((a,i)=>i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y));ctx.closePath()}
  function inScreen(p){return p.length>=3&&p.some(a=>a.x>0)&&p.some(a=>a.x<W)&&p.some(a=>a.y>0)&&p.some(a=>a.y<V)}
  function rect(m,w,h,y=0,z=0,x=0){return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([dx,dy])=>new THREE.Vector3(x+dx*w/2,y+dy*h/2,z).applyMatrix4(m.matrixWorld))}
  function isVisible(obj){
    if(obj.normal.dot(camera.position.clone().sub(obj.center))<=0)return false;
    let x=camera.position.x,z=camera.position.z,dx=obj.center.x-x,dz=obj.center.z-z,t=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x+t*dx,z+t*dz)>=RIN-.025;
  }
  // Mip levels keep the small, oblique paintings legible in the Canvas fallback.
  const smaller=new WeakMap();
  function sample(level,limit){
    while(Math.max(level.width,level.height)>limit*2){
      if(!smaller.has(level)){
        const c=document.createElement('canvas');c.width=Math.ceil(level.width/2);c.height=Math.ceil(level.height/2);
        const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(level,0,0,c.width,c.height);
        smaller.set(level,c);
      }
      level=smaller.get(level);
    }
    return level;
  }
  function paintPrint(i,quad){
    const source=pictures.get(prints[i].image);if(!source?.width)return;
    const {pw,ph}=dimensions(i);
    const size=F*DPR*Math.max(pw,ph)/Math.max(.1,Math.min(...quad.map(v=>local(v).z)));
    const picture=sample(source,Math.max(48,size));
    const n=Math.max(3,Math.min(23,Math.ceil(48/local(quad[0]).z)));
    paintQuad(picture,quad,n,Math.max(2,Math.ceil(n*.48)));
  }
  function paintQuad(picture,quad,n,k,left=0,span=1){
    const [tl,tr,br,bl]=quad;
    const world=(u,v)=>tl.clone().lerp(tr,u).lerp(bl.clone().lerp(br,u),v);
    function triangle(a,b,d,sx,sy,sw,sh){
      const center={x:(a.x+b.x+d.x)/3,y:(a.y+b.y+d.y)/3};
      // A small overlap on each axis closes the antialiasing seams between
      // long narrow strips, without shifting the underlying texture.
      const e=.14,overlap=.68/DPR;
      ctx.save();path([a,b,d].map(pt=>({
        x:pt.x+Math.sign(pt.x-center.x)*overlap,
        y:pt.y+Math.sign(pt.y-center.y)*overlap
      })));ctx.clip();
      ctx.transform(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y,a.x,a.y);
      if(sw<0){ctx.translate(1,1);ctx.scale(-1,-1);sw=-sw;sh=-sh}
      ctx.drawImage(picture,sx-sw*e,sy-sh*e,sw*(1+2*e),sh*(1+2*e),-e,-e,1+2*e,1+2*e);ctx.restore();
    }
    for(let y=0;y<k;y++)for(let x=0;x<n;x++){
      let u=x/n,v=y/k,s=(x+1)/n,t=(y+1)/k;
      let points=[world(u,v),world(s,v),world(s,t),world(u,t)].map(local);if(points.some(p=>p.z<.12))continue;
      let [a,b,c,d]=points.map(project);if(!inScreen([a,b,c,d]))continue;
      const sx=picture.width*(left+span*u),sy=picture.height*v,sw=picture.width*span/n,sh=picture.height/k;
      triangle(a,b,d,sx,sy,sw,sh);triangle(c,d,b,sx,sy,-sw,-sh);
    }
  }
  // The camera stays level left-to-right. Each screen row therefore maps to
  // one line on the parquet, even as the walking direction changes.
  const oak=ctx.createPattern(floorImage,'no-repeat');
  function paintFloor(horizon){
    const e=camera.matrixWorld.elements,scale=floorImage.width/(2*(R+.1));
    function scan(y){
      const v=(V/2-y)/F,dist=pose.y/(e[9]-v*e[5]);
      return {x:floorImage.width/2+scale*(e[12]+dist*(v*e[4]-e[8])),
        z:floorImage.width/2+scale*(e[14]+dist*(v*e[6]-e[10])),step:dist*scale/F};
    }
    ctx.fillStyle=oak;
    for(let y=Math.max(0,Math.floor(horizon+pose.y*F/38));y<V;){
      const h=Math.max(1,Math.floor((y-horizon)/95)),a=scan(y),b=scan(y+h);
      const s=(a.step+b.step)/2,xx=e[0]*s,xz=e[2]*s,yx=(b.x-a.x)/h,yz=(b.z-a.z)/h;
      oak.setTransform(new DOMMatrix([xx,xz,yx,yz,a.x-xx*W/2-yx*y,a.z-xz*W/2-yz*y]).inverse());
      ctx.fillRect(0,y,W,h);y+=h;
    }
  }
  drawSoftware=()=>{
    projectSector();
    F=V/2/Math.tan(fov()*Math.PI/360)*camera.zoom;
    ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingQuality='high';const horizon=V/2+pose.pitch*F;
    ctx.fillStyle=interior.ceiling.getStyle();ctx.fillRect(0,0,W,V);paintFloor(horizon);
    const order=list=>list.map(w=>({...w,depth:local(w.center).z})).sort((a,b)=>b.depth-a.depth);
    // Map the same finish onto the curved wall in small perspective strips.
    const artBay=interior.canvas(false),shortBay=interior.canvas(true);
    for(const w of order(wallSegments)){
      if(w.depth<.12||w.normal.dot(camera.position.clone().sub(w.center))<=0)continue;
      const pts=clipped(w.corners);if(!inScreen(pts))continue;
      const surface=w.blank?shortBay:artBay;
      const detail=Math.max(2,Math.min(10,Math.ceil(35/w.depth)));
      paintQuad(surface,w.corners,1,detail,w.u,w.du);
    }
    const visible=order(objects).filter(obj=>obj.depth>.1&&obj.depth<45&&isVisible(obj));
    softwareHits=[];
    for(const {m,index,depth} of visible){
      let {pw,ph}=dimensions(index),q=rect(m,pw,ph),p=clipped(q);if(!inScreen(p))continue;
      const fog=THREE.MathUtils.smoothstep(depth,12,51);
      const rail=railFor(index),padding=rail.width*2;
      const frame=clipped(rect(m,pw+padding,ph+padding,0,-.002)),edge=clipped(rect(m,pw+padding,ph+padding,0,-.062));
      if(frame.length===4&&edge.length===4){
        ctx.save();path(edge);ctx.shadowBlur=F/depth*.092*DPR;ctx.shadowOffsetY=F/depth*.05*DPR;ctx.shadowColor='#0b0503c0';ctx.fillStyle=rail.side;ctx.fill();ctx.restore();
        for(let i=0;i<4;i++){let j=(i+1)%4;path([edge[i],frame[i],frame[j],edge[j]]);ctx.fillStyle=rail.side;ctx.fill()}
      }
      path(frame);ctx.fillStyle=rail.bead;ctx.fill();
      for(const [width,colour] of [[.8,rail.face],[.22,rail.lip]]){
        path(clipped(rect(m,pw+padding*width,ph+padding*width)));ctx.fillStyle=colour;ctx.fill();
      }
      path(p);ctx.save();ctx.clip();paintPrint(index,q);ctx.restore();
      if(fog){ctx.save();path(frame);ctx.globalAlpha=fog;ctx.fillStyle=interior.haze.getStyle();ctx.fill();ctx.restore()}
      softwareHits.push({mesh:m,points:p});
    }
  };
}

// The date and the hanging share the same period, whether walking or jumping.
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
$('brandName').textContent=COLLECTION.title;
document.title=COLLECTION.title;
$q('meta[name="description"]').content=COLLECTION.description;
function displayName(title){
  const split=title.search(/[ -]/)+1;
  return [title.slice(0,split),node('em',title.slice(split))];
}
$('aboutTitle').append(...displayName(COLLECTION.title));
$('bio').append(node('p',COLLECTION.aboutLead,'lead'));
COLLECTION.aboutParagraphs.forEach(p=>$('bio').append(node('p',p)));
const tabs=all('#navigation button');
const stops=periods.map(({name,years},index)=>{
  const b=node('button',null,'period-stop');b.setAttribute('aria-label',name+', '+years);
  const cue=node('span',null,'stop-name'),label=node('span');
  label.append(...displayName(name));cue.append(label);
  cue.setAttribute('aria-hidden','true');
  cue.append(node('span',years,'tick-year'));
  b.append(node('i'),cue);
  // Pointer gestures commit on release. Keyboard and assistive clicks
  // activate the focused stop directly, without needing coordinates.
  b.onclick=event=>{if(!event.detail||!window.PointerEvent)goPeriod(index)};
  $('timeline').append(b);
  $('periodFilter').add(new Option(years,String(index)));
  return b;
});
const timeline=$('timeline');
let heldStop=null;
function stopAt(event){
  const {left,right,top,bottom,width}=timeline.getBoundingClientRect();
  if(!width||event.clientX<left-6||event.clientX>right+6||event.clientY<top-14||event.clientY>bottom+14)return -1;
  return THREE.MathUtils.clamp(Math.floor((event.clientX-left)*stops.length/width),0,stops.length-1);
}
function previewStop(event){
  if(heldStop!==event.pointerId)return;
  const i=stopAt(event);
  stops.forEach((b,j)=>b.classList.toggle('previewing',j===i));
}
timeline.addEventListener('pointerdown',event=>{
  const b=event.target.closest('.period-stop');
  if(!b||!event.isPrimary||event.button!==0)return;
  heldStop=event.pointerId;
  timeline.setPointerCapture(heldStop);
  timeline.classList.add('tracking');previewStop(event);
});
timeline.addEventListener('pointermove',previewStop);
function endSeek(event){
  if(heldStop!==event.pointerId)return;
  heldStop=null;timeline.classList.remove('tracking');
  stops.forEach(b=>b.classList.remove('previewing'));
  if(event.type==='pointerup'){
    const i=stopAt(event);
    if(i>=0)goPeriod(i);
  }
}
for(const type of ['pointerup','lostpointercapture','pointercancel'])timeline.addEventListener(type,endSeek);
function filterLabels(){
  periods.forEach(({name,years},i)=>{
    $('periodFilter').options[i+1].text=small.matches?years:years+' · '+name;
  });
}
filterLabels();small.addEventListener('change',filterLabels);
// Each date column is a two-face reel. The next numeral lives below the
// current one, so reverse scrolling runs the very same animation backwards.
const dateCells=Array.from(periods[OPENING].years,(character,j)=>{
  const cell=node('span',character,character==='–'?'dash':'numeral');
  $('heading').append(cell);return cell;
});
const steps=5;
const dates=periods.map(p=>p.years.split('–').map(Number));
const frames=dates.map((from,i)=>{
  const to=dates[(i+1)%dates.length];
  return Array.from({length:steps+1},(_,k)=>from.map((n,t)=>Math.round(n+(to[t]-n)*k/steps)).join('–'));
});
let datePosition=OPENING,dateMove=null;
function drawYears(position){
  if(position!==datePosition)dirty=true;
  datePosition=position;
  const whole=Math.floor(position),phase=(position-whole)*steps;
  const seq=dateMove?.direct||frames[wrap(whole,frames.length)];
  const cursor=dateMove?.direct?dateMove.progress*steps:phase;
  const k=Math.min(steps-1,Math.floor(cursor));
  const here=seq[k],next=seq[k+1];
  dateCells.forEach((cell,j)=>{
    if(j===4)return;
    const delay=(j%5)*.044;
    const amount=here[j]===next[j]?0:THREE.MathUtils.smoothstep(cursor-k,delay,.86+delay);
    if(cell.textContent!==here[j])cell.textContent=here[j];
    if(amount>0){
      if(cell.dataset.next!==next[j])cell.dataset.next=next[j];
      cell.style.transform='translate3d(0,'+(-100*amount).toFixed(2)+'%,0)';
    }else if(cell.hasAttribute('data-next')){
      cell.removeAttribute('data-next');cell.style.transform='';
    }
  });
}
function rollTo(index,ms){
  const end=index+Math.round((datePosition-index)/periods.length)*periods.length;
  if(reduced.matches||Math.abs(end-datePosition)<.001){dateMove=null;drawYears(end);return}
  dateMove={from:datePosition,to:end,ms,start:performance.now(),progress:0};
  if(Math.abs(end-datePosition)>1.01){
    const from=$('heading').textContent.split('–').map(Number);
    const to=dates[wrap(index,periods.length)];
    dateMove.direct=Array.from({length:steps+1},(_,k)=>from.map((n,j)=>Math.round(n+(to[j]-n)*k/steps)).join('–'));
  }
}
function tickYears(now){
  const {from,to,ms,start}=dateMove;
  const t=reduced.matches?1:THREE.MathUtils.clamp((now-start)/ms,0,1);
  if(t===1){dateMove=null;drawYears(to);return}
  dateMove.progress=t*t*(3-2*t);
  drawYears(from+(to-from)*dateMove.progress);
}
function showPeriod(i){
  if(i===periodIndex)return;
  periodIndex=i;const p=periods[i];
  room.dataset.finish=p.finish;
  if(started)loadPeriod(i);
  const edge=FINISHES[p.finish].ceiling;
  document.body.style.setProperty('--gallery-edge',edge);
  if(view==='gallery')$q('meta[name="theme-color"]').content=edge;
  // A quiet roman opening and a cursive emphasis, as one accessible heading.
  $('periodName').replaceChildren(...displayName(p.name));
  // Only announce settled dates, not the intermediate numeral frames.
  $('periodYears').textContent=p.years;
  $('timeline').style.setProperty('--marker',((i+.5)*100/stops.length)+'%');
  stops.forEach((b,j)=>{
    if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
  });
}
showPeriod(OPENING);interior.update(OPENING);
setupNavigation();setupScene();

// Framed pictures use the original aspect ratio in the room, grid and reader.
function setArt(el,i){
  const p=prints[i];el.dataset.art=i;el.style.setProperty('--ratio',p.width/p.height);
  el.style.aspectRatio=p.width+' / '+p.height;
  el.setAttribute('role','img');el.setAttribute('aria-label',p.title+' by '+p.artist);
  // The bundled preview remains visible even if the separate high-resolution request fails.
  const preview='url('+JSON.stringify(p.preview||p.image)+')';
  el.style.backgroundImage=(el.id==='mainArt'||el.closest('#about')?'url('+JSON.stringify(p.image)+'), ':'')+preview;return el;
}
function makeArt(i){return setArt(node('div',null,'art'),i)}
let flyAnim;
function animateArt(i,source){
  const real=$('mainArt'),end=real.getBoundingClientRect();
  if(!source?.width||!source.height||!end.width||!end.height)return;
  const flying=makeArt(i);flying.classList.add('flyer');
  Object.assign(flying.style,{left:end.left+'px',top:end.top+'px',width:end.width+'px',height:end.height+'px'});
  document.body.append(flying);real.style.opacity=0;
  const a=flyAnim=flying.animate([{transform:'translate('+(source.left-end.left)+'px,'+(source.top-end.top)+'px) scale('+(source.width/end.width)+','+(source.height/end.height)+')'},{transform:'none'}],{duration:340,easing:'cubic-bezier(.25,.75,.25,1)'});
  a.onfinish=a.oncancel=()=>{if(flyAnim===a){real.style.opacity=1;flyAnim=null}flying.remove()};
}
function card(i){
  const p=prints[i],b=node('button',null,'art-card'),art=makeArt(i),mount=node('div',null,'mount');
  mount.append(art);
  const label=node('span',null,'card-year');
  label.append(node('span',p.artist+','),' ',node('span',p.year));
  b.append(mount,node('h3',p.title,'card-meta'),label);
  b.setAttribute('aria-label',p.title+' by '+p.artist+', '+p.year);
  b.addEventListener('click',()=>openArtwork(i,art.getBoundingClientRect()));return b;
}
function buildList(){
  const selected=$('periodFilter').value;
  const list=$('listgrid');list.replaceChildren();
  periods.forEach((period,i)=>{
    if(selected!=='all'&&Number(selected)!==i)return;
    const group=node('section',null,'collection-group');
    const title=node('h2'),name=node('span');name.append(...displayName(period.name));
    title.append(name,node('span',period.years,'date-range'));
    const header=node('div',null,'group-header');
    const button=node('button',null,'textlink'),label=node('span',null,'action-label');
    label.append(node('span','View in ','action-prefix'),'gallery');
    button.append(label,$q('#next svg').cloneNode(true));
    button.setAttribute('aria-label','View '+period.name+' in gallery');button.onclick=()=>goPeriod(i,true);
    header.append(title,button);
    const grid=node('div',null,'listgrid');grid.append(...prints.filter(p=>p.periodId===i).map(p=>card(p.index)));
    group.append(header,grid);list.append(group);
  });
}
$('periodFilter').onchange=()=>{buildList();$('list').scrollTop=0};
// Desktop and phone share the same three direct destinations. Artwork
// details belong to the Collection segment rather than a separate tab.
function selectTab(v){
  const destination=v==='page'?'list':v;
  tabs.forEach(button=>{
    if(button.dataset.view===destination){
      button.setAttribute('aria-current','page');
    }else button.removeAttribute('aria-current');
  });
}
let listScroll=0;
function setView(v){
  const old=view;
  if(old==='gallery'&&scrubbing)releaseDrag();
  if(view==='list')listScroll=$('list').scrollTop;
  flyAnim?.cancel();view=v;document.body.classList.toggle('inside',v!=='gallery');
  $q('meta[name="theme-color"]').content=v==='gallery'?FINISHES[periods[periodIndex].finish].ceiling:'#f8f5ee';
  if(v==='list'&&!$('listgrid').children.length)buildList();
  if(v==='about')setArt($q('#about .art'),byId.get(COLLECTION.aboutArtwork).index);
  for(const id of ['list','page','about']){const section=$(id);section.classList.toggle('visible',id===v);section.inert=id!==v}
  $('controls').inert=room.inert=v!=='gallery';
  selectTab(v);
  if(v!=='gallery'){
    $(v).scrollTop=v==='list'&&old==='page'?listScroll:0;$(v).querySelector('h1').focus({preventScroll:true});
  }else dirty=true;
}
function goGallery(){
  const old=view;setView('gallery');
  if(old==='page'){
    const mesh=meshes.find(m=>m.userData.index===current);
    if(focusMesh===mesh)return;
    const p=prints[current];
    if(!focusMesh||prints[focusMesh.userData.index].periodId!==p.periodId){
      target=nearestAngle(walkOffset()-p.periodId*PERIOD_ANGLE,pose.th);
      pose=walkPose(target);glide=null;
    }
    dateMove=null;showPeriod(p.periodId);drawYears(p.periodId);loadPeriod(p.periodId);focus(mesh);
  }else if(old==='gallery'&&focusMesh)stepBack();
}
all('[data-view]').forEach(b=>b.addEventListener('click',()=>b.dataset.view==='gallery'?goGallery():setView(b.dataset.view)));
$('brand').onclick=goGallery;$('roomBtn').onclick=goGallery;
function openArtwork(i,source=null){
  if(!source&&view==='gallery'&&focusMesh?.userData.index===i)source=focusedBounds();
  current=i;const p=prints[i],period=periods[p.periodId];
  $('workTitle').textContent=p.title;setByline($('artistline'),p);
  $('workPeriod').replaceChildren(node('span',period.name,'period-title'),node('span',period.years,'date-range'));
  $('description').textContent=p.description;$('holding').textContent=p.collection;
  $('workSource').href=p.source;$('zoomOpen').setAttribute('aria-label','Enlarge '+p.title);
  $('position').textContent=(i+1)+' of '+prints.length;
  setArt($('mainArt'),i);
  $('zoomOpen').style.setProperty('--ratio',p.width/p.height);
  const same=prints.filter(a=>a.periodId===p.periodId),pos=same.findIndex(a=>a.index===i);
  $('relatedHeading').replaceChildren('More from ',node('span',period.years,'date-range'));
  $('related').replaceChildren(...Array.from({length:4},(_,n)=>card(same[(pos+n+1)%same.length].index)));
  setView('page');$('related').scrollLeft=0;
  if(!reduced.matches){
    if(source)animateArt(i,source);
    for(const el of all('.work-info,.related')){
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{delay:source?210:0,duration:250,fill:'backwards'});
    }
  }
}
function browse(dir){openArtwork(wrap(current+dir,prints.length))}
$('workPrev').onclick=()=>browse(-1);$('workNext').onclick=()=>browse(1);
$('zoomOpen').onclick=()=>{
  const p=prints[current],zoom=$('zoomImage');zoom.src=p.preview||p.image;zoom.alt=p.title+' by '+p.artist;
  $('lightbox').showModal();
  const full=new Image();full.onload=()=>{if($('lightbox').open&&prints[current]===p)zoom.src=p.image};full.src=p.image;
};
$('lightbox').onclick=()=>$('lightbox').close();
window.addEventListener('keydown',e=>{
  if($('lightbox').open||e.target.tagName==='SELECT')return;
  if(view==='page'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();browse(e.key==='ArrowLeft'?-1:1);return}
  if(e.key==='Escape'){if(view!=='gallery')goGallery();else stepBack();return}
  if(view==='gallery'){
    if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){
      e.preventDefault();snap(['ArrowRight','ArrowDown'].includes(e.key)?1:-1);
      if(e.target.closest('.period-stop'))stops[periodAt(target)].focus({preventScroll:true});
    }else if(e.target.closest('.period-stop')&&['Home','End'].includes(e.key)){
      e.preventDefault();const n=e.key==='Home'?0:stops.length-1;
      goPeriod(n);stops[n].focus({preventScroll:true});
    }
    if(e.key==='Enter'&&document.activeElement===document.body&&focusMesh&&!glide)openArtwork(focusMesh.userData.index);
  }
});

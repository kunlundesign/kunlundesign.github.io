import * as THREE from './three.module.js';
import { FINISHES, wallCanvas } from './interiors.js';

// The room does not move or get rebuilt between periods. All curved bays
// reference the same pair of period finishes. Only the uniforms change.
const vertex = /* glsl */ `
  varying vec2 surface;
  varying float distanceToEye;
  void main(){
    vec4 view = modelViewMatrix * vec4(position,1.0);
    surface = uv;
    distanceToEye = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D previousWall;
  uniform sampler2D nextWall;
  uniform float progress;
  uniform vec3 haze;
  uniform vec3 bay;
  uniform vec2 halfFrame;
  varying vec2 surface;
  varying float distanceToEye;

  float edge(vec2 p){
    vec2 delta = abs(p) - halfFrame;
    return length(max(delta,0.0)) + min(max(delta.x,delta.y),0.0);
  }
  void main(){
    vec3 colour = texture2D(previousWall,surface).rgb;
    if(progress>0.0) colour = mix(colour,texture2D(nextWall,surface).rgb,progress);
    // Cast and contact shadows fit the real painting, even on the short
    // inner wall. The artwork itself is a separate, colour-accurate material.
    if(halfFrame.x>0.0){
      vec2 p = (surface-vec2(0.5,0.0))*bay.xy-vec2(0.0,bay.z);
      float broadShadow = 1.0-smoothstep(-0.11,0.21,edge(p+vec2(0.012,0.066)));
      float contact = 1.0-smoothstep(-0.036,0.052,edge(p+vec2(0.0,0.022)));
      colour *= (1.0-0.77*broadShadow)*(1.0-0.82*contact);
    }
    colour = mix(colour,haze,smoothstep(12.0,51.0,distanceToEye));
    gl_FragColor=vec4(colour,1.0);
    #include <colorspace_fragment>
  }
`;

export function createWalls(periods, height, centre, compact){
  const schemes=periods.map(({finish})=>{
    const s=FINISHES[finish];
    return {key:finish,haze:new THREE.Color(s.haze),ceiling:new THREE.Color(s.ceiling),frame:s.frame};
  });
  const ceiling=schemes[0].ceiling.clone(),haze=schemes[0].haze.clone();
  const progress={value:0},maps=new Map();
  const sets=[false,true].map(blank=>({blank,previousWall:{value:null},nextWall:{value:null},buffer:null}));
  const wrap=i=>((i%schemes.length)+schemes.length)%schemes.length;
  function map(index,blank){
    const key=schemes[index].key+(blank?'_return':'');
    if(!maps.has(key)){
      const t=new THREE.CanvasTexture(wallCanvas(schemes[index].key,blank,compact ? .75 : 1));
      t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;maps.set(key,t);
    }
    return maps.get(key);
  }
  function material(outer,span,width,frameHeight,pad){
    const {previousWall,nextWall}=sets[width?0:1];
    return new THREE.ShaderMaterial({
      uniforms:{previousWall,nextWall,progress,haze:{value:haze},
        bay:{value:new THREE.Vector3(span,height,centre)},
        halfFrame:{value:new THREE.Vector2(width/2+pad,frameHeight/2+pad)}},
      vertexShader:vertex,fragmentShader:fragment,
      side:outer?THREE.BackSide:THREE.FrontSide
    });
  }
  let from=-1,to=-1,revision=0;
  function update(position,move){
    // For a direct jump the new artwork and its walls appear together.
    // Only a continuous walk interpolates between adjacent finishes.
    if(move?.direct)position=move.to;
    const lo=Math.floor(position),hi=lo+1,phase=position-lo;
    const amount=THREE.MathUtils.smoothstep(phase,.17,.86);
    const a=wrap(amount===1?hi:lo),b=wrap(amount===0?lo:hi),t=a===b?0:amount;
    if(from===a&&to===b&&progress.value===t)return;
    if(from!==a||to!==b){
      for(const set of sets){
        set.previousWall.value=map(a,set.blank);set.nextWall.value=map(b,set.blank);
      }
      from=a;to=b;
    }
    progress.value=t;revision++;
    const first=schemes[a],second=schemes[b];
    ceiling.copy(first.ceiling).lerp(second.ceiling,t);
    haze.copy(first.haze).lerp(second.haze,t);
  }
  // Canvas fallback composites the pair once per frame, not per wall strip.
  function canvas(blank){
    const set=sets[blank?1:0],source=set.previousWall.value.image;
    if(progress.value===0)return source;
    if(!set.buffer){
      set.buffer=document.createElement('canvas');set.buffer.width=source.width;set.buffer.height=source.height;
    }
    if(set.revision!==revision){
      const c=set.buffer.getContext('2d',{alpha:false});c.globalAlpha=1;c.drawImage(source,0,0);
      c.globalAlpha=progress.value;c.drawImage(set.nextWall.value.image,0,0);c.globalAlpha=1;
      set.revision=revision;
    }
    return set.buffer;
  }
  function warm(index){for(const set of sets)map(index,set.blank)}
  update(0);
  return {material,canvas,warm,update,ceiling,haze,frame:i=>schemes[i].frame};
}

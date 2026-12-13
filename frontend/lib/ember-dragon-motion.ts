/** Original illustration rig: continuous mesh deformation, with a wave travelling down the spine. */
export function dragonMesh(columns = 80, rows = 54) {
  const vertices: number[] = [];
  function vertex(x: number, y: number) {
    // A smooth longitudinal field keeps the overlapping coils and their limbs attached.
    // Nearest-bone weights have discontinuities where this painted body crosses itself.
    const along = Math.max(0, Math.min(1, (.84-x)*.9 + (y-.36)*.55));
    vertices.push(x,y,along);
  }
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)for(const [dx,dy]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])vertex((x+dx)/columns,(y+dy)/rows);
  return new Float32Array(vertices);
}
export const deformation = `
uniform float uTime; uniform vec2 uPointer;
vec2 swim(vec2 uv,float spine){
 float head=1.0-smoothstep(.06,.28,spine);
 float tail=smoothstep(.48,1.0,spine);
 float phase=uTime*1.05-spine*7.5;
 vec2 wave=vec2(sin(phase)*.026,cos(phase+.7)*.030)*(1.0-head*.65);
 wave+=vec2(sin(uTime*1.65-spine*11.0)*.04,cos(uTime*1.5-spine*9.0)*.035)*tail*tail;
 // A continuous head turn, followed by the neck; no detached image slices.
 float turn=sin(uTime*.8)*.045+uPointer.x*.025;
 vec2 pivot=vec2(.72,.36),p=uv-pivot;
 vec2 rotated=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
 wave+=(rotated-p)*head;
 wave+=uPointer*vec2(.013,.009)*head;
 float mane=(1.0-smoothstep(.33,.52,uv.y))*smoothstep(.55,.85,uv.x);
 wave+=vec2(sin(uTime*2.4+uv.y*22.0),cos(uTime*1.9+uv.x*26.0))*.004*mane;
 wave+=vec2(sin(uTime*.28)*.018,cos(uTime*.4)*.018);
 return (uv+wave-.5)*.91+.5;
}`;
export const dragonVertex = `attribute vec2 aUv; attribute float aSpine; varying vec2 vUv; ${deformation}
void main(){vUv=aUv;vec2 p=swim(aUv,aSpine);gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);}`;
export const dragonFragment = `precision mediump float;uniform sampler2D uImage;varying vec2 vUv;
void main(){gl_FragColor=texture2D(uImage,vUv);}`;
export const fireVertex = `attribute vec3 aSeed;varying float vLife;varying float vSeed;uniform float uBurst;uniform float uHeight;${deformation}
void main(){
 float age=uBurst-aSeed.x*.65;
 float life=fract(max(0.0,age)*1.25+aSeed.y);
 float alive=step(0.0,age)*(1.0-step(1.45,age));
 vec2 mouth=swim(vec2(.665,.36),0.0);
 vec2 direction=normalize(vec2(-1.0,.36));
 vec2 side=vec2(-direction.y,direction.x);
 vec2 p=mouth+direction*life*.31+side*(aSeed.z-.5)*life*.12;
 p+=side*sin(life*10.0+aSeed.z*23.0+uTime*3.0)*life*.014;
 gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);
 gl_PointSize=uHeight*(.006+life*.065)*alive;
 vLife=life;vSeed=aSeed.z;
}`;
export const fireFragment = `precision mediump float;varying float vLife;varying float vSeed;uniform vec3 uFire;uniform vec3 uGold;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=gl_PointCoord*2.0-1.0;float n=noise(p*5.0+vSeed*37.0);float edge=length(p)+n*.35;
 float alpha=(1.0-smoothstep(.35,1.0,edge))*(1.0-vLife)*.75;
 vec3 core=mix(vec3(1.0,.97,.85),uGold,smoothstep(.0,.25,vLife));
 vec3 color=mix(core,uFire,smoothstep(.1,.9,vLife)+n*.15);
 gl_FragColor=vec4(color,alpha);}`;

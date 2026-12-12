/** Small original WebGL mesh kit. No downloaded models, textures or runtime dependencies. */
export type Matrix = Float32Array;
export const identity = (): Matrix => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
export function multiply(a: Matrix, b: Matrix): Matrix {
  const out = new Float32Array(16);
  for (let c=0;c<4;c++) for(let r=0;r<4;r++) for(let k=0;k<4;k++) out[c*4+r]+=a[k*4+r]*b[c*4+k];
  return out;
}
export function model(x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0): Matrix {
  const t=identity();t[12]=x;t[13]=y;t[14]=z;
  const a=identity();a[5]=Math.cos(rx);a[6]=Math.sin(rx);a[9]=-a[6];a[10]=a[5];
  const b=identity();b[0]=Math.cos(ry);b[2]=-Math.sin(ry);b[8]=Math.sin(ry);b[10]=b[0];
  const c=identity();c[0]=Math.cos(rz);c[1]=Math.sin(rz);c[4]=-c[1];c[5]=c[0];
  const s=identity();s[0]=sx;s[5]=sy;s[10]=sz;
  return multiply(multiply(multiply(multiply(t,c),b),a),s);
}
export function perspective(aspect: number): Matrix {
  const f=1/Math.tan(Math.PI/8), near=.1, far=100;
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
}
export function lookAt(eye: number[], target=[0,0,0]): Matrix {
  const normalize=(v:number[])=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const cross=(a:number[],b:number[])=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const z=normalize(eye.map((v,i)=>v-target[i])),x=normalize(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((s,v,i)=>s+v*eye[i],0),-y.reduce((s,v,i)=>s+v*eye[i],0),-z.reduce((s,v,i)=>s+v*eye[i],0),1]);
}
export function boxMesh(): Float32Array {
  const out:number[]=[];
  const faces: [number[], number[][]][] = [[[1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[[-1,0,0],[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]],[[0,1,0],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],[[0,-1,0],[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];
  // Rounded edges catch the key light without any normal maps or external assets.
  const grid=[0,.06,.94,1];
  for(const [,vertices] of faces) for(let u=0;u<3;u++) for(let v=0;v<3;v++){
    const points=[[grid[u],grid[v]],[grid[u+1],grid[v]],[grid[u+1],grid[v+1]],[grid[u],grid[v+1]]];
    for(const index of [0,1,2,0,2,3]){
      const [a,b]=points[index];
      const point=vertices[0].map((_,axis)=>((1-a)*(1-b)*vertices[0][axis]+a*(1-b)*vertices[1][axis]+a*b*vertices[2][axis]+(1-a)*b*vertices[3][axis])*.5);
      const core=point.map(n=>Math.min(.44,Math.max(-.44,n)));
      const delta=point.map((n,axis)=>n-core[axis]),length=Math.hypot(...delta)||1,normal=delta.map(n=>n/length);
      out.push(...core.map((n,axis)=>n+normal[axis]*.06),...normal);
    }
  }
  return new Float32Array(out);
}
/** Open-ended annulus along the X axis; the muzzle is actually hollow. */
export function ringMesh(segments=32): Float32Array {
  const out:number[]=[];
  for(let i=0;i<segments;i++){
    const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;
    for(const radius of [1,.68]){
      const sign=radius===1?1:-1;
      const points=[[-.5,Math.cos(a)*radius,Math.sin(a)*radius],[.5,Math.cos(a)*radius,Math.sin(a)*radius],[.5,Math.cos(b)*radius,Math.sin(b)*radius],[-.5,Math.cos(b)*radius,Math.sin(b)*radius]];
      for(const j of [0,1,2,0,2,3]){const p=points[j];out.push(...p,0,p[1]*sign/radius,p[2]*sign/radius);}
    }
    for(const x of [-.5,.5]){
      const points=[[x,Math.cos(a),Math.sin(a)],[x,Math.cos(b),Math.sin(b)],[x,Math.cos(b)*.68,Math.sin(b)*.68],[x,Math.cos(a)*.68,Math.sin(a)*.68]];
      for(const j of [0,1,2,0,2,3])out.push(...points[j],x*2,0,0);
    }
  }
  return new Float32Array(out);
}
export const vertexShader = `
attribute vec3 aPosition; attribute vec3 aNormal;
uniform mat4 uModel; uniform mat4 uNormal; uniform mat4 uCamera;
varying vec3 vPosition; varying vec3 vNormal;
void main(){vec4 world=uModel*vec4(aPosition,1.0);vPosition=world.xyz;vNormal=normalize((uNormal*vec4(aNormal,0.0)).xyz);gl_Position=uCamera*world;}`;
export const fragmentShader = `
precision mediump float;
uniform vec3 uColor; uniform vec3 uEye; uniform float uKind; uniform float uPower;
varying vec3 vPosition; varying vec3 vNormal;
void main(){
 vec3 n=normalize(vNormal),v=normalize(uEye-vPosition),l=normalize(vec3(-2.0,7.0,5.0)-vPosition);
 float diffuse=max(dot(n,l),0.0),rim=pow(1.0-max(dot(n,v),0.0),2.0),spec=pow(max(dot(reflect(-l,n),v),0.0),36.0);
 vec3 color=uColor*(0.28+diffuse*0.8)+vec3(0.65,0.76,0.86)*spec*0.7+uColor*rim*0.32;
 if(uKind>0.5&&uKind<1.5)color=uColor*(1.2+uPower*.65);
 if(uKind>1.5){vec2 grid=abs(fract(vPosition.xz*.7)-.5);float line=step(.485,max(grid.x,grid.y));float fade=exp(-length(vPosition.xz)*.18);color=uColor*.3+vec3(.18,.24,.27)*line*fade*.3;}
 gl_FragColor=vec4(color,1.0);
}`;

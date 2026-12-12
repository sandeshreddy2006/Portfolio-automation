"use client";

import { useEffect, useRef, useState } from "react";
import { boxMesh, ringMesh, model, multiply, perspective, lookAt, vertexShader, fragmentShader } from "@/lib/arsenal-3d";
import styles from "./arsenal.module.css";

export function ArsenalScene({ shot, motion }: { shot: number; motion: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lastShot = useRef(-10000);
  const moving = useRef(motion);
  const resetView = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  useEffect(() => { moving.current = motion; }, [motion]);
  useEffect(() => { if (shot) lastShot.current = performance.now(); }, [shot]);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = element.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!gl) return;
    const shaders: WebGLShader[] = [];
    const buffers: WebGLBuffer[] = [];
    let program: WebGLProgram | null = null;
    let frame = 0, observer: ResizeObserver | undefined, visibility: IntersectionObserver | undefined, paletteObserver: MutationObserver | undefined;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true, lost = false, dirty = true, lastActive = true, previous = 0, width = 1, height = 1;
    const startYaw = Math.atan2(4.2, 10.1), startPitch = Math.atan2(2.9, Math.hypot(4.2, 10.1));
    let yaw = startYaw, pitch = startPitch;
    let drag: { id: number; x: number; y: number } | null = null;
    const began = performance.now();
    let palette = { accent: [1,.415,.165], metal: [.294,.325,.349], dark: [.125,.149,.165], page: [.043,.055,.063] };
    function refreshPalette() {
      const css = getComputedStyle(element!);
      const read = (name: string, fallback: number[]) => {
        const hex = css.getPropertyValue(name).trim();
        return /^#[0-9a-f]{6}$/i.test(hex) ? [1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255) : fallback;
      };
      dirty = true;
      palette = { accent: read("--accent", palette.accent), metal: read("--metal", palette.metal), dark: read("--metal-dark", palette.dark), page: read("--page", palette.page) };
    }
    function compile(type: number, source: string) {
      const shader = gl!.createShader(type);
      if (!shader) throw Error("Shader unavailable");
      shaders.push(shader);gl!.shaderSource(shader, source);gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) throw Error("Shader compilation unavailable");
      return shader;
    }
    function resize() {
      const box = element!.getBoundingClientRect(), mobile = box.width < 650;
      const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.75);
      width = Math.max(1, Math.round(box.width*dpr));height = Math.max(1,Math.round(box.height*dpr));
      element!.width=width;element!.height=height;dirty=true;
    }
    function reset() { yaw=startYaw;pitch=startPitch;dirty=true; }
    resetView.current=reset;
    function pointerDown(event: PointerEvent) {
      if(lost||event.button!==0||!event.isPrimary)return;
      event.preventDefault();
      drag={id:event.pointerId,x:event.clientX,y:event.clientY};
      element!.setAttribute("data-dragging","true");
      element!.focus({preventScroll:true});
      try{element!.setPointerCapture(event.pointerId);}catch{ /* Older browsers can still drag within the canvas. */ }
    }
    function pointerMove(event: PointerEvent) {
      if(!drag||drag.id!==event.pointerId||lost)return;
      event.preventDefault();
      yaw=(yaw-(event.clientX-drag.x)*.008)%(Math.PI*2);
      pitch=Math.max(-1.2,Math.min(1.35,pitch+(event.clientY-drag.y)*.008));
      drag.x=event.clientX;drag.y=event.clientY;dirty=true;
    }
    function pointerEnd(event: PointerEvent) {
      if(!drag||drag.id!==event.pointerId)return;
      drag=null;element!.removeAttribute("data-dragging");
      if(element!.hasPointerCapture(event.pointerId))element!.releasePointerCapture(event.pointerId);
    }
    function keydown(event: KeyboardEvent) {
      if(lost)return;
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(event.key))return;
      event.preventDefault();
      if(event.key==="Home"){reset();return;}
      if(event.key==="ArrowLeft")yaw+=.15;
      if(event.key==="ArrowRight")yaw-=.15;
      if(event.key==="ArrowUp")pitch=Math.min(1.35,pitch+.12);
      if(event.key==="ArrowDown")pitch=Math.max(-1.2,pitch-.12);
      yaw%=Math.PI*2;dirty=true;
    }
    function contextLost(event: Event) { event.preventDefault();lost=true;setReady(false); }
    try {
      program=gl.createProgram();if(!program)throw Error("WebGL unavailable");
      gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("WebGL linking unavailable");
      gl.useProgram(program);
      const position=gl.getAttribLocation(program,"aPosition"),normal=gl.getAttribLocation(program,"aNormal");
      const uniform=(name:string)=>gl.getUniformLocation(program!,name);
      const locations={model:uniform("uModel"),normal:uniform("uNormal"),camera:uniform("uCamera"),color:uniform("uColor"),eye:uniform("uEye"),kind:uniform("uKind"),power:uniform("uPower")};
      function mesh(vertices:Float32Array){const buffer=gl!.createBuffer();if(!buffer)throw Error("Buffer unavailable");buffers.push(buffer);gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);gl!.bufferData(gl!.ARRAY_BUFFER,vertices,gl!.STATIC_DRAW);return {buffer,count:vertices.length/6};}
      const box=mesh(boxMesh()),ring=mesh(ringMesh(innerWidth<650?20:36));
      gl.enable(gl.DEPTH_TEST);
      function draw(time:number){
        frame=requestAnimationFrame(draw);
        if(lost||!visible||document.hidden)return;
        const active=moving.current&&!media.matches;
        if(active!==lastActive){dirty=true;lastActive=active;}
        const fps=innerWidth<650?30:60;if(time-previous<1000/fps&&!dirty)return;
        if(!active&&!dirty)return;
        previous=time;dirty=false;
        gl!.viewport(0,0,width,height);gl!.clearColor(0,0,0,0);gl!.clear(gl!.COLOR_BUFFER_BIT|gl!.DEPTH_BUFFER_BIT);
        const intro=active?Math.max(0,1-(time-began)/1600):0;
        const assembly=intro*intro;
        const seconds=(time-lastShot.current)/1000;
        const recoil=active&&seconds>=0&&seconds<.6?Math.sin(Math.min(1,seconds/.08)*Math.PI/2)*Math.exp(-seconds*7)*.5:0;
        const zoom=Math.min(1.05,1.45/(width/height));
        const radius=Math.hypot(4.2,2.9,10.1)*zoom;
        const eye=[Math.sin(yaw)*Math.cos(pitch)*radius,Math.sin(pitch)*radius,Math.cos(yaw)*Math.cos(pitch)*radius];
        gl!.uniformMatrix4fv(locations.camera,false,multiply(perspective(width/height),lookAt(eye,[0,.1,0])));
        gl!.uniform3fv(locations.eye,eye);
        gl!.uniform1f(locations.power,active?.35+Math.sin(time*.002)*.2:.4);
        const drawPart=(kind:"box"|"ring",x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number[],material=0,rz=0,spread=0)=>{
          const item=kind==="box"?box:ring;
          gl!.bindBuffer(gl!.ARRAY_BUFFER,item.buffer);gl!.enableVertexAttribArray(position);gl!.vertexAttribPointer(position,3,gl!.FLOAT,false,24,0);gl!.enableVertexAttribArray(normal);gl!.vertexAttribPointer(normal,3,gl!.FLOAT,false,24,12);
          const rotation=kind==="ring"&&material===1&&active?time*.00025:0;
          gl!.uniformMatrix4fv(locations.model,false,model(x-(material===2?0:recoil),y+assembly*spread,z,sx,sy,sz,rotation,0,rz));
          gl!.uniformMatrix4fv(locations.normal,false,model(0,0,0,1/sx,1/sy,1/sz,rotation,0,rz));
          gl!.uniform3fv(locations.color,color);gl!.uniform1f(locations.kind,material);gl!.drawArrays(gl!.TRIANGLES,0,item.count);
        };
        // Technical floor, receiver, stock, grip, shoulder brace and layered top rail.
        if(eye[1]>.2)drawPart("box",0,-1.65,0,18,.025,14,palette.page,2);
        drawPart("box",-.45,.05,0,2.8,.8,.72,palette.dark,0,0,.7);
        drawPart("box",-.7,.44,0,2.05,.22,.85,palette.metal,0,0,1.2);
        drawPart("box",-.5,.61,0,3.35,.12,.35,palette.dark,0,0,1.5);
        drawPart("box",-2.5,.05,0,1.25,.32,.36,palette.metal,0,0,-.7);
        drawPart("box",-3.13,-.05,0,.24,1.15,.7,palette.dark,0,-.13,-.7);
        drawPart("box",-1.05,-.83,0,.46,1.05,.54,palette.dark,0,-.32,-1);
        drawPart("box",-.37,-.48,0,.85,.12,.5,palette.metal,0,0,-.7);
        drawPart("box",-.02,-.7,0,.14,.45,.48,palette.dark,0,0,-.7);
        drawPart("box",-1.05,-.61,.29,.09,.5,.035,palette.accent,1,-.32,-1);
        drawPart("box",-.43,.1,.382,1.9,.4,.035,palette.metal,0,0,.7);
        drawPart("box",-.45,.12,.41,1.45,.045,.018,palette.accent,1,0,.7);
        // Floating energy chamber, concentric coils and a genuinely open muzzle.
        drawPart("ring",1.2,.12,0,1.9,.23,.23,palette.accent,1,0,.4);
        for(let i=0;i<7;i++)drawPart("ring",.5+i*.28,.12,0,.12,.38,.38,i%3===0?palette.accent:palette.metal,i%3===0?1:0,0,i%2?.65:-.4);
        drawPart("box",1.5,.6,0,2.4,.16,.38,palette.dark,0,0,1.2);
        drawPart("box",1.5,-.4,0,2.4,.18,.35,palette.dark,0,0,-1);
        drawPart("box",1.45,.33,.46,2.15,.12,.15,palette.metal,0,0,.6);
        drawPart("box",1.45,-.1,.46,2.15,.07,.08,palette.accent,1,0,-.6);
        drawPart("ring",2.72,.12,0,.58,.43,.43,palette.dark,0,0,.3);
        drawPart("ring",3.03,.12,0,.09,.44,.44,palette.metal,0,0,.3);
        drawPart("ring",3.09,.12,0,.025,.29,.29,palette.accent,1,0,.3);
        // Rail serrations, inset bolts and a compact sight.
        for(let i=0;i<12;i++)drawPart("box",-1.8+i*.24,.71,0,.09,.065,.47,palette.metal,0,0,1.6);
        for(let i=0;i<4;i++)drawPart("ring",-.95+i*.4,.08,.41,.06,.055,.055,palette.dark,0,0,.7);
        drawPart("box",-.8,.87,0,.6,.25,.3,palette.dark,0,0,2);
        drawPart("box",-.78,.9,.16,.23,.06,.025,palette.accent,1,0,2);
        if(active&&seconds>=0&&seconds<.2){
          drawPart("box",5,.12,0,3.8,.045,.045,palette.accent,1);
          drawPart("ring",3.35+seconds*5,.12,0,.035,.3+seconds*2,.3+seconds*2,palette.accent,1);
          for(let i=0;i<9;i++)drawPart("box",3.4+seconds*(4+i*.8),.12+Math.sin(i*4)*seconds*2,Math.cos(i*3)*seconds*2,.13,.025,.025,palette.accent,1);
        }
      }
      refreshPalette();resize();
      observer=new ResizeObserver(resize);observer.observe(element);
      visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true;});visibility.observe(element);
      const theme=element.closest("[data-template-theme]");
      if(theme){paletteObserver=new MutationObserver(refreshPalette);paletteObserver.observe(theme,{attributes:true,attributeFilter:["style"]});}
      element.addEventListener("pointerdown",pointerDown);element.addEventListener("pointermove",pointerMove);
      element.addEventListener("pointerup",pointerEnd);element.addEventListener("pointercancel",pointerEnd);element.addEventListener("lostpointercapture",pointerEnd);
      element.addEventListener("keydown",keydown);element.addEventListener("webglcontextlost",contextLost);
      frame=requestAnimationFrame(draw);
      // The fallback is usable before hydration and if WebGL is unavailable.
      const timer=setTimeout(()=>{if(!lost)setReady(true);},50);
      return ()=>{clearTimeout(timer);cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();paletteObserver?.disconnect();element.removeEventListener("pointerdown",pointerDown);element.removeEventListener("pointermove",pointerMove);element.removeEventListener("pointerup",pointerEnd);element.removeEventListener("pointercancel",pointerEnd);element.removeEventListener("lostpointercapture",pointerEnd);element.removeEventListener("keydown",keydown);element.removeEventListener("webglcontextlost",contextLost);resetView.current=()=>{};if(drag&&element.hasPointerCapture(drag.id))element.releasePointerCapture(drag.id);element.removeAttribute("data-dragging");for(const buffer of buffers)gl.deleteBuffer(buffer);for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);};
    }catch{
      cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();paletteObserver?.disconnect();for(const buffer of buffers)gl.deleteBuffer(buffer);for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);
      // Keep the illustrated fallback and the portfolio fully usable.
    }
  }, []);
  return <div className={styles.scene} data-ready={ready || undefined}>
    <svg className={styles.fallback} viewBox="0 0 900 360" aria-hidden="true"><g transform="translate(100 85) rotate(-7 350 90)"><path d="M40 95H220V57H470V80H690V140H470V163H285L265 230H225L240 160H200V129H40Z" fill="var(--metal-dark)" stroke="var(--metal)" strokeWidth="3"/><path d="M245 67H460M490 102H670M490 124H670" stroke="var(--accent)" strokeWidth="6"/><path d="M28 75V150M490 74V145M525 74V145M560 74V145M595 74V145M630 74V145" stroke="var(--metal)" strokeWidth="10"/><circle cx="700" cy="110" r="32" fill="none" stroke="var(--accent)" strokeWidth="4"/><path d="M210 47H480M300 20H360V47" fill="none" stroke="var(--metal)" strokeWidth="12"/></g></svg>
    <canvas ref={canvas} className={styles.canvas} aria-label={ready?"Interactive 3D energy driver. Drag to rotate 360 degrees, or use the arrow keys. Press Home to reset.":"Energy driver schematic illustration."} role="img" tabIndex={ready?0:-1} data-color-keys="ff6a2a,4b5359,20262a,0b0e10" />
    <div className={styles.sceneReadout} aria-hidden="true"><span>01 / ENERGY DRIVER</span><span>{ready ? "DRAG TO ROTATE / 360°" : "SCHEMATIC VIEW"}</span></div>
    <button className={styles.resetView} type="button" disabled={!ready} onClick={()=>resetView.current()}>Reset view ↺</button>
  </div>;
}

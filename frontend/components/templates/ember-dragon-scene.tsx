"use client";

import { useEffect, useRef, useState } from "react";
import { dragonMesh, dragonVertex, dragonFragment, fireVertex, fireFragment } from "@/lib/ember-dragon-motion";
import styles from "./ember-dragon.module.css";

/** Articulated 2.5D artwork, rather than a rigid moving photograph. */
export function EmberDragonScene({ firing, motion }: { firing: boolean; motion: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const moving = useRef(motion), burst = useRef(-10000);
  const [ready, setReady] = useState(false);
  useEffect(() => { moving.current = motion; }, [motion]);
  useEffect(() => { if(firing) burst.current = performance.now(); }, [firing]);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = element.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return;
    let lastActive=true;
    let frame=0, destroyed=false, visible=true, lost=false, previous=0, clock=0, dirty=true, width=1,height=1, loaded=false;
    let observer:ResizeObserver|undefined, visibility:IntersectionObserver|undefined, palette:MutationObserver|undefined;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const shaders:WebGLShader[]=[],programs:WebGLProgram[]=[],buffers:WebGLBuffer[]=[];
    const pointer={x:0,y:0},target={x:0,y:0};
    let fire=[1,.23,.12],gold=[1,.74,.35];
    const texture=gl.createTexture();
    const image=new Image();
    function program(vertex:string,fragment:string){
      const p=gl!.createProgram();if(!p)throw Error("Program unavailable");programs.push(p);
      for(const [type,source]of [[gl!.VERTEX_SHADER,vertex],[gl!.FRAGMENT_SHADER,fragment]] as const){const s=gl!.createShader(type);if(!s)throw Error("Shader unavailable");shaders.push(s);gl!.shaderSource(s,source);gl!.compileShader(s);if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS))throw Error("Shader compilation failed");gl!.attachShader(p,s);}
      gl!.linkProgram(p);if(!gl!.getProgramParameter(p,gl!.LINK_STATUS))throw Error("Shader linking failed");return p;
    }
    function buffer(data:Float32Array){const b=gl!.createBuffer();if(!b)throw Error("Buffer unavailable");buffers.push(b);gl!.bindBuffer(gl!.ARRAY_BUFFER,b);gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STATIC_DRAW);return b;}
    function resize(){const rect=element!.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);width=Math.max(1,Math.round(rect.width*dpr));height=Math.max(1,Math.round(rect.height*dpr));if(element!.width!==width||element!.height!==height){element!.width=width;element!.height=height;}dirty=true;}
    function colors(){const css=getComputedStyle(element!);const read=(key:string,fallback:number[])=>{const hex=css.getPropertyValue(key).trim();return /^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255):fallback;};fire=read("--accent",fire);gold=read("--gold",gold);dirty=true;}
    const root=element.closest("main");
    function follow(event:Event){const p=event as PointerEvent;target.x=Math.max(-1,Math.min(1,p.clientX/innerWidth*2-1));target.y=Math.max(-1,Math.min(1,p.clientY/innerHeight*2-1));}
    function leave(){target.x=0;target.y=0;}
    function contextLost(event:Event){event.preventDefault();lost=true;setReady(false);cancelAnimationFrame(frame);}
    function cleanup(){destroyed=true;cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();palette?.disconnect();root?.removeEventListener("pointermove",follow);root?.removeEventListener("pointerleave",leave);element!.removeEventListener("webglcontextlost",contextLost);image.onload=null;image.onerror=null;for(const b of buffers)gl!.deleteBuffer(b);for(const p of programs)gl!.deleteProgram(p);for(const s of shaders)gl!.deleteShader(s);gl!.deleteTexture(texture);}
    try{
      const dragon=program(dragonVertex,dragonFragment),flame=program(fireVertex,fireFragment);
      const data=dragonMesh(),mesh=buffer(data);
      const particles=buffer(new Float32Array(Array.from({length:180},(_,i)=>[i/180,((i*73)%179)/179,((i*41)%173)/173]).flat()));
      const uv=gl.getAttribLocation(dragon,"aUv"),spine=gl.getAttribLocation(dragon,"aSpine"),seed=gl.getAttribLocation(flame,"aSeed");
      const uniforms=(p:WebGLProgram)=>({time:gl.getUniformLocation(p,"uTime"),pointer:gl.getUniformLocation(p,"uPointer")});
      const dragonU=uniforms(dragon),fireU=uniforms(flame),burstU=gl.getUniformLocation(flame,"uBurst"),heightU=gl.getUniformLocation(flame,"uHeight"),fireUColor=gl.getUniformLocation(flame,"uFire"),goldU=gl.getUniformLocation(flame,"uGold");
      const draw=(now:number)=>{
        if(destroyed||lost)return;
        frame=requestAnimationFrame(draw);
        const active=moving.current&&!reduce.matches;
        if(active!==lastActive){dirty=true;lastActive=active;}
        const dt=previous?Math.min((now-previous)/1000,.05):0;previous=now;
        if(!visible||document.hidden||!loaded)return;
        if(active){clock+=dt;pointer.x+=(target.x-pointer.x)*.035;pointer.y+=(target.y-pointer.y)*.035;}
        const elapsed=(now-burst.current)/1000;
        if(!active&&!dirty)return;
        dirty=false;
        gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(dragon);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,12,0);gl.enableVertexAttribArray(spine);gl.vertexAttribPointer(spine,1,gl.FLOAT,false,12,8);
        gl.uniform1f(dragonU.time,clock);gl.uniform2f(dragonU.pointer,pointer.x,pointer.y);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(gl.getUniformLocation(dragon,"uImage"),0);gl.drawArrays(gl.TRIANGLES,0,data.length/3);
        gl.disableVertexAttribArray(uv);gl.disableVertexAttribArray(spine);
        if(active&&elapsed>=0&&elapsed<2.1){
          gl.useProgram(flame);gl.bindBuffer(gl.ARRAY_BUFFER,particles);gl.enableVertexAttribArray(seed);gl.vertexAttribPointer(seed,3,gl.FLOAT,false,12,0);gl.uniform1f(fireU.time,clock);gl.uniform2f(fireU.pointer,pointer.x,pointer.y);gl.uniform1f(burstU,elapsed);gl.uniform1f(heightU,height);gl.uniform3fv(fireUColor,fire);gl.uniform3fv(goldU,gold);gl.drawArrays(gl.POINTS,0,180);gl.disableVertexAttribArray(seed);
        }
        element.dataset.swimTime=clock.toFixed(3);
      };
      image.onload=()=>{if(destroyed||lost)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);loaded=true;dirty=true;setReady(true);};
      image.src="/ember-dragon/dragon.webp";
      resize();colors();observer=new ResizeObserver(resize);observer.observe(element);visibility=new IntersectionObserver(([entry])=>{
        const entering=entry.isIntersecting&&!visible;
        visible=entry.isIntersecting;
        if(entering&&element.closest("dialog")){
          const hero=element.closest("main")?.querySelector<HTMLCanvasElement>("#ember-top canvas[data-dragon-mesh]");
          if(hero?.dataset.swimTime)clock=Number(hero.dataset.swimTime);
        }
        dirty=true;
      });visibility.observe(element);
      const theme=element.closest("[data-template-theme]");if(theme){palette=new MutationObserver(colors);palette.observe(theme,{attributes:true,attributeFilter:["style"]});}
      root?.addEventListener("pointermove",follow,{passive:true});root?.addEventListener("pointerleave",leave);element.addEventListener("webglcontextlost",contextLost);
      frame=requestAnimationFrame(draw);
      return cleanup;
    }catch{cleanup();}
  },[]);
  return <div className={styles.dragonArt} data-ready={ready||undefined}>
    {/* Preserve original artwork in exports, before hydration, and without WebGL. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/ember-dragon/dragon.webp" width="1440" height="960" alt="" fetchPriority="high" decoding="async" />
    <canvas ref={canvas} className={styles.dragonCanvas} aria-hidden="true" data-dragon-mesh="true"/>
  </div>;
}

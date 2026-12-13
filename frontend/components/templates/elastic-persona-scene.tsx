"use client";

import { useEffect, useRef, useState } from "react";
import type * as Three from "three";
import type { PersonaExpression } from "@/lib/elastic-persona-state";
import styles from "./elastic-persona.module.css";

export function ElasticPersonaScene({ expression, motion, reset, onReady }: { expression: PersonaExpression; motion: boolean; reset: number; onReady?: (ready:boolean)=>void }) {
  const canvas=useRef<HTMLCanvasElement>(null), expressionRef=useRef(expression),moving=useRef(motion),clear=useRef(()=>{});
  const [ready,setReady]=useState(false);
  useEffect(()=>{onReady?.(ready);},[ready,onReady]);
  useEffect(()=>{expressionRef.current=expression;},[expression]);
  useEffect(()=>{moving.current=motion;},[motion]);
  useEffect(()=>{if(reset)clear.current();},[reset]);
  useEffect(()=>{
    const element=canvas.current;if(!element)return;
    let disposed=false,frame=0,observer:ResizeObserver|undefined,visibility:IntersectionObserver|undefined,paletteObserver:MutationObserver|undefined;
    let disposeScene=()=>{};
    void (async()=>{
      try{
        const THREE=await import("three"),{GLTFLoader}=await import("three/examples/jsm/loaders/GLTFLoader.js");
        if(disposed)return;
        const renderer=new THREE.WebGLRenderer({canvas:element!,alpha:true,antialias:true,powerPreference:"low-power"});
        disposeScene=()=>renderer.dispose();
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
        const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,1,.1,40);camera.position.set(0,.05,6.6);camera.lookAt(0,.05,0);
        scene.add(new THREE.HemisphereLight(0xfff2e4,0x434b61,1.2));
        const key=new THREE.DirectionalLight(0xffebdc,2.8);key.position.set(-3,4,5);scene.add(key);
        const fill=new THREE.DirectionalLight(0xd8e7ff,1.15);fill.position.set(4,1,2);scene.add(fill);
        const rim=new THREE.DirectionalLight(0xffc796,2.0);rim.position.set(2,3,-4);scene.add(rim);
        const {RoomEnvironment}=await import("three/examples/jsm/environments/RoomEnvironment.js");
        if(disposed){renderer.dispose();return;}
        const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
        const studio=pmrem.fromScene(room,.04,.1,30,{size:128});room.dispose();pmrem.dispose();
        scene.environment=studio.texture;scene.environmentIntensity=.3;
        disposeScene=()=>{studio.dispose();renderer.dispose();};
        const character=(await new GLTFLoader().loadAsync("/elastic-persona/snow.glb?v=snow-4.2-web-1")).scene;
        if(disposed){studio.dispose();renderer.dispose();character.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});return;}
        scene.add(character);
        const head=character.getObjectByName("Head")!;
        const meshes:Three.Mesh[]=[],skin:Three.Mesh[]=[],morphs:Three.Mesh[]=[];
        const gaze={value:new THREE.Vector2()},anchor={value:new THREE.Vector3(.5,-.1,.8)},offset={value:new THREE.Vector3()};
        const velocity=new THREE.Vector3(),target=new THREE.Vector3(),pointer=new THREE.Vector2(),look=new THREE.Vector2();
        const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),intersection=new THREE.Vector3();
        const reduce=matchMedia("(prefers-reduced-motion: reduce)");
        let drag:number|null=null,clock=0,previous=0,visible=true;
        const originals=new Set<Three.Material>(),textures=new Set<Three.Texture>();
        const baseColors=new Map<Three.Material,Three.Color>();
        const irisTint={value:new THREE.Color()},irisEnabled={value:0};
        character.traverse(object=>{
          if(!(object instanceof THREE.Mesh))return;
          // Multi-material glTF nodes carry extras on their parent group.
          let owner:Three.Object3D|null=object;
          while(owner&&typeof owner.userData.deform!=="boolean")owner=owner.parent;
          object.userData={...owner?.userData,...object.userData};
          meshes.push(object);if(object.userData.skin)skin.push(object);if(object.morphTargetInfluences)morphs.push(object);
          const source=object.material as Three.MeshStandardMaterial;if(source.name==="Web_snow.shirt")object.userData.material="hoodie";originals.add(source);
          for(const value of Object.values(source))if(value instanceof THREE.Texture)textures.add(value);
          const material=source.clone();if(object.userData.material==="hoodie"&&material instanceof THREE.MeshPhysicalMaterial){material.sheen=.12;material.specularIntensity=.3;}object.material=material;baseColors.set(material,material.color.clone());
          if(!object.userData.deform)return;
          const eye=Boolean(object.userData.eyeSurface);
          // Rotate each textured eyeball about its own center. Keep the eye whites in their sockets.
          const centers=[new THREE.Box3(),new THREE.Box3()];
          if(eye){const positions=object.geometry.getAttribute("position");for(let i=0;i<positions.count;i++){const p=new THREE.Vector3().fromBufferAttribute(positions,i);centers[p.x<0?0:1].expandByPoint(p);}}
          const left={value:centers[0].getCenter(new THREE.Vector3())},right={value:centers[1].getCenter(new THREE.Vector3())};
          material.onBeforeCompile=shader=>{
            Object.assign(shader.uniforms,{uPersonaAnchor:anchor,uPersonaOffset:offset,uPersonaGaze:gaze,uEyeLeft:left,uEyeRight:right,uIrisTint:irisTint,uIrisEnabled:irisEnabled});
            const rotateEye=eye?"vec3 eyeCenter=transformed.x<0.0?uEyeLeft:uEyeRight;vec3 v=transformed-eyeCenter;float yaw=uPersonaGaze.x*3.2;float pitch=-uPersonaGaze.y*3.2;v.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*v.xz;v.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*v.yz;transformed=eyeCenter+v;":"";
            shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nuniform vec3 uPersonaAnchor;uniform vec3 uPersonaOffset;uniform vec2 uPersonaGaze;uniform vec3 uEyeLeft;uniform vec3 uEyeRight;").replace("#include <morphtarget_vertex>",`#include <morphtarget_vertex>\n${rotateEye}\nvec3 grabDelta=transformed-uPersonaAnchor;float grabWeight=exp(-dot(grabDelta,grabDelta)/.72);transformed+=uPersonaOffset*grabWeight;`);
            if(eye)shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nuniform vec3 uIrisTint;uniform float uIrisEnabled;").replace("#include <map_fragment>","#include <map_fragment>\nfloat irisLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));float irisMask=smoothstep(.025,.10,irisLuma)*(1.0-smoothstep(.4,.65,irisLuma));diffuseColor.rgb=mix(diffuseColor.rgb,uIrisTint*clamp(irisLuma*3.0,.15,1.0),irisMask*uIrisEnabled);");
          };
          material.customProgramCacheKey=()=>`snow-portrait-${eye?"eye":"skin"}`;
        });
        element!.dataset.modelSurfaces=String(meshes.length);element!.dataset.modelTextures=String(textures.size);element!.dataset.modelPickable=String(skin.length);
        function refreshPalette(){
          const css=getComputedStyle(element!),cloth=css.getPropertyValue("--cloth").trim(),iris=css.getPropertyValue("--iris").trim();
          for(const mesh of meshes){const material=mesh.material as Three.MeshStandardMaterial;
            if(mesh.userData.material==="hoodie")material.color.copy(baseColors.get(material)!);if(mesh.userData.material==="hoodie"&&/^#[0-9a-f]{6}$/i.test(cloth)&&cloth.toLowerCase()!=="#27394f")material.color.set(cloth);
          }
          element!.dataset.clothMaterials=JSON.stringify(meshes.filter(mesh=>mesh.userData.material==="hoodie").map(mesh=>({name:mesh.name,color:(mesh.material as Three.MeshStandardMaterial).color.getHexString()})));
          irisEnabled.value=/^#[0-9a-f]{6}$/i.test(iris)&&iris.toLowerCase()!=="#36251f"?1:0;if(irisEnabled.value)irisTint.value.set(iris);
        }
        function resize(){const rect=element!.getBoundingClientRect();renderer.setSize(Math.max(1,rect.width),Math.max(1,rect.height),false);camera.aspect=rect.width/Math.max(1,rect.height);camera.position.z=6.6;camera.updateProjectionMatrix();}
        function aim(event:PointerEvent){const box=element!.getBoundingClientRect();pointer.set((event.clientX-box.left)/box.width*2-1,-(event.clientY-box.top)/box.height*2+1);}
        function down(event:PointerEvent){if(!event.isPrimary||event.button!==0)return;aim(event);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(skin,false)[0];if(!hit)return;event.preventDefault();anchor.value.copy(head.worldToLocal(hit.point.clone()));plane.constant=-hit.point.z;drag=event.pointerId;element!.setPointerCapture(drag);element!.focus({preventScroll:true});element!.dataset.dragging="true";}
        function move(event:PointerEvent){aim(event);if(drag!==event.pointerId)return;event.preventDefault();raycaster.setFromCamera(pointer,camera);if(raycaster.ray.intersectPlane(plane,intersection)){target.copy(head.worldToLocal(intersection.clone())).sub(anchor.value);target.clampLength(0,.58);}}
        function release(event:PointerEvent){if(drag!==event.pointerId)return;const id=drag;drag=null;target.set(0,0,0);delete element!.dataset.dragging;if(element!.hasPointerCapture(id))element!.releasePointerCapture(id);if(reduce.matches||!moving.current){offset.value.set(0,0,0);velocity.set(0,0,0);}}
        function resetFace(){const held=drag;drag=null;if(held!==null&&element!.hasPointerCapture(held))element!.releasePointerCapture(held);target.set(0,0,0);offset.value.set(0,0,0);velocity.set(0,0,0);pointer.set(0,0);delete element!.dataset.dragging;}
        clear.current=resetFace;
        function keydown(event:KeyboardEvent){if(event.key==="Home"||event.key==="Escape"){event.preventDefault();resetFace();return;}const direction:Record<string,number[]>={ArrowLeft:[-.25,0,0],ArrowRight:[.25,0,0],ArrowUp:[0,.25,0],ArrowDown:[0,-.25,0]};if(direction[event.key]){event.preventDefault();anchor.value.set(.45,-.1,.76);target.fromArray(direction[event.key]);}}
        function keyup(event:KeyboardEvent){if(event.key.startsWith("Arrow"))target.set(0,0,0);}
        function lost(event:Event){event.preventDefault();resetFace();setReady(false);cancelAnimationFrame(frame);}
        function draw(now:number){
          if(disposed)return;frame=requestAnimationFrame(draw);
          const dt=previous?Math.min((now-previous)/1000,.035):0;previous=now;
          if(!visible||document.hidden)return;
          const idle=moving.current&&!reduce.matches;
          if(idle)clock+=dt;
          const blink=idle?Math.pow(Math.max(0,Math.sin(clock*1.15)),28):0;
          const lerp=reduce.matches||!moving.current?1:1-Math.exp(-dt*13);
          for(const mesh of morphs){const dictionary=mesh.morphTargetDictionary!,weights=mesh.morphTargetInfluences!;for(const [name,index]of Object.entries(dictionary)){const desired=name==="Blink"?blink:expressionRef.current===name?1-blink:0;weights[index]+=(desired-weights[index])*lerp;}}
          if(idle)look.lerp(pointer,1-Math.exp(-dt*8));else look.set(0,0);gaze.value.set(look.x*.065,look.y*.055).multiplyScalar(1-blink);
          if(drag===null){head.rotation.y=idle?look.x*.10:0;head.rotation.x=idle?-look.y*.055:0;}
          character.position.y=idle?Math.sin(clock*1.45)*.015:0;
          if(reduce.matches||!moving.current){offset.value.copy(target);velocity.set(0,0,0);}else{velocity.addScaledVector(target.clone().sub(offset.value),dt*145);velocity.multiplyScalar(Math.exp(-dt*12));offset.value.addScaledVector(velocity,dt);}
          if(offset.value.length()<.0001&&target.length()===0){offset.value.set(0,0,0);velocity.set(0,0,0);}
          renderer.render(scene,camera);
          element!.dataset.stretch=offset.value.length().toFixed(4);element!.dataset.gaze=gaze.value.toArray().map(n=>n.toFixed(3)).join(",");element!.dataset.expression=expressionRef.current;
        }
        const hero=element.closest("[data-persona-hero]");hero?.addEventListener("pointermove",move as EventListener);
        element.addEventListener("pointerdown",down);element.addEventListener("pointermove",move);element.addEventListener("pointerup",release);element.addEventListener("pointercancel",release);element.addEventListener("lostpointercapture",release);element.addEventListener("keydown",keydown);element.addEventListener("keyup",keyup);element.addEventListener("blur",resetFace);element.addEventListener("webglcontextlost",lost);
        observer=new ResizeObserver(resize);observer.observe(element);visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});visibility.observe(element);
        const theme=element.closest("[data-template-theme]");if(theme){paletteObserver=new MutationObserver(refreshPalette);paletteObserver.observe(theme,{attributes:true,attributeFilter:["style"]});}
        resize();refreshPalette();renderer.render(scene,camera);setReady(true);frame=requestAnimationFrame(draw);
        disposeScene=()=>{hero?.removeEventListener("pointermove",move as EventListener);element!.removeEventListener("pointerdown",down);element!.removeEventListener("pointermove",move);element!.removeEventListener("pointerup",release);element!.removeEventListener("pointercancel",release);element!.removeEventListener("lostpointercapture",release);element!.removeEventListener("keydown",keydown);element!.removeEventListener("keyup",keyup);element!.removeEventListener("blur",resetFace);element!.removeEventListener("webglcontextlost",lost);resetFace();for(const mesh of meshes){mesh.geometry.dispose();(mesh.material as Three.Material).dispose();}for(const material of originals)material.dispose();for(const texture of textures)texture.dispose();studio.dispose();renderer.dispose();};
      }catch{disposeScene();if(!disposed)setReady(false);}
    })();
    return()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();paletteObserver?.disconnect();clear.current=()=>{};disposeScene();};
  },[]);
  return <div className={styles.character} data-ready={ready||undefined}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={styles.fallback} src="/elastic-persona/snow-portrait.webp" width="480" height="600" alt="Snow, the Blender Studio character, shown as a head-and-shoulders portrait"/>
    <details className={styles.characterCredit}>
      <summary>Character credit</summary>
      <p><a href="https://studio.blender.org/characters/snow/v4/" target="_blank" rel="noreferrer">Snow Rig (CC) Blender Foundation</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Adapted for the web: portrait crop, optimized textures, PBR materials, baked facial poses, and interactive deformation.</p>
    </details>
    <canvas ref={canvas} className={styles.canvas} tabIndex={ready?0:-1} role="img" aria-hidden={!ready} aria-label="Interactive character. Drag a cheek and release. Arrow keys stretch the face; Home resets it." data-color-keys="27394f,36251f"/>
  </div>;
}

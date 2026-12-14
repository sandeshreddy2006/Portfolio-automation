import type { PortfolioProject } from "@/lib/portfolio";
import { safeImage } from "@/lib/portfolio";

export type RibbonTarget = { x:number; y:number; width:number; height:number };
export type RibbonFrame = { seconds:number; reveal:number; departure:number; arrival:number; targets:RibbonTarget[] };
export type ProjectRibbon = { render:(frame:RibbonFrame)=>void; palette:(ink:string,surface:string,accent:string)=>void; dispose:()=>void };

/** Original curved-strip choreography. No reference code, images, or video assets are shipped. */
export async function createProjectRibbon(canvas:HTMLCanvasElement, projects:PortfolioProject[]):Promise<ProjectRibbon> {
  const THREE=await import("three");
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,1,6000);
  let width=0,height=0,ink="#fff4e4",surface="#891f17",accent="#ffbe75";
  const images=await Promise.all(projects.map(async project=>{
    const source=safeImage(project.image);if(!source)return null;
    try{return await new THREE.ImageLoader().setCrossOrigin("anonymous").loadAsync(source);}catch{return null;}
  }));
  const textures=projects.map(()=>new THREE.CanvasTexture(document.createElement("canvas")));
  function paint(){
    projects.forEach((project,index)=>{
      const art=textures[index].image as HTMLCanvasElement;art.width=1024;art.height=720;
      const ctx=art.getContext("2d")!;ctx.fillStyle=surface;ctx.fillRect(0,0,1024,720);
      const image=images[index];
      if(image){
        const scale=Math.max(1024/image.width,620/image.height),w=image.width*scale,h=image.height*scale;
        try{ctx.drawImage(image,(1024-w)/2,(620-h)/2,w,h);}catch{images[index]=null;}
      }
      if(!images[index]){
        const gradient=ctx.createLinearGradient(0,0,1024,620);gradient.addColorStop(0,surface);gradient.addColorStop(1,accent);ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,620);
        ctx.strokeStyle=ink;ctx.globalAlpha=.24;ctx.lineWidth=2;for(let r=120;r<560;r+=90){ctx.beginPath();ctx.arc(790,360,r,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
        ctx.fillStyle=ink;ctx.font="bold 110px Arial";ctx.fillText(project.title.slice(0,14),55,345,900);
      }
      ctx.fillStyle=surface;ctx.fillRect(0,620,1024,100);ctx.fillStyle=ink;ctx.font="22px monospace";ctx.fillText(String(index+1).padStart(2,"0"),30,680);ctx.font="bold 30px Arial";ctx.fillText(project.title,92,682,850);
      ctx.strokeStyle=ink;ctx.globalAlpha=.3;ctx.lineWidth=3;ctx.strokeRect(1.5,1.5,1021,717);ctx.globalAlpha=1;
      textures[index].colorSpace=THREE.SRGBColorSpace;textures[index].needsUpdate=true;
    });
  }
  paint();
  const count=Math.max(12,projects.length*2),step=.42;
  const panels=Array.from({length:count},(_,index)=>{
    const geometry=new THREE.PlaneGeometry(1,1,28,2),material=new THREE.MeshBasicMaterial({map:textures[index%projects.length],transparent:true,side:THREE.DoubleSide,depthWrite:true});
    const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);return mesh;
  });
  let disposed=false;
  return {
    palette(nextInk,nextSurface,nextAccent){if(ink===nextInk&&surface===nextSurface&&accent===nextAccent)return;ink=nextInk;surface=nextSurface;accent=nextAccent;paint();},
    render({seconds,reveal,departure,arrival,targets}){
      if(disposed)return;
      const bounds=canvas.getBoundingClientRect();
      if(width!==bounds.width||height!==bounds.height){width=Math.max(1,bounds.width);height=Math.max(1,bounds.height);renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,height/(2*Math.tan(THREE.MathUtils.degToRad(21))));camera.updateProjectionMatrix();}
      const depth=Math.min(width*.28,camera.position.z*.42),panelHeight=Math.min(250,width*step*.56*720/1024);
      // An open helix climbs a diagonal axis. Its turns advance across the page
      // instead of stacking around the same center or wrapping back to their start.
      const travel=seconds*.5;
      let projectedBottom=Number.NEGATIVE_INFINITY,projectedLeft=Number.POSITIVE_INFINITY,projectedRight=Number.NEGATIVE_INFINITY,sumX=0,sumY=0,vertices=0;
      panels.forEach((panel,index)=>{
        const primary=index<projects.length,target=targets[index%projects.length];
        const phase=(index-count/2)*step+travel-.4;
        const opacity=reveal*(1-departure*departure*departure);
        panel.renderOrder=Math.round((Math.cos(phase*1.25)+1)*100);panel.visible=opacity>.001;panel.material.opacity=Math.max(0,opacity);if(!panel.visible)return;
        const positions=panel.geometry.getAttribute("position"),uv=panel.geometry.getAttribute("uv");
        for(let v=0;v<positions.count;v++){
          const u=uv.getX(v)-.5,t=uv.getY(v)-.5,q=phase+u*step*.975;
          const angle=q*2;
          // The sin/cos pair makes a real depth spiral, while the linear axis carries
          // every successive turn from the lower-left toward the upper-right.
          let x=q*width*.30+Math.sin(angle)*width*.19+t*panelHeight*.16,
            y=q*height*.30-Math.sin(angle)*height*.28+t*panelHeight*.987,
            z=Math.cos(angle)*depth;
          x-=(1-reveal)*width*2.2;y-=(1-reveal)*height*2.2;
          x+=departure*width*2;y+=departure*height*2;
          if(primary&&target){x+=(target.x+u*target.width-x)*arrival;y+=(target.y+t*target.height-y)*arrival;z*=1-arrival;}
          positions.setXYZ(v,x,y,z);
          const perspective=camera.position.z/(camera.position.z-z),screenX=width/2+x*perspective;
          const screenY=height/2-y*perspective;projectedBottom=Math.max(projectedBottom,screenY);sumX+=screenX;sumY+=screenY;vertices++;
          projectedLeft=Math.min(projectedLeft,screenX);projectedRight=Math.max(projectedRight,screenX);
        }
        positions.needsUpdate=true;
      });
      renderer.render(scene,camera);
      canvas.dataset.ribbonBottom=projectedBottom.toFixed(2);canvas.dataset.ribbonDeparture=departure.toFixed(3);canvas.dataset.ribbonLeft=projectedLeft.toFixed(2);canvas.dataset.ribbonRight=projectedRight.toFixed(2);canvas.dataset.ribbonCenterX=(sumX/vertices).toFixed(2);canvas.dataset.ribbonCenterY=(sumY/vertices).toFixed(2);canvas.dataset.ribbonDirection="bottom-left-to-top-right";canvas.dataset.ribbonTurns=((count-1)*step*2/(Math.PI*2)).toFixed(2);canvas.dataset.ribbonPanels=String(count);canvas.dataset.ribbonCurvature=(1-arrival).toFixed(3);
    },
    dispose(){if(disposed)return;disposed=true;panels.forEach(panel=>{panel.geometry.dispose();panel.material.dispose();});textures.forEach(texture=>texture.dispose());renderer.dispose();},
  };
}

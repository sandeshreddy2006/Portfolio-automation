"use client";

import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {safeHref,safeImage,type PortfolioProject} from "@/lib/portfolio";
import {UserImage} from "./user-image";
import styles from "./neon-project-map.module.css";

type Point={x:number;y:number};
type Stop=PortfolioProject&{id:string;project:number;x:number;y:number};
type Tour={ids:string[];index:number;phase:"driving"|"stopped"|"complete";from:Point;serial:number};
const HOME:Point={x:240,y:480};
const discoveries=[{title:"Sunset overlook",description:"City lore: this fictional lookout is the district’s best spot for a neon sunset. No actual GPS required."},{title:"Midnight arcade",description:"Side quest: take a break, stretch your hands, and come back with a fresh perspective."},{title:"Palm radio",description:"Fun fact: this whole district is drawn with SVG. There are no map tiles, tracking services, or location requests."},{title:"Coffee corner",description:"City lore: the fictional late-night café serves ideas with every espresso. Your next stop is up to you."}];
function roadPoints(from:Point,to:Point):Point[]{
 if(from.x===to.x)return [from,to];
 const crossing=[170,480].sort((a,b)=>Math.abs(from.y-a)+Math.abs(to.y-a)-Math.abs(from.y-b)-Math.abs(to.y-b))[0];
 return [from,{x:from.x,y:crossing},{x:to.x,y:crossing},to].filter((point,index,points)=>index===0||point.x!==points[index-1].x||point.y!==points[index-1].y);
}
const pathFor=(points:Point[])=>points.map((point,index)=>`${index?"L":"M"}${point.x} ${point.y}`).join(" ");

/** A fictional coastal district; tours are snapshots of the visibly ordered itinerary. */
export function NeonProjectMap({projects,paused=false}:{projects:PortfolioProject[];paused?:boolean}){
 const [selected,setSelected]=useState<number|null>(null),dialog=useRef<HTMLDialogElement>(null);
 const stops=useMemo<Stop[]>(()=>[...projects.map((project,index)=>({...project,id:`project-${index}`,project:index,x:[240,650,440][index%3],y:110+((Math.floor(index/3)*137+index%3*80+100)%410)})),...discoveries.map((place,index)=>({...place,id:`discovery-${index}`,project:-1,x:[440,240,650,440][index],y:[120,430,120,460][index]}))],[projects]);
 const [chosen,setChosen]=useState<string[]>([]),[tour,setTour]=useState<Tour|null>(null),[preview,setPreview]=useState<string|null>(null);
 const [position,setPosition]=useState(HOME),[bearing,setBearing]=useState(-90),serial=useRef(0),pause=useRef(paused);
 useEffect(()=>{pause.current=paused;},[paused]);
 const destination=tour?stops.find(stop=>stop.id===tour.ids[tour.index]):undefined,info=stops.find(stop=>stop.id===preview);
 const running=tour?.phase==='driving'||tour?.phase==='stopped';
 const itinerary=(running?tour.ids:chosen).map(id=>stops.find(stop=>stop.id===id)).filter((stop):stop is Stop=>Boolean(stop));
 const routePath=tour&&destination?pathFor(roadPoints(tour.from,destination)):'';
 function start(ids:string[]){const valid=[...new Set(ids)].filter(id=>stops.some(stop=>stop.id===id));if(!valid.length)return;setChosen(valid);setPosition(HOME);setBearing(-90);setPreview(null);setTour({ids:valid,index:0,phase:'driving',from:HOME,serial:++serial.current});}
 function inspect(id:string){setTour(null);setPreview(id);}
 function moveStop(index:number,delta:number){setChosen(current=>{const next=[...current],target=index+delta;if(target<0||target>=next.length)return current;[next[index],next[target]]=[next[target],next[index]];return next;});}
 useEffect(()=>{
  if(!tour||!destination||tour.phase==='complete')return;
  let frame=0,previous=0,elapsed=0;
  const points=roadPoints(tour.from,destination),lengths=points.slice(1).map((point,index)=>Math.hypot(point.x-points[index].x,point.y-points[index].y)),total=lengths.reduce((a,b)=>a+b,0),duration=Math.max(900,total/180*1000);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick=(now:number)=>{
   const delta=previous?Math.min(now-previous,100):0;previous=now;
   if(!pause.current&&!document.hidden){
    elapsed+=delta;
    if(tour.phase==='driving'){
     let distance=Math.min(1,elapsed/duration)*total;
     for(let index=0;index<lengths.length;index++){
      if(distance<=lengths[index]&&lengths[index]>0){const fraction=distance/lengths[index];setPosition({x:points[index].x+(points[index+1].x-points[index].x)*fraction,y:points[index].y+(points[index+1].y-points[index].y)*fraction});setBearing(Math.atan2(points[index+1].y-points[index].y,points[index+1].x-points[index].x)*180/Math.PI);break;}
      distance-=lengths[index];
     }
     if(reduced||elapsed>=duration){setPosition({x:destination.x,y:destination.y});setPreview(destination.id);setTour({...tour,phase:'stopped'});return;}
    }else if(elapsed>=3500){
     if(tour.index+1<tour.ids.length){setPreview(null);setTour({...tour,index:tour.index+1,phase:'driving',from:{x:destination.x,y:destination.y}});}
     else setTour({...tour,phase:'complete'});
     return;
    }
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[tour,destination]);
 useEffect(()=>{if(selected!==null&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[selected]);
 const active=selected===null?undefined:projects[selected];
 return <section className={styles.section} id="boulevard-map" aria-labelledby="neon-map-title">
  <div className={styles.heading}><div><span>THE CITY IS YOUR PROJECT INDEX</span><h2 id="neon-map-title">Every pin.<br/><em>A different story.</em></h2></div><p>Click a pin to see its story. Add stops to your numbered itinerary, arrange them, and start your city tour.</p></div>
  <div className={styles.map} data-paused={paused||undefined} style={{"--mobile-rows":Math.ceil(stops.length/4)} as CSSProperties} role="group" aria-label="Interactive project district map" onClick={event=>{if((event.target as HTMLElement).closest('a,button,[data-map-preview]'))return;const bounds=event.currentTarget.getBoundingClientRect(),point={x:(event.clientX-bounds.left)/bounds.width*1000,y:(event.clientY-bounds.top)/bounds.height*640};const nearest=[...stops].sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y))[0];if(nearest)inspect(nearest.id);}}>
   <svg className={styles.scenery} viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="neon-map-water" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M0 35L35 0" stroke="#f58cce" strokeWidth=".5" opacity=".13"/></pattern><pattern id="neon-map-blocks" width="64" height="54" patternUnits="userSpaceOnUse"><rect x="7" y="7" width="48" height="38" rx="5" fill="#76536e" stroke="#c08aa2" strokeWidth="1" opacity=".55"/></pattern></defs>
    <rect width="1000" height="640" fill="#201d39"/><rect width="1000" height="640" fill="url(#neon-map-water)"/>
    <path d="M80 90Q250 35 420 90L710 70Q855 85 866 205L820 365 870 520Q750 595 530 565L290 598 120 540Q65 405 105 310Z" fill="#4f3c50" stroke="#d8a5b8" strokeWidth="4"/>
    <path d="M104 106Q250 60 420 110L705 90Q830 100 843 203L798 365 848 510Q740 572 530 543L290 576 137 522Q90 405 127 310Z" fill="url(#neon-map-blocks)"/>
    <path d="M90 360C300 300 620 340 835 280M160 170L785 170M150 480L820 480M240 100L240 555M440 100L440 550M650 90L650 550" fill="none" stroke="#2b2637" strokeWidth="20" strokeLinejoin="round"/>
    <path d="M90 360C300 300 620 340 835 280M160 170L785 170M150 480L820 480M240 100L240 555M440 100L440 550M650 90L650 550" fill="none" stroke="#dcafbf" strokeWidth="2" opacity=".65"/>
    <path d="M0 405L100 355M835 280L1000 255" fill="none" stroke="#b98fba" strokeWidth="15"/><path d="M0 405L100 355M835 280L1000 255" fill="none" stroke="#f0c4d5" strokeWidth="2" strokeDasharray="10 8"/>
    <path d="M895 110L940 100 955 175 910 190ZM905 360L948 350 965 440 920 460Z" fill="#61485f" stroke="#bc94ac" strokeWidth="3"/>
    <path d="M125 200Q165 185 194 220L188 275 142 282Z M680 380L745 377 765 440 690 448Z" fill="#6f7867" stroke="#a8af8c" strokeWidth="2"/>
    <path className={styles.route} d={routePath} fill="none" stroke="#ff94ce" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 12"/>
    <g fill="#ead6e1" opacity=".6" fontFamily="monospace" fontSize="12" letterSpacing="3"><text x="125" y="125">OLD TOWN</text><text x="690" y="125">NORTH SHORE</text><text x="100" y="575">AFTER HOURS DISTRICT</text><text x="875" y="570" transform="rotate(-90 875 570)">THE NEON COAST</text></g>
   </svg>
   <div className={styles.mapTop}><span>NB / PROJECT DISTRICT</span><span>{running?`STOP ${tour.index+1} OF ${tour.ids.length}`:`${projects.length} PROJECTS / ${discoveries.length} DISCOVERIES`}</span></div>
   <span className={styles.compass} aria-hidden="true">N<br/>↑</span>
   {stops.map((stop,index)=><a key={stop.id} className={styles.pin} data-kind={stop.project<0?"discovery":"project"} data-active={preview===stop.id||undefined} data-current={running&&destination?.id===stop.id||undefined} style={{"--pin-x":`${stop.x/10}%`,"--pin-y":`${stop.y/6.4}%`,"--mobile-x":`${stop.x/10}%`,"--mobile-y":`${stop.y/6.4}%`,"--pin-delay":`${index*.13}s`} as CSSProperties} href={stop.project>=0?`#boulevard-project-${stop.project}`:"#boulevard-map"} aria-label={`Explore ${stop.title}`} onClick={event=>{event.preventDefault();inspect(stop.id);}}><i aria-hidden="true"><b>{stop.project<0?"✦":String(stop.project+1).padStart(2,"0")}</b></i><span>{stop.title}</span>{itinerary.some(item=>item.id===stop.id)&&<small className={styles.orderBadge}>Stop {itinerary.findIndex(item=>item.id===stop.id)+1}</small>}</a>)}
   <span className={styles.navigator} data-navigation-phase={tour?.phase||"idle"} data-stop-id={destination?.id||""} data-stop-number={tour?tour.index+1:0} style={{left:`${position.x/10}%`,top:`${position.y/6.4}%`,rotate:`${bearing}deg`}} aria-hidden="true">➤</span>
   {info&&<div className={styles.mapPreview} data-map-preview role="region" aria-label={`${info.title} map preview`}><button className={styles.previewClose} type="button" aria-label="Close map preview" onClick={()=>setPreview(null)}>×</button>{safeImage(info.image)&&<div className={styles.previewImage}><UserImage src={info.image} framing={info.image_framing} alt={`${info.title} preview`} priority/></div>}<span>{info.project>=0?'PROJECT SPOTLIGHT':'CITY DISCOVERY'}</span><h3>{info.title}</h3><p>{info.description||"Explore the story behind this project."}</p><div>{info.project>=0&&<button type="button" onClick={()=>setSelected(info.project)}>Read project details ↗</button>}<button type="button" onClick={()=>start([info.id])}>Drive here</button>{!running&&<button type="button" disabled={chosen.includes(info.id)} onClick={()=>setChosen(current=>[...current,info.id])}>{chosen.includes(info.id)?'Added to route':'Add to route'}</button>}</div></div>}
   {!projects.length&&<p className={styles.empty}>Your next project belongs here. Add projects to populate the district.</p>}
   <div className={styles.mapFoot}><span><i/> SELECT A DESTINATION</span><a href="#boulevard-work">View all projects ↗</a></div>
  </div>
  <div className={styles.dashboard}>
   <div className={styles.planner}><h3>Your route</h3><p>Choose stops below. The numbered list is the exact order your tour follows. Every new route starts at the departure point.</p><fieldset className={styles.stopChoices} disabled={running}><legend>Available stops</legend>{stops.map(stop=><label key={stop.id}><input type="checkbox" checked={chosen.includes(stop.id)} onChange={()=>setChosen(current=>current.includes(stop.id)?current.filter(id=>id!==stop.id):[...current,stop.id])}/>{stop.title}</label>)}</fieldset>
    <ol className={styles.itinerary} aria-label="Route stop order">{itinerary.map((stop,index)=><li key={stop.id} data-route-stop={stop.id} data-route-current={running&&index===tour.index||undefined}><b>{index+1}</b><span>{stop.title}<small>{running?(index<tour.index?'Visited':index===tour.index?(tour.phase==='stopped'?'At this stop':'On the way'):'Up next'):stop.project>=0?'Project':'Discovery'}</small></span><div><button type="button" disabled={running||index===0} aria-label={`Move ${stop.title} earlier`} onClick={()=>moveStop(index,-1)}>↑</button><button type="button" disabled={running||index===itinerary.length-1} aria-label={`Move ${stop.title} later`} onClick={()=>moveStop(index,1)}>↓</button><button type="button" disabled={running} aria-label={`Remove ${stop.title} from route`} onClick={()=>setChosen(current=>current.filter(id=>id!==stop.id))}>×</button></div></li>)}</ol>
    {!itinerary.length&&<p>No stops yet. Pick a project or discovery to begin.</p>}
    <div className={styles.controls}><button type="button" disabled={!chosen.length} onClick={()=>start(chosen)}>{running?'Restart route':'Start route'}</button><button type="button" onClick={()=>{const shuffled=[...stops];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}start(shuffled.slice(0,4).map(stop=>stop.id));}}>Surprise me</button><button type="button" disabled={!running} onClick={()=>setTour(null)}>Stop navigation</button><button type="button" disabled={running||!chosen.length} onClick={()=>{setChosen([]);setTour(null);}}>Clear route</button></div>
   </div>
   <aside className={styles.stopInfo} aria-live="polite"><span>{paused&&running?'TOUR PAUSED':tour?.phase==='driving'?`EN ROUTE / STOP ${tour.index+1} OF ${tour.ids.length}`:tour?.phase==='stopped'?`PARKED / STOP ${tour.index+1} OF ${tour.ids.length}`:tour?.phase==='complete'?'ROUTE COMPLETE':info?'DESTINATION PREVIEW':'YOUR NEXT SIDE QUEST'}</span><h3>{info?.title||destination?.title||"Follow your curiosity."}</h3>{info&&safeImage(info.image)&&<div className={styles.infoImage}><UserImage src={info.image} framing={info.image_framing} alt={`${info.title} preview`}/></div>}<p>{info?.description||(tour?.phase==='driving'?"Follow the highlighted road to your next numbered stop. The tour parks at each destination so you can read its story.":"Click anywhere on the map to discover a nearby destination, or select a project pin to see its image and details immediately.")}</p>{tour?.phase==='complete'&&<button type="button" onClick={()=>start(tour.ids)}>Replay route</button>}</aside>
  </div>
  <dialog ref={dialog} className={styles.dialog} aria-labelledby="neon-map-project-title" onClose={()=>setSelected(null)} onCancel={()=>setSelected(null)}>
   <button className={styles.close} type="button" aria-label="Close project" onClick={()=>dialog.current?.close()}>Close ×</button>
   {active&&<><div className={styles.projectImage}>{safeImage(active.image)?<UserImage src={active.image} framing={active.image_framing} alt={`${active.title} preview`}/>:<span>{String((selected??0)+1).padStart(2,"0")}</span>}</div><div className={styles.projectCopy}><span>DESTINATION / {String((selected??0)+1).padStart(2,"0")}</span><h2 id="neon-map-project-title">{active.title}</h2>{active.description&&<p className="portfolio-formatted-text">{active.description}</p>}{safeHref(active.url)&&<a href={safeHref(active.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}</div></>}
  </dialog>
 </section>;
}

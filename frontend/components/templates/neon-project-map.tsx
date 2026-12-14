"use client";

import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {safeHref,safeImage,type PortfolioProject} from "@/lib/portfolio";
import {UserImage} from "./user-image";
import styles from "./neon-project-map.module.css";

/** A fictional coastal district drawn as UI, without map APIs, location data or game assets. */
export function NeonProjectMap({projects,paused=false}:{projects:PortfolioProject[];paused?:boolean}){
 const [selected,setSelected]=useState<number|null>(null),dialog=useRef<HTMLDialogElement>(null);
 const discoveries=[{title:"Sunset overlook",description:"City lore: this fictional lookout is the district’s best spot for a neon sunset. No actual GPS required."},{title:"Midnight arcade",description:"Side quest: take a break, stretch your hands, and come back with a fresh perspective."},{title:"Palm radio",description:"Fun fact: this whole district is drawn with SVG. There are no map tiles, tracking services, or location requests."},{title:"Coffee corner",description:"City lore: the fictional late-night café serves ideas with every espresso. Your next stop is up to you."}];
 const stops=useMemo(()=>[...projects.map((project,index)=>({...project,id:`project-${index}`,project:index,x:[240,650,440][index%3],y:110+((Math.floor(index/3)*137+index%3*80+100)%410)})),...discoveries.map((place,index)=>({...place,id:`discovery-${index}`,project:-1,x:[440,240,650,440][index],y:[120,430,270,460][index]}))],[projects]);
 const [chosen,setChosen]=useState<string[]>([]),[trip,setTrip]=useState<string[]>([]),[leg,setLeg]=useState(0),[phase,setPhase]=useState("idle"),[arrived,setArrived]=useState<string|null>(null);
 const [position,setPosition]=useState({x:240,y:480}),positionRef=useRef(position),elapsed=useRef(0),origin=useRef(position);
 const destination=stops.find(stop=>stop.id===trip[leg]),info=stops.find(stop=>stop.id===arrived);
 const waypoints=destination?[origin.current,{x:origin.current.x,y:170},{x:destination.x,y:170},{x:destination.x,y:destination.y}]:[];
 const routePath=waypoints.map((point,index)=>`${index?"L":"M"}${point.x} ${point.y}`).join(" ");
 function start(ids:string[]){if(!ids.length)return;origin.current=positionRef.current;elapsed.current=0;setTrip(ids);setLeg(0);setPhase("driving");setArrived(null);}
 useEffect(()=>{if(!destination||!['driving','stopped'].includes(phase))return;let frame=0,previous=0;const points=[origin.current,{x:origin.current.x,y:170},{x:destination.x,y:170},{x:destination.x,y:destination.y}];const lengths=points.slice(1).map((point,index)=>Math.hypot(point.x-points[index].x,point.y-points[index].y)),total=lengths.reduce((a,b)=>a+b,0),duration=Math.max(1200,total/180*1000);const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const tick=(now:number)=>{const delta=previous?Math.min(now-previous,100):0;previous=now;if(!paused&&!document.hidden){elapsed.current+=delta;if(phase==='driving'){let distance=Math.min(1,elapsed.current/duration)*total;if(reduced)distance=total;let point=points[points.length-1];for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]&&lengths[i]>0){const t=distance/lengths[i];point={x:points[i].x+(points[i+1].x-points[i].x)*t,y:points[i].y+(points[i+1].y-points[i].y)*t};break;}distance-=lengths[i];}positionRef.current=point;setPosition(point);if(reduced||elapsed.current>=duration){elapsed.current=0;setArrived(destination.id);setPhase('stopped');return;}}else if(elapsed.current>=3500){elapsed.current=0;if(leg+1<trip.length){origin.current=positionRef.current;setLeg(value=>value+1);setPhase('driving');}else setPhase('complete');return;}}frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[destination,leg,trip,phase,paused]);
 useEffect(()=>{if(selected!==null&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[selected]);
 const active=selected===null?undefined:projects[selected];
 return <section className={styles.section} id="boulevard-map" aria-labelledby="neon-map-title">
  <div className={styles.heading}><div><span>THE CITY IS YOUR PROJECT INDEX</span><h2 id="neon-map-title">Every pin.<br/><em>A different story.</em></h2></div><p>Build a route or pick any pin. Cruise to each stop, discover city lore, and explore the work along the way.</p></div>
  <div className={styles.map} data-paused={paused||undefined} style={{"--mobile-rows":Math.ceil(stops.length/4)} as CSSProperties} role="group" aria-label="Interactive project district map">
   <svg className={styles.scenery} viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="neon-map-water" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M0 35L35 0" stroke="#f58cce" strokeWidth=".5" opacity=".13"/></pattern><pattern id="neon-map-blocks" width="64" height="54" patternUnits="userSpaceOnUse"><rect x="7" y="7" width="48" height="38" rx="5" fill="#76536e" stroke="#c08aa2" strokeWidth="1" opacity=".55"/></pattern></defs>
    <rect width="1000" height="640" fill="#201d39"/><rect width="1000" height="640" fill="url(#neon-map-water)"/>
    <path d="M80 90Q250 35 420 90L710 70Q855 85 866 205L820 365 870 520Q750 595 530 565L290 598 120 540Q65 405 105 310Z" fill="#4f3c50" stroke="#d8a5b8" strokeWidth="4"/>
    <path d="M104 106Q250 60 420 110L705 90Q830 100 843 203L798 365 848 510Q740 572 530 543L290 576 137 522Q90 405 127 310Z" fill="url(#neon-map-blocks)"/>
    <path d="M90 360C300 300 620 340 835 280M160 160L785 170M150 485L820 480M225 100L240 555M430 100L450 550M645 90L650 550" fill="none" stroke="#2b2637" strokeWidth="20" strokeLinejoin="round"/>
    <path d="M90 360C300 300 620 340 835 280M160 160L785 170M150 485L820 480M225 100L240 555M430 100L450 550M645 90L650 550" fill="none" stroke="#dcafbf" strokeWidth="2" opacity=".65"/>
    <path d="M0 405L100 355M835 280L1000 255" fill="none" stroke="#b98fba" strokeWidth="15"/><path d="M0 405L100 355M835 280L1000 255" fill="none" stroke="#f0c4d5" strokeWidth="2" strokeDasharray="10 8"/>
    <path d="M895 110L940 100 955 175 910 190ZM905 360L948 350 965 440 920 460Z" fill="#61485f" stroke="#bc94ac" strokeWidth="3"/>
    <path d="M125 200Q165 185 194 220L188 275 142 282Z M680 380L745 377 765 440 690 448Z" fill="#6f7867" stroke="#a8af8c" strokeWidth="2"/>
    <path className={styles.route} d={routePath||"M240 480L240 170 650 170 650 480"} fill="none" stroke="#ff94ce" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 12"/>
    <g fill="#ead6e1" opacity=".6" fontFamily="monospace" fontSize="12" letterSpacing="3"><text x="125" y="125">OLD TOWN</text><text x="690" y="125">NORTH SHORE</text><text x="100" y="575">AFTER HOURS DISTRICT</text><text x="875" y="570" transform="rotate(-90 875 570)">THE NEON COAST</text></g>
   </svg>
   <div className={styles.mapTop}><span>NB / PROJECT DISTRICT</span><span>{String(projects.length).padStart(2,"0")} DESTINATIONS</span></div>
   <span className={styles.compass} aria-hidden="true">N<br/>↑</span>
   {stops.map((stop,index)=><a key={stop.id} className={styles.pin} data-kind={stop.project<0?"discovery":"project"} data-active={arrived===stop.id||undefined} style={{"--pin-x":`${stop.x/10}%`,"--pin-y":`${stop.y/6.4}%`,"--mobile-x":`${stop.x/10}%`,"--mobile-y":`${stop.y/6.4}%`,"--pin-delay":`${index*.13}s`} as CSSProperties} href={stop.project>=0?`#boulevard-project-${stop.project}`:"#boulevard-map"} aria-label={`Explore ${stop.title}`} onClick={event=>{event.preventDefault();start([stop.id]);}}><i aria-hidden="true"><b>{stop.project<0?"✦":String(stop.project+1).padStart(2,"0")}</b></i><span>{stop.title}</span></a>)}
   <span className={styles.navigator} data-navigation-phase={phase} style={{left:`${position.x/10}%`,top:`${position.y/6.4}%`}} aria-hidden="true">➤</span>
   {!projects.length&&<p className={styles.empty}>Your next project belongs here. Add projects to populate the district.</p>}
   <div className={styles.mapFoot}><span><i/> SELECT A DESTINATION</span><a href="#boulevard-work">View all projects ↗</a></div>
  </div>
  <div className={styles.dashboard}>
   <div className={styles.planner}><h3>Choose your stops</h3><p>Stops are visited in the order you select them.</p><div className={styles.stopChoices}>{stops.map(stop=><label key={stop.id}><input type="checkbox" checked={chosen.includes(stop.id)} onChange={()=>setChosen(current=>current.includes(stop.id)?current.filter(id=>id!==stop.id):[...current,stop.id])}/>{stop.title}</label>)}</div><div className={styles.controls}><button type="button" disabled={!chosen.length} onClick={()=>start(chosen)}>Start route</button><button type="button" onClick={()=>{const shuffled=[...stops];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}const random=shuffled.slice(0,4).map(stop=>stop.id);setChosen(random);start(random);}}>Surprise me</button><button type="button" disabled={!['driving','stopped'].includes(phase)} onClick={()=>{setPhase('idle');setTrip([]);}}>Stop navigation</button></div></div>
   <aside className={styles.stopInfo} aria-live="polite"><span>{phase==='driving'?`EN ROUTE / ${leg+1} OF ${trip.length}`:phase==='stopped'?'PARKED / TAKE A LOOK':phase==='complete'?'ROUTE COMPLETE':'YOUR NEXT SIDE QUEST'}</span><h3>{phase==='driving'?destination?.title:info?.title||"Follow your curiosity."}</h3><p>{phase==='driving'?"Cruising through the district. Your stop’s story appears when you arrive.":info?.description||"Numbered pins open the work. Star pins reveal fictional landmarks and little discoveries. Pick a route, or click a pin to drive there."}</p>{info&&info.project>=0&&phase!=='driving'&&<button type="button" onClick={()=>setSelected(info.project)}>Read project details ↗</button>}</aside>
  </div>
  <dialog ref={dialog} className={styles.dialog} aria-labelledby="neon-map-project-title" onClose={()=>setSelected(null)} onCancel={()=>setSelected(null)}>
   <button className={styles.close} type="button" aria-label="Close project" onClick={()=>dialog.current?.close()}>Close ×</button>
   {active&&<><div className={styles.projectImage}>{safeImage(active.image)?<UserImage src={active.image} framing={active.image_framing} alt={`${active.title} preview`}/>:<span>{String((selected??0)+1).padStart(2,"0")}</span>}</div><div className={styles.projectCopy}><span>DESTINATION / {String((selected??0)+1).padStart(2,"0")}</span><h2 id="neon-map-project-title">{active.title}</h2>{active.description&&<p className="portfolio-formatted-text">{active.description}</p>}{safeHref(active.url)&&<a href={safeHref(active.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}</div></>}
  </dialog>
 </section>;
}

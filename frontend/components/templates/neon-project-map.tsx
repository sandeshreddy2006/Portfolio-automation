"use client";

import {useEffect,useRef,useState,type CSSProperties} from "react";
import {safeHref,safeImage,type PortfolioProject} from "@/lib/portfolio";
import {UserImage} from "./user-image";
import styles from "./neon-project-map.module.css";

/** A fictional coastal district drawn as UI, without map APIs, location data or game assets. */
export function NeonProjectMap({projects,paused=false}:{projects:PortfolioProject[];paused?:boolean}){
 const [selected,setSelected]=useState<number|null>(null),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(selected!==null&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[selected]);
 const active=selected===null?undefined:projects[selected],columns=Math.min(6,Math.max(1,projects.length)),rows=Math.ceil(projects.length/columns);
 return <section className={styles.section} id="boulevard-map" aria-labelledby="neon-map-title">
  <div className={styles.heading}><div><span>THE CITY IS YOUR PROJECT INDEX</span><h2 id="neon-map-title">Every pin.<br/><em>A different story.</em></h2></div><p>Explore the district. Select a marker to open a project, or browse the full collection below.</p></div>
  <div className={styles.map} data-paused={paused||undefined} style={{"--mobile-rows":Math.ceil(projects.length/4)} as CSSProperties} role="group" aria-label="Interactive project district map">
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
    <path className={styles.route} d="M140 485L240 485 240 170 650 170 650 480 805 480" fill="none" stroke="#ff94ce" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 12"/>
    <g fill="#ead6e1" opacity=".6" fontFamily="monospace" fontSize="12" letterSpacing="3"><text x="125" y="125">OLD TOWN</text><text x="690" y="125">NORTH SHORE</text><text x="100" y="575">AFTER HOURS DISTRICT</text><text x="875" y="570" transform="rotate(-90 875 570)">THE NEON COAST</text></g>
   </svg>
   <div className={styles.mapTop}><span>NB / PROJECT DISTRICT</span><span>{String(projects.length).padStart(2,"0")} DESTINATIONS</span></div>
   <span className={styles.compass} aria-hidden="true">N<br/>↑</span>
   {projects.map((project,index)=>{const row=Math.floor(index/columns),col=index%columns,countInRow=Math.min(columns,projects.length-row*columns);const x=countInRow===1?48:23+col*49/(countInRow-1),y=rows===1?48:29+row*43/(rows-1);const mobileCols=Math.min(4,Math.max(1,projects.length)),mobileRow=Math.floor(index/mobileCols),mobileRows=Math.ceil(projects.length/mobileCols),mobileCount=Math.min(mobileCols,projects.length-mobileRow*mobileCols),mobileX=mobileCount===1?48:22+index%mobileCols*53/(mobileCount-1),mobileY=mobileRows===1?48:27+mobileRow*46/(mobileRows-1);return <a key={index} className={styles.pin} style={{"--pin-x":`${x}%`,"--pin-y":`${y}%`,"--mobile-x":`${mobileX}%`,"--mobile-y":`${mobileY}%`,"--pin-delay":`${index*.13}s`} as CSSProperties} href={`#boulevard-project-${index}`} aria-label={`Explore ${project.title}`} aria-haspopup="dialog" onClick={event=>{if(typeof dialog.current?.showModal==="function"){event.preventDefault();setSelected(index);}}}><i aria-hidden="true"><b>{String(index+1).padStart(2,"0")}</b></i><span>{project.title}</span></a>;})}
   {!projects.length&&<p className={styles.empty}>Your next project belongs here. Add projects to populate the district.</p>}
   <div className={styles.mapFoot}><span><i/> SELECT A DESTINATION</span><a href="#boulevard-work">View all projects ↗</a></div>
  </div>
  <dialog ref={dialog} className={styles.dialog} aria-labelledby="neon-map-project-title" onClose={()=>setSelected(null)} onCancel={()=>setSelected(null)}>
   <button className={styles.close} type="button" aria-label="Close project" onClick={()=>dialog.current?.close()}>Close ×</button>
   {active&&<><div className={styles.projectImage}>{safeImage(active.image)?<UserImage src={active.image} framing={active.image_framing} alt={`${active.title} preview`}/>:<span>{String((selected??0)+1).padStart(2,"0")}</span>}</div><div className={styles.projectCopy}><span>DESTINATION / {String((selected??0)+1).padStart(2,"0")}</span><h2 id="neon-map-project-title">{active.title}</h2>{active.description&&<p className="portfolio-formatted-text">{active.description}</p>}{safeHref(active.url)&&<a href={safeHref(active.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}</div></>}
  </dialog>
 </section>;
}

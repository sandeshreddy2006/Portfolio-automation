"use client";

import {useEffect,useRef,useState} from "react";
import {paragraphs,safeHref,safeImage,type PortfolioContent} from "@/lib/portfolio";
import {personaExpressions,type PersonaExpression} from "@/lib/elastic-persona-state";
import {ElasticPersonaScene} from "./elastic-persona-scene";
import {CareerSections} from "./career-sections";
import {UserImage} from "./user-image";
import styles from "./elastic-persona.module.css";

export function ElasticPersona({content,resumeHref}:{content:PortfolioContent;resumeHref?:string}){
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{const node=root.current;if(!node)return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.setAttribute("data-visible","");observer.unobserve(entry.target);}},{threshold:.12});node.querySelectorAll("article,section[id=persona-about],section[id=persona-contact], [data-persona-career] li").forEach(el=>observer.observe(el));node.dataset.reveal="true";return()=>observer.disconnect();},[]);
 const [follow,setFollow]=useState(true);
 const moodTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const pendingMood=useRef<PersonaExpression>("Neutral");
 useEffect(()=>()=>{if(moodTimer.current)clearTimeout(moodTimer.current);},[]);
 const [interactive,setInteractive]=useState(false);
 const [expression,setExpression]=useState<PersonaExpression>("Neutral"),[motion,setMotion]=useState(true),[reset,setReset]=useState(0);
 return <main ref={root} className={styles.root}>
  <link rel="preload" href="/elastic-persona/snow.glb?v=snow-4.2-web-1" as="fetch" crossOrigin="anonymous"/>
  <header className={styles.nav}><a href="#persona-top" className={styles.brand}>{content.name}<span>PERSONAL PORTFOLIO / ELASTIC PERSONA</span></a><nav aria-label="Portfolio navigation"><a href="#persona-work">Work</a><a href="#persona-about">About</a><a href="#persona-contact">Say hello ↗</a></nav></header>
  <section className={styles.hero} id="persona-top" aria-labelledby="persona-name" data-persona-hero onPointerMove={event=>{if(!follow||!motion||!interactive||event.pointerType==="touch"||(event.target as HTMLElement).closest("button,a,details"))return;const box=event.currentTarget.getBoundingClientRect(),x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;const mood:PersonaExpression=y<.25?"Surprised":y>.8?"Sleepy":x<.3?"Playful":x>.7?"Annoyed":"Happy";if(pendingMood.current===mood)return;pendingMood.current=mood;if(moodTimer.current)clearTimeout(moodTimer.current);moodTimer.current=setTimeout(()=>setExpression(mood),140);}} onPointerLeave={()=>{if(moodTimer.current)clearTimeout(moodTimer.current);pendingMood.current="Neutral";if(follow)setExpression("Neutral");}}>
   <div className={styles.heroTitle}><p>GOOD WORK. A LITTLE PERSONALITY.</p><h1 id="persona-name">{content.name}</h1></div>
   <div className={styles.introduction}><span className={styles.eyebrow}>A FACE BEHIND THE WORK</span><p>{content.headline||"Thoughtful work. Playful by nature."}</p><div className={styles.links}>{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}<a href="#persona-work">View projects ↗</a></div></div>
   <ElasticPersonaScene expression={expression} motion={motion} reset={reset} onReady={setInteractive}/>
   <aside className={styles.controls} aria-label="Character controls"><span className={styles.eyebrow}>A MOOD FOR EVERY MOMENT</span><div className={styles.expressions} role="group" aria-label="Facial expression">{personaExpressions.map(mood=><button key={mood} type="button" disabled={!interactive} aria-pressed={expression===mood} onClick={()=>{if(moodTimer.current)clearTimeout(moodTimer.current);setFollow(false);setExpression(mood);}}>{mood}</button>)}</div><div className={styles.controlActions}><button type="button" disabled={!interactive} aria-pressed={follow} onClick={()=>setFollow(value=>!value)}>{follow?"Cursor expressions on":"Follow cursor"}</button><button type="button" disabled={!interactive} onClick={()=>{if(moodTimer.current)clearTimeout(moodTimer.current);setFollow(true);setExpression("Neutral");setReset(n=>n+1);}}>Reset face ↺</button><button type="button" disabled={!interactive} aria-pressed={!motion} onClick={()=>setMotion(value=>!value)}>{motion?"Pause motion":"Resume motion"}</button></div><p role="status">{interactive?`${expression} expression`:"Portrait preview"}</p></aside>
   <div className={styles.heroFoot}><span>DRAG A CHEEK. LET GO. WATCH IT BOUNCE.</span><a href="#persona-work">MEET THE WORK ↓</a></div>
  </section>
  <section id="persona-work" className={styles.work} aria-labelledby="persona-work-title"><div className={styles.sectionHeading}><span className={styles.eyebrow}>01 / SELECTED PROJECTS</span><h2 id="persona-work-title">Serious about<br/><em>the good stuff.</em></h2><span>{String(content.projects.length).padStart(2,"0")} PROJECTS</span></div><div className={styles.projects} data-count={content.projects.length}>{content.projects.map((project,index)=><article key={index}><div className={styles.projectImage}>{safeImage(project.image)?<UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`}/>:<span className={styles.projectPlaceholder} aria-hidden="true"><b>{String(index+1).padStart(2,"0")}</b><i/></span>}</div><div className={styles.projectCopy}><span className={styles.eyebrow}>PROJECT / {String(index+1).padStart(2,"0")}</span><h3>{project.title}</h3>{project.description&&<p className="portfolio-formatted-text">{project.description}</p>}{safeHref(project.url)&&<a href={safeHref(project.url)} target="_blank" rel="noopener noreferrer">Explore project ↗</a>}</div></article>)}</div>{!content.projects.length&&<p className={styles.empty}>Something good is taking shape. New projects will appear here.</p>}</section>
  <section className={styles.about} id="persona-about"><div><span className={styles.eyebrow}>02 / THE REAL PERSON</span><h2>A little more<br/><em>human.</em></h2></div><div className={styles.bio}>{safeImage(content.avatar)&&<UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.ownerPhoto}/>}<h3>{content.name}</h3>{paragraphs(content.bio).map((text,index)=><p key={index} className="portfolio-formatted-text">{text}</p>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↗</a>}</div></section>
  <div className={styles.career} data-persona-career><CareerSections experience={content.experience} credentials={content.credentials}/></div>
  <section className={styles.contact} id="persona-contact"><span className={styles.eyebrow}>03 / LET’S TALK</span><h2>A good conversation<br/><em>changes everything.</em></h2><div className={styles.links}>{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}{content.links.map((link,index)=>safeHref(link.url)&&<a key={index} href={safeHref(link.url)} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}</div><div className={styles.signoff}><span>{content.name}</span><a href="#persona-top">BACK TO TOP ↑</a></div></section>
  <footer className={styles.attribution}>
    <details className={styles.characterCredit}>
      <summary>Character credit</summary>
      <p><a href="https://studio.blender.org/characters/snow/v4/" target="_blank" rel="noreferrer">Snow Rig (CC) Blender Foundation</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Adapted for the web: portrait crop, optimized textures, PBR materials, baked facial poses, and interactive deformation.</p>
    </details>
  </footer>
 </main>;
}

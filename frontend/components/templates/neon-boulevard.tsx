"use client";

import {useEffect,useRef,useState,type CSSProperties} from "react";
import {paragraphs,safeHref,safeImage,type PortfolioContent} from "@/lib/portfolio";
import {UserImage} from "./user-image";
import {CareerSections} from "./career-sections";
import styles from "./neon-boulevard.module.css";

/** Personal art direction and portrait are intentionally fixed; only portfolio content is editable. */
export function NeonBoulevard({content,resumeHref}:{content:PortfolioContent;resumeHref?:string}){
 const root=useRef<HTMLElement>(null),[paused,setPaused]=useState(false);
 useEffect(()=>{const node=root.current;if(!node)return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.setAttribute("data-visible","");observer.unobserve(entry.target);}},{threshold:.1});node.querySelectorAll("[data-neon-reveal]").forEach(el=>observer.observe(el));node.dataset.enhanced="true";return()=>observer.disconnect();},[]);
 const featured=content.projects.slice(0,8),panels=featured.length?Array.from({length:Math.max(12,featured.length)},(_,index)=>featured[index%featured.length]):[];
 return <main ref={root} className={styles.root} data-neon-paused={paused||undefined}>
  <header className={styles.nav}><a href="#boulevard-top" className={styles.brand}><i/>{content.name}<span> / PERSONAL PORTFOLIO</span></a><nav aria-label="Portfolio navigation"><a href="#boulevard-work">Work</a><a href="#boulevard-about">About</a><a href="#boulevard-career">Career</a><a className={styles.navContact} href="#boulevard-contact">Let’s talk ↗</a></nav></header>
  <section className={styles.hero} id="boulevard-top" aria-labelledby="boulevard-name">
   <div className={styles.sun} aria-hidden="true"/><div className={styles.horizon} aria-hidden="true"/>
   <div className={styles.identity}><p>IDEAS AFTER HOURS. WORK THAT LASTS.</p><h1 id="boulevard-name">{content.name}</h1></div>
   <div className={styles.reelViewport} aria-hidden="true"><div className={styles.reel} data-neon-reel>{panels.map((project,index)=><div className={styles.reelPanel} key={index} style={{"--angle":`${index*360/panels.length}deg`} as CSSProperties}>{safeImage(project.image)?<UserImage src={project.image} framing={project.image_framing} alt=""/>:<span>{project.title}</span>}<b>{String(index%featured.length+1).padStart(2,"0")} / {project.title}</b></div>)}</div></div>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img className={styles.portrait} src="/neon-boulevard/sandesh-cutout.webp" alt="Sandesh wearing green headphones and a navy shirt" width="1041" height="1400" fetchPriority="high"/>
   <div className={styles.heroCopy}><span className={styles.kicker}>THE PERSON BEHIND THE PIXELS</span><h2>{content.headline||"Building things worth staying up for."}</h2><div className={styles.quickLinks}>{resumeHref&&<a href={resumeHref} download="resume.pdf">Résumé ↓</a>}{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}<a href="#boulevard-work">Explore my work ↘</a></div></div>
   <div className={styles.heroAside}><span>THE PROJECT REEL</span><strong>{String(content.projects.length).padStart(2,"0")}</strong><span>IDEAS, BUILT.</span><button type="button" aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?"Resume animation":"Pause animation"}</button></div>
   <div className={styles.heroFoot}><span>SCROLL INTO THE GOOD STUFF</span><a href="#boulevard-work" aria-label="Scroll to projects">↓</a><span>NEON BOULEVARD / VOL. 01</span></div>
  </section>
  <section className={styles.work} id="boulevard-work"><div className={styles.sectionHeading} data-neon-reveal><span className={styles.kicker}>01 / SELECTED WORK</span><h2>A few things<br/>I’ve <em>put into the world.</em></h2><span>{String(content.projects.length).padStart(2,"0")} PROJECTS</span></div><div className={styles.projects}>{content.projects.map((project,index)=><article key={index} data-neon-reveal><div className={styles.projectVisual}>{safeImage(project.image)?<UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`}/>:<span>{String(index+1).padStart(2,"0")}</span>}<b>{String(index+1).padStart(2,"0")}</b></div><div className={styles.projectCopy}><h3>{project.title}</h3>{project.description&&<p className="portfolio-formatted-text">{project.description}</p>}{safeHref(project.url)&&<a href={safeHref(project.url)} target="_blank" rel="noopener noreferrer">Open project ↗</a>}</div></article>)}</div>{!content.projects.length&&<p>New work is on the horizon. Projects will appear here.</p>}</section>
  <section className={styles.about} id="boulevard-about" data-neon-reveal><div><span className={styles.kicker}>02 / OFF THE CLOCK</span><h2>Good work starts<br/>with <em>curiosity.</em></h2><div className={styles.aboutMark} aria-hidden="true">✳</div></div><div className={styles.bio}><h3>{content.name}</h3>{paragraphs(content.bio).map((text,index)=><p key={index} className="portfolio-formatted-text">{text}</p>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">The full story / Download résumé ↗</a>}</div></section>
  <div className={styles.career} id="boulevard-career" data-neon-reveal><CareerSections experience={content.experience} credentials={content.credentials}/></div>
  <section className={styles.contact} id="boulevard-contact" data-neon-reveal><span className={styles.kicker}>03 / NEXT CHAPTER</span><h2>Let’s make<br/><em>something move.</em></h2><div className={styles.contactLinks}>{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Send me a message ↗</a>}{content.links.map((link,index)=>safeHref(link.url)&&<a key={index} href={safeHref(link.url)} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">Résumé ↓</a>}</div><div className={styles.signoff}><span>{content.name}</span><a href="#boulevard-top">BACK TO THE TOP ↑</a></div></section>
 </main>;
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { initials, paragraphs, safeHref, safeImage, type PortfolioContent } from "@/lib/portfolio";
import { ArsenalScene } from "./arsenal-scene";
import { ArsenalIntro } from "./arsenal-intro";
import { UserImage } from "./user-image";
import styles from "./arsenal.module.css";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

export function Arsenal({ content, resumeHref, portfolioKey }: { content: PortfolioContent; resumeHref?: string; portfolioKey?: string }) {
  const enhanced = useSyncExternalStore(subscribe, client, server);
  const [shot, setShot] = useState(0);
  const [motion, setMotion] = useState(true);
  const [sound, setSound] = useState(false);
  const [firing, setFiring] = useState(false);
  const [introReplay, setIntroReplay] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const cooldown = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const about = paragraphs(content.bio);
  const featured = content.projects.length ? content.projects[shot ? (shot-1)%content.projects.length : 0] : null;
  const email = content.trainer_contact_email;
  useEffect(() => () => { clearTimeout(cooldown.current);void audio.current?.close(); }, []);

  function fire() {
    if(firing)return;
    setShot(value=>value+1);setFiring(true);
    cooldown.current=setTimeout(()=>setFiring(false),650);
    if(sound){
      try{
        const context=audio.current??new AudioContext();audio.current=context;void context.resume();
        const oscillator=context.createOscillator(),gain=context.createGain();
        oscillator.type="sawtooth";oscillator.frequency.setValueAtTime(420,context.currentTime);oscillator.frequency.exponentialRampToValueAtTime(55,context.currentTime+.17);
        gain.gain.setValueAtTime(.045,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.2);
        oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+.21);
      }catch{ /* Sound is optional; the interaction remains available. */ }
    }
  }
  return <main className={styles.root} data-motion={motion?"on":"off"} onClick={event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const anchor=event.target instanceof Element?event.target.closest("a"):null;
    const href=anchor?.getAttribute("href");
    if(href?.startsWith("#arsenal-")){
      const target=document.getElementById(href.slice(1));
      if(target){event.preventDefault();target.scrollIntoView({behavior:motion&&!matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"instant"});}
    }
  }}>
    <ArsenalIntro name={content.name} auto={!!portfolioKey} replay={introReplay} motion={motion} />
    <header className={styles.nav}>
      <a href="#arsenal-top" className={styles.wordmark}><span aria-hidden="true">⌖</span>{initials(content.name)}<small> / ARSENAL</small></a>
      <nav aria-label="Portfolio navigation"><a href="#arsenal-projects">Work <sup>{String(content.projects.length).padStart(2,"0")}</sup></a><a href="#arsenal-about">About</a><a href="#arsenal-contact">Contact ↗</a></nav>
      <div className={styles.utilities}><button type="button" disabled={!enhanced} onClick={()=>setIntroReplay(value=>value+1)}>Replay intro</button><button type="button" aria-pressed={sound} disabled={!enhanced} onClick={()=>setSound(value=>!value)}>{sound?"Sound on":"Sound off"}</button><button type="button" aria-pressed={!motion} disabled={!enhanced} onClick={()=>setMotion(value=>!value)}>{motion?"Pause motion":"Resume motion"}</button></div>
    </header>
    <section className={styles.hero} id="arsenal-top" aria-labelledby="arsenal-name">
      <div className={styles.heroIntro}><p className={styles.eyebrow}><span/> INDEPENDENT THINKING. PRECISE EXECUTION.</p><p className={styles.headline}>{content.headline || "Ideas engineered to make an impact."}</p></div>
      <div className={styles.nameplate}><span className={styles.eyebrow}>THE PERSON BEHIND THE WORK</span><h1 id="arsenal-name">{content.name}<span aria-hidden="true">✳</span></h1><div className={styles.heroLinks}><a href="#arsenal-projects">View all projects ↓</a>{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↗</a>}{email&&<a href={`mailto:${encodeURIComponent(email)}`}>Email me ↗</a>}</div></div>
      <div className={styles.installation}>
        <span className={styles.crosshair} aria-hidden="true">＋</span><span className={styles.crosshairEnd} aria-hidden="true">＋</span>
        <ArsenalScene shot={shot} motion={motion}/>
        <div className={styles.fireControls}>
          <div><span className={styles.eyebrow}>INTERACTIVE OBJECT / 001</span><p>Precision starts with curiosity.</p></div>
          <button type="button" className={styles.fire} onClick={fire} disabled={firing || !enhanced}><span aria-hidden="true">⌖</span>{!enhanced?"Schematic view":firing?"Recharging":"Fire a reveal"}<span aria-hidden="true">↗</span></button>
        </div>
        <p className={styles.instructions}>{enhanced?"Drag the model to rotate 360°. Arrow keys rotate; Home resets. On touch screens, drag the model to inspect and swipe outside it to scroll. Sound is off by default.":"Schematic view. Explore the projects below."}</p>
        <div className={styles.reveal} key={shot} data-fired={shot>0 || undefined}>
          <span className={styles.revealMarker} aria-hidden="true"/>
          <div><span className={styles.eyebrow}>{shot?"TARGET ACQUIRED":"FIRST IN THE CHAMBER"}</span><p role="status" aria-live="polite">{featured?.title || "Your next collaboration"}</p></div>
          <a href={featured?`#arsenal-project-${shot?(shot-1)%content.projects.length:0}`:"#arsenal-contact"}>{featured?"Inspect project":"Get in touch"} <span aria-hidden="true">↗</span></a>
        </div>
      </div>

    </section>
    <section className={styles.work} id="arsenal-projects" aria-labelledby="arsenal-work-title">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>01 / FIELD WORK</p><h2 id="arsenal-work-title">Built to<br/><em>leave a mark.</em></h2></div><p>Selected projects.<br/>The thinking. The making. The outcome.</p></div>
      <div className={styles.projects}>{content.projects.map((project,index)=>{const href=safeHref(project.url);return <article key={index} id={`arsenal-project-${index}`} className={styles.project}>
        <div className={styles.projectMedia}>{safeImage(project.image)?<UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`} className={styles.projectImage}/>:<div className={styles.projectPlaceholder} aria-hidden="true"><i/><b>{String(index+1).padStart(2,"0")}</b><span>{initials(project.title)}</span></div>}<span className={styles.projectIndex}>CASE FILE / {String(index+1).padStart(2,"0")}</span></div>
        <div className={styles.projectDetails}><h3>{project.title}</h3>{project.description&&<p className="portfolio-formatted-text">{project.description}</p>}{href&&<a className={styles.projectLink} href={href} target="_blank" rel="noopener noreferrer">Open project <span aria-hidden="true">↗</span></a>}</div>
      </article>;})}</div>
      {!content.projects.length&&<div className={styles.empty}>The next case file is in development.</div>}
    </section>
    <section className={styles.about} id="arsenal-about" aria-labelledby="arsenal-about-title"><div className={styles.identity}><p className={styles.eyebrow}>02 / THE OPERATOR</p><h2 id="arsenal-about-title">A human.<br/><em>With intent.</em></h2>{safeImage(content.avatar)?<UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.avatar}/>:<div className={styles.monogram} aria-hidden="true">{initials(content.name)}<span>PERSONAL DOSSIER</span></div>}</div><div className={styles.biography}><h3>{content.name}</h3>{about.map((text,index)=><p className="portfolio-formatted-text" key={index}>{text}</p>)}{!about.length&&content.headline&&<p>{content.headline}</p>}{resumeHref&&<a className={styles.textLink} href={resumeHref} download="resume.pdf">Download full résumé ↗</a>}</div></section>
    {!!content.experience?.length&&<section className={styles.career} aria-labelledby="arsenal-career-title"><p className={styles.eyebrow}>03 / SERVICE RECORD</p><h2 id="arsenal-career-title">Experience,<br/><em>in the field.</em></h2><ol>{content.experience.map((job,index)=><li key={index}><span className={styles.dates}>{job.dates}</span><div><h3>{job.role}</h3><p className={styles.company}>{[job.company,job.location].filter(Boolean).join(" / ")}</p>{job.description&&<p className="portfolio-formatted-text">{job.description}</p>}</div><span className={styles.recordIndex} aria-hidden="true">{String(index+1).padStart(2,"0")}</span></li>)}</ol></section>}
    {!!content.credentials?.length&&<section className={styles.credentials} aria-labelledby="arsenal-credentials-title"><p className={styles.eyebrow}>04 / QUALIFICATIONS</p><h2 id="arsenal-credentials-title">Earned. Not assigned.</h2><div>{content.credentials.map((credential,index)=>{const href=safeHref(credential.url);return <article key={index}><span aria-hidden="true">✳</span><h3>{credential.title}</h3><p>{[credential.issuer,credential.date].filter(Boolean).join(" / ")}</p>{href&&<a href={href} target="_blank" rel="noopener noreferrer">View credential ↗</a>}</article>;})}</div></section>}
    <section className={styles.contact} id="arsenal-contact" aria-labelledby="arsenal-contact-title"><p className={styles.eyebrow}><span/> NEXT MISSION / LET’S TALK</p><h2 id="arsenal-contact-title">MAKE<br/><em>AN IMPACT.</em><span aria-hidden="true">↗</span></h2><div className={styles.contactLinks}>{email&&<a className={styles.email} href={`mailto:${encodeURIComponent(email)}`}>Email me ↗</a>}{content.links.map((link,index)=>{const href=safeHref(link.url);return href&&<a key={index} href={href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>;})}{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↗</a>}</div><div className={styles.endnote}><span>{content.name}</span><a href="#arsenal-top">BACK TO SURFACE ↑</a></div></section>
  </main>;
}

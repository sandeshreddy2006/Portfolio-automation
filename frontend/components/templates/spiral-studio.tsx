"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { initials, paragraphs, safeHref, safeImage, type PortfolioContent, type PortfolioProject } from "@/lib/portfolio";
import { UserImage } from "./user-image";
import { CareerSections } from "./career-sections";
import styles from "./spiral-studio.module.css";
import type { ProjectRibbon } from "./spiral-ribbon";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t*t*(3-2*t); };

export function SpiralStudio({ content, resumeHref }: { content: PortfolioContent; resumeHref?: string }) {
  const enhanced = useSyncExternalStore(subscribe, client, server);
  const [playback, setPlayback] = useState<"running" | "finished">("running");
  const [selected, setSelected] = useState<number | null>(null);
  const skip = useRef<() => void>(() => {});
  const root=useRef<HTMLElement>(null), ribbonCanvas=useRef<HTMLCanvasElement>(null);
  const scene = useRef<HTMLElement>(null), grid = useRef<HTMLDivElement>(null), cardStage = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null), titleId = useId(), orbitId=useId();
  const featured=useMemo(()=>content.projects.slice(0,6),[content.projects]);
  const active = selected === null ? undefined : content.projects[selected];
  useLayoutEffect(()=>{if(!root.current)return;if(featured.length)root.current.dataset.spiralBoot="true";else delete root.current.dataset.spiralBoot;},[featured]);
  useEffect(() => { if (active && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [active]);
  useEffect(() => {
    const section=scene.current,cardsGrid=grid.current,title=heading.current,stage=cardStage.current,canvas=ribbonCanvas.current;
    if(!section||!cardsGrid||!title||!stage||!canvas||!featured.length)return;
    const media=matchMedia("(prefers-reduced-motion: reduce), (max-width: 800px), (max-height: 650px)");
    section.dataset.startup=media.matches?"fallback":"pending";
    const cards=Array.from(cardsGrid.querySelectorAll<HTMLElement>("[data-spiral-card]"));
    let frame=0,disposed=false,elapsed=0,previous=0,visible=true,ribbon:ProjectRibbon|undefined,loading=false,failed=false,bypassed=false;
    const duration=10000;
    function reset(){
      section!.dataset.startup="fallback";
      delete section!.dataset.animated;delete section!.dataset.progress;delete section!.dataset.phase;delete section!.dataset.ribbon;
      for(const key of ["--spiral-progress","--spiral-top","--intro-opacity","--spiral-arrival"])section!.style.removeProperty(key);
      cards.forEach(card=>{card.style.opacity="";card.style.pointerEvents="";card.inert=false;});
      title!.style.transform="";title!.style.opacity="";title!.querySelectorAll<HTMLElement>(":scope > span, :scope > strong").forEach(line=>line.style.transform="");
      cardsGrid!.style.removeProperty("max-width");cardsGrid!.style.removeProperty("--grid-top");
      const intro=title!.parentElement!;intro.inert=false;intro.style.pointerEvents="";const actions=intro.querySelector<HTMLElement>(`.${styles.actions}`);if(actions)actions.inert=false;
    }
    function initialize(){
      if(loading||ribbon||disposed||bypassed||media.matches)return;loading=true;setPlayback(elapsed===duration?"finished":"running");
      void import("./spiral-ribbon").then(({createProjectRibbon})=>createProjectRibbon(canvas!,featured)).then(result=>{
        if(disposed||bypassed){result.dispose();return;}ribbon=result;previous=0;wake();
      }).catch(()=>{if(disposed||bypassed)return;failed=true;setPlayback("finished");reset();});
    }
    skip.current=()=>{elapsed=duration;setPlayback("finished");if(!ribbon){bypassed=true;reset();}wake();};
    function render(now:number){
      frame=0;if(disposed)return;
      if(media.matches||failed||bypassed){setPlayback("finished");reset();return;}
      section!.dataset.startup="pending";
      initialize();if(!ribbon){wake();return;}
      const delta=previous?Math.min(now-previous,100):0;previous=now;
      if(visible&&!document.hidden&&elapsed<duration){elapsed=Math.min(duration,elapsed+delta);if(elapsed===duration)setPlayback("finished");}
      section!.dataset.animated="true";section!.dataset.ribbon="true";section!.dataset.startup="playing";
      const progress=clamp(elapsed/duration),arrival=smooth((elapsed-8200)/1800),departure=smooth((elapsed-6200)/1300),reveal=smooth((elapsed-1800)/1100);
      section!.dataset.progress=progress.toFixed(3);section!.dataset.phase=elapsed<1100?"intro":elapsed<2700?"split":elapsed<6200?"ribbon":elapsed<7500?"depart":elapsed<8200?"return":elapsed<duration?"settle":"ready";
      section!.style.setProperty("--spiral-progress",String(progress));section!.style.setProperty("--spiral-arrival",String(arrival));
      section!.style.setProperty("--intro-opacity",String(1-smooth((elapsed-900)/700)));
      const railHeight=Math.min(180,section!.clientHeight*.25);
      const dock=smooth((elapsed-7300)/800);
      const vacant=smooth((elapsed-2100)/900)*(1-dock);
      section!.style.setProperty("--spiral-top",`${(railHeight+28)*(1-vacant)}px`);
      const height=stage!.clientHeight,columns=cards.length===4||cards.length===2?2:Math.min(3,Math.max(1,cards.length)),rows=Math.ceil(cards.length/columns);
      const cell=Math.max(110,Math.min(353,((height-55-(rows-1)*20)/rows-72)/.625));
      cardsGrid!.style.maxWidth=`${cell*columns+(columns-1)*20}px`;
      const gridHeight=rows*(cell*.625+72)+(rows-1)*20;
      cardsGrid!.style.setProperty("--grid-top",`${Math.max(18,(height-gridHeight)/2)}px`);
      const gridRect=cardsGrid!.getBoundingClientRect(),stageRect=stage!.getBoundingClientRect();
      const targets=cards.map(card=>({x:gridRect.left-stageRect.left+card.offsetLeft+card.offsetWidth/2-stageRect.width/2,y:stageRect.height/2-(gridRect.top-stageRect.top+card.offsetTop+card.offsetHeight/2),width:card.offsetWidth,height:card.offsetHeight}));
      const palette=getComputedStyle(section!);ribbon.palette(palette.getPropertyValue("--ink").trim(),palette.getPropertyValue("--surface").trim(),palette.getPropertyValue("--accent").trim());
      const seconds=Math.max(0,Math.min(elapsed,7500)-1800)/1000;
      ribbon.render({seconds,reveal,departure,arrival,targets});
      canvas!.style.opacity=progress===1?"0":"1";
      cards.forEach(card=>{card.style.opacity=String(smooth((arrival-.83)/.17));card.inert=progress<1;card.style.pointerEvents=progress===1?"auto":"none";});
      // The greeting and name split in opposite directions, then return above the final grid.
      const intro=title!.parentElement!;
      const scale=Math.min(1,(section!.clientWidth*.84)/Math.max(1,title!.offsetWidth),(railHeight-30)/Math.max(1,title!.offsetHeight));
      const x=(section!.clientWidth-title!.offsetWidth*scale)/2;
      title!.style.transform=`translate3d(${(x-intro.offsetLeft-title!.offsetLeft)*dock}px,${(15-intro.offsetTop-title!.offsetTop)*dock}px,0) scale(${1+(scale-1)*dock})`;
      title!.style.opacity="1";
      const split=smooth((elapsed-1100)/1600)*(1-dock),travel=section!.clientWidth+title!.offsetWidth;
      title!.querySelectorAll<HTMLElement>(":scope > span, :scope > strong").forEach((line,index)=>{line.style.transform=`translateX(${(index?-1:1)*travel*split}px)`;});
      intro.style.pointerEvents=elapsed>=1600?"none":"";const actions=intro.querySelector<HTMLElement>(`.${styles.actions}`);if(actions)actions.inert=elapsed>=1600;
      if(visible&&!document.hidden&&elapsed<duration)wake();
    }
    function wake(){if(!frame&&!disposed)frame=requestAnimationFrame(render);}
    const refresh=()=>{previous=0;wake();};
    const contextLost=(event:Event)=>{event.preventDefault();failed=true;ribbon?.dispose();setPlayback("finished");reset();};
    canvas.addEventListener("webglcontextlost",contextLost);
    const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});visibility.observe(section);
    const resize=new ResizeObserver(wake);resize.observe(section);resize.observe(stage);
    media.addEventListener("change",refresh);document.addEventListener("visibilitychange",refresh);wake();
    return()=>{disposed=true;cancelAnimationFrame(frame);visibility.disconnect();resize.disconnect();media.removeEventListener("change",refresh);document.removeEventListener("visibilitychange",refresh);canvas.removeEventListener("webglcontextlost",contextLost);ribbon?.dispose();skip.current=()=>{};reset();};
  }, [featured]);
  useEffect(()=>{
    const page=root.current;if(!page)return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)"),items=Array.from(page.querySelectorAll<HTMLElement>("[data-reveal]"));
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){(entry.target as HTMLElement).dataset.visible="true";observer.unobserve(entry.target);}}),{threshold:.10});
    if(!reduce.matches){page.dataset.revealReady="true";items.forEach(item=>observer.observe(item));}
    return()=>{observer.disconnect();delete page.dataset.revealReady;};
  },[content.projects.length]);
  function card(project: PortfolioProject, index: number, animated = false) {
    const href = safeHref(project.url);
    return <article className={styles.card} key={index} data-spiral-card={animated || undefined}>
      <button className={styles.imageButton} type="button" disabled={!enhanced} onClick={() => setSelected(index)} aria-label={`Read project: ${project.title}`}>
        {safeImage(project.image) ? <UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`} className={styles.image}/> : <span className={styles.placeholder} aria-hidden="true"><span>WORK / {String(index+1).padStart(2,"0")}</span><b>{initials(project.title)}</b><i/></span>}
      </button>
      <div className={styles.cardTitle}><span>{String(index+1).padStart(2,"0")}</span><h3>{project.title}</h3><span aria-hidden="true">↗</span></div>
      <div className={styles.cardDescription}>{project.description && <p className="portfolio-formatted-text">{project.description}</p>}{href && <a href={href} target="_blank" rel="noopener noreferrer">Open project ↗</a>}</div>
    </article>;
  }
  return <main ref={root} suppressHydrationWarning className={styles.root} data-enhanced={enhanced || undefined}>
    {/* Executes before the streamed scene paints; without scripts, the normal gallery stays available. */}
    {featured.length>0&&<script dangerouslySetInnerHTML={{__html:"document.currentScript?.parentElement?.setAttribute('data-spiral-boot','true');"}}/>}
    <header className={styles.nav}><a href="#spiral-top" className={styles.wordmark}>{content.name}<span> / PORTFOLIO</span></a><nav aria-label="Portfolio navigation"><a href="#spiral-work">Work</a><a href="#spiral-about">About</a>{content.trainer_contact_email && <a href="#spiral-contact">Contact ↗</a>}</nav><div className={styles.playbackControls}><button type="button" disabled={!enhanced || playback === "finished"} onClick={() => skip.current()}>Skip animation</button></div></header>
    <section className={styles.scene} ref={scene} data-startup="pending" id="spiral-top" aria-label="Introduction and featured projects">
      <div className={styles.sticky}>
        <div className={styles.intro}><p className={styles.eyebrow}>A DIFFERENT PERSPECTIVE ON MY WORK.</p><h1 ref={heading}><span>Hello, I’m <span className={styles.portrait} aria-hidden="true">{safeImage(content.avatar)?<UserImage src={content.avatar} framing={content.avatar_framing} alt="" priority/>:<b>{initials(content.name)}</b>}</span></span><strong>{content.name}</strong></h1><p className={styles.headline}>{content.headline || "Ideas worth exploring. Work worth sharing."}</p><div className={styles.actions}>{resumeHref && <a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}{content.trainer_contact_email && <a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}<a href="#spiral-work">Explore projects ↓</a></div></div>

        <div className={styles.gridLabel}><span>SELECTED WORK</span><span>{String(featured.length).padStart(2,"0")} PROJECTS</span></div>
        <div ref={cardStage} className={styles.cardStage}><canvas ref={ribbonCanvas} className={styles.ribbon} aria-hidden="true"/><div ref={grid} className={styles.featured} data-count={featured.length}>{featured.map((project,index)=>card(project,index,true))}</div></div>
        <div className={styles.sceneFoot}><span>{String(content.projects.length).padStart(2,"0")} PROJECTS / ONE POINT OF VIEW</span><span className={styles.scrollHint}>{playback === "finished" ? "READY TO EXPLORE" : "UNFOLDING THE WORK"} <i/></span></div>
      </div>
    </section>
    {content.projects.length>0&&<div className={styles.ticker} aria-hidden="true"><div>{[0,1].map(copy=><span key={copy}>{content.projects.map((project,index)=><b key={index}>{project.title}<i>✳</i></b>)}</span>)}</div></div>}
    <section id="spiral-work" className={styles.work} aria-labelledby="spiral-work-title"><div className={styles.sectionTitle} data-reveal><span>01 / WORK IN FOCUS</span><h2 id="spiral-work-title">The details<br/><em>make the difference.</em></h2></div>
      {content.projects.length ? <div className={styles.projectList}>{content.projects.map((project,index)=><article key={index} data-reveal><span className={styles.projectNumber}>{String(index+1).padStart(2,"0")}</span><button className={styles.projectVisual} type="button" disabled={!enhanced} onClick={()=>setSelected(index)} aria-label={`Open case study: ${project.title}`}>{safeImage(project.image)?<UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`}/>:<span>{initials(project.title)}</span>}<i aria-hidden="true">EXPLORE THE PROJECT ＋</i></button><div className={styles.projectCopy}><span className={styles.projectKicker}>PROJECT / {String(index+1).padStart(2,"0")}</span><h3>{project.title}</h3>{project.description && <p className="portfolio-formatted-text">{project.description}</p>}<div className={styles.projectLinks}>{safeHref(project.url)&&<a href={safeHref(project.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}{enhanced&&<button type="button" onClick={()=>setSelected(index)}>View case study ＋</button>}</div></div></article>)}</div> : <p className={styles.empty}>New work is taking shape. Check back soon.</p>}
    </section>
    <section id="spiral-about" className={styles.about}><div className={styles.sectionTitle} data-reveal><span>02 / THE PERSON BEHIND IT</span><h2>A little<br/><em>perspective.</em></h2></div><div className={styles.biography} data-reveal>{safeImage(content.avatar)&&<UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.aboutImage}/>}<h3>{content.name}</h3>{paragraphs(content.bio).map((text,index)=><p key={index} className="portfolio-formatted-text">{text}</p>)}</div></section>
    <div className={styles.career} data-reveal><CareerSections experience={content.experience} credentials={content.credentials}/></div>
    <section id="spiral-contact" className={styles.contact} data-reveal><div className={styles.contactOrb} aria-hidden="true"><svg viewBox="0 0 200 200"><defs><path id={orbitId} d="M100,100 m-77,0 a77,77 0 1,1 154,0 a77,77 0 1,1 -154,0"/></defs><text><textPath href={`#${orbitId}`}>LET’S MAKE SOMETHING · LET’S MAKE SOMETHING · </textPath></text></svg><b>✳</b></div><span className={styles.eyebrow}>THE NEXT CHAPTER STARTS WITH A CONVERSATION.</span><h2>Let’s make<br/><em>something matter.</em></h2><div className={styles.actions}>{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}{content.links.map((link,index)=>safeHref(link.url)&&<a key={index} href={safeHref(link.url)} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}</div><div className={styles.signoff}><span>{content.name}</span><a href="#spiral-top">BACK TO TOP ↑</a></div></section>
    <dialog className={styles.dialog} ref={dialog} aria-labelledby={titleId} onClose={()=>setSelected(null)}>{active&&<><div className={styles.dialogTop}><span>PROJECT / {String((selected??0)+1).padStart(2,"0")}</span><button type="button" autoFocus onClick={()=>dialog.current?.close()}>Close ×</button></div><h2 id={titleId}>{active.title}</h2><UserImage src={active.image} framing={active.image_framing} alt={`${active.title} preview`} className={styles.detailImage}/>{active.description&&<p className="portfolio-formatted-text">{active.description}</p>}{safeHref(active.url)&&<a href={safeHref(active.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}</>}</dialog>
  </main>;
}

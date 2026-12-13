"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { initials, paragraphs, safeHref, safeImage, type PortfolioContent, type PortfolioProject } from "@/lib/portfolio";
import { UserImage } from "./user-image";
import { CareerSections } from "./career-sections";
import styles from "./spiral-studio.module.css";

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
  const scene = useRef<HTMLElement>(null), grid = useRef<HTMLDivElement>(null), cardStage = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null), titleId = useId();
  const featured = content.projects.slice(0, 6), active = selected === null ? undefined : content.projects[selected];
  useEffect(() => { if (active && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [active]);
  useEffect(() => {
    const section = scene.current, cardsGrid = grid.current, title = heading.current, stage = cardStage.current;
    if (!section || !cardsGrid || !title || !stage || !featured.length) return;
    const media = matchMedia("(prefers-reduced-motion: reduce), (max-width: 800px), (max-height: 650px)");
    const cards = Array.from(cardsGrid.querySelectorAll<HTMLElement>("[data-spiral-card]"));
    let frame = 0, disposed = false, elapsed = 0, previous = 0, visible = true, initialized = false;
    const duration = 15000;
    skip.current = () => { elapsed = duration; setPlayback("finished"); wake(); };
    const reset = () => {
      delete section.dataset.animated; delete section.dataset.progress; delete section.dataset.phase;
      section.style.removeProperty("--spiral-progress");
      section.style.removeProperty("--spiral-top");
      section.style.removeProperty("--intro-opacity"); section.style.removeProperty("--spiral-arrival");
      cards.forEach(card => { card.style.transform = ""; card.style.opacity = ""; card.style.zIndex = ""; card.style.pointerEvents = ""; card.inert = false; });
      title.style.transform = ""; title.style.opacity = "";
      if (title.parentElement) {
        title.parentElement.inert = false; title.parentElement.style.pointerEvents = "";
        const actions = title.parentElement.querySelector<HTMLElement>(`.${styles.actions}`); if (actions) actions.inert = false;
      }
      title.querySelectorAll<HTMLElement>(":scope > span, :scope > strong").forEach(line => { line.style.transform = ""; });
      cardsGrid.style.removeProperty("max-width"); cardsGrid.style.removeProperty("--grid-top");
    };
    function render(now: number) {
      frame = 0;
      if (disposed) return;
      if (!initialized) { initialized = true; setPlayback(media.matches ? "finished" : "running"); }
      const delta = previous ? now-previous : 0; previous = now;
      if (media.matches) { elapsed = duration; setPlayback("finished"); reset(); return; }
      if (visible && !document.hidden && elapsed < duration) {
        elapsed = Math.min(duration, elapsed + delta);
        if (elapsed === duration) setPlayback("finished");
      }
      section!.dataset.animated = "true";
      const sceneHeight = section!.clientHeight;
      const progress = clamp(elapsed/duration);
      section!.dataset.progress = progress.toFixed(3);
      section!.style.setProperty("--spiral-progress", String(progress));
      // Intro timing and angular speed are independent: a longer film stays fast.
      const headlineExit = smooth((elapsed-1000)/600);
      const settle = clamp((elapsed-13500)/1500);
      const arrival = smooth(settle);
      const reveal = smooth((elapsed-1850)/350);
      const spin = Math.max(0,Math.min(elapsed,13500)-1850)/1000 + 1.5*(settle-settle*settle/2);
      section!.dataset.phase = elapsed < 1000 ? "intro" : elapsed < 1850 ? "headline" : elapsed < 13500 ? "spin" : elapsed < duration ? "settle" : "ready";
      section!.style.setProperty("--intro-opacity", String(1-headlineExit));
      section!.style.setProperty("--spiral-arrival", String(arrival));
      // The moving identity and the spinning cards have separate, clipped lanes.
      const railHeight = Math.min(220, sceneHeight*.3);
      const expand = smooth((settle-.35)/.65);
      section!.style.setProperty("--spiral-top", `${(railHeight+20)*(1-expand)}px`);
      const height = stage!.clientHeight;
      const rows = Math.ceil(cards.length/3);
      cardsGrid!.style.maxWidth = `${Math.min(1100, Math.max(420, ((height-150)/rows-72)/.625*3+40))}px`;
      const width = cardsGrid!.clientWidth, cellWidth = (width-40)/3;
      const cardHeight = cellWidth*.625+72;
      const gridHeight = rows*cardHeight+(rows-1)*20;
      const baseY = Math.max(45,(height-gridHeight)/2);
      cardsGrid!.style.setProperty("--grid-top", `${baseY}px`);
      const radius = Math.min(width*.33, 400);
      cards.forEach((card,index) => {
        const phase = (index-(cards.length-1)/2)*.88+spin*Math.PI*1.7;
        const depth = Math.cos(phase), scale = .60+(.5+.5*depth)*.30;
        const x = width/2+Math.sin(phase)*radius-cellWidth/2;
        const y = height*.51+(index-(cards.length-1)/2)*62-Math.sin(phase)*75-cardHeight/2-baseY;
        const targetX = (index%3)*(cellWidth+20), targetY = Math.floor(index/3)*(cardHeight+20);
        const travel = 1-arrival;
        card.style.transform = `translate3d(${(x-targetX)*travel}px,${((y-targetY)+(1-reveal)*height*.5)*travel}px,${depth*110*travel}px) rotateY(${-Math.sin(phase)*32*travel}deg) rotateZ(${Math.sin(phase*.7)*9*travel}deg) scale(${scale+(1-scale)*arrival})`;
        card.style.opacity = String(reveal*(1-arrival)+arrival);
        card.style.zIndex = String(Math.round((depth+1)*100));
        card.style.pointerEvents = progress === 1 ? "auto" : "none";
        card.inert = progress < 1;
      });
      const dock = smooth((elapsed-1000)/650);
      const nameOpacity = 1-smooth(settle/.35);
      const intro = title!.parentElement!;
      const scale = Math.min(1,(section!.clientWidth*.82)/Math.max(1,title!.offsetWidth),(railHeight-35)/Math.max(1,title!.offsetHeight));
      const drift = Math.sin(elapsed*.0011)*Math.min(24,width*.025)*dock;
      const targetX = (section!.clientWidth-title!.offsetWidth*scale)/2+drift;
      const dx = (targetX-intro.offsetLeft-title!.offsetLeft)*dock;
      const dy = (18-intro.offsetTop-title!.offsetTop)*dock;
      title!.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${1+(scale-1)*dock})`;
      title!.querySelectorAll<HTMLElement>(":scope > span, :scope > strong").forEach((line,index) => {
        line.style.transform = `translateX(${Math.sin(elapsed*.00085)*10*dock*(index ? 1 : -1)}px)`;
      });
      title!.style.opacity = String(nameOpacity);
      intro.inert = nameOpacity === 0;
      intro.style.pointerEvents = elapsed >= 1600 ? "none" : "";
      const actions = intro.querySelector<HTMLElement>(`.${styles.actions}`); if (actions) actions.inert = elapsed >= 1600;
      if (visible && !document.hidden && elapsed < duration) wake();
    }
    function wake() { if (!frame && !disposed) frame = requestAnimationFrame(render); }
    const refresh = () => { previous = 0; wake(); };
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
    visibility.observe(section);
    const resize = new ResizeObserver(wake); resize.observe(section); resize.observe(cardsGrid); resize.observe(stage);
    media.addEventListener("change", refresh); document.addEventListener("visibilitychange", refresh);
    wake();
    return () => { disposed = true; cancelAnimationFrame(frame); visibility.disconnect(); resize.disconnect(); media.removeEventListener("change", refresh); document.removeEventListener("visibilitychange", refresh); skip.current = () => {}; reset(); };
  }, [featured.length]);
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
  return <main className={styles.root} data-enhanced={enhanced || undefined}>
    <header className={styles.nav}><a href="#spiral-top" className={styles.wordmark}>{content.name}<span> / PORTFOLIO</span></a><nav aria-label="Portfolio navigation"><a href="#spiral-work">Work</a><a href="#spiral-about">About</a>{content.trainer_contact_email && <a href="#spiral-contact">Contact ↗</a>}</nav><div className={styles.playbackControls}><button type="button" disabled={!enhanced || playback === "finished"} onClick={() => skip.current()}>Skip animation</button></div></header>
    <section className={styles.scene} ref={scene} id="spiral-top" aria-label="Introduction and featured projects">
      <div className={styles.sticky}>
        <div className={styles.intro}><p className={styles.eyebrow}>A DIFFERENT PERSPECTIVE ON MY WORK.</p><h1 ref={heading}><span>Hello, I’m <span className={styles.portrait} aria-hidden="true">{safeImage(content.avatar)?<UserImage src={content.avatar} framing={content.avatar_framing} alt="" priority/>:<b>{initials(content.name)}</b>}</span></span><strong>{content.name}</strong></h1><p className={styles.headline}>{content.headline || "Ideas worth exploring. Work worth sharing."}</p><div className={styles.actions}>{resumeHref && <a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}{content.trainer_contact_email && <a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}<a href="#spiral-work">Explore projects ↓</a></div></div>
        <div className={styles.orbitLines} aria-hidden="true"><span/><span/><span/></div>
        <div className={styles.gridLabel}><span>SELECTED WORK</span><span>{String(featured.length).padStart(2,"0")} PROJECTS</span></div>
        <div ref={cardStage} className={styles.cardStage}><div ref={grid} className={styles.featured}>{featured.map((project,index)=>card(project,index,true))}</div></div>
        <div className={styles.sceneFoot}><span>{String(content.projects.length).padStart(2,"0")} PROJECTS / ONE POINT OF VIEW</span><span className={styles.scrollHint}>{playback === "finished" ? "READY TO EXPLORE" : "UNFOLDING THE WORK"} <i/></span></div>
      </div>
    </section>
    <section id="spiral-work" className={styles.work} aria-labelledby="spiral-work-title"><div className={styles.sectionTitle}><span>01 / WORK IN FOCUS</span><h2 id="spiral-work-title">The details<br/><em>make the difference.</em></h2></div>
      {content.projects.length ? <div className={styles.projectList}>{content.projects.map((project,index)=><article key={index}><span className={styles.projectNumber}>{String(index+1).padStart(2,"0")}</span><div><h3>{project.title}</h3>{project.description && <p className="portfolio-formatted-text">{project.description}</p>}<div className={styles.projectLinks}>{safeHref(project.url)&&<a href={safeHref(project.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}{enhanced&&<button type="button" onClick={()=>setSelected(index)}>View case study ＋</button>}</div></div></article>)}</div> : <p className={styles.empty}>New work is taking shape. Check back soon.</p>}
    </section>
    <section id="spiral-about" className={styles.about}><div className={styles.sectionTitle}><span>02 / THE PERSON BEHIND IT</span><h2>A little<br/><em>perspective.</em></h2></div><div className={styles.biography}>{safeImage(content.avatar)&&<UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.aboutImage}/>}<h3>{content.name}</h3>{paragraphs(content.bio).map((text,index)=><p key={index} className="portfolio-formatted-text">{text}</p>)}</div></section>
    <div className={styles.career}><CareerSections experience={content.experience} credentials={content.credentials}/></div>
    <section id="spiral-contact" className={styles.contact}><span className={styles.eyebrow}>THE NEXT CHAPTER STARTS WITH A CONVERSATION.</span><h2>Let’s make<br/><em>something matter.</em></h2><div className={styles.actions}>{content.trainer_contact_email&&<a href={`mailto:${encodeURIComponent(content.trainer_contact_email)}`}>Email me ↗</a>}{content.links.map((link,index)=>safeHref(link.url)&&<a key={index} href={safeHref(link.url)} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}{resumeHref&&<a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}</div><div className={styles.signoff}><span>{content.name}</span><a href="#spiral-top">BACK TO TOP ↑</a></div></section>
    <dialog className={styles.dialog} ref={dialog} aria-labelledby={titleId} onClose={()=>setSelected(null)}>{active&&<><div className={styles.dialogTop}><span>PROJECT / {String((selected??0)+1).padStart(2,"0")}</span><button type="button" autoFocus onClick={()=>dialog.current?.close()}>Close ×</button></div><h2 id={titleId}>{active.title}</h2><UserImage src={active.image} framing={active.image_framing} alt={`${active.title} preview`} className={styles.detailImage}/>{active.description&&<p className="portfolio-formatted-text">{active.description}</p>}{safeHref(active.url)&&<a href={safeHref(active.url)} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}</>}</dialog>
  </main>;
}

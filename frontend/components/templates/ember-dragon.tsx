"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { initials, paragraphs, safeHref, safeImage, type PortfolioContent, type PortfolioProject } from "@/lib/portfolio";
import { UserImage } from "./user-image";
import styles from "./ember-dragon.module.css";
import { EmberDragonScene } from "./ember-dragon-scene";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;
const mod = (n: number, length: number) => ((n % length) + length) % length;


function Opening({ name, replay, auto, motion }: { name: string; replay: number; auto: boolean; motion: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const played = useRef(false), lastReplay = useRef(0);
  const title = useId();
  const exit = useRef<() => void>(() => {});
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const requested = lastReplay.current !== replay; lastReplay.current = replay;
    if ((!auto || played.current) && !requested) return;
    played.current = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if ((reduce.matches || !motion) && !requested) return;
    node.showModal();
    let closing = false;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    const animations: Animation[] = [];
    const finish = () => {
      clearTimeout(autoTimer); clearTimeout(exitTimer);
      if (node.open) node.close();
      animations.forEach(animation => animation.cancel());
      delete node.dataset.exiting;
    };
    const close = () => {
      if (closing || !node.open) return;
      closing = true; clearTimeout(autoTimer);
      if (reduce.matches || !motion) { finish(); return; }
      const root = node.closest("main");
      const hero = root?.querySelector<HTMLElement>("#ember-top");
      const targetArt = hero?.querySelector<HTMLElement>(`.${styles.heroArt} > .${styles.dragonArt}`);
      const art = node.querySelector<HTMLElement>(`.${styles.dragonArt}`);
      const nameGroup = node.querySelector<HTMLElement>(`.${styles.openingName}`);
      // Freeze the current entrance pose, including an early Skip, before moving into the hero.
      nameGroup?.getAnimations().forEach(animation => { animation.commitStyles(); animation.cancel(); });
      const animate = (element: Element, frames: Keyframe[], duration = 900) => {
        const animation = element.animate(frames, { duration, easing: "cubic-bezier(.22,.68,.2,1)", fill: "forwards" });
        animations.push(animation); return animation;
      };
      node.dataset.exiting = "true";
      if (art && targetArt) {
        const from = art.getBoundingClientRect(), to = targetArt.getBoundingClientRect();
        // A replay can be launched down the page; dissolve in place instead of flying offscreen.
        if (to.bottom > 0 && to.top < innerHeight && from.width && from.height) {
          art.style.transformOrigin = "top left";
          animate(art, [{ transform: "none", opacity: .7 }, { transform: `translate(${to.left-from.left}px,${to.top-from.top}px) scale(${to.width/from.width},${to.height/from.height})`, opacity: 1 }]);
          const heading = node.querySelector<HTMLElement>("h2"), targetName = hero?.querySelector<HTMLElement>("h1");
          if (heading && targetName) {
            const start = heading.getBoundingClientRect(), end = targetName.getBoundingClientRect();
            const scale = parseFloat(getComputedStyle(targetName).fontSize)/parseFloat(getComputedStyle(heading).fontSize);
            heading.style.transformOrigin = "top left";
            animate(heading, [{ transform: "none" }, { transform: `translate(${end.left-start.left}px,${end.top-start.top}px) scale(${scale})` }]);
          }
        }
      }
      node.querySelectorAll(`.${styles.openingTop}, .${styles.enter}, .${styles.openingName} p, .${styles.openingName} > span`).forEach(element => animate(element, [{ opacity: 1 }, { opacity: 0 }], 250));
      animate(node, [{ backgroundColor: getComputedStyle(node).backgroundColor }, { backgroundColor: "transparent" }]);
      const dissolve = animate(node, [{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }]);
      void dissolve.finished.then(finish, () => {});
      exitTimer = setTimeout(finish, 1100);
    };
    exit.current = close;
    const autoTimer = setTimeout(close, reduce.matches || !motion ? 1800 : 3900);
    const onReduce = () => { if (reduce.matches) finish(); };
    reduce.addEventListener("change", onReduce);
    return () => { exit.current = () => {}; reduce.removeEventListener("change", onReduce); finish(); };

  }, [auto, replay, motion]);
  return <dialog ref={dialog} className={styles.opening} aria-labelledby={title} onCancel={event => { event.preventDefault(); exit.current(); }}>
    <div key={replay} className={styles.openingStage}>
      <div className={styles.openingTop}><span>EMBER DRAGON / THE AWAKENING</span><button type="button" autoFocus onClick={() => exit.current()}>Skip intro ↗</button></div>
      <EmberDragonScene firing motion={motion} />
      <div className={styles.openingName}><p>FROM A SPARK, SOMETHING EXTRAORDINARY.</p><h2 id={title}>{name}</h2><span>WELCOME TO MY WORLD.</span></div>
      <button className={styles.enter} type="button" onClick={() => exit.current()}>Enter portfolio ↓</button>
    </div>
  </dialog>;
}

function ProjectPanel({ project, index, onOpen, interactive }: { project: PortfolioProject; index: number; onOpen: () => void; interactive: boolean }) {
  const href = safeHref(project.url);
  return <article className={`${styles.panel} ${styles.projectPanel}`}>
    <div className={styles.projectImage}>{safeImage(project.image) ? <UserImage src={project.image} framing={project.image_framing} alt={`${project.title} preview`} className={styles.cover} /> : <div className={styles.imagePlaceholder} aria-hidden="true"><span>✧</span><b>{String(index + 1).padStart(2, "0")}</b></div>}<span className={styles.imageLabel}>PROJECT / {String(index + 1).padStart(2, "0")}</span></div>
    <div className={styles.projectBody}><h3>{project.title}</h3>{project.description && <p className="portfolio-formatted-text">{project.description}</p>}<div className={styles.projectActions}>{href && <a href={href} target="_blank" rel="noopener noreferrer">Open project ↗</a>}{interactive && <button type="button" onClick={onOpen}>Expand case study ＋</button>}</div></div>
  </article>;
}

export function EmberDragon({ content, resumeHref, portfolioKey }: { content: PortfolioContent; resumeHref?: string; portfolioKey?: string }) {
  const enhanced = useSyncExternalStore(subscribe, client, server);
  const [motion, setMotion] = useState(true), [replay, setReplay] = useState(0), [fire, setFire] = useState(false);
  const [view, setView] = useState<"orbit" | "grid">("orbit");
  const [angle, setAngle] = useState(0), [selected, setSelected] = useState<number | null>(null), [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; start: number; moved: boolean; target: number | null } | null>(null);
  const liveAngle = useRef(0);
  const fireTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const detailId = useId();
  const orbitProjects = content.projects.slice(0, 8), count = orbitProjects.length, step = count ? 360 / count : 360;
  const active = count ? mod(Math.round(-angle / step), count) : 0;
  const activeProject = selected !== null ? content.projects[selected] : undefined;
  const about = paragraphs(content.bio), email = content.trainer_contact_email;
  useEffect(() => () => clearTimeout(fireTimer.current), []);
  useEffect(() => { if (activeProject && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [activeProject]);
  function rotate(next: number) {
    if (!count) return;
    const index = mod(next, count), base = -index * step;
    const value = base + Math.round((liveAngle.current - base) / 360) * 360;
    liveAngle.current = value; setAngle(value);
  }
  function ignite() {
    if (fire) return;
    setFire(true); fireTimer.current = setTimeout(() => setFire(false), 2100);
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (count < 2 || event.button !== 0 || !event.isPrimary) return;
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-project-index]") : null;
    drag.current = { id: event.pointerId, x: event.clientX, start: liveAngle.current, moved: false, target: target ? Number(target.dataset.projectIndex) : null };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const delta = event.clientX - state.x;
    if (Math.abs(delta) > 6) { state.moved = true; setDragging(true); }
    if (state.moved) { const value = state.start + delta * .4; liveAngle.current = value; setAngle(value); }
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>, canceled = false) {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null; setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!canceled && !state.moved && state.target !== null) setSelected(state.target);
    else if (count) rotate(Math.round(-liveAngle.current / step));
  }
  return <main className={styles.root} data-motion={motion ? "on" : "off"} data-enhanced={enhanced || undefined}>
    <Opening name={content.name} replay={replay} auto={!!portfolioKey} motion={motion} />
    <div className={styles.atmosphere} aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} style={{ "--i": i, left: `${(i * 37 + 9) % 100}%`, top: `${(i * 29 + 5) % 100}%` } as CSSProperties} />)}<span className={styles.lantern}/><span className={styles.lanternTwo}/></div>
    <header className={styles.nav}><a href="#ember-top" className={styles.brand}><span aria-hidden="true">✳</span> EMBER<span className={styles.brandDivider}>/</span>DRAGON</a><nav aria-label="Portfolio navigation"><a href="#ember-projects">Projects</a><a href="#ember-about">About</a><a href="#ember-contact">Contact ↗</a></nav><div className={styles.tools}><button type="button" disabled={!enhanced} onClick={() => setReplay(n => n + 1)}>Replay intro</button><button type="button" disabled={!enhanced} aria-pressed={!motion} onClick={() => setMotion(value => !value)}>{motion ? "Pause motion" : "Resume motion"}</button></div></header>
    <section className={styles.hero} id="ember-top" aria-labelledby="ember-name">
      <div className={styles.heroArt} aria-hidden="true"><EmberDragonScene firing={fire} motion={motion}/><span className={styles.heroHalo}/></div>
      <div className={styles.heroCopy}><p className={styles.eyebrow}><span/> A PERSONAL WORLD, BROUGHT TO LIGHT.</p><h1 id="ember-name">{content.name}</h1><p className={styles.headline}>{content.headline || "Ideas with a spark. Work with a soul."}</p><div className={styles.actions}><a className={styles.primary} href="#ember-projects">Explore my work <span aria-hidden="true">↗</span></a>{resumeHref && <a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}{email && <a href={`mailto:${encodeURIComponent(email)}`}>Email me ↗</a>}</div><button className={styles.breathe} type="button" disabled={!enhanced || fire} onClick={ignite}>{fire ? "Embers alight" : "Awaken the flame"} <span aria-hidden="true">✧</span></button></div>
      <div className={`${styles.panel} ${styles.profileHud}`}><span className={styles.eyebrow}>IDENTITY / PERSONAL ARCHIVE</span><div className={styles.profileIdentity}>{safeImage(content.avatar) ? <UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.avatar}/> : <span className={styles.initials}>{initials(content.name)}</span>}<div><strong>{content.name}</strong><span>{content.headline || "Explore my portfolio"}</span></div></div><div className={styles.hudCounts}><span><b>{String(content.projects.length).padStart(2, "0")}</b> Projects</span><span><b>{String(content.experience?.length ?? 0).padStart(2, "0")}</b> Roles</span><span><b>{String(content.credentials?.length ?? 0).padStart(2, "0")}</b> Credentials</span></div></div>
      <div className={`${styles.panel} ${styles.signalHud}`} aria-hidden="true"><span className={styles.eyebrow}>THE DRAGON’S PEARL</span><div className={styles.signalOrb}/><span>AN IDEA, WAITING TO IGNITE.</span></div>
      <div className={styles.heroBottom}><span>ILLUMINATE THE WORK.</span><a href="#ember-projects">ENTER THE ARCHIVE ↓</a></div>
    </section>
    <section className={styles.section} id="ember-projects" aria-labelledby="ember-project-title">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>01 / THE PROJECT CONSTELLATION</p><h2 id="ember-project-title">Every idea.<br/><em>Its own world.</em></h2></div><div className={styles.viewControls} role="group" aria-label="Project view"><button type="button" aria-pressed={view === "orbit"} disabled={!enhanced} onClick={() => setView("orbit")}>Orbit</button><button type="button" aria-pressed={view === "grid"} disabled={!enhanced} onClick={() => setView("grid")}>Grid</button></div></div>
      <div className={styles.projectStage} data-view={view} data-dragging={dragging || undefined}>
        {!!count && <><div className={styles.orbitScene} tabIndex={enhanced ? 0 : -1} role="region" aria-label="360-degree project carousel" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={event => pointerEnd(event)} onPointerCancel={event => pointerEnd(event, true)} onLostPointerCapture={event => pointerEnd(event, true)} onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); rotate(active + (event.key === "ArrowRight" ? 1 : -1)); event.currentTarget.focus(); } }}>
          <div className={styles.pearl} aria-hidden="true"/><div className={styles.orbitPath} aria-hidden="true"/>
          <div className={styles.ring} style={{ transform: `rotateY(${angle}deg)` }}>{orbitProjects.map((project, index) => <div className={`${styles.orbitCard} ${styles.panel}`} key={index} role="group" aria-hidden={active !== index} style={{ transform: `rotateY(${index * step}deg) translateZ(${count > 1 ? Math.max(270, count * 50) : 0}px) rotateY(${-index * step - angle}deg)` }}>
            <button type="button" data-project-index={index} tabIndex={active === index ? 0 : -1} aria-label={`Open case study: ${project.title}`} onClick={event => { if (event.detail === 0 || count === 1) setSelected(index); }}>
              <span className={styles.eyebrow}>WORLD / {String(index + 1).padStart(2, "0")}</span>{safeImage(project.image) ? <UserImage src={project.image} framing={project.image_framing} alt="" className={styles.orbitImage}/> : <span className={styles.orbitGlyph} aria-hidden="true">✧</span>}<strong>{project.title}</strong><span className={styles.orbitInspect}>Open case study ↗</span>
            </button></div>)}</div>
        </div><div className={styles.orbitControls}><button type="button" disabled={!enhanced || count < 2} aria-label="Previous project" onClick={() => rotate(active - 1)}>←</button><p role="status">{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")} <span>{orbitProjects[active]?.title}</span></p><button type="button" disabled={!enhanced || count < 2} aria-label="Next project" onClick={() => rotate(active + 1)}>→</button></div><p className={styles.orbitHint}>Drag to orbit. Use arrow keys, or switch to Grid to explore at your own pace.{content.projects.length > count && ` Showing the first ${count} of ${content.projects.length}; Grid includes every project.`}</p></>}
        <div className={styles.mobileRail} aria-label="Swipeable projects">{content.projects.map((project, index) => <button type="button" key={index} className={styles.panel} onClick={() => setSelected(index)}><span className={styles.eyebrow}>PROJECT / {String(index + 1).padStart(2, "0")}</span>{safeImage(project.image) ? <UserImage src={project.image} framing={project.image_framing} alt="" className={styles.orbitImage}/> : <span className={styles.orbitGlyph} aria-hidden="true">✧</span>}<strong>{project.title}</strong><span>Open case study ↗</span></button>)}</div>
        <p className={styles.reducedHint}>A flat project view is shown with reduced motion enabled.</p>
        <div className={styles.projectGrid}>{content.projects.map((project, index) => <ProjectPanel key={index} project={project} index={index} interactive={enhanced} onOpen={() => setSelected(index)}/>)}</div>
        {!content.projects.length && <div className={`${styles.panel} ${styles.empty}`}>New worlds are taking shape. My next project will appear here.</div>}
      </div>
    </section>
    <section className={`${styles.section} ${styles.about}`} id="ember-about" aria-labelledby="ember-about-title"><div><p className={styles.eyebrow}>02 / BEHIND THE FLAME</p><h2 id="ember-about-title">A person.<br/><em>A point of view.</em></h2></div><div className={`${styles.panel} ${styles.biography}`}>{safeImage(content.avatar) && <UserImage src={content.avatar} framing={content.avatar_framing} alt={`Portrait of ${content.name}`} className={styles.aboutPortrait}/>}<h3>{content.name}</h3>{about.map((text, index) => <p key={index} className="portfolio-formatted-text">{text}</p>)}{!about.length && content.headline && <p>{content.headline}</p>}{resumeHref && <a className={styles.textLink} href={resumeHref} download="resume.pdf">Download résumé ↗</a>}</div></section>
    {!!content.experience?.length && <section className={styles.section} aria-labelledby="ember-career-title"><p className={styles.eyebrow}>03 / THE PATH TAKEN</p><h2 id="ember-career-title">Built over time.<br/><em>Carried forward.</em></h2><ol className={styles.timeline}>{content.experience.map((job, index) => <li key={index}><span className={styles.timelineNode} aria-hidden="true">✧</span><span className={styles.dates}>{job.dates}</span><div className={styles.panel}><h3>{job.role}</h3><p className={styles.company}>{[job.company, job.location].filter(Boolean).join(" · ")}</p>{job.description && <p className="portfolio-formatted-text">{job.description}</p>}</div></li>)}</ol></section>}
    {!!content.credentials?.length && <section className={styles.section} aria-labelledby="ember-credential-title"><p className={styles.eyebrow}>04 / EARNED ALONG THE WAY</p><h2 id="ember-credential-title">Marks of<br/><em>dedication.</em></h2><div className={styles.credentials}>{content.credentials.map((credential, index) => { const href = safeHref(credential.url); return <article className={styles.panel} key={index}><span aria-hidden="true">✳</span><h3>{credential.title}</h3><p>{[credential.issuer, credential.date].filter(Boolean).join(" · ")}</p>{href && <a href={href} target="_blank" rel="noopener noreferrer">View credential ↗</a>}</article>; })}</div></section>}
    <section className={`${styles.section} ${styles.contact}`} id="ember-contact" aria-labelledby="ember-contact-title"><p className={styles.eyebrow}>05 / A NEW BEGINNING</p><h2 id="ember-contact-title">Let’s make<br/><em>something glow.</em></h2><div className={styles.actions}>{email && <a className={styles.primary} href={`mailto:${encodeURIComponent(email)}`}>Start a conversation ↗</a>}{content.links.map((link, index) => { const href = safeHref(link.url); return href && <a key={index} href={href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>; })}{resumeHref && <a href={resumeHref} download="resume.pdf">Download résumé ↓</a>}</div><div className={styles.signoff}><span>{content.name}</span><a href="#ember-top">BACK TO THE LIGHT ↑</a></div></section>
    <dialog ref={dialog} className={styles.caseDialog} aria-labelledby={detailId} onClose={() => setSelected(null)}>{activeProject && <><div className={styles.caseTop}><span className={styles.eyebrow}>PROJECT ARCHIVE / {String((selected ?? 0) + 1).padStart(2, "0")}</span><button type="button" onClick={() => dialog.current?.close()} autoFocus>Close case study ×</button></div><h2 id={detailId}>{activeProject.title}</h2><UserImage src={activeProject.image} framing={activeProject.image_framing} alt={`${activeProject.title} preview`} className={styles.caseImage}/>{activeProject.description && <p className="portfolio-formatted-text">{activeProject.description}</p>}{safeHref(activeProject.url) && <a className={styles.primary} href={safeHref(activeProject.url)} target="_blank" rel="noopener noreferrer">Open project ↗</a>}</>}</dialog>
  </main>;
}

"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./arsenal.module.css";

/** Original side-view illustration: no external weapon models, photos, or video assets. */
function Revolver() {
  const id = useId().replaceAll(":", "");
  return <svg viewBox="0 0 720 310" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-steel`} x1="300" y1="50" x2="300" y2="210" gradientUnits="userSpaceOnUse"><stop stopColor="var(--ink)" stopOpacity=".65"/><stop offset=".23" stopColor="var(--metal)"/><stop offset=".55" stopColor="var(--metal-dark)"/><stop offset=".8" stopColor="var(--metal)"/><stop offset="1" stopColor="var(--metal-dark)"/></linearGradient>
      <linearGradient id={`${id}-grip`} x1="170" y1="180" x2="260" y2="280" gradientUnits="userSpaceOnUse"><stop stopColor="var(--accent)" stopOpacity=".7"/><stop offset="1" stopColor="var(--metal-dark)"/></linearGradient>
    </defs>
    <g stroke="var(--metal)" strokeWidth="3" strokeLinejoin="round">
      <path d="M210 90H317L347 103H651V141H352L320 172H248L225 189L203 266Q191 286 162 283L132 278Q121 275 127 260L171 160L188 126Z" fill={`url(#${id}-steel)`}/>
      <path d="M190 174L230 186L207 266Q195 280 171 274L140 269L182 179Z" fill={`url(#${id}-grip)`}/>
      <path d="M350 114H650M351 135H649" stroke="var(--ink)" strokeOpacity=".32" strokeWidth="2"/>
      <path d="M620 103V91H638V103M343 141V153H617V141" fill="var(--metal-dark)"/>
      <path d="M191 113L177 87L181 76L201 97M230 93L224 71L233 65L249 91" fill="var(--metal)"/>
      <rect x="231" y="91" width="94" height="77" rx="15" fill={`url(#${id}-steel)`}/>
      <path d="M248 106V151M267 102V155M287 102V155M307 106V151" stroke="var(--page)" strokeOpacity=".7" strokeWidth="6"/>
      <path d="M235 177H293Q315 183 301 210Q289 226 244 216L229 202M261 178L253 197L269 199" fill="none" strokeWidth="7"/>
      <path d="M224 182L182 270M157 252L205 199M151 265L202 211M163 236L209 193" stroke="var(--page)" strokeOpacity=".3" strokeWidth="2"/>
      <circle cx="204" cy="147" r="7" fill="var(--page)"/><circle cx="182" cy="247" r="5" fill="var(--metal)"/>
      <path d="M656 108V137" stroke="var(--page)" strokeWidth="8"/>
      <path d="M353 127H609" stroke="var(--accent)" strokeOpacity=".8" strokeWidth="2"/>
      <path d="M202 115L213 127L208 141L194 136Z" stroke="var(--accent)" strokeWidth="1"/>
    </g>
  </svg>;
}

export function ArsenalIntro({ name, auto, replay, motion }: { name: string; auto: boolean; replay: number; motion: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const played = useRef(false);
  const previousReplay = useRef(0);
  const focusBefore = useRef<HTMLElement | null>(null);
  const title = useId();
  useEffect(() => {
    const opening = dialog.current;
    if (!opening) return;
    const requested = replay !== previousReplay.current;
    previousReplay.current = replay;
    if ((!auto || played.current) && !requested) return;
    played.current = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if ((reduce.matches || !motion) && !requested) return;
    focusBefore.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    opening.showModal();
    const close = () => { if (opening.open) opening.close(); };
    const timer = setTimeout(close, reduce.matches || !motion ? 2000 : 3900);
    const onPreference = () => { if (reduce.matches) close(); };
    reduce.addEventListener("change", onPreference);
    return () => { clearTimeout(timer); reduce.removeEventListener("change", onPreference); close(); };
  }, [auto, replay, motion]);
  return <dialog ref={dialog} className={styles.intro} aria-labelledby={title} aria-describedby={`${title}-description`}
    onClose={() => { if (focusBefore.current?.isConnected) focusBefore.current.focus({ preventScroll: true }); }}>
    <div key={replay} className={styles.introStage} data-intro-stage>
      <div className={styles.introTop}><span>ARSENAL / OPENING SEQUENCE</span><button type="button" autoFocus onClick={()=>dialog.current?.close()}>Skip intro ↗</button></div>
      <div className={styles.introTarget} aria-hidden="true"><i/><i/><span>⌖</span></div>
      <div className={styles.introGunLeft}><Revolver/></div>
      <div className={styles.introGunRight}><Revolver/></div>
      <span className={styles.introBeamLeft} aria-hidden="true"/><span className={styles.introBeamRight} aria-hidden="true"/>
      <span className={styles.introImpact} aria-hidden="true"/>
      <div className={styles.introName}>
        <p id={`${title}-description`}>QUICK DRAW. BIG IDEAS.</p>
        <h2 id={title}>{name}</h2>
        <span>THE WORK SPEAKS NEXT.</span>
      </div>
      <div className={styles.introBottom}><span>SILENT BY DEFAULT / ALWAYS SKIPPABLE</span><button type="button" onClick={()=>dialog.current?.close()}>Enter portfolio ↓</button></div>
    </div>
  </dialog>;
}

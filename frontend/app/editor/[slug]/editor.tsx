"use client";

import Link from "next/link";
import { AuthLink } from "../../auth/auth-dialog";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { templateInfo } from "@/components/templates/meta";
import { ApiError, portfolios, profile } from "@/lib/api";
import { type PortfolioContent, type PortfolioDetail, type ProfileDetails } from "@/lib/portfolio";
import type { ResumeDetails } from "@/lib/resume";
import AssistButton from "./assist-button";
import ImageField from "./image-field";
import HostingSettings from "./hosting-settings";
import ResumeImport from "./resume-import";
import { useAccount } from "../../auth/use-account";
import BulletField from "../bullet-field";
import PortfolioFields from "./portfolio-fields";
import SectionHelp from "../section-help";
import {validPath} from "@/lib/element-colors";
import ColorEditor, { type ColorSelection } from "../color-editor";
import { templateColorCatalog } from "@/lib/template-color-catalog";
import { applyResumeDetails, fillUsingProfile, prepareProfile } from "@/lib/profile";
import styles from "../../studio.module.css";

type Load = "loading" | "ready" | "signedout" | "missing" | "error";
type Device = "desktop" | "tablet" | "mobile";
type Notice = { kind: "ok" | "error"; text: string } | null;

const DEVICE_WIDTH: Record<Device, string> = { desktop: "100%", tablet: "768px", mobile: "390px" };
// Set when subdomains are switched on (wildcard DNS), for example "portfolabs.com".
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

/** What the preview shows while typing: unfinished rows are simply left out. */
function forPreview(content: PortfolioContent): PortfolioContent {
  return {
    ...content,
    name: content.name.trim() || "Your name",
    projects: content.projects.filter((project) => project.title.trim()),
    experience: content.experience?.filter(({ role }) => role.trim()),
    credentials: content.credentials?.filter(({ title }) => title.trim()),
    links: content.links.filter((link) => link.label.trim() && link.url.trim()),
  };
}

export default function Editor({ slug }: { slug: string }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(()=>{
    const active=pathname===`/editor/${slug}`;
    if(active)document.body.setAttribute("data-editor-active","");
    else document.body.removeAttribute("data-editor-active");
    return()=>document.body.removeAttribute("data-editor-active");
  },[pathname,slug]);
  useEffect(()=>{
    const header=document.querySelector<HTMLElement>(".site-header");
    if(!header)return;
    const measure=()=>document.documentElement.style.setProperty("--studio-header-height",`${header.getBoundingClientRect().height}px`);
    measure();const observer=new ResizeObserver(measure);observer.observe(header);
    return()=>{observer.disconnect();document.documentElement.style.removeProperty("--studio-header-height");};
  },[]);
  const isAdmin = useAccount()?.is_admin === true;
  const [load, setLoad] = useState<Load>("loading");
  const [detail, setDetail] = useState<PortfolioDetail | null>(null);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [panelWidth,setPanelWidth]=useState(340);
  const [collapsed,setCollapsed]=useState(false);
  const [resizing,setResizing]=useState(false);
  useEffect(()=>{try{const width=Number(localStorage.getItem("editor-panel-width"));if(width>=260&&width<=520)setPanelWidth(width);}catch{}},[]);
  function resizePanel(width:number){const next=Math.round(Math.max(260,Math.min(520,window.innerWidth-454,width)));setPanelWidth(next);try{localStorage.setItem("editor-panel-width",String(next));}catch{}}
  const [panel, setPanel] = useState("design");
  const [sheet, setSheet] = useState(false);
  const [colorGeneration,setColorGeneration]=useState(0);
  const [autosaving, setAutosaving] = useState(false);
  const autosaveLock = useRef(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [frameReady, setFrameReady] = useState(false);
  const [selectColors, setSelectColors] = useState(false);
  const [colorSelection, setColorSelection] = useState<ColorSelection | null>(null);
  const [copied, setCopied] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [profileDetails, setProfileDetails] = useState<ProfileDetails>();
  const [useProfilePhoto, setUseProfilePhoto] = useState(false);
  const [newAddress, setNewAddress] = useState(slug);
  const frame = useRef<HTMLIFrameElement>(null);

  const adopt = useCallback((next: PortfolioDetail) => {
    setDetail(next);
    setContent(next.draft_content);
    setSaved(JSON.stringify(next.draft_content));
  }, []);

  useEffect(() => {
    let cancelled = false;
    portfolios.get(slug).then(
      (next) => { if (!cancelled) { adopt(next); setLoad("ready"); } },
      (error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) setLoad("signedout");
        else if (error instanceof ApiError && error.status === 404) setLoad("missing");
        else { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong." }); setLoad("error"); }
      },
    );
    return () => { cancelled = true; };
  }, [slug, adopt]);

  useEffect(() => {
    if (load !== "ready") return;
    let active = true;
    let initialProfile = true;
    function fetchProfile() {
      profile.get().then((result) => {
        if (!active) return;
        setProfileDetails(result);
        // Seed only the first load: later focus refreshes must not undo a removed photo.
        if (initialProfile && result.content.avatar) {
          setContent((current) => current?.template_id === "spiral-studio" && !current.avatar
            ? { ...current, avatar: result.content.avatar, avatar_framing: result.content.avatar_framing }
            : current);
        }
        initialProfile = false;
      }).catch(() => {});
    }
    fetchProfile();
    window.addEventListener("focus", fetchProfile);
    return () => { active = false; window.removeEventListener("focus", fetchProfile); };
  }, [load]);

  const dirty = content !== null && JSON.stringify(content) !== saved;
  useEffect(() => { setSelectColors(panel === "colors"); }, [panel]);
  useEffect(() => {
    if (!content || !detail || JSON.stringify(content) === saved || busy || conflict) return;
    const timer = setTimeout(async () => {
      if (autosaveLock.current) return;
      const prepared = prepareProfile(content);
      if (prepared.error) return;
      const addresses = [...prepared.value.links.map(link=>link.url), ...prepared.value.projects.map(project=>project.url).filter(Boolean), ...(prepared.value.alternate_portfolios??[]).map(link=>link.url)];
      if (addresses.some(address=>{try{const url=new URL(address!);return !["http:","https:"].includes(url.protocol);}catch{return true;}})) return;
      if ((prepared.value.alternate_portfolios??[]).some(link=>!link.label.trim()||!link.url.trim())) return;
      autosaveLock.current = true; setAutosaving(true);
      try {
        const next = await portfolios.save(slug, prepared.value, detail.revision);
        setDetail(next); setSaved(JSON.stringify(next.draft_content));
        setContent(current => JSON.stringify(current) === JSON.stringify(content) ? next.draft_content : current);
      } catch (error) { setConflict(true); setNotice({kind:"error",text:error instanceof Error ? error.message : "Draft could not be saved. Please retry manually."}); }
      finally { autosaveLock.current = false; setAutosaving(false); }
    }, 1400);
    return () => clearTimeout(timer);
  }, [content, detail, saved, busy, conflict, slug]);


  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // The preview is a separate page in an iframe, so it gets real device widths.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "preview-ready") {
        setFrameReady(true);
      }
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "portfolio-color-selected") {
        const { template, keys, label, options } = event.data;
        if (typeof template === "string" && Array.isArray(keys) && typeof label === "string") {
          setColorSelection({ keys: keys.filter((key): key is string => typeof key === "string" && (templateColorCatalog[template] ?? []).includes(key)), label: label.slice(0, 100), options: Array.isArray(options)?options.filter((item):item is {kind:string;key:string;label:string;color:string;path:number[];tags:string[];property:"color"|"background-color"|"border-color"}=>Boolean(item)&&["Text","Background","Border"].includes(item.kind)&&typeof item.key==="string"&&validPath(item.path)&&Array.isArray(item.tags)&&item.tags.length===item.path.length&&item.tags.every((tag:unknown)=>typeof tag==="string"&&/^[a-z][a-z0-9-]{0,30}$/.test(tag))&&["color","background-color","border-color"].includes(item.property)&&typeof item.label==="string"&&typeof item.color==="string").map(item=>({...item,label:item.label.slice(0,80)})):undefined });
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!frameReady || !content) return;
    frame.current?.contentWindow?.postMessage({ type: "portfolio-preview", content: forPreview(content), selectColors:selectColors&&content.template_id!=="neon-boulevard" }, window.location.origin);
  }, [content, frameReady, load, selectColors]);

  function update(patch: Partial<PortfolioContent>) {
    setContent((current) => (current ? { ...current, ...patch } : current));
    setNotice(null);
  }

  function applyResume(details: ResumeDetails) {
    setContent((current) => current ? applyResumeDetails(current, details) : current);
    setNotice({ kind: "ok", text: "Résumé suggestions applied to your draft. Review the fields and save when ready." });
  }

  function fillFromProfile() {
    if (!profileDetails) return;
    setContent((current) => current ? fillUsingProfile(current, profileDetails.content, useProfilePhoto) : current);
    setNotice({ kind: "ok", text: "Profile details added to the draft. Review them before saving." });
  }

  async function discardDraft() {
    if (!detail || busy || autosaving || autosaveLock.current) return;
    const restoreLive=Boolean(detail.published_content);
    if (!window.confirm(restoreLive ? "Discard all unpublished changes, including autosaved edits, and restore the live version? Your live website will stay unchanged." : "Discard your unsaved edits and return to the last saved draft?")) return;
    setBusy("reset");setNotice(null);
    try {
      const latest=await portfolios.get(slug);
      if(latest.revision!==detail.revision){setConflict(true);throw new Error("This draft changed elsewhere. Load the latest version before discarding changes.");}
      if(restoreLive&&!latest.published_content)throw new Error("This portfolio is no longer live. Load the latest version before resetting.");
      const next=restoreLive && latest.published_content ? await portfolios.save(slug, latest.published_content, latest.revision) : latest;
      adopt(next);setColorSelection(null);setColorGeneration(value=>value+1);setConflict(false);
      setNotice({kind:"ok",text:restoreLive?"Draft reset to the live version. Your live website is unchanged.":"Unsaved edits discarded."});
    }catch(error){setNotice({kind:"error",text:error instanceof Error?error.message:"Could not reset the draft."});}
    finally{setBusy("");}
  }

  async function saveDraft(): Promise<PortfolioDetail | null> {
    if (!content || !detail) return null;
    const { value, error } = prepareProfile(content);
    if (error) { setNotice({ kind: "error", text: error }); return null; }
    if (value.alternate_portfolios) {
      const links = value.alternate_portfolios.map(link => ({ label: link.label.trim(), url: link.url.trim() })).filter(link => link.label || link.url);
      if (links.some(link => !link.label || !link.url)) { setNotice({ kind: "error", text: "Each other portfolio link needs both link text and a web address." }); return null; }
      value.alternate_portfolios = links;
    }
    if (!value.name) { setNotice({ kind: "error", text: "Add your name first." }); return null; }
    const next = await portfolios.save(slug, value, detail.revision);
    adopt(next);
    return next;
  }

  async function run(action: "save" | "publish" | "unpublish") {
    setBusy(action);
    setNotice(null);
    try {
      if (action === "unpublish") {
        adopt(await portfolios.unpublish(slug));
        setNotice({ kind: "ok", text: "Your portfolio is no longer public." });
      } else {
        const draft = await saveDraft();
        if (!draft) return;
        if (action === "publish") {
          adopt(await portfolios.publish(slug));
          setNotice({ kind: "ok", text: "Published. Your changes are live." });
        } else {
          setNotice({ kind: "ok", text: "Draft saved." });
        }
      }
    } catch (error) {
      setConflict(error instanceof ApiError && error.status === 409 && /another tab/i.test(error.message));
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong." });
    } finally {
      setBusy("");
    }
  }

  /** Someone saved this portfolio elsewhere. Drop this tab's unsaved edits and load the newest version. */
  async function loadLatest() {
    try {
      adopt(await portfolios.get(slug));
      setConflict(false);
      setNotice({ kind: "ok", text: "Loaded the latest version." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong." });
    }
  }

  async function changeAddress() {
    setBusy("rename");
    setNotice(null);
    try {
      const next = await portfolios.rename(slug, newAddress.trim());
      router.replace(`/editor/${next.slug}`);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong." });
      setBusy("");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/p/${slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({ kind: "error", text: "Couldn’t copy. Select the link and copy it manually." });
    }
  }

  if (load === "loading") return <main className={`page-width ${styles.page}`}><p role="status">Loading your portfolio…</p></main>;
  if (load === "signedout") {
    return (
      <main className={`page-width ${styles.page}`}>
        <h1 className={styles.title}>Sign in to edit.</h1>
        <AuthLink className="primary-link" destination={`/editor/${slug}`}>Sign in</AuthLink>
      </main>
    );
  }
  if (load === "missing" || load === "error" || !content || !detail) {
    return (
      <main className={`page-width ${styles.page}`}>
        <h1 className={styles.title}>{load === "missing" ? "We can’t find that portfolio." : "Something went wrong."}</h1>
        {notice && <p className={styles.error} role="alert">{notice.text}</p>}
        <Link className="primary-link" href="/dashboard">Back to your portfolios</Link>
      </main>
    );
  }

  const live = detail.published;
  const statusText = !live ? "Draft — not public yet" : detail.has_unpublished_changes || dirty ? "Live, with changes not yet published" : "Live";

  return (
    <main className={styles.editor} data-tab={tab} data-workspace-panel={panel} data-sheet={sheet||undefined} data-collapsed={collapsed||undefined} data-resizing={resizing||undefined} style={{"--editor-panel-width":`${panelWidth}px`} as CSSProperties}>
      <div className={styles.toolbar}>
        <div>
          <Link href="/dashboard" className={styles.back}><span aria-hidden="true">←</span> All portfolios</Link>
          <p className={styles.status}>
            <span className={`${styles.dot} ${live ? styles.dotLive : ""}`} aria-hidden="true" />
            {autosaving ? "Saving…" : !dirty ? "Draft saved · " + statusText : statusText}{dirty ? " · unsaved edits" : ""}
          </p>
        </div>
          <div className={styles.previewBar}>
            <span>Live preview</span>
            <div role="group" aria-label="Preview size">
              {(["desktop", "tablet", "mobile"] as const).map((size) => (
                <button key={size} type="button" aria-pressed={device === size} onClick={() => setDevice(size)}>
                  {size[0].toUpperCase() + size.slice(1)}
                </button>
              ))}
            </div>
          </div>
        <div className={styles.actions}>

          {live && (
            <>
<details className={styles.toolbarMenu}><summary aria-label="More actions">•••</summary><div><button type="button" onClick={event=>{void copyLink();event.currentTarget.closest("details")?.removeAttribute("open");}}>{copied ? "Copied!" : "Copy link"}</button><button type="button" disabled={busy!==""||autosaving||(!dirty&&!detail.has_unpublished_changes)} onClick={event=>{event.currentTarget.closest("details")?.removeAttribute("open");void discardDraft();}}>Discard draft changes</button></div></details>
              <Link href={`/p/${slug}`} target="_blank" className={styles.secondary}>View live</Link>
            </>
          )}
          <button type="button" className={styles.secondary} data-manual-save disabled={autosaving || !dirty || busy !== ""} onClick={() => run("save")}>
            {busy === "save" ? "Saving…" : "Save draft"}
          </button>
          <button type="button" className={styles.primary} disabled={autosaving || busy !== "" || (live && !dirty && !detail.has_unpublished_changes)} onClick={() => run("publish")}>
            {busy === "publish" ? "Publishing…" : live ? "Publish changes" : "Publish"}
          </button>
        </div>
      </div>

      {notice && (
        <p className={notice.kind === "ok" ? styles.success : styles.error} role={notice.kind === "ok" ? "status" : "alert"}>
          {notice.text}
          {conflict && <> <button type="button" className={styles.linkButton} onClick={loadLatest}>Load the latest version</button></>}
        </p>
      )}

      <div className={styles.tabs} role="tablist" aria-label="Editor view">
        <button type="button" role="tab" aria-selected={tab === "edit"} onClick={() => setTab("edit")}>Edit</button>
        <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>Preview</button>
      </div>

      <nav className={styles.workspaceRail} aria-label="Editor panels">{["design","colors","content","settings"].map(item=><button type="button" key={item} aria-pressed={panel===item} onClick={()=>{setPanel(item);setSheet(true);setCollapsed(false);}}>{item[0].toUpperCase()+item.slice(1)}</button>)}</nav>
      <button type="button" className={styles.closeSheet} onClick={()=>setSheet(false)}>Close settings</button>
      <div className={styles.split}>
        <div className={styles.panelHeader}><span>{panel[0].toUpperCase()+panel.slice(1)}</span>          <button type="button" className={`${styles.secondary} ${styles.panelToggle}`} aria-expanded={!collapsed} aria-label={collapsed?"Show panel":"Hide panel"} title={collapsed?"Show settings panel":"Hide settings panel"} onClick={()=>setCollapsed(value=>!value)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path d={collapsed?"m13 9 3 3-3 3":"m16 9-3 3 3 3"}/></svg></button></div>
        <form className={styles.form} onSubmit={(event) => { event.preventDefault(); run("save"); }}>
          {(panel==="design"||panel==="content"||panel==="settings")&&<SectionHelp section={panel}/>}
          <nav className={styles.sectionNav} aria-label="Jump to a section">
            {[["design", "Design"], ["colors", "Colors"], ["about", "About you"], ["projects", "Projects"], ["experience", "Experience"], ["credentials", "Credentials"], ["links", "Links"], ["visibility", "Publish settings"], ["hosting", "Hosting"]].filter(([id])=>content.template_id!=="neon-boulevard"||!["design","colors"].includes(id)).map(([id, label]) => (
              <a key={id} href={`#sec-${id}`}>{label}</a>
            ))}
            {content.template_id === "trainer-journal" && <a href="#sec-other-portfolios">Other portfolios</a>}
          </nav>
          {content.template_id === "neon-boulevard" && ["design","colors"].includes(panel) && <p>This personal template uses a fixed portrait and palette. Open Content to edit your portfolio.</p>}
          {profileDetails && (
            <section className={`${styles.group} ${styles.profileTools}`} >
              <h2>Start with your profile</h2>
              <p className={styles.hint}>Bring your saved bio, projects and experience into this draft.</p>
              {content.template_id!=="neon-boulevard" && profileDetails.content.avatar && (
                <label className={styles.profileCheck}><input type="checkbox" checked={useProfilePhoto}
                  onChange={(event) => setUseProfilePhoto(event.target.checked)} /> Use my profile photo</label>
              )}
              <div className={styles.actions}>
                <button type="button" className={styles.secondary} disabled={busy !== ""} onClick={fillFromProfile}>Fill using profile <span aria-hidden="true">↗</span></button>
                <Link className={styles.secondary} href="/profile" target="_blank" rel="noopener noreferrer">View profile</Link>
              </div>
            </section>
          )}
          <ResumeImport content={content} disabled={busy !== ""} onApply={applyResume} />
          {content.template_id!=="neon-boulevard" && <section id="sec-design" className={styles.group}>
            <h2>Design</h2>
            <div className={styles.templatePicker}>
              {templateInfo.filter((entry) => !entry.adminOnly || isAdmin).map((template) => (
                <label key={template.id} className={content.template_id === template.id ? styles.templateActive : undefined}>
                  <input type="radio" name="template" value={template.id} checked={content.template_id === template.id}
                    onChange={() => { update({ template_id: template.id }); setColorSelection(null); }} />
                  <span className={styles.swatches} aria-hidden="true">
                    {template.swatches.map((color) => <i key={color} style={{ background: color }} />)}
                  </span>
                  <strong>{template.name}</strong>
                </label>
              ))}
            </div>
          </section>}

          {content.template_id!=="neon-boulevard" && <ColorEditor key={`${content.template_id}-${colorGeneration}`} template={content.template_id} colors={content.colors} elementColors={content.element_colors} enabled={selectColors} selection={colorSelection} disabled={busy !== ""}
            onToggle={() => setSelectColors(value => !value)} onClearSelection={() => {setColorSelection(null);frame.current?.contentWindow?.postMessage({type:"portfolio-color-clear"},location.origin);}} onChange={(colors,element_colors) => update({ colors, ...(element_colors?{element_colors}:{}) })} />}
          <details id="sec-about" className={styles.group}>
            <summary>About you</summary>
            {content.template_id!=="neon-boulevard" && <ImageField label="Profile photo" kind="avatar" template={content.template_id} value={content.avatar}
              framing={content.avatar_framing} disabled={busy !== ""}
              onChange={(url, framing) => update({ avatar: url, avatar_framing: framing })} />}
            <label>Name
              <input required maxLength={120} value={content.name} onChange={(event) => update({ name: event.target.value })} />
            </label>
            <label>Headline
              <input maxLength={160} value={content.headline} placeholder="e.g. Product designer & front-end developer"
                onChange={(event) => update({ headline: event.target.value })} />
              <small>One line that says what you do. {content.headline.length}/160</small>
            </label>
            <AssistButton task="headline" text={content.headline} name={content.name}
              onAccept={(text) => update({ headline: text })} />
            <BulletField label="Bio" rows={7} value={content.bio}
              placeholder="Who are you, what do you care about, and what are you working towards?"
              onChange={(bio) => update({ bio })} />
            <small>{content.bio.length}/4000</small>
            <AssistButton task="bio" text={content.bio} name={content.name}
              onAccept={(text) => update({ bio: text })} />
          </details>

          {content.template_id === "trainer-journal" && <section className={styles.group} id="sec-other-portfolios">
            <h2>Other portfolios</h2><p className={styles.hint}>An optional section below your name at the top of your portfolio.</p>
            <label><input type="checkbox" disabled={busy !== ""} checked={content.alternate_portfolios_enabled ?? false} onChange={event=>update({alternate_portfolios_enabled:event.target.checked})}/> Show other portfolios section</label>
            {content.alternate_portfolios_enabled && <>
              <label>Section text<input maxLength={160} value={content.alternate_portfolios_heading ?? "Not your style? Try another portfolio."} disabled={busy !== ""} onChange={event=>update({alternate_portfolios_heading:event.target.value})}/></label>
              {(content.alternate_portfolios ?? []).map((link,index)=><fieldset key={index} className={styles.row} disabled={busy !== ""}><legend>Other portfolio {index+1}</legend>
                <label>Link text<input maxLength={120} placeholder="Spiral portfolio" value={link.label} onChange={event=>update({alternate_portfolios:(content.alternate_portfolios ?? []).map((item,at)=>at===index?{...item,label:event.target.value}:item)})}/></label>
                <label>Web address<input type="url" inputMode="url" placeholder="https://" value={link.url} onChange={event=>update({alternate_portfolios:(content.alternate_portfolios ?? []).map((item,at)=>at===index?{...item,url:event.target.value}:item)})}/></label>
                <button type="button" aria-label={`Remove other portfolio ${index+1}`} onClick={()=>update({alternate_portfolios:(content.alternate_portfolios ?? []).filter((_,at)=>at!==index)})}>Remove link</button>
              </fieldset>)}
              <button type="button" className={styles.secondary} disabled={busy !== ""||(content.alternate_portfolios?.length ?? 0)>=10} onClick={()=>update({alternate_portfolios:[...(content.alternate_portfolios ?? []),{label:"",url:""}]})}>Add portfolio link</button>
              <p className={styles.hint}>Switch the section off to hide it. Your links stay saved so you can add it back later.</p>
            </>}
          </section>}

          <PortfolioFields content={content} template={content.template_id} disabled={busy !== ""} update={update} />

          <section id="sec-visibility" className={styles.group}>
            <h2>Publish settings</h2>
            {content.template_id === "trainer-journal" && (
              <label>Playable character
                <select disabled={busy !== ""} value={content.trainer_character ?? "scout"}
                  onChange={(event) => update({ trainer_character: event.target.value as PortfolioContent["trainer_character"] })}>
                  <option value="scout">Scout · red cap</option>
                  <option value="ranger">Ranger · green hat</option>
                  <option value="researcher">Researcher · purple hair and lab coat</option>
                  <option value="navigator">Navigator · blue cap and yellow jacket</option>
                  <option value="all">All · let visitors choose</option>
                </select>
                <small>Choose a fixed character, or enable all four on your live website. Publish to apply changes.</small>
              </label>
            )}
            {["trainer-journal", "astral-nexus", "arsenal", "ember-dragon", "spiral-studio", "elastic-persona", "neon-boulevard"].includes(content.template_id) && (
              <label>Public contact email (optional)
                <input type="email" maxLength={254} disabled={busy !== ""} value={content.trainer_contact_email ?? ""}
                  onChange={(event) => update({ trainer_contact_email: event.target.value.trim() || null })} />
                <small>Only enter an address you want shown to visitors in the Contact hub.</small>
              </label>
            )}
            {profileDetails?.resume_id ? (
              <>
                <label className={styles.profileCheck}>
                  <input type="checkbox" disabled={busy !== ""} checked={content.resume_id === profileDetails.resume_id}
                    onChange={(event) => update({ resume_id: event.target.checked ? profileDetails.resume_id : null })} />
                  Let visitors download my résumé
                </label>
                <p className={styles.hint}>When you publish this change, anyone with this portfolio link can download your current PDF.</p>
              </>
            ) : <p className={styles.hint}>Upload a PDF in <Link className="account-text-link" href="/profile" target="_blank" rel="noopener noreferrer">your profile</Link> to offer a résumé download.</p>}
            <div className={styles.rename}>
              <label>Web address
                <span className={styles.addressField}>
                  <span aria-hidden="true">/p/</span>
                  <input value={newAddress} minLength={3} maxLength={64} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    title="Lowercase letters, numbers and single hyphens, at least 3 characters"
                    onChange={(event) => setNewAddress(event.target.value.toLowerCase())} />
                </span>
              </label>
              <button type="button" className={styles.secondary} onClick={changeAddress}
                disabled={busy !== "" || dirty || newAddress === slug || newAddress.length < 3}>
                {busy === "rename" ? "Changing…" : "Change address"}
              </button>
              <small>
                {dirty ? "Save your edits first. " : ""}Links you already shared keep working: the old address sends visitors to the new one for 30 days.
              </small>
            </div>
            <label className={styles.check}>
              <input type="checkbox" checked={content.search_visible === true}
                onChange={(event) => update({ search_visible: event.target.checked })} />
              <span>Let search engines like Google find this page
                <small>Off by default. Anyone with your link can still open it either way. Takes effect when you publish.</small>
              </span>
            </label>
            {live && (
              <>
                <p className={styles.hint}>
                  Your portfolio is public at <Link href={`/p/${slug}`} target="_blank">/p/{slug}</Link>
                  {ROOT_DOMAIN && <> and <a href={`https://${slug}.${ROOT_DOMAIN}`} target="_blank" rel="noopener noreferrer">{slug}.{ROOT_DOMAIN}</a></>}.
                </p>
                <button type="button" className={styles.danger} disabled={busy !== ""} onClick={() => run("unpublish")}>
                  {busy === "unpublish" ? "Working…" : "Take it offline"}
                </button>
              </>
            )}
          </section>
          <section id="sec-draft-controls" className={`${styles.group} ${styles.draftControls}`}>
            <span className={styles.controlEyebrow}>DRAFT HISTORY</span><h2>{live?"Back to your live version":"Discard unsaved edits"}</h2>
            <p>{live?"Remove all unpublished edits, including autosaved changes, and restore the version visitors see. Your live website stays unchanged.":"There is no live version yet. You can discard unsaved edits and return to your last saved draft."}</p>
            <button type="button" className={styles.danger} disabled={busy!==""||autosaving||(!dirty&&!detail.has_unpublished_changes)||(!live&&!dirty)} onClick={()=>void discardDraft()}>{busy==="reset"?"Restoring…":live?"Discard draft changes":"Discard unsaved changes"}</button>
          </section>
          <HostingSettings slug={slug} published={live} unpublished={dirty || detail.has_unpublished_changes}
            disabled={busy !== ""} publish={() => void run("publish")} />
        </form>

        <div className={styles.panelDivider} role="separator" tabIndex={0} aria-label="Resize settings panel" aria-orientation="vertical" aria-valuemin={260} aria-valuemax={520} aria-valuenow={panelWidth} onDoubleClick={()=>resizePanel(340)} onKeyDown={event=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){event.preventDefault();resizePanel(event.key==="Home"?260:event.key==="End"?520:panelWidth+(event.key==="ArrowLeft"?-20:20));}}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setResizing(true);}} onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))resizePanel(event.clientX-88);}} onPointerUp={event=>{event.currentTarget.releasePointerCapture(event.pointerId);setResizing(false);}} onLostPointerCapture={()=>setResizing(false)}><span/></div>
        <aside className={styles.preview} aria-label="Live preview">
          <div className={styles.previewStage}>
            <iframe ref={frame} title="Portfolio preview" src="/preview-frame" style={{ width: DEVICE_WIDTH[device] }} />
          </div>
        </aside>
      </div>
    </main>
  );
}

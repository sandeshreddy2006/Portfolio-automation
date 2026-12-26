"use client";

import { useEffect, useRef, useState } from "react";
import { templateColorCatalog, templateColorRoles } from "@/lib/template-color-catalog";
import type {ElementColors} from "@/lib/element-colors";
import { validHex, type TemplateColors } from "@/lib/template-colors";
import styles from "./color-editor.module.css";

export type ColorSelection = { keys: string[]; label: string; options?: {kind:string;key:string;label:string;color:string;path:number[];tags:string[];property:"color"|"background-color"|"border-color"}[] };
export default function ColorEditor({ template, colors = {}, elementColors = {}, enabled, selection, disabled, onToggle, onChange, onClearSelection }: {
  template: string; colors?: TemplateColors; elementColors?:ElementColors; enabled: boolean; selection: ColorSelection | null; disabled: boolean;
  onToggle: () => void; onChange: (colors: TemplateColors, elements?:ElementColors) => void; onClearSelection: () => void;
}) {
  const palette = colors[template] ?? {};
  const keys = templateColorCatalog[template] ?? [];
  const roles = templateColorRoles[template] ?? {};
  const [chosen, setChosen] = useState("");
  const help=useRef<HTMLDialogElement>(null);
  const [choice,setChoice]=useState<{selection:ColorSelection;key:string;kind:string}|null>(null);
  const [undo, setUndo] = useState<{colors:TemplateColors;elements:ElementColors}[]>([]);
  const [redo, setRedo] = useState<{colors:TemplateColors;elements:ElementColors}[]>([]);
  const transaction = useRef<{colors:TemplateColors;elements:ElementColors} | null>(null);
  const current = useRef({colors,elements:elementColors}); current.current = {colors,elements:elementColors};
  function begin() { if (!transaction.current) transaction.current = structuredClone(current.current); }
  function finish() { const before = transaction.current; transaction.current = null; if (before && JSON.stringify(before) !== JSON.stringify(current.current)) { setUndo(history => [...history.slice(-19), before]); setRedo([]); } }
  const independent=selection?.options?.find(option=>choice?.selection===selection&&option.kind===choice.kind&&option.key===choice.key);
  const override=independent?(elementColors[template]??[]).find(item=>item.property===independent.property&&item.path.join(".")===independent.path.join(".")&&JSON.stringify(item.tags??[])===JSON.stringify(independent.tags)):undefined;
  const key = selection ? (choice?.selection===selection?choice.key:selection.keys[0]??"") : chosen;
  const value = independent ? override?.value??independent.color : palette[key] ?? `#${key}`;
  function commit(next: Record<string, string>) {
    if (!transaction.current) { setUndo(history => [...history.slice(-19), structuredClone(current.current)]); setRedo([]); }
    const result = { ...colors };
    if (Object.keys(next).length) result[template] = next;
    else delete result[template];
    current.current = {colors:result,elements:elementColors}; onChange(result);
  }
  function apply(next: string) {
    if (!validHex(next) || !key) return;
    if(independent){
      if(!transaction.current){setUndo(history=>[...history.slice(-19),structuredClone(current.current)]);setRedo([]);}
      const elements={...elementColors,[template]:[...(elementColors[template]??[]).filter(item=>!(item.property===independent.property&&item.path.join('.')===independent.path.join('.')&&JSON.stringify(item.tags??[])===JSON.stringify(independent.tags))),{path:independent.path,tags:independent.tags,property:independent.property,value:next.toLowerCase()}]};
      current.current={colors,elements};onChange(colors,elements);return;
    }
    if (next.toLowerCase() === `#${key}`) { const result = { ...palette }; delete result[key]; commit(result); }
    else commit({ ...palette, [key]: next.toLowerCase() });
  }
  const rgb = validHex(value) ? [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16)) : [0, 0, 0];
  const entries = [...Object.entries(roles), ...keys.filter(id=>!Object.values(roles).includes(id)).map(id=>[`Detail ${keys.indexOf(id)+1}`,id])];
  function luminance(hex:string){const channels=[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;}
  const background=palette[roles.Background]??`#${roles.Background}`;
  const foreground=key===roles.Background?(palette[roles.Text]??`#${roles.Text}`):value;
  const contrast=validHex(background)&&validHex(foreground)?(Math.max(luminance(background),luminance(foreground))+.05)/(Math.min(luminance(background),luminance(foreground))+.05):null;

  return <section id="sec-colors" className={styles.panel} aria-labelledby="color-editor-title">
    <div className={styles.heading}><div><h2 id="color-editor-title">Template colors</h2></div><button type="button" className={styles.helpButton} onClick={()=>help.current?.showModal()}>How it works ↗</button></div>
    <p>Click an element in the preview to change only its text, background or border. Each design keeps its own adjustments.</p>
    {selection&&<div className={styles.selection}><strong>{selection.label}</strong><p>What would you like to change?</p><div className={styles.choices}>{selection.options?.map(option=><button type="button" key={option.kind+option.key} disabled={disabled} aria-pressed={choice?.selection===selection&&choice.key===option.key&&choice.kind===option.kind} onClick={()=>{finish();setChoice({selection,key:option.key,kind:option.kind});setChosen(option.key);}}><i style={{background:palette[option.key]??`#${option.key}`}}/>{option.label}</button>)}</div>{!selection.options?.length&&<p>No editable text, solid background or border was found here. Try the surrounding section, or choose a named color below. Images and complex artwork keep their own colors.</p>}<button type="button" onClick={()=>{finish();onClearSelection();}}>Clear selection</button></div>}
    <details className={styles.extraColors}><summary>Advanced template palette (shared)</summary><p>These theme colors intentionally affect multiple elements. To change just one element, click it in the preview instead.</p>    <div className={styles.swatches} aria-label="Editable template colors">{entries.slice(0,5).map(([label,id]) => <button key={label+id} type="button" title={`Default #${id}`} aria-label={`Edit ${label}`} aria-pressed={key === id} disabled={disabled}  onClick={() => { finish(); onClearSelection(); setChosen(id); }}><i style={{background:palette[id]??`#${id}`}}/>{label}<small>{palette[id]??`#${id}`}</small></button>)}</div>
</details>
    {key && (keys.includes(key)||independent) && <div className={styles.controls}>
      <strong className={styles.editingLabel}>{selection&&choice?.selection===selection?`${selection.label} · ${choice.kind} color`:`${Object.entries(roles).find(([,token])=>token===key)?.[0]??"Selected"} color`}</strong>
      <label>Color picker<input type="color" value={validHex(value) ? value : "#000000"} disabled={disabled} onFocus={begin} onBlur={finish} onChange={event => { begin(); apply(event.target.value); }} /></label>
      <details className={styles.advanced}><summary>Advanced</summary><p>Use exact values. These theme controls affect shared template colors; preview selection edits a single element.</p>      <HexInput key={key} begin={begin} finish={finish} value={value} disabled={disabled} apply={apply} />
      <div className={styles.rgb}>{["R", "G", "B"].map((channel, index) => <label key={channel}>{channel}<input type="number" min="0" max="255" step="1" value={rgb[index]} disabled={disabled} onFocus={begin} onBlur={finish} onChange={event => {
        const n = Number(event.target.value); if (event.target.value === "" || !Number.isInteger(n) || n < 0 || n > 255) return;
        const result = [...rgb]; result[index] = n; apply("#" + result.map(v => v.toString(16).padStart(2, "0")).join(""));
      }} /></label>)}</div>
    {entries.length>5&&<details className={styles.extraColors}><summary>More template colors ({entries.length-5})</summary><div className={styles.swatches}>{entries.slice(5).map(([label,id])=><button type="button" key={id} aria-label={`Edit ${label}`} aria-pressed={key===id} disabled={disabled} onClick={()=>{finish();onClearSelection();setChosen(id);}}><i style={{background:palette[id]??`#${id}`}}/>{label}<small>{palette[id]??`#${id}`}</small></button>)}</div></details>}
</details>
      <div className={styles.presets} aria-label="Preset colors">{["#b3400f","#315d88","#3d6124","#733977","#1b1a17"].map(hex=><button type="button" key={hex} aria-label={`Use preset ${hex}`} disabled={disabled} style={{background:hex}} onClick={()=>apply(hex)}/>)}</div>
      <p role="status">{contrast===null?"Choose a color to check readability.":`${contrast>=4.5?"Readable for normal text":"Low contrast for normal text"} · ${contrast.toFixed(1)}:1 against Background (target 4.5:1)`}</p>
      <small>{independent?"Reset removes this element’s custom color and restores the design’s styling.":`Original: #${key}. This theme color is shared.`}</small>
      <button type="button" disabled={disabled || (independent?!override:!palette[key])} onClick={() => { if(independent){setUndo(history=>[...history,structuredClone(current.current)]);setRedo([]);onChange(colors,{...elementColors,[template]:(elementColors[template]??[]).filter(item=>!(item.property===independent.property&&item.path.join('.')===independent.path.join('.')&&JSON.stringify(item.tags??[])===JSON.stringify(independent.tags)))});setChoice(null);onClearSelection();return;} const next = { ...palette }; delete next[key]; commit(next); }}>Reset this color</button>
    </div>}
    <div className={styles.actions}>
      <button type="button" disabled={disabled || !undo.length} onClick={() => { finish(); setRedo(history => [...history, structuredClone({colors,elements:elementColors})]); onChange(undo[undo.length - 1].colors,undo[undo.length - 1].elements); setUndo(history => history.slice(0, -1)); }}>Undo color change</button>
      <button type="button" disabled={disabled || !redo.length} onClick={() => { setUndo(history => [...history, structuredClone({colors,elements:elementColors})]); onChange(redo[redo.length - 1].colors,redo[redo.length - 1].elements); setRedo(history => history.slice(0, -1)); }}>Redo color change</button>
      <button type="button" disabled={disabled || (!Object.keys(palette).length&&!elementColors[template]?.length)} onClick={() => {setUndo(history=>[...history.slice(-19),structuredClone(current.current)]);setRedo([]);const nextColors={...colors},nextElements={...elementColors};delete nextColors[template];delete nextElements[template];onChange(nextColors,nextElements);setChoice(null);onClearSelection();}}>Restore template defaults</button>
    </div>
    <dialog ref={help} className={styles.helpDialog} aria-labelledby="color-help-title" onClick={event=>{if(event.target===event.currentTarget)help.current?.close();}}>
      <button type="button" className={styles.helpClose} aria-label="Close color help" onClick={()=>help.current?.close()}>Close ×</button>
      <header><span>A LITTLE GUIDANCE</span><h2 id="color-help-title">Make it yours, one color at a time.</h2><p>Pick the element first. Then decide which part of it to recolor.</p></header>
      <div className={styles.helpSteps}>{[{title:"1. Pick an element",text:"Click a heading, button or section in the preview. The outline shows exactly what you selected."},{title:"2. Choose its part",text:"Choose Text, Background or Border. Only editable parts of that element are offered. Nothing changes until you choose a color."},{title:"3. Try a color",text:"Use the picker or a preset and watch the preview update. Open Advanced for HEX, RGB and extra template colors."}].map((step,index)=><article key={step.title}><HelpIllustration step={index}/><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
      <div className={styles.helpNotes}><p><strong>Individual elements stay independent.</strong> Preview selection changes the selected element. The template palette below is a separate, shared theme control. Undo reverses either kind of edit.</p><p><strong>Keep text easy to read.</strong> The readability indicator compares your selection with the page background. Aim for 4.5:1 for normal text; it does not check every background or image.</p><p><strong>Your live site stays the same.</strong> Drafts autosave. Publish only when you are ready. Image pixels and complex artwork are not recolored by this tool.</p></div>
      <button type="button" className={styles.helpDone} onClick={()=>help.current?.close()}>Got it, let’s try</button>
    </dialog>
    <small>Changes stay in your draft until you save and publish. Each design keeps its own element adjustments and theme palette.</small>
  </section>;
}

function HexInput({ value, disabled, apply, begin, finish }: { value: string; disabled: boolean; apply: (value: string) => void; begin: () => void; finish: () => void }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  return <label>HEX<input value={text} maxLength={7} spellCheck={false} placeholder="#AABBCC" aria-invalid={!!text && !validHex(text)} disabled={disabled}
    onFocus={begin} onChange={event => { setText(event.target.value); if (validHex(event.target.value)) apply(event.target.value); }} onBlur={() => { finish(); setText(value); }} /></label>;
}

function HelpIllustration({step}:{step:number}){return <svg viewBox="0 0 260 160" role="img" aria-label={["A selected heading outlined in the preview","Text, background and border choices","A color picker with preset swatches"][step]}><rect width="260" height="160" rx="14" fill="#eff3e6"/><rect x="22" y="18" width="216" height="124" rx="10" fill="white" stroke="#d6dfc8"/>{step===0?<><path d="M38 38h45m75 0h62" stroke="#c2cfb3" strokeWidth="4"/><rect x="36" y="58" width="188" height="38" rx="4" fill="#f4f8ed" stroke="#527438" strokeWidth="2"/><text x="47" y="83" fontSize="19" fill="#24351e" fontFamily="Arial">Your headline</text><path d="m188 86 4 25 7-8 9 1z" fill="#263c22" stroke="white"/><path d="M40 115h115" stroke="#dbe3d1" strokeWidth="6"/></>:step===1?<>{['Text','Background','Border'].map((label,index)=><g key={label}><rect x="40" y={34+index*32} width="180" height="26" rx="7" fill={index===0?'#e8f2d7':'#f7f9f3'} stroke={index===0?'#527438':'#e0e7d6'}/><circle cx="55" cy={47+index*32} r="6" fill={['#24351e','#fff8db','#b7b990'][index]}/><text x="70" y={51+index*32} fontFamily="Arial" fontSize="12" fill="#34462b">{label}</text></g>)}</>:<><defs><linearGradient id="help-color-spectrum"><stop stopColor="#eee6ff"/><stop offset="1" stopColor="#733977"/></linearGradient></defs><rect x="40" y="34" width="180" height="55" rx="7" fill="url(#help-color-spectrum)"/><circle cx="167" cy="55" r="7" fill="none" stroke="white" strokeWidth="2"/>{['#b3400f','#315d88','#3d6124','#733977','#1b1a17'].map((color,index)=><circle key={color} cx={55+index*37} cy="112" r="12" fill={color}/>)}</>}</svg>;}

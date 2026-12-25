"use client";

import { useRef, useState } from "react";
import { templateColorCatalog } from "@/lib/template-color-catalog";
import { validHex, type TemplateColors } from "@/lib/template-colors";
import styles from "./color-editor.module.css";

export type ColorSelection = { keys: string[]; label: string };
export default function ColorEditor({ template, colors = {}, enabled, selection, disabled, onToggle, onChange, onClearSelection }: {
  template: string; colors?: TemplateColors; enabled: boolean; selection: ColorSelection | null; disabled: boolean;
  onToggle: () => void; onChange: (colors: TemplateColors) => void; onClearSelection: () => void;
}) {
  const palette = colors[template] ?? {};
  const keys = templateColorCatalog[template] ?? [];
  const [chosen, setChosen] = useState("");
  const [undo, setUndo] = useState<TemplateColors[]>([]);
  const [redo, setRedo] = useState<TemplateColors[]>([]);
  const transaction = useRef<TemplateColors | null>(null);
  const current = useRef(colors); current.current = colors;
  function begin() { if (!transaction.current) transaction.current = structuredClone(current.current); }
  function finish() { const before = transaction.current; transaction.current = null; if (before && JSON.stringify(before) !== JSON.stringify(current.current)) { setUndo(history => [...history.slice(-19), before]); setRedo([]); } }
  const key = selection?.keys.includes(chosen) ? chosen : selection?.keys[0] ?? chosen;
  const value = palette[key] ?? `#${key}`;
  function commit(next: Record<string, string>) {
    if (!transaction.current) { setUndo(history => [...history.slice(-19), structuredClone(current.current)]); setRedo([]); }
    const result = { ...colors };
    if (Object.keys(next).length) result[template] = next;
    else delete result[template];
    current.current = result; onChange(result);
  }
  function apply(next: string) {
    if (!validHex(next) || !key) return;
    if (next.toLowerCase() === `#${key}`) { const result = { ...palette }; delete result[key]; commit(result); }
    else commit({ ...palette, [key]: next.toLowerCase() });
  }
  const rgb = validHex(value) ? [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16)) : [0, 0, 0];
  const visible = selection?.keys.length ? selection.keys : keys;
  return <section id="sec-colors" className={styles.panel} aria-labelledby="color-editor-title">
    <div className={styles.heading}><div><span>MAKE IT YOURS</span><h2 id="color-editor-title">Template colors</h2></div><i aria-hidden="true" /></div>
    <p>Pick an area in the preview, then choose its color. Matching colors update together in this template. Uploaded images keep their colors.</p>
    <button className={styles.selectButton} type="button" aria-pressed={enabled} disabled={disabled} onClick={onToggle}>{enabled ? "Done selecting colors" : "Click to select a color"}</button>
    {enabled && <p role="status">Click text, a button, or a background in the preview. On mobile, open the Preview tab to select, then return to Edit.</p>}
    {selection && <p className={styles.selection} role="status">{selection.label}{!selection.keys.length && " · Try a nearby text, border, or background, or choose from the palette below."}</p>}
    {selection && <button type="button" disabled={disabled} onClick={onClearSelection}>Show all template colors</button>}
    <div className={styles.swatches} aria-label="Editable template colors">{(visible.length ? visible : keys).map(id => <button key={id} type="button" title={`Default #${id}`} aria-label={`Edit color #${id}`} aria-pressed={key === id} disabled={disabled} style={{ background: palette[id] ?? `#${id}` }} onClick={() => setChosen(id)} />)}</div>
    {key && keys.includes(key) && <div className={styles.controls}>
      <label>Color picker<input type="color" value={validHex(value) ? value : "#000000"} disabled={disabled} onFocus={begin} onBlur={finish} onChange={event => { begin(); apply(event.target.value); }} /></label>
      <HexInput key={key} begin={begin} finish={finish} value={value} disabled={disabled} apply={apply} />
      <div className={styles.rgb}>{["R", "G", "B"].map((channel, index) => <label key={channel}>{channel}<input type="number" min="0" max="255" step="1" value={rgb[index]} disabled={disabled} onFocus={begin} onBlur={finish} onChange={event => {
        const n = Number(event.target.value); if (event.target.value === "" || !Number.isInteger(n) || n < 0 || n > 255) return;
        const result = [...rgb]; result[index] = n; apply("#" + result.map(v => v.toString(16).padStart(2, "0")).join(""));
      }} /></label>)}</div>
      <small>Original: #{key}. Reset returns exactly to the template’s default.</small>
      <button type="button" disabled={disabled || !palette[key]} onClick={() => { const next = { ...palette }; delete next[key]; commit(next); }}>Reset this color</button>
    </div>}
    <div className={styles.actions}>
      <button type="button" disabled={disabled || !undo.length} onClick={() => { finish(); setRedo(history => [...history, structuredClone(colors)]); onChange(undo[undo.length - 1]); setUndo(history => history.slice(0, -1)); }}>Undo color change</button>
      <button type="button" disabled={disabled || !redo.length} onClick={() => { setUndo(history => [...history, structuredClone(colors)]); onChange(redo[redo.length - 1]); setRedo(history => history.slice(0, -1)); }}>Redo color change</button>
      <button type="button" disabled={disabled || !Object.keys(palette).length} onClick={() => commit({})}>Restore template defaults</button>
    </div>
    <small>Changes stay in your draft until you save and publish. Each template keeps its own palette.</small>
  </section>;
}

function HexInput({ value, disabled, apply, begin, finish }: { value: string; disabled: boolean; apply: (value: string) => void; begin: () => void; finish: () => void }) {
  const [text, setText] = useState(value);
  return <label>HEX<input value={text} maxLength={7} spellCheck={false} placeholder="#AABBCC" aria-invalid={!!text && !validHex(text)} disabled={disabled}
    onFocus={begin} onChange={event => { setText(event.target.value); if (validHex(event.target.value)) apply(event.target.value); }} onBlur={() => { finish(); setText(value); }} /></label>;
}

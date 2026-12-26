"use client";

import { useEffect, useRef, useState } from "react";
import type { PortfolioContent } from "@/lib/portfolio";
import { rgbToHex } from "@/lib/template-colors";
import { templateColorCatalog, templateColorRoles } from "@/lib/template-color-catalog";

/** Editor-only pointer interception. Public portfolios never mount this control. */
export function ColorSelection({ content, enabled }: { content: PortfolioContent; enabled: boolean }) {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [picked,setPicked]=useState<typeof box>(null);
  const [caption,setCaption]=useState("");
  const targetRef=useRef<Element|null>(null);
  const outline=picked??box;
  useEffect(() => {
    if (!enabled) return;
    const root = document.querySelector<HTMLElement>("[data-template-theme]");
    if (!root) return;
    const tokens = templateColorCatalog[content.template_id] ?? [];
    function inside(event: Event): Element | null {
      const target = event.target instanceof Element ? event.target : null;
      return target && root?.contains(target) ? target : null;
    }
    function hover(event: PointerEvent) {
      const target = inside(event);
      if (!target) { setBox(null); return; }
      const rect = target.getBoundingClientRect();
      setBox({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    }
    function prevent(event: Event) { if (inside(event)) { event.preventDefault(); event.stopImmediatePropagation(); } }
    function select(event: MouseEvent) {
      const target = inside(event);
      if (!target) return;
      prevent(event);
      const options:{kind:string;key:string;label:string;color:string;path:number[];tags:string[];property:string}[]=[];
      const path:number[]=[],tags:string[]=[];let node:Element|null=target;
      while(node&&node!==root){const ancestor:Element|null=node.parentElement;if(!ancestor)break;path.unshift(Array.from(ancestor.children).filter(child=>child.tagName===node!.tagName).indexOf(node)+1);tags.unshift(node.tagName.toLowerCase());node=ancestor;}
      function add(kind:string,raw:string){const hex=rgbToHex(raw);if(!hex)return;const property=kind==='Text'?'color':kind==='Border'?'border-color':'background-color';if(!options.some(item=>item.kind===kind))options.push({kind,key:hex.slice(1),label:kind,color:hex,path,tags,property});}
      const css=getComputedStyle(target);
      if(!(target instanceof HTMLImageElement)&&target.textContent?.trim())add('Text',css.color);
      let background:Element|null=target;
      while(background&&root?.contains(background)){
        const bg=getComputedStyle(background).backgroundColor;
        if(rgbToHex(bg)){add('Background',bg);break;}
        background=background.parentElement;
      }
      for(const side of ['top','right','bottom','left'])if(parseFloat(css.getPropertyValue(`border-${side}-width`))>0&&!['none','hidden'].includes(css.getPropertyValue(`border-${side}-style`)))add('Border',css.getPropertyValue(`border-${side}-color`));
      const label=target instanceof HTMLImageElement?'Image · pixels cannot be recolored':`${/^H[1-6]$/.test(target.tagName)?'Heading':target.tagName==='A'?'Link':target.tagName==='BUTTON'?'Button':'Element'} · ${(target.textContent??'').trim().slice(0,45)||'Background'}`;
      targetRef.current=target;const bounds=target.getBoundingClientRect();setPicked({left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height});setCaption(label);
      window.parent.postMessage({type:'portfolio-color-selected',template:content.template_id,keys:[],label,options},location.origin);
    }
    function clear(event:MessageEvent){if(event.source===window.parent&&event.origin===location.origin&&event.data?.type==='portfolio-color-clear'){targetRef.current=null;setPicked(null);setBox(null);setCaption('');}}
    window.addEventListener('message',clear);
    function reposition(){if(!targetRef.current)return;const rect=targetRef.current.getBoundingClientRect();setPicked({left:rect.left,top:rect.top,width:rect.width,height:rect.height});}
    window.addEventListener('scroll',reposition,true);window.addEventListener('resize',reposition);
    root.setAttribute("data-color-select", "true");
    document.addEventListener("pointermove", hover, true);
    document.addEventListener("pointerdown", prevent, true);
    document.addEventListener("click", select, true);
    return () => {
      window.removeEventListener('message',clear);
      window.removeEventListener('scroll',reposition,true);window.removeEventListener('resize',reposition);
      root.removeAttribute("data-color-select");
      document.removeEventListener("pointermove", hover, true);
      document.removeEventListener("pointerdown", prevent, true);
      document.removeEventListener("click", select, true);
    };
  }, [content, enabled]);
  if (!enabled) return null;
  return <>
    <style>{`[data-color-select], [data-color-select] * {cursor:crosshair!important}`}</style>
    {outline && <div aria-hidden="true" style={{ position: "fixed", ...outline, border: "2px solid #a4e949", background: "#a4e94918", boxShadow: "0 0 0 1px #172514", pointerEvents: "none", zIndex: 2147483647 }}><span style={{position:"absolute",top:"100%",left:0,background:"#18251c",color:"white",padding:"5px 8px",font:"12px Arial",whiteSpace:"nowrap",borderRadius:4}}>{caption||"Select color"}</span></div>}
  </>;
}

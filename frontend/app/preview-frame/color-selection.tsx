"use client";

import { useEffect, useState } from "react";
import type { PortfolioContent } from "@/lib/portfolio";
import { rgbToHex } from "@/lib/template-colors";
import { templateColorCatalog, templateColorRoles } from "@/lib/template-color-catalog";

/** Editor-only pointer interception. Public portfolios never mount this control. */
export function ColorSelection({ content, enabled }: { content: PortfolioContent; enabled: boolean }) {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [picked,setPicked]=useState<typeof box>(null);
  const [caption,setCaption]=useState("");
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
      const found = new Set<string>();
      for (const key of (target.closest("[data-color-keys]")?.getAttribute("data-color-keys") ?? "").split(",")) {
        if (tokens.includes(key)) found.add(key);
      }
      // Include inherited backgrounds and pseudo-elements as well as the clicked foreground.
      let element: Element | null = target;
      const elements: Element[] = [...(target.closest("svg")?.querySelectorAll("stop") ?? [])];
      for (let depth = 0; element && depth < 4 && root?.contains(element); depth++, element = element.parentElement) elements.push(element);
      for (const element of elements) {
        for (const pseudo of [null, "::before", "::after"]) {
          const css = getComputedStyle(element, pseudo);
          for (const property of ["color", "background-color", "background-image", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "box-shadow", "text-shadow", "fill", "stroke", "stop-color"]) {
            for (const match of css.getPropertyValue(property).matchAll(/(?:rgba?|color)\([^)]*\)/g)) {
              const hex = rgbToHex(match[0]);
              if (hex) for (const key of tokens) {
                if ((content.colors?.[content.template_id]?.[key] ?? `#${key}`).toLowerCase() === hex) found.add(key);
              }
            }
          }
        }
      }
      const label = target instanceof HTMLImageElement ? "Image selected — image pixels are not recolored" : `${target.tagName.toLowerCase()} · ${(target.textContent ?? "").trim().slice(0, 45) || "Background / decoration"}`;
      const bounds=target.getBoundingClientRect();setPicked({left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height});
      const roles=templateColorRoles[content.template_id]??{};const role=Object.entries(roles).find(([,key])=>found.has(key))?.[0];setCaption(`${target.tagName.toLowerCase()}${role?` · ${role}`:''}`);
      window.parent.postMessage({ type: "portfolio-color-selected", template: content.template_id, keys: [...found], label }, location.origin);
    }
    root.setAttribute("data-color-select", "true");
    document.addEventListener("pointermove", hover, true);
    document.addEventListener("pointerdown", prevent, true);
    document.addEventListener("click", select, true);
    return () => {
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
